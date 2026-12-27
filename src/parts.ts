// As peças de desenho que as cenas dividem. Medidas em unidades: 138 de largura, a água começa em 71.
import { hash, M, MOUNTAIN, type Pen, type Plane, ridge } from "./scene.ts"

export const SHORE = 71

/** Um plano de terra a partir de um dos da montanha, com o que muda. */
export const land = (m: number, line: number[], change: Partial<Plane> = {}): Plane => ({
  ...(MOUNTAIN.find((p) => p.m === m) as Plane),
  line: ridge(line),
  ...change,
})
/** A margem de cá, baixa, para a cidade aparecer. */
export const bank = (line: number[], change: Partial<Plane> = {}) =>
  land(M.BANK, line, { relief: 0.9, ...change })

/** Uma fileira de prédios sorteados. `roof` dá a altura média de cada ponto. */
export function row(
  pen: Pen,
  o: { from: number; to: number; m: number; tone: number; seed: number; roof: (x: number) => number; w?: number },
) {
  // Na tela inteira a fileira segue até a borda, com outro sorteio à esquerda.
  if (o.from <= 0 && o.from > pen.left) row(pen, { ...o, from: pen.left, to: o.from, seed: o.seed + 400 })
  const to = o.to >= 138 ? Math.max(o.to, pen.right) : o.to
  let x = o.from
  for (let n = 0; x < to; n++) {
    const r = hash(n, o.seed)
    const w = (o.w ?? 3) * (0.6 + r * 1.1)
    const high = o.roof(x + w / 2) * (0.45 + hash(n, o.seed + 3) ** 1.5 * 1.05)
    if (high > 1) {
      const top = SHORE - high
      pen.block({
        x, w: w + 0.5, top, m: o.m, tone: o.tone + (hash(n, o.seed + 5) - 0.5) * 0.35,
        turn: 0.3 + hash(n, o.seed + 7) * 0.4, windows: 0.75, seed: n + o.seed,
      })
      // Caixa d'água e antena.
      if (r > 0.45) pen.block({ x: x + w * 0.3, w: w * 0.4, top: top - 1, foot: top, m: o.m, tone: o.tone, windows: 0 })
      if (r > 0.8) pen.line([x + w / 2, top - 4, x + w / 2, top], o.m, o.tone)
    }
    x += w * 0.96
  }
}
/** O cais: uma faixa escura entre a cidade e a água, com uma luz a cada passo. */
export function promenade(pen: Pen, from: number, to: number, step = 3) {
  // Encostado na borda do cartão, segue até a borda do quadro.
  if (from <= 1) from = Math.min(from, pen.left + 1 + ((from - pen.left - 1) % step))
  if (to >= 138) to = Math.max(to, pen.right)
  for (let x = Math.max(Math.ceil(pen.left), Math.floor(from) - 1) * 2; x < to * 2; x++)
    for (let j = 1; j < 4; j++) pen.cell(x, SHORE * 2 - j, M.CITY, j === 3 ? 0.9 : 0.1, 0, 0)
  for (let x = from; x < to; x += step) pen.cell(Math.round(x * 2), SHORE * 2 - 2, M.CITY, 0.6, 0, 0, 0.05)
}
/** Torre de treliça: duas pernas que se fecham, travessas e um mastro. */
export function lattice(pen: Pen, x: number, top: number, foot: number, half: number, m: number, lamp = 9) {
  const h = foot - top
  const at = (y: number) => half * ((y - top) / h) ** 1.7
  for (let y = top; y < foot; y += 0.5) {
    const w = at(y)
    for (let q = 0; q < (half > 4 ? 2 : 1); q++) pen.cell(Math.round((x - w) * 2) + q, Math.round(y * 2), m, 0.45, -1.2, 1, lamp)
    for (let q = 0; q < (half > 4 ? 2 : 1); q++) pen.cell(Math.round((x + w) * 2) - q, Math.round(y * 2), m, 0.45, 1.2, 1, lamp)
    // Travessas em X entre as pernas.
    const k = ((y - top) % 4) / 4
    pen.cell(Math.round((x - w + 2 * w * k) * 2), Math.round(y * 2), m, 0.6, 0.6, 0.9, lamp)
    pen.cell(Math.round((x + w - 2 * w * k) * 2), Math.round(y * 2), m, 0.6, -0.6, 0.9, lamp)
  }
}


export type Bit = [tone: number, n: number, open: number, lamp?: number] | null
/** Pinta uma área célula a célula. A função recebe unidades e devolve nada onde não há desenho. */
export function shape(pen: Pen, x0: number, x1: number, y0: number, y1: number, m: number, at: (x: number, y: number) => Bit) {
  for (let y = Math.round(y0 * 2); y < Math.round(y1 * 2); y++)
    for (let x = Math.round(x0 * 2); x < Math.round(x1 * 2); x++) {
      const b = at(x / 2 + 0.25, y / 2 + 0.25)
      if (b) pen.cell(x, y, m, ...b)
    }
}
/** Luz de baixo para cima: forte no pé, rala no alto. `t` vai de 0 no pé a 1 no alto. */
export const flood = (x: number, y: number, t: number) => (hash(Math.round(x * 2), Math.round(y * 2)) > t ? 0.02 : 9)

/** Um sobrado: fachada, janelas em pé e telhado de duas águas ou platibanda. */
export function townhouse(pen: Pen, x: number, w: number, top: number, foot: number, seed: number, tone = 1.5) {
  const pitched = hash(seed, 3) > 0.4
  shape(pen, x, x + w, top - 2, foot, M.CITY, (px, py) => {
    const u = (px - x) / w
    if (py < top) {
      const rise = pitched ? 2 * (1 - Math.abs(u - 0.5) * 2) : 1
      return top - py < rise ? [pitched ? 0.5 : tone + 0.7, u < 0.5 ? -1 : 1, 1.1] : null
    }
    const col = Math.floor((px - x) * 2) % 4 >= 2
    const row = Math.floor((py - top) * 2) % 7
    if (py < top + 0.5) return [2.8, 0, 0]
    const window = col && row > 2 && row < 6 && px < x + w - 0.9
    const edge = px > x + w - 0.6
    return [edge ? 0.3 : window ? 0.2 : tone, u < 0.5 ? -0.7 : 0.7, 0.85 - (py - top) * 0.05, window && hash(seed + Math.floor((py - top) / 3.5), Math.floor((px - x) / 2)) > 0.3 ? hash(seed + Math.floor((py - top) / 3.5), Math.floor((px - x) / 2) + 50) : 9]
  })
}
/** Igreja barroca de frente: duas torres, frontão no meio. */
export function church(pen: Pen, x: number, foot: number, size: number, tone = 1.05) {
  const h = size
  for (const s of [-1, 1]) {
    pen.block({ x: x + s * h * 0.42 - h * 0.13, w: h * 0.26, top: foot - h, foot, tone, windows: 0 })
    pen.dome(x + s * h * 0.42, foot - h, h * 0.13, h * 0.16, M.CITY, 0.8)
    pen.line([x + s * h * 0.42, foot - h * 1.28, x + s * h * 0.42, foot - h * 1.1], M.CITY, 0.8)
    pen.cell(Math.round((x + s * h * 0.42) * 2), Math.round((foot - h * 0.8) * 2), M.CITY, 0.1, 0, 0, 0.02)
  }
  shape(pen, x - h * 0.3, x + h * 0.3, foot - h * 0.95, foot, M.CITY, (px, py) => {
    const u = Math.abs(px - x) / (h * 0.3)
    // Frontão em degraus curvos, como nas igrejas do século 18.
    const line = foot - h * (u < 0.3 ? 0.8 + 0.06 * Math.sqrt(1 - (u / 0.3) ** 2) : u < 0.65 ? 0.72 - (u - 0.3) * 0.12 : 0.6)
    if (py < line) return null
    if (py < line + 0.9) return [2.8, px < x ? -1 : 1, 1.1]
    if (py > foot - h * 0.6 && py < foot - h * 0.6 + 0.5) return [2.8, 0, 0]
    const sill = py > foot - h * 0.5 && py < foot - h * 0.36
    const door = (u < 0.22 && py > foot - h * 0.26) || (sill && (u < 0.16 || (u > 0.45 && u < 0.75)))
    return [door ? 0.1 : tone, px < x ? -0.6 : 0.6, 0.9, door ? 0.02 : flood(px, py, 0.55 + (foot - py) / h)]
  })
}
/** Coqueiro: tronco com barriga de vento e folhas que caem. */
export function palm(pen: Pen, x: number, foot: number, h: number, lean = 1) {
  const tx = x + lean
  pen.line([x, foot, x + lean * 0.35, foot - h * 0.5, tx, foot - h], M.CITY, 0.35)
  for (const [dx, dy] of [[-3, 1.6], [-2.6, -0.4], [-1.2, -1.5], [1.2, -1.5], [2.6, -0.4], [3, 1.6]] as const)
    pen.line([tx, foot - h, tx + dx * 0.55, foot - h + dy * 0.5 - 0.5, tx + dx, foot - h + dy], M.CITY, 0.3)
}
/** Araucária: tronco reto e a copa em taça, galhos curvos com um tufo na ponta. */
export function araucaria(pen: Pen, x: number, foot: number, h: number) {
  const top = foot - h
  const thick = h > 22 ? 0.75 : 0.5
  shape(pen, x - thick, x + thick, top + 1, foot, M.CITY, (px) => [0.3, px < x ? -1 : 1, 0.62])
  const tuft = (cx: number, cy: number, rx: number, ry: number) =>
    shape(pen, cx - rx, cx + rx, cy - ry, cy + ry * 0.6, M.CITY, (px, py) => {
      const u = (px - cx) / rx
      const leaf = hash(Math.round(px * 2), Math.round(py * 2))
      if (Math.abs(u) > 1 || py < cy - ry * Math.sqrt(1 - u * u) || py > cy + ry * 0.6 * (1 - u * u) + leaf * 0.5) return null
      return [0.2 + leaf * 0.5, u * 0.9 + (leaf - 0.5) * 0.7, py < cy - ry * 0.3 ? 1.05 : 0.5]
    })
  // Galhos de baixo mais compridos, todos subindo para a mesma altura: a copa em taça.
  for (let k = 5; k >= 0; k--) {
    const r = h * (0.1 + k * 0.042)
    const from = top + h * (0.05 + k * 0.05)
    const tip = top + h * (0.015 + k * 0.028)
    for (const s of [-1, 1]) {
      pen.line([x, from + r * 0.3, x + s * r * 0.6, from + r * 0.22, x + s * r, tip], M.CITY, 0.25)
      tuft(x + s * r, tip, h * 0.085, h * 0.05)
    }
  }
  tuft(x, top + h * 0.02, h * 0.1, h * 0.05)
}
/** Copas arredondadas em fila, para parques e praças. */
export function trees(pen: Pen, from: number, to: number, h: number, seed: number) {
  if (from <= 0) from = Math.min(from, pen.left)
  if (to >= 138) to = Math.max(to, pen.right)
  const [cut0, cut1] = [from > 0, to < 138]
  shape(pen, from, to, SHORE - h * 1.6, SHORE, M.CITY, (x, y) => {
    const n = Math.floor(x / 4)
    let best = 9
    let side = 0
    for (let k = n - 1; k <= n + 1; k++) {
      const r = h * (0.55 + hash(k, seed) * 0.5)
      const cx = (k + 0.3 + hash(k, seed + 1) * 0.4) * 4
      // Onde a fila acaba no meio da cena, nenhuma copa é cortada.
      if ((cut0 && cx - r < from) || (cut1 && cx + r > to)) continue
      const d = Math.hypot((x - cx) / (r * 0.95), (y - (SHORE - r * 0.75)) / r)
      if (d < best) {
        best = d
        side = (x - cx) / r
      }
    }
    if (best > 1 && y < SHORE - 1.5) return null
    const leaf = hash(Math.round(x * 2), Math.round(y * 2) + seed)
    return [0.3 + leaf * 0.45, side + (leaf - 0.5) * 0.9, 0.95 - (y - (SHORE - h * 1.2)) * 0.09]
  })
}


/* Peças das capitais, dos estados e dos países -------------------------------------------------*/

/** Um trecho que encosta na borda do cartão segue até a borda do quadro. */
export const reach = (pen: Pen, from: number, to: number): [number, number] => [
  from <= 0 ? Math.min(from, pen.left) : from,
  to >= 138 ? Math.max(to, pen.right) : to,
]
interface Look {
  /** Para onde a face vira. Sem isto, a metade esquerda olha para um lado e a direita para o outro. */
  n?: number
  open?: number
  lamp?: number
  m?: number
}
/** Um polígono cheio. */
export function poly(pen: Pen, p: number[], tone: number, { n, open = 1, lamp, m = M.CITY }: Look = {}) {
  const xs = p.filter((_, i) => i % 2 === 0)
  const ys = p.filter((_, i) => i % 2 === 1)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  shape(pen, x0, x1, Math.min(...ys), Math.max(...ys), m, (x, y) => {
    let inside = false
    for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) {
      const [xi, yi, xj, yj] = [xs[i] as number, ys[i] as number, xs[j] as number, ys[j] as number]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside ? [tone, n ?? (x < (x0 + x1) / 2 ? -0.9 : 0.9), open, lamp] : null
  })
}
/** Torre com telhado em ponta. */
export function spire(pen: Pen, x: number, w: number, top: number, cap: number, foot = SHORE, tone = 1.1, windows = 0.4) {
  pen.block({ x: x - w / 2, w, top, foot, tone, windows, seed: Math.round(x) })
  poly(pen, [x - w / 2 - 0.5, top, x, top - cap, x + w / 2 + 0.5, top], 0.5)
}
/** Um corpo redondo que afina, de `a` no alto a `b` no pé (meias larguras). */
export function shaft(pen: Pen, x: number, top: number, foot: number, a: number, b: number, tone = 1.6, lit = 0.6) {
  shape(pen, x - Math.max(a, b), x + Math.max(a, b), top, foot, M.CITY, (px, py) => {
    const t = (py - top) / (foot - top)
    const u = (px - x) / (a + (b - a) * t)
    return Math.abs(u) > 1 ? null : [tone + u * 0.25, u * 1.25, 1, flood(px, py, lit + (1 - t))]
  })
}
/** Farol listrado, com a lanterna acesa. */
export function lighthouse(pen: Pen, x: number, foot: number, h: number, half = 1.8, bands = 4) {
  shape(pen, x - half, x + half, foot - h, foot, M.CITY, (px, py) => {
    const t = (py - foot + h) / h
    const u = (px - x) / (half * (0.6 + 0.4 * t))
    if (Math.abs(u) > 1) return null
    return [Math.floor(t * bands) % 2 ? 0.5 : 2.4, u * 1.2, 1]
  })
  pen.block({ x: x - half - 0.3, w: half * 2 + 0.6, top: foot - h - 0.6, foot: foot - h, tone: 0.5, windows: 0 })
  shape(pen, x - 0.9, x + 0.9, foot - h - 2.6, foot - h - 0.6, M.CITY, () => [2.8, 0, 0, 0.001])
  pen.dome(x, foot - h - 2.6, 1.2, 1, M.CITY, 0.6)
}
/** Ponte: tabuleiro reto com pilares até a água. */
export function deck(pen: Pen, from: number, to: number, y: number, gap = 9, thick = 1.5, tone = 1.2) {
  const [a, b] = reach(pen, from, to)
  for (let x = from + gap / 2; x < b; x += gap) pen.block({ x, w: 1.2, top: y + thick, tone: tone - 0.3, windows: 0 })
  for (let x = from - gap / 2; x > a; x -= gap) pen.block({ x, w: 1.2, top: y + thick, tone: tone - 0.3, windows: 0 })
  pen.block({ x: a, w: b - a, top: y, foot: y + thick, tone, flat: true, windows: 0 })
  for (let x = Math.ceil(a); x < b; x += 3) pen.cell(x * 2, Math.round(y * 2) - 1, M.CITY, 2, 0, 0, 0.03)
}
/** Ponte estaiada: em cada torre, cabos em leque para os dois lados. */
export function stayed(pen: Pen, towers: number[], top: number, y: number, span: number, form: "A" | "H" | "I" = "H", n = 7) {
  for (const x of towers) {
    for (let k = 1; k <= n; k++)
      for (const s of [-1, 1])
        pen.line([x, top + 1 + (n - k) * 0.9, x + (s * span * k) / n, y], M.CITY, 2.8, 1, k % 2 ? 0.08 : 9)
    if (form === "I") pen.line([x, top, x, SHORE], M.CITY, 1.2, 3)
    else {
      const w = form === "A" ? 0.3 : 1.8
      pen.line([x - w, top, x - 2.6, y, x - 2.2, SHORE], M.CITY, 1.2, 2)
      pen.line([x + w, top, x + 2.6, y, x + 2.2, SHORE], M.CITY, 1.2, 2)
      if (form === "H") pen.line([x - 2, top + 3, x + 2, top + 3], M.CITY, 1.2, 1)
    }
    pen.cell(Math.round(x * 2), Math.round(top * 2) - 1, M.CITY, 1, 0, 0, 0.001)
  }
}
/** Ponte pênsil: o cabo desce de uma torre e sobe na outra. */
export function suspension(pen: Pen, a: number, b: number, top: number, y: number, side: number, truss = false) {
  const cable = (x: number) =>
    x < a ? y - ((y - top) * (x - a + side)) / side : x > b ? y - ((y - top) * (b + side - x)) / side
      : y - 1.5 - (y - 1.5 - top) * ((x - (a + b) / 2) / ((b - a) / 2)) ** 2
  for (let x = a - side; x <= b + side; x += 0.5) {
    const c = cable(x)
    pen.cell(Math.round(x * 2), Math.round(c * 2), M.CITY, 1.6, x % 1 ? 1 : -1, 1, x % 2 ? 9 : 0.05)
    if (x % 2 === 0) pen.line([x, c, x, y], M.CITY, 1.6)
  }
  if (truss)
    for (let x = a; x < b; x += 3) pen.line([x, y - 1.5, x + 1.5, y - 4, x + 3, y - 1.5], M.CITY, 1)
  for (const x of [a, b]) {
    pen.line([x - 1.2, top, x - 1.8, SHORE], M.CITY, 0.9, 2)
    pen.line([x + 1.2, top, x + 1.8, SHORE], M.CITY, 0.9, 2)
    for (let q = top + 2; q < SHORE; q += 6) pen.line([x - 1.4, q, x + 1.4, q], M.CITY, 0.9)
  }
}
/** Colunata: base, colunas e, com `peak`, um frontão. */
export function temple(pen: Pen, x: number, w: number, top: number, foot: number, peak = 0, step = 3) {
  shape(pen, x, x + w, top, foot, M.CITY, (px, py) => {
    if (py < top + 1.3 || py > foot - 1) return [2.7, px < x + w / 2 ? -0.7 : 0.7, 1.1]
    const c = (px - x) % step
    return c < step * 0.45 ? [2.2, c < step * 0.2 ? -1 : 1, 1, flood(px, py, 0.4 + (foot - py) / (foot - top))] : [0.3, 0, 0, 9]
  })
  if (peak) poly(pen, [x - 0.8, top, x + w / 2, top - peak, x + w + 0.8, top], 2)
}
/** Pirâmide de degraus ou lisa. */
export function pyramid(pen: Pen, x: number, half: number, top: number, foot: number, steps = 0, flat = 0) {
  shape(pen, x - half, x + half, top, foot, M.CITY, (px, py) => {
    let t = (py - top) / (foot - top)
    const k = steps ? (t * steps) % 1 : 0
    if (steps) t = Math.ceil(t * steps) / steps
    const u = (px - x) / (flat + (half - flat) * t)
    if (Math.abs(u) > 1) return null
    if (steps && Math.abs(px - x) < half * 0.12) return [Math.floor(py * 2) % 2 ? 2.6 : 1.2, 0, 0.6, 0.06]
    return [(px < x ? 1.1 : 1.5) + (steps && k < 0.25 ? 0.8 : (hash(Math.round(px * 2), Math.round(py * 2)) - 0.5) * 0.4), px < x ? -1 : 1, 0.95]
  })
}
/** Mesquita: cúpula sobre um corpo com arcos, e minaretes. */
export function mosque(pen: Pen, x: number, foot: number, size: number, minarets = 2, tone = 1.7) {
  const s = size
  for (let k = 0; k < minarets; k++) {
    const mx = x + (k % 2 ? 1 : -1) * s * (0.82 + Math.floor(k / 2) * 0.3)
    spire(pen, mx, s * 0.11, foot - s * 1.35, s * 0.22, foot, tone, 0)
    pen.block({ x: mx - s * 0.09, w: s * 0.18, top: foot - s * 0.95, foot: foot - s * 0.88, tone: 2.6, windows: 0 })
    pen.cell(Math.round(mx * 2), Math.round((foot - s * 1.1) * 2), M.CITY, 2, 0, 0, 0.01)
  }
  pen.block({ x: x - s * 0.62, w: s * 1.24, top: foot - s * 0.45, foot, tone, windows: 0 })
  for (const d of [-0.45, 0.45]) pen.dome(x + d * s, foot - s * 0.45, s * 0.16, s * 0.17, M.CITY, tone)
  pen.dome(x, foot - s * 0.45, s * 0.36, s * 0.45, M.CITY, tone)
  pen.line([x, foot - s * 1.02, x, foot - s * 0.88], M.CITY, 0.6)
  shape(pen, x - s * 0.55, x + s * 0.55, foot - s * 0.32, foot, M.CITY, (px, py) => {
    const c = Math.abs((((px - x) / s + 0.55) % 0.22) - 0.11) / 0.075
    return c < 1 && py > foot - s * 0.3 + c * c * s * 0.08 ? [0.2, 0, 0, 0.05] : null
  })
}
/** Cúpula em bulbo sobre um tambor. */
export function onion(pen: Pen, x: number, foot: number, half: number, body: number, tone = 1.4) {
  pen.block({ x: x - half * 0.75, w: half * 1.5, top: foot - body, foot, tone: 1.9, windows: 0.7, seed: Math.round(x) })
  const h = half * 2.5
  shape(pen, x - half, x + half, foot - body - h, foot - body, M.CITY, (px, py) => {
    const t = (foot - body - py) / h
    const r = t < 0.35 ? 0.72 + 0.28 * Math.sin((t / 0.35) * 1.57) : Math.max(0.05, (1 - (t - 0.35) / 0.65) ** 1.5)
    const u = (px - x) / (half * r)
    return Math.abs(u) > 1 ? null : [Math.floor((px - x + py) * 1.1) % 2 ? tone : tone + 0.9, u * 1.2, 1.05]
  })
  pen.line([x, foot - body - h - half * 0.7, x, foot - body - h], M.CITY, 2.2)
}
/** Pagode: andares com beirais largos. */
export function pagoda(pen: Pen, x: number, foot: number, tiers: number, w: number, step = 5) {
  for (let k = 0; k < tiers; k++) {
    const half = (w / 2) * (1 - k * 0.11)
    const y = foot - k * step
    pen.block({ x: x - half * 0.62, w: half * 1.24, top: y - step, foot: y, tone: 1.3, windows: 0.9, seed: k + 3 })
    shape(pen, x - half - 0.6, x + half + 0.6, y - step - 1, y - step + 1.2, M.CITY, (px, py) => {
      const u = Math.abs(px - x) / (half + 0.6)
      const line = y - step + 0.8 - (1 - u) ** 1.6 * 2 - (u > 0.88 ? 0.7 : 0)
      return py > line && py < line + 1.3 ? [0.4, px < x ? -1 : 1, 1.1] : null
    })
  }
  const top = foot - tiers * step
  pen.line([x, top - step * 1.1, x, top], M.CITY, 0.6, 1, 0.05)
}
/** Moinho de vento com quatro pás. */
export function windmill(pen: Pen, x: number, foot: number, h: number) {
  shaft(pen, x, foot - h, foot, h * 0.13, h * 0.24, 1.3, 0.3)
  pen.dome(x, foot - h, h * 0.15, h * 0.13, M.CITY, 0.5)
  const [cx, cy, r] = [x, foot - h * 0.98, h * 0.55]
  for (const a of [0.5, 2.07, 3.64, 5.21]) {
    const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r]
    pen.line([cx, cy, cx + dx, cy + dy], M.CITY, 0.3)
    for (let q = 0.3; q <= 1; q += 0.1) pen.line([cx + dx * q, cy + dy * q, cx + dx * q - dy * 0.17, cy + dy * q + dx * 0.17], M.CITY, 2)
  }
}
/** Aerogerador. */
export function turbine(pen: Pen, x: number, foot: number, h: number, a = 0.4) {
  pen.line([x, foot, x, foot - h], M.CITY, 0.5, 2)
  for (const k of [0, 2.094, 4.189]) pen.line([x, foot - h, x + Math.cos(a + k) * h * 0.42, foot - h + Math.sin(a + k) * h * 0.42], M.CITY, 0.5)
  pen.cell(Math.round(x * 2), Math.round((foot - h) * 2), M.CITY, 1, 0, 0, 0.001)
}
/** Uma copa solta: folhas miúdas dentro de uma elipse. */
export function crown(pen: Pen, x: number, y: number, rx: number, ry: number, tone = 0.3, seed = 7) {
  shape(pen, x - rx, x + rx, y - ry, y + ry, M.CITY, (px, py) => {
    const [u, v] = [(px - x) / rx, (py - y) / ry]
    const leaf = hash(Math.round(px * 2) + seed, Math.round(py * 2))
    if (u * u + v * v > 0.72 + leaf * 0.35) return null
    return [tone + leaf * 0.5, u * 0.9 + (leaf - 0.5) * 0.9, 0.95 - v * 0.4]
  })
}
/** Árvore grande: tronco e copa larga. `flat` achata, como a acácia. */
export function tree(pen: Pen, x: number, foot: number, h: number, r: number, flat = 0.6, tone = 0.3) {
  pen.line([x, foot, x, foot - h * 0.7], M.CITY, 0.35, h > 16 ? 3 : 2)
  for (const s of [-1, 1]) pen.line([x, foot - h * 0.5, x + s * r * 0.55, foot - h * 0.8], M.CITY, 0.35)
  crown(pen, x, foot - h + r * flat * 0.6, r, r * flat, tone, Math.round(x * 3))
}
/** Mata fechada, com algumas copas acima das outras. */
export function forest(pen: Pen, from: number, to: number, h: number, seed: number) {
  trees(pen, from, to, h, seed)
  const [a, b] = reach(pen, from, to)
  for (let k = Math.ceil(a / 11); k * 11 < b - 3; k++) {
    if (hash(k, seed + 8) < 0.35) continue
    const x = k * 11 + hash(k, seed + 9) * 6
    if (x > a + 3) tree(pen, x, SHORE - 1, h * (1.7 + hash(k, seed) * 0.8), h * 0.75, 0.55)
  }
}
/** Pinheiros em fila: triângulos em camadas. */
export function pines(pen: Pen, from: number, to: number, h: number, seed: number, gap = 4) {
  const [a, b] = reach(pen, from, to)
  for (let k = Math.ceil(a / gap); k * gap < b; k++) {
    const t = h * (0.6 + hash(k, seed) * 0.6)
    const x = k * gap + hash(k, seed + 1) * gap * 0.6
    shape(pen, x - t * 0.24, x + t * 0.24, SHORE - t, SHORE - 0.5, M.CITY, (px, py) => {
      const q = (py - SHORE + t) / t
      const half = t * 0.23 * (q * 0.75 + ((q * 5) % 1) * 0.25)
      return Math.abs(px - x) > half + 0.2 ? null : [0.2 + hash(Math.round(px * 2), Math.round(py * 2)) * 0.4, px < x ? -0.9 : 0.9, 0.9 - ((q * 5) % 1) * 0.35]
    })
  }
}
/** Cipreste: uma chama escura. */
export const cypress = (pen: Pen, x: number, foot: number, h: number) => {
  crown(pen, x, foot - h * 0.55, h * 0.13, h * 0.55, 0.2)
  pen.line([x, foot - h * 0.2, x, foot], M.CITY, 0.3)
}
/** Mandacaru: um tronco e braços que sobem. */
export function cactus(pen: Pen, x: number, foot: number, h: number) {
  pen.line([x, foot, x, foot - h], M.CITY, 0.5, 2)
  for (const [s, a, r, up] of [[-1, 0.35, 0.28, 0.75], [1, 0.45, 0.3, 0.88], [-1, 0.6, 0.18, 0.95]] as const)
    pen.line([x, foot - h * a, x + s * h * r, foot - h * (a + 0.05), x + s * h * r, foot - h * up], M.CITY, 0.5, 2)
}
/** Buriti ou carnaúba: tronco fino e a copa redonda de leques. */
export function buriti(pen: Pen, x: number, foot: number, h: number) {
  pen.line([x, foot, x, foot - h], M.CITY, 0.4)
  const r = 1.6 + h * 0.12
  for (let k = 0; k < 11; k++) {
    const a = -Math.PI * 1.15 + (k / 10) * Math.PI * 1.3
    pen.line([x, foot - h, x + Math.cos(a) * r, foot - h + Math.sin(a) * r], M.CITY, k % 2 ? 0.3 : 0.9)
  }
}
/** Vela sobre um casco. As jangadas têm uma vela triangular só. */
export function sail(pen: Pen, x: number, foot: number, h: number, dir = 1) {
  poly(pen, [x, foot - h, x + dir * h * 0.55, foot - h * 0.22, x, foot - h * 0.15], 2.7, { n: dir })
  pen.line([x, foot - h, x, foot - 0.5], M.CITY, 0.3)
  poly(pen, [x - h * 0.45, foot - 1.2, x + h * 0.5, foot - 1.2, x + h * 0.38, foot, x - h * 0.35, foot], 0.4)
}
/** Barco regional: dois conveses abertos. */
export function riverboat(pen: Pen, x: number, w: number, foot = SHORE) {
  poly(pen, [x - 1, foot - 1.8, x + w + 2, foot - 1.8, x + w, foot, x, foot], 2.2)
  for (const k of [0, 1]) {
    const y = foot - 1.8 - k * 2.8
    shape(pen, x + k * 1.5, x + w - k * 2, y - 2.8, y, M.CITY, (px, py) =>
      py < y - 2 ? [2.7, 0, 0.4] : Math.floor(px * 2) % 5 === 0 ? [2.2, 0, 0] : [0.3, 0, 0, 0.05])
  }
}
/** Casas de madeira sobre estacas. */
export function stilts(pen: Pen, from: number, to: number, seed: number) {
  for (let x = from, n = 0; x < to; n++) {
    const w = 4.5 + hash(n, seed) * 3
    house(pen, x, w, 64.5 - hash(n, seed + 1) * 1.5, 68.5, n % 2 ? 1.7 : 0.9, 1.8)
    for (let q = x + 0.5; q < x + w; q += 1.5) pen.line([q, 68.5, q, 71], M.CITY, 0.3)
    x += w + 0.8 + hash(n, seed + 2) * 1.5
  }
}
/** Casa simples de duas águas, com porta e janelas acesas. */
export function house(pen: Pen, x: number, w: number, top: number, foot: number, tone = 1.6, roof = 2.4, ribs = false) {
  shape(pen, x, x + w, top, foot, M.CITY, (px, py) => {
    const u = (px - x) / w
    const [c, r] = [Math.floor((px - x) * 2) % 5, Math.floor((py - top) * 2) % 6]
    const glass = (c === 2 || c === 3) && (r === 2 || r === 3)
    // Com `ribs`, o madeirame aparente do enxaimel.
    const beam = ribs && (c === 0 || r === 0)
    return [glass ? 0.2 : beam ? 0.6 : tone, u < 0.5 ? -0.8 : 0.8, glass || beam ? 0.2 : 0.95, glass ? 0.05 + hash(Math.round(x), r + c) * 0.5 : 9]
  })
  poly(pen, [x - 0.8, top, x + w * 0.5, top - roof, x + w + 0.8, top], 0.6, { open: 1.1 })
}
/** Uma fila de casas simples. */
export function village(pen: Pen, from: number, to: number, seed: number, o: { h?: number; w?: number; roof?: number; ribs?: boolean; foot?: number } = {}) {
  const { h = 4, w = 5, roof = 2.4, ribs, foot = 70 } = o
  const [a, b] = reach(pen, from, to)
  for (let x = a, n = 0; x < b; n++) {
    const wide = w * (0.8 + hash(n, seed) * 0.5)
    house(pen, x, wide, foot - h * (0.8 + hash(n, seed + 1) * 0.6), foot, n % 3 ? 1.8 : 1, roof, ribs)
    x += wide + 0.6 + (hash(n, seed + 2) > 0.7 ? 3 : 0)
  }
}
/** Casarões de várias alturas em fila, como nos centros antigos. */
export function oldtown(pen: Pen, from: number, to: number, seed: number, top = 58, w = 5) {
  const [a, b] = reach(pen, from, to)
  for (let n = 0, x = a; x < b; n++) {
    const wide = w + Math.round(hash(n, seed) * 2)
    townhouse(pen, x, wide, top - 2 + hash(n, seed + 1) * 4, 70, n + seed, n % 2 ? 0.8 : 1.5 + hash(n, seed + 2) * 0.6)
    x += wide
  }
}
/** Oca ou maloca: um telhado de palha até quase o chão. */
export function hut(pen: Pen, x: number, foot: number, w: number, h: number) {
  shape(pen, x - w / 2, x + w / 2, foot - h, foot, M.CITY, (px, py) => {
    const t = (py - foot + h) / h
    const u = (px - x) / ((w / 2) * Math.sqrt(Math.min(1, t * 1.15)))
    if (Math.abs(u) > 1) return null
    const door = Math.abs(px - x) < w * 0.09 && t > 0.62
    return [door ? 0.1 : 0.8 + hash(Math.round(px * 2), Math.round(py)) * 0.6, u, 1 - t * 0.3, door ? 0.02 : 9]
  })
}
/** Cachoeira: fios claros que caem e somem na névoa. */
export function falls(pen: Pen, from: number, to: number, top: (x: number) => number, foot: number) {
  shape(pen, from, to, Math.min(top(from), top((from + to) / 2), top(to)) - 1, foot, M.CITY, (x, y) => {
    const t = top(x)
    if (y < t) return null
    const thread = hash(Math.round(x * 2), 5)
    const mist = y > foot - 3 && hash(Math.round(x * 2), Math.round(y * 2)) > 0.35
    return mist || thread > 0.3 || Math.floor(y + thread * 9) % 5 ? [2.5 + thread * 0.7, thread > 0.5 ? 0.6 : -0.6, 0.55] : [1.6, 0, 0]
  })
}
/** Pedra arredondada, sozinha ou empilhada. */
export const boulder = (pen: Pen, x: number, foot: number, rx: number, ry: number, tone = 0.9) =>
  shape(pen, x - rx, x + rx, foot - ry, foot, M.CITY, (px, py) => {
    const u = (px - x) / rx
    const v = (foot - py) / ry
    if (Math.abs(u) ** 2.4 + v ** 2.4 > 1) return null
    return [tone + (hash(Math.round(px * 2), Math.round(py * 2)) - 0.5) * 0.5 + v * 0.3, u * 1.3, 0.6 + v * 0.5]
  })
/** Muralha com ameias. */
export const wall = (pen: Pen, x: number, w: number, top: number, foot = SHORE, tone = 1.2) =>
  shape(pen, x, x + w, top - 1, foot, M.CITY, (px, py) =>
    py < top && Math.floor(px) % 2 ? null
      : [tone + (hash(Math.round(px), Math.round(py * 1.5)) - 0.5) * 0.5, px < x + w / 2 ? -0.7 : 0.7, 0.95 - (py - top) * 0.03, flood(px, py, 0.7 + (foot - py) / 14)])
/** Figura de pé, com um braço erguido se `arm`. */
export function statue(pen: Pen, x: number, foot: number, h: number, arm = false) {
  poly(pen, [x - h * 0.08, foot - h * 0.8, x + h * 0.08, foot - h * 0.8, x + h * 0.15, foot, x - h * 0.15, foot], 1.8, { lamp: arm ? 0.05 : 9 })
  pen.dome(x, foot - h * 0.78, h * 0.06, h * 0.14, M.CITY, 1.9)
  if (arm) {
    pen.line([x + h * 0.06, foot - h * 0.72, x + h * 0.17, foot - h * 1.08], M.CITY, 1.9, 1)
    pen.cell(Math.round((x + h * 0.17) * 2), Math.round((foot - h * 1.12) * 2), M.CITY, 3, 0, 0, 0.001)
  }
}
/** Relevos prontos: linhas para `land`. */
export const hills = (y: number, wave = 3, seed = 0) => {
  const out: number[] = []
  for (let x = -10; x <= 150; x += 16) out.push(x, y - wave + hash(x, seed + 31) * wave * 2)
  return out
}
/** Areia: um plano liso e claro. */
export const sand = (line: number[], seed = 53) => land(M.NEAR, line, { shade: 1.5, relief: 2.6, grain: 0, rough: 0.1, fold: 15, most: 2, seed })
/** Um corpo baixo com janelas em arco, para as alas dos palácios. */
export const wing = (pen: Pen, x: number, w: number, top: number, foot: number, tone = 1.8) =>
  shape(pen, x, x + w, top, foot, M.CITY, (px, py) => {
    if (py < top + 1) return [2.7, px < x + w / 2 ? -0.7 : 0.7, 1.1]
    const u = (((px - x) % 3) - 1.5) / 0.9
    const glass = Math.abs(u) < 1 && py > top + 2.5 + u * u && py < foot - 1
    return glass ? [0.3, 0, 0, 0.1 + hash(Math.floor((px - x) / 3), 5) * 0.4] : [tone, px < x + w / 2 ? -0.7 : 0.7, 0.9]
  })
