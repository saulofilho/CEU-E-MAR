// O que há nas praias além de mar, areia e mata: gente, barcos, casas, carro e cidade.
// Tudo é desenhado com formas simples num pincel que escreve índices de cor.

/* As cores destes objetos, depois das 32 da praia -----------------------------------------------*/

export const C = {
  WINDOW: 32, LAMP: 33, TAIL: 34, RED: 35, PINK: 36, BLUE: 37, WOOD: 38, PLANK: 39, SKIN: 40, CLOTH: 41, ROAD: 42, LANE: 43, WALL: 44, FACE: 45, HAIR: 46, AQUA: 47,
} as const
/** De dia e, para o que tem luz própria, de noite. */
export const OBJECT_COLORS: { day: [number, number, number]; night?: [number, number, number] }[] = [
  { day: [150, 190, 215], night: [255, 208, 104] },
  { day: [240, 220, 170], night: [255, 228, 140] },
  { day: [196, 44, 48], night: [255, 66, 52] },
  { day: [214, 58, 60] },
  { day: [246, 100, 152] },
  { day: [40, 108, 220] },
  { day: [78, 44, 42] },
  { day: [178, 114, 76] },
  { day: [182, 108, 76] },
  { day: [252, 246, 236] },
  { day: [96, 102, 126] },
  { day: [226, 214, 176] },
  { day: [92, 116, 158] },
  { day: [226, 196, 172] },
  { day: [48, 30, 38] },
  { day: [126, 208, 232] },
]

export const EMPTY = 255
export type Brush = ReturnType<typeof brush>
export function brush(out: Uint8Array, W: number, H: number) {
  const dot = (x: number, y: number, c: number) => {
    const [px, py] = [Math.round(x), Math.round(y)]
    if (px >= 0 && px < W && py >= 0 && py < H) out[py * W + px] = c
  }
  const rect = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = Math.round(y); j < Math.max(Math.round(y) + 1, Math.round(y + h)); j++)
      for (let i = Math.round(x); i < Math.max(Math.round(x) + 1, Math.round(x + w)); i++) dot(i, j, c)
  }
  const disc = (cx: number, cy: number, rx: number, ry: number, c: number | ((dx: number, dy: number) => number)) => {
    for (let y = Math.floor(-ry); y <= ry; y++)
      for (let x = Math.floor(-rx); x <= rx; x++)
        if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) dot(cx + x, cy + y, typeof c === "number" ? c : c(x / rx, y / ry))
  }
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, c: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5))
    for (let k = 0; k <= n; k++) rect(x0 + ((x1 - x0) * k) / n - w / 2, y0 + ((y1 - y0) * k) / n - w / 2, w, w, c)
  }
  const poly = (p: [number, number][], c: number | ((x: number, y: number) => number)) => {
    const ys = p.map((q) => q[1])
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++) {
      const cuts: number[] = []
      p.forEach(([x0, y0], i) => {
        const [x1, y1] = p[(i + 1) % p.length] as [number, number]
        if (y0 <= y !== y1 <= y) cuts.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0))
      })
      cuts.sort((a, b) => a - b)
      for (let k = 0; k + 1 < cuts.length; k += 2)
        for (let x = Math.max(0, Math.round(cuts[k] as number)); x <= Math.min(W - 1, cuts[k + 1] as number); x++) dot(x, y, typeof c === "number" ? c : c(x, y))
    }
  }
  return { dot, rect, disc, line, poly }
}

/** Uma pessoa em pé, com `k` células por ponto. `deep` corta as pernas de quem está na água. */
export function person(b: Brush, x: number, foot: number, k: number, suit: number, step = 0, deep = false) {
  const top = foot - (deep ? 8 : 12) * k
  b.disc(x, top, 1.5 * k, 1.6 * k, C.SKIN)
  b.rect(x - 1.6 * k, top - 1.8 * k, 3.2 * k, 1.8 * k, C.HAIR)
  b.rect(x - 1.8 * k, top + 1.8 * k, 3.6 * k, 4 * k, C.SKIN)
  b.line(x - 2.3 * k, top + 2.2 * k, x - (2.8 + step) * k, top + 5.8 * k, k, C.SKIN)
  b.line(x + 2.3 * k, top + 2.2 * k, x + (2.8 + step) * k, top + 5.4 * k, k, C.SKIN)
  b.rect(x - 1.8 * k, top + 5.2 * k, 3.6 * k, 2.2 * k, suit)
  if (deep) return
  b.line(x - k, top + 7.4 * k, x - (1 + step) * k, foot, 1.3 * k, C.SKIN)
  b.line(x + k, top + 7.4 * k, x + (1 + step) * k, foot, 1.3 * k, C.SKIN)
}

/** Guarda-sol visto do alto: oito gomos e a sombra na areia. */
export function parasol(b: Brush, x: number, y: number, R: number, shade: number) {
  b.disc(x + R * 0.75, y + R * 0.55, R, R * 0.8, shade)
  b.disc(x, y, R, R * 0.9, (dx, dy) => {
    const slice = Math.floor(((Math.atan2(dy, dx) + Math.PI + 0.2) / (Math.PI * 2)) * 8) & 1
    const dark = dx * 0.6 + dy > 0.35
    return slice ? (dark ? C.AQUA : C.CLOTH) : C.BLUE
  })
  b.rect(x - 0.5, y - 0.5, 2, 2, C.CLOTH)
}

export function towel(b: Brush, x: number, y: number, k: number, one: number, two: number) {
  const at = (u: number, v: number): [number, number] => [x + (u * 7 - v * 4) * k, y + (u * 4 + v * 5) * k]
  b.poly([at(-1, -0.6), at(1, -0.6), at(1, 0.6), at(-1, 0.6)], (px, py) => (Math.floor((px - x + (py - y) * 0.8) / (2 * k)) & 1 ? one : two))
}

/** Canoa de madeira, com mastro ou sem, e o reflexo quebrado na água. */
export function canoe(b: Brush, x: number, y: number, k: number, mast: boolean, t: number, dark: number) {
  for (let j = 1; j < 5 * k; j += 2) {
    const w = (11 - j / k) * k * (0.7 + 0.3 * Math.sin(j * 2.1 + t * 2))
    b.rect(x - w + Math.sin(j + t * 1.5) * k, y + j + 1, w * 1.8, 1, dark)
  }
  b.poly([[x - 13 * k, y - 4.5 * k], [x + 14 * k, y - 6 * k], [x + 10 * k, y + 0.6 * k], [x - 9.5 * k, y + 0.6 * k]], C.WOOD)
  b.line(x - 12.4 * k, y - 3.8 * k, x + 12.6 * k, y - 4 * k, Math.max(1, 0.9 * k), C.RED)
  b.line(x - 11 * k, y - 2.4 * k, x + 11 * k, y - 2.4 * k, Math.max(1, 0.6 * k), C.PLANK)
  for (const q of [-6, 0, 6]) b.rect(x + q * k, y - 5 * k, 1.2 * k, 1.2 * k, C.PLANK)
  if (!mast) return
  b.line(x - 1 * k, y - 4 * k, x - 1 * k, y - 20 * k, Math.max(1, 0.8 * k), C.WOOD)
  b.line(x - 1 * k, y - 8 * k, x + 9 * k, y - 15 * k, Math.max(1, 0.7 * k), C.WOOD)
  b.line(x - 1 * k, y - 19 * k, x - 11 * k, y - 5 * k, 1, C.HAIR)
}

/** Bangalô de madeira sobre estacas, com varanda. `x` é o canto esquerdo. */
export function bungalow(b: Brush, x: number, y: number, k: number) {
  for (const q of [1, 13, 26, 40]) b.rect(x + q * k, y, 1.6 * k, 12 * k, C.WOOD)
  b.rect(x + 8 * k, y - 17 * k, 46 * k, 17 * k, C.PLANK)
  for (let j = 3; j < 17; j += 3) b.rect(x + 8 * k, y - j * k, 46 * k, 1, C.WOOD)
  for (const q of [13, 26, 39]) {
    b.rect(x + (q - 1) * k, y - 14 * k, 9 * k, 9 * k, C.WOOD)
    b.rect(x + q * k, y - 13 * k, 7 * k, 7 * k, C.WINDOW)
    b.rect(x + (q + 3) * k, y - 13 * k, k * 0.8, 7 * k, C.WOOD)
  }
  // O telhado de palha, com fileiras.
  b.poly([[x - 4 * k, y - 15 * k], [x + 16 * k, y - 31 * k], [x + 56 * k, y - 31 * k], [x + 60 * k, y - 15 * k]], (px, py) =>
    (Math.floor(py - y) % Math.max(2, Math.round(4 * k)) === 0 ? C.WOOD : (px + py * 3) % 7 < 2 ? C.WOOD : C.PLANK))
  b.rect(x - 4 * k, y - 15.5 * k, 62 * k, 1.6 * k, C.WOOD)
  b.rect(x - 1 * k, y - 0.5 * k, 56 * k, 2 * k, C.PLANK)
  b.rect(x - 1 * k, y - 7 * k, 56 * k, 1.2 * k, C.WOOD)
  for (let q = -1; q < 55; q += 4) b.rect(x + q * k, y - 7 * k, k * 0.9, 7 * k, C.WOOD)
  for (const q of [-1, 20]) b.rect(x + q * k, y - 15 * k, 1.4 * k, 15 * k, C.WOOD)
}

export function flower(b: Brush, x: number, y: number, k: number) {
  for (let n = 0; n < 5; n++) {
    const a = (n / 5) * Math.PI * 2 - 1.57
    b.disc(x + Math.cos(a) * 1.9 * k, y + Math.sin(a) * 1.8 * k, 1.5 * k, 1.4 * k, C.PINK)
  }
  b.disc(x, y, 0.9 * k, 0.9 * k, C.LANE)
}

export function lantern(b: Brush, x: number, y: number, k: number) {
  b.rect(x - k, y, 2 * k, 20 * k, C.WOOD)
  b.rect(x - 3 * k, y - k, 6 * k, 1.4 * k, C.HAIR)
  b.rect(x - 2.4 * k, y - 8 * k, 4.8 * k, 7 * k, C.LAMP)
  for (const q of [-2.8, -0.4, 2]) b.rect(x + q * k, y - 8 * k, 0.8 * k, 7 * k, C.HAIR)
  b.poly([[x - 4 * k, y - 8 * k], [x, y - 12 * k], [x + 4 * k, y - 8 * k]], C.HAIR)
}

/** Um cupê dos anos 80 visto de trás. */
export function coupe(b: Brush, x: number, y: number, k: number) {
  b.disc(x, y + k, 19 * k, 2.4 * k, C.HAIR)
  b.rect(x - 15 * k, y - 4 * k, 5 * k, 5 * k, C.HAIR)
  b.rect(x + 10 * k, y - 4 * k, 5 * k, 5 * k, C.HAIR)
  b.poly([[x - 16 * k, y - 11 * k], [x + 16 * k, y - 11 * k], [x + 17.5 * k, y - 2 * k], [x - 17.5 * k, y - 2 * k]], C.RED)
  b.poly([[x - 9 * k, y - 18 * k], [x + 9 * k, y - 18 * k], [x + 14 * k, y - 10.5 * k], [x - 14 * k, y - 10.5 * k]], C.RED)
  b.poly([[x - 8 * k, y - 17 * k], [x + 8 * k, y - 17 * k], [x + 11.5 * k, y - 11.5 * k], [x - 11.5 * k, y - 11.5 * k]], (px) => (px - x < -3 * k ? C.WALL : C.HAIR))
  b.rect(x - 16 * k, y - 8.5 * k, 32 * k, 3.6 * k, C.HAIR)
  b.rect(x - 15.5 * k, y - 8 * k, 8.5 * k, 2.7 * k, C.TAIL)
  b.rect(x + 7 * k, y - 8 * k, 8.5 * k, 2.7 * k, C.TAIL)
  b.rect(x - 4 * k, y - 8 * k, 8 * k, 2.8 * k, C.LANE)
  b.rect(x - 17 * k, y - 4 * k, 34 * k, 1.5 * k, C.HAIR)
}

/** Um prédio com fachada, lateral em sombra e janelas. */
export function tower(b: Brush, x: number, base: number, w: number, h: number, k: number, rnd: (n: number) => number) {
  const side = w * 0.3
  b.rect(x, base - h, w, h, C.WALL)
  b.rect(x + side, base - h, w - side, h, C.FACE)
  const [dx, dy] = [Math.max(2, Math.round(2.6 * k)), Math.max(2, Math.round(3 * k))]
  let n = 0
  for (let j = Math.round(base - h) + dy; j < base - 1; j += dy)
    for (let i = Math.round(x) + 1; i < x + w - 1; i += dx) {
      n++
      const front = i > x + side
      if (rnd(n) < (front ? 0.78 : 0.4)) b.rect(i, j, Math.max(1, dx - 1), Math.max(1, dy - 1 - (dy > 3 ? 1 : 0)), rnd(n + 500) < 0.8 ? C.WINDOW : C.WALL)
    }
  if (h > 34 * k) for (const q of [0, w - 1]) b.dot(x + q, base - h - 1, C.TAIL)
}
