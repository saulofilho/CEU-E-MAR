// O tempo em tela inteira: a cidade ao fundo, a temperatura em pixels e a curva do dia, que se arrasta.
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react"
import { BAND, DayCurve, FOOT, hhmm, paintCurve } from "./DayCurve"
import {
  conditionLabel,
  createDay,
  createScene,
  DEGREE,
  DEGREE_W,
  DIGIT_H,
  DIGIT_W,
  DIGITS,
  frameOf,
  K,
  paletteAt,
  type PixelWeatherHour,
  type RGB,
  type Scenery,
  screen,
} from "./scene"

const CLEAR: PixelWeatherHour[] = Array.from({ length: 25 }, () => ({ temp: 0 }))
const pack = ([r, g, b]: RGB) => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0
const TYPE = 8
const GAP = 4 * K

/** A temperatura com os números do cartão, e uma sombra dura para ler sobre qualquer céu. */
function drawTemperature(idx: Uint8Array, W: number, H: number, value: number, x0: number, y0: number) {
  const parts: { w: number; h: number; on: (x: number, y: number) => boolean }[] = []
  if (value < 0) parts.push({ w: 9 * K, h: DIGIT_H, on: (_, y) => Math.abs(y - DIGIT_H / 2 + 0.5) < 2 * K })
  for (const c of String(Math.abs(value))) {
    const digit = DIGITS[Number(c)] as Uint8Array
    parts.push({ w: DIGIT_W, h: DIGIT_H, on: (x, y) => digit[y * DIGIT_W + x] === 1 })
  }
  parts.push({ w: DEGREE_W, h: DEGREE_W, on: (x, y) => DEGREE[y * DEGREE_W + x] === 1 })
  for (const pass of [K, 0]) {
    let left = x0 + pass
    for (const p of parts) {
      for (let y = 0; y < p.h; y++)
        for (let x = 0; x < p.w; x++) {
          const [cx, cy] = [left + x, y0 + pass + y]
          if (cx < W && cy < H && p.on(x, y)) idx[cy * W + cx] = pass ? 0 : TYPE
        }
      left += p.w + GAP
    }
  }
}

export function WeatherView({
  scenery,
  name,
  note,
  hourly,
  sunrise,
  sunset,
  hour,
  onHour,
  when,
  strip,
  children,
}: {
  scenery?: Scenery
  name: string
  /** O que dizer no lugar da previsão: carregando ou erro. */
  note?: ReactNode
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
  const ready = Boolean(hourly?.length)
  const day = useMemo(() => createDay(hourly?.length ? hourly : CLEAR, { sunrise, sunset }), [hourly, sunrise, sunset])
  /** A curva de 0 a 1. Com menos de 8 graus de diferença no dia, ela não enche a faixa. */
  const rise = useMemo(() => {
    const temps = day.hours.map((h) => h.temp)
    const low = Math.min(...temps)
    const range = Math.max(8, Math.max(...temps) - low)
    return (h: number) => (day.temp(Math.min(h, day.last)) - low) / range
  }, [day])
  const live = useRef({ day, hour, ready, rise })
  live.current = { day, hour, ready, rise }

  useLayoutEffect(() => {
    const box = root.current
    const out = canvas.current
    const ctx = out?.getContext("2d")
    if (!box || !out || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let scene: ReturnType<typeof createScene> | null = null
    let image: ImageData | null = null
    let px = new Uint32Array(0)
    let front = new Uint8Array(0)
    let frontAt = ""
    let [W, H] = [0, 0]
    /** Pixels de CSS por célula. Em pixels da tela é sempre inteiro. */
    let zoom = 3
    let head = 130
    let shown = live.current.hour
    let last = 0
    let drawn = ""
    let still = 0
    let struck = -1e9
    const start = performance.now()

    const measure = () => {
      const { clientWidth: w, clientHeight: h } = box
      if (!w || !h) return
      const dpr = window.devicePixelRatio || 1
      // A cidade inteira cabe na largura, e sobra céu em cima.
      zoom = Math.max(1, Math.floor(Math.min((w * dpr) / 270, (h * dpr) / 236))) / dpr
      const [nw, nh] = [Math.ceil(w / zoom), Math.ceil(h / zoom)]
      if (nw !== W || nh !== H) {
        ;[W, H] = [nw, nh]
        out.width = W
        out.height = H
        out.style.width = `${W * zoom}px`
        out.style.height = `${H * zoom}px`
        image = new ImageData(W, H)
        px = new Uint32Array(image.data.buffer)
        front = new Uint8Array(W * H)
        frontAt = ""
        scene = createScene(scenery, frameOf(W, H))
      }
      drawn = ""
      head = box.querySelector<HTMLElement>(".topo")?.offsetHeight ?? 130
      box.style.setProperty("--topo", `${head}px`)
      box.style.setProperty("--numero", `${(DIGIT_H + K) * zoom}px`)
      setBand(Math.round(H * BAND) * zoom)
    }

    const draw = (now: number) => {
      const { day: d, hour: to, ready: on, rise: curve } = live.current
      if (!scene || !image) return
      const dt = Math.min(200, now - last)
      const moving = Math.abs(to - shown) > 0.02
      if (dt < (moving ? 30 : 40)) return
      last = now
      const quiet = calm.matches
      shown = moving && !quiet ? shown + (to - shown) * Math.min(1, dt / 130) : to
      const h = Math.min(23.99, shown)
      const levels = d.levels(h)

      // O raio só vem com a tempestade parada na tela. O clarão clareia a cena, sem inverter as
      // cores: em tela inteira, o negativo do cartão piscaria forte demais.
      if (quiet || !on || moving || levels.bolt < 0.8 || levels.rain <= 0.5) still = now
      else if (now - still > 600 && now - struck > 5200) struck = now
      const since = now - struck
      const flash = since > 1100 ? 0 : 0.6 * Math.exp(-since / 260)

      // O mundo anda a 12 quadros por segundo e a chuva a 24, como no cartão.
      const seconds = quiet ? 0 : (now - start) / 1000
      const t = Math.floor(seconds * 12) / 12
      const rainT = levels.rain > 0.02 ? Math.floor(seconds * 24) / 24 : 0
      const sign = `${shown}|${t}|${rainT}|${flash.toFixed(2)}|${on}`
      if (sign === drawn && kept === d) return
      drawn = sign
      kept = d
      const P = paletteAt(d, h)
      const { idx } = scene
      scene.render(d, P, { h, t, rainT, flash, bolt: since < 400 })
      if (on) {
        paintCurve(idx, W, H, curve, shown, { ground: 0, past: 1, line: TYPE, dot: 7 }, Math.max(4, Math.round(12 / zoom / 2)))
        drawTemperature(idx, W, H, Math.round(d.temp(Math.min(h, d.last))), Math.round(20 / zoom), Math.ceil(head / zoom))
      } else {
        const foot = H - Math.round(H * BAND * FOOT)
        idx.fill(0, foot * W)
      }

      // As tintas novas se espalham a partir da luz, numa frente pontilhada.
      const a = P.a.map(pack)
      const b = P.b.map(pack)
      const whole = P.wave <= 0 ? a : P.wave >= 1 ? b : null
      if (!whole) {
        const from = scene.light(d.solar(h))
        const line = `${P.wave}|${from.x}|${from.y}`
        if (line !== frontAt) {
          frontAt = line
          const reach = P.wave * 1.4
          const far = Math.hypot(W, H) * 0.86
          for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++)
              front[y * W + x] = reach - Math.hypot(x - from.x, (y - from.y) * 1.1) / far > screen(x >> 1, y >> 1) * 0.4 ? 1 : 0
        }
      }
      for (let i = 0; i < idx.length; i++) {
        const set = whole ?? (front[i] ? b : a)
        px[i] = set[idx[i] as number] as number
      }
      ctx.putImageData(image, 0, 0)
    }
    let kept: unknown = null

    const redraw = () => {
      measure()
      last = -1e9
      draw(performance.now())
    }
    redraw()
    let frame = requestAnimationFrame(function loop(now) {
      draw(now)
      frame = requestAnimationFrame(loop)
    })
    const ro = new ResizeObserver(redraw)
    ro.observe(box)
    const bar = box.querySelector(".topo")
    if (bar) ro.observe(bar)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [scenery])

  const at = Math.min(hour, day.last)
  const label = conditionLabel(day, at, 24)
  const temps = day.hours.slice(0, 24).map((h) => h.temp)
  const top = temps.indexOf(Math.max(...temps))
  const low = temps.indexOf(Math.min(...temps))
  const marks = (top === low ? [top] : [low, top]).map((h) => ({
    h,
    value: rise(h),
    text: `${Math.round(temps[h] as number)}°`,
  }))
  const degrees = Math.round(day.temp(at))
  return (
    <div className="mar" ref={root} role="group" aria-label={`Tempo em ${name}`}>
      <canvas ref={canvas} aria-hidden />
      {children}
      <div className="leitura">
        {ready ? (
          <p>
            <strong>{label}</strong>
            <span>{[when, hhmm(hour)].filter(Boolean).join(", ")}</span>
          </p>
        ) : (
          note
        )}
      </div>
      {ready && band > 0 && strip && (
        <div className="faixa" style={{ bottom: band + 20 }}>
          {strip}
        </div>
      )}
      {ready && band > 0 && (
        <DayCurve
          height={band}
          marks={marks}
          hour={hour}
          max={day.last}
          text={`${when ? `${when}, ` : ""}${hhmm(hour)}, ${degrees} ${Math.abs(degrees) === 1 ? "grau" : "graus"}, ${label}`}
          onHour={onHour}
        />
      )}
    </div>
  )
}
