// A maré em tela inteira: a praia ao fundo, a altura em pixels e a curva do dia, que se arrasta.
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { BAND, DayCurve, FOOT, hhmm, paintCurve } from "./DayCurve"
import { type Beach, type BeachId, colorsAt, createBeach, drawHeight, INKS } from "./praia"
import { createDay, type PixelWeatherHour } from "./scene"
import { clockOf, metres, type Tide, tideLabel } from "./tide"

const CLEAR: PixelWeatherHour[] = Array.from({ length: 25 }, () => ({ temp: 0 }))

export function TideView({
  beach,
  name,
  note,
  tide,
  hourly,
  sunrise,
  sunset,
  hour,
  onHour,
  when,
  strip,
  children,
}: {
  beach: BeachId
  name: string
  /** O que dizer no lugar da maré: carregando, erro, lugar sem mar. */
  note?: ReactNode
  tide?: Tide
  hourly?: PixelWeatherHour[]
  sunrise?: string
  sunset?: string
  hour: number
  onHour: (h: number) => void
  /** O dia na tela, quando não é hoje. */
  when?: string
  /** A faixa de dias. */
  strip?: ReactNode
  children?: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [band, setBand] = useState(0)
  const day = useMemo(() => createDay(hourly?.length ? hourly : CLEAR, { sunrise, sunset }), [hourly, sunrise, sunset])
  const live = useRef({ tide, day, hour })
  live.current = { tide, day, hour }

  useLayoutEffect(() => {
    const box = root.current
    const out = canvas.current
    const ctx = out?.getContext("2d")
    if (!box || !out || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let scene: Beach | null = null
    let image: ImageData | null = null
    let px = new Uint32Array(0)
    let [W, H] = [0, 0]
    let zoom = 3
    let head = 130
    let shown = live.current.hour
    let level = live.current.tide?.level(shown) ?? 0.5
    let last = 0
    let drawn = ""
    const start = performance.now()

    const measure = () => {
      const { clientWidth: w, clientHeight: h } = box
      if (!w || !h) return
      // Perto de 230 células na altura, sempre com um número inteiro de pixels por célula.
      zoom = Math.max(2, Math.round(Math.min(h / 230, w / 120)))
      const [nw, nh] = [Math.ceil(w / zoom), Math.ceil(h / zoom)]
      if (nw !== W || nh !== H) {
        ;[W, H] = [nw, nh]
        out.width = W
        out.height = H
        out.style.width = `${W * zoom}px`
        out.style.height = `${H * zoom}px`
        image = new ImageData(W, H)
        px = new Uint32Array(image.data.buffer)
        scene = createBeach(beach, W, H)
        drawn = ""
      }
      // O cabeçalho quebra linha conforme a largura: os números vêm logo abaixo dele.
      head = box.querySelector<HTMLElement>(".topo")?.offsetHeight ?? 130
      box.style.setProperty("--topo", `${head}px`)
      setBand(Math.round(H * BAND) * zoom)
    }

    const draw = (now: number) => {
      const { tide: sea, day: d, hour: to } = live.current
      if (!scene || !image) return
      const moving = Math.abs(to - shown) > 0.02
      // Parado, o mundo anda a 12 quadros por segundo; no arraste, a 30.
      const dt = now - last
      if (dt < (moving ? 30 : 80)) return
      last = now
      shown = moving && !calm.matches ? shown + (to - shown) * Math.min(1, dt / 130) : to
      const want = sea ? sea.level(shown) : 0.5
      level = calm.matches ? want : level + (want - level) * Math.min(1, dt / 160)
      const t = calm.matches ? 4 : (now - start) / 1000
      const h = Math.min(23.99, shown)
      const sky = d.levels(Math.min(h, d.last))
      const sign = `${shown}|${level.toFixed(4)}|${calm.matches || t}|${sea?.key}|${d.sunrise}|${JSON.stringify(sky)}`
      if (sign === drawn) return
      drawn = sign
      const { idx } = scene
      scene.render({ solar: d.solar(h), t, level, sky })

      // A curva do dia: escura embaixo, espuma na linha, um ponto na hora.
      if (sea) {
        paintCurve(idx, W, H, sea.level, shown, { ground: INKS.INK, past: INKS.SEA + 1, line: INKS.FOAM, dot: INKS.SUN })
        // Os números, abaixo do cabeçalho.
        const p = Math.max(2, Math.min(6, Math.round(W / 60), Math.round(H / 45)))
        drawHeight(idx, W, H, sea.at(shown), Math.round(20 / zoom), Math.ceil(head / zoom), p)
        box.style.setProperty("--numero", `${p * 8 * zoom}px`)
      } else
        for (let y = H - Math.round(H * BAND * FOOT); y < H; y++) idx.fill(INKS.INK, y * W, (y + 1) * W)

      const c = colorsAt(d.solar(h), sky, beach)
      const lut = Uint32Array.from({ length: c.length / 3 }, (_, k) => ((255 << 24) | ((c[k * 3 + 2] as number) << 16) | ((c[k * 3 + 1] as number) << 8) | (c[k * 3] as number)) >>> 0)
      for (let i = 0; i < idx.length; i++) px[i] = lut[idx[i] as number] as number
      ctx.putImageData(image, 0, 0)
    }

    measure()
    last = -1e9
    draw(performance.now())
    let frame = requestAnimationFrame(function loop(now) {
      draw(now)
      frame = requestAnimationFrame(loop)
    })
    const ro = new ResizeObserver(() => {
      measure()
      last = -1e9
      draw(performance.now())
    })
    ro.observe(box)
    const bar = box.querySelector(".topo")
    // A borda conta: no iPhone, o recorte da câmera muda só o espaço de dentro do cabeçalho.
    if (bar) ro.observe(bar, { box: "border-box" })
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [beach])

  const label = tide ? tideLabel(tide, hour) : ""
  const shownExtremes = tide?.extremes.filter((e) => e.h >= 0 && e.h <= 24) ?? []
  return (
    <div className="mar" ref={root} role="group" aria-label={`Maré em ${name}`}>
      <canvas ref={canvas} aria-hidden />
      {children}
      <div className="leitura">
        {tide ? (
          <p>
            <strong>{label}</strong>
            <span>{[when, hhmm(hour)].filter(Boolean).join(", ")}</span>
          </p>
        ) : (
          note
        )}
      </div>
      {tide && band > 0 && strip && (
        <div className="faixa" style={{ bottom: band + 20 }}>
          {strip}
        </div>
      )}
      {tide && band > 0 && (
        <DayCurve
          height={band}
          marks={shownExtremes.map((e) => ({ h: e.h, value: tide.level(e.h), text: clockOf(e.h) }))}
          hour={hour}
          text={`${when ? `${when}, ` : ""}${hhmm(hour)}, maré de ${metres(tide.at(hour))}, ${label}`}
          onHour={onHour}
        />
      )}
    </div>
  )
}
