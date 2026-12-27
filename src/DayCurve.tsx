// A curva do dia no pé da tela, igual nas duas abas: desenhada em células, arrastada por um controle nativo.

export const hhmm = (h: number) => {
  const m = Math.round(h * 60)
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}
/** Altura da faixa e do chão dela, em partes da tela e da faixa. */
export const BAND = 0.17
export const FOOT = 0.36
const RISE = 0.52

/** Pinta a curva. `value` vai de 0 a 1; `inks` são chão, parte passada, linha e o ponto da hora. */
export function paintCurve(
  idx: Uint8Array,
  W: number,
  H: number,
  value: (h: number) => number,
  shown: number,
  inks: { ground: number; past: number; line: number; dot: number },
  R = 4,
) {
  const B = Math.round(H * BAND)
  const foot = H - Math.round(B * FOOT)
  const yAt = (x: number) => Math.round(foot - 2 - value((x / (W - 1)) * 24) * B * RISE)
  for (let x = 0; x < W; x++) {
    const y0 = yAt(x)
    const past = (x / (W - 1)) * 24 <= shown
    for (let y = y0; y < H; y++) idx[y * W + x] = y < foot && past ? inks.past : inks.ground
    for (let y = Math.min(y0, x ? yAt(x - 1) : y0); y <= y0; y++) idx[y * W + x] = inks.line
  }
  const cx = Math.round((shown / 24) * (W - 1))
  const cy = yAt(cx)
  for (let y = cy; y < foot; y += 2) idx[y * W + cx] = inks.line
  for (let y = -R - 1; y <= R + 1; y++)
    for (let x = -R - 1; x <= R + 1; x++) {
      const q = Math.hypot(x, y)
      if (q > R + 1.3 || cx + x < 0 || cx + x >= W) continue
      idx[(cy + y) * W + cx + x] = q <= R + 0.2 ? inks.dot : inks.ground
    }
}

export function DayCurve({
  height,
  marks,
  hour,
  max = 24,
  text,
  onHour,
}: {
  height: number
  /** Pontos com um rótulo: a hora, a altura de 0 a 1 e o que dizer. */
  marks: { h: number; value: number; text: string }[]
  hour: number
  max?: number
  text: string
  onHour: (h: number) => void
}) {
  return (
    <div className="curva" style={{ height }}>
      {marks.map((m) => (
        <span
          key={m.h}
          aria-hidden
          style={{
            left: `clamp(22px, ${(m.h / 24) * 100}%, 100% - 22px)`,
            bottom: height * (FOOT + m.value * RISE) + 12,
          }}
        >
          {m.text}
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
        aria-valuetext={text}
        onChange={(e) => onHour(Math.min(max, Number(e.target.value)))}
      />
    </div>
  )
}
