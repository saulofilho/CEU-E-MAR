// A maré em tela inteira: a praia ao fundo, a altura em pixels e a curva do dia, que se arrasta.
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { type Beach, type BeachId, colorsAt, createBeach, drawHeight, INKS } from "./praia"
import { createDay, type PixelWeatherHour } from "./scene"
import { clockOf, metres, type Tide, tideLabel } from "./tide"

const CLEAR: PixelWeatherHour[] = Array.from({ length: 25 }, () => ({ temp: 0 }))
const hhmm = (h: number) => {
  const m = Math.round(h * 60)
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}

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
      setBand(Math.round(H * 0.17) * zoom)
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
      const B = Math.round(H * 0.17)
      if (sea) {
        const foot = H - Math.round(B * 0.36)
        const rise = B * 0.52
        const yAt = (x: number) => Math.round(foot - 2 - sea.level((x / (W - 1)) * 24) * rise)
        for (let x = 0; x < W; x++) {
          const y0 = yAt(x)
          const past = (x / (W - 1)) * 24 <= shown
          for (let y = y0; y < H; y++) idx[y * W + x] = y >= foot ? INKS.INK : past ? INKS.SEA + 1 : INKS.INK
          for (let y = Math.min(y0, x ? yAt(x - 1) : y0); y <= y0; y++) idx[y * W + x] = INKS.FOAM
        }
        const cx = Math.round((shown / 24) * (W - 1))
        const cy = yAt(cx)
        for (let y = cy; y < foot; y += 2) idx[y * W + cx] = INKS.FOAM
        const R = 4
        for (let y = -R - 1; y <= R + 1; y++)
          for (let x = -R - 1; x <= R + 1; x++) {
            const q = Math.hypot(x, y)
            if (q > R + 1.3 || cx + x < 0 || cx + x >= W) continue
            idx[(cy + y) * W + cx + x] = q <= R + 0.2 ? INKS.SUN : INKS.INK
          }
        // Os números, abaixo do cabeçalho.
        const p = Math.max(2, Math.min(6, Math.round(W / 60)))
        drawHeight(idx, W, H, sea.at(shown), Math.round(20 / zoom), Math.ceil(head / zoom), p)
        box.style.setProperty("--numero", `${p * 8 * zoom}px`)
      } else
        for (let y = H - Math.round(B * 0.36); y < H; y++) idx.fill(INKS.INK, y * W, (y + 1) * W)

      const c = colorsAt(d.solar(h), sky)
      const lut = Uint32Array.from({ length: 32 }, (_, k) => ((255 << 24) | ((c[k * 3 + 2] as number) << 16) | ((c[k * 3 + 1] as number) << 8) | (c[k * 3] as number)) >>> 0)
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
    if (bar) ro.observe(bar)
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
            <span>{hhmm(hour)}</span>
          </p>
        ) : (
          note
        )}
      </div>
      {tide && band > 0 && (
        <div className="curva" style={{ height: band }}>
          {shownExtremes.map((e) => (
            <span
              key={e.h}
              aria-hidden
              style={{
                left: `clamp(22px, ${(e.h / 24) * 100}%, 100% - 22px)`,
                bottom: band * (0.36 + tide.level(e.h) * 0.52) + 12,
              }}
            >
              {clockOf(e.h)}
            </span>
          ))}
          {[0, 6, 12, 18].map((h) => (
            <small key={h} aria-hidden style={{ left: `${(h / 24) * 100}%` }}>
              {hhmm(h)}
            </small>
          ))}
          <input
            type="range"
            aria-label="Hora do dia"
            min={0}
            max={24}
            step={0.25}
            value={hour}
            aria-valuetext={`${hhmm(hour)}, maré de ${metres(tide.at(hour))}, ${label}`}
            onChange={(e) => onHour(Number(e.target.value))}
          />
        </div>
      )}
    </div>
  )
}
