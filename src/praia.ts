// As praias da aba Maré: pixel art em cores cheias, desenhada por código para qualquer tamanho de tela.
// Tudo é índice de uma tabela de 48 cores, 32 da natureza e 16 dos objetos, e a tabela muda com a hora e com o tempo.

import { brush, bungalow, C, canoe, coupe, EMPTY, flower, lantern, OBJECT_COLORS, parasol, person, tower, towel } from "./praia-objetos.ts"

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/* Ruído e retícula ------------------------------------------------------------------------------*/

const N = 256
const TABLE = (() => {
  const t = new Float32Array(N * N)
  let s = 1234567
  for (let i = 0; i < t.length; i++) {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0
    t[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296
  }
  return t
})()
const cell = (x: number, y: number) => TABLE[(y & 255) * N + (x & 255)] as number
function noise(x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let fx = x - xi
  let fy = y - yi
  fx = fx * fx * (3 - 2 * fx)
  fy = fy * fy * (3 - 2 * fy)
  const a = cell(xi, yi)
  const c = cell(xi, yi + 1)
  const top = a + (cell(xi + 1, yi) - a) * fx
  return top + (c + (cell(xi + 1, yi + 1) - c) * fx - top) * fy
}
const fbm = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.29 + noise(x * 4.3 + 41, y * 4.3 + 9) * 0.16

const BAYER = Float32Array.from({ length: 16 }, (_, i) => {
  const m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  return ((m[i] as number) + 0.5) / 16
})
const dot = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] as number

/* Cores -----------------------------------------------------------------------------------------*/

const SKY = 0
const CLOUD = 5
const SEA = 10
const LACE = 14
const FOAM = 15
const SAND = 16
const ROCK = 20
const LEAF = 24
const SUN = 28
const GLOW = 29
const WHITE = 30
const INK = 31

// Céu (alto ao horizonte), nuvem (sombra à luz), mar (fundo ao raso), espuma 2, areia (molhada à seca),
// pedra, folha, sol e clarão.
const NIGHT = "050b26 0a1640 12295f 1d4482 2f6aa6 0c1c48 17366e 25579a 3f86c0 7cc4e6 07163f 0f2f6e 1a5199 2f82c4 4f9fd8 c4ecff 1b2145 2f3560 4c4c78 7a6f92 070c22 111b3d 20305c 3a5486 050f22 0b2138 143a52 2a6272 fdf6d8 7fb0e8"
const KEYS: [number, string][] = [
  [0, NIGHT],
  [4.6, NIGHT],
  [6.1, "2b3a78 5a559c a56aa6 ee8f8e ffd08a 4b447f 7d5c98 c0769c f3a08c ffdca6 1c3a72 2f5f96 5390ac 8fc0b8 d7a9b8 fff0dc 5c4668 8e6376 c4897e efb890 1d1b3a 3d3050 745064 c98670 14203c 24404a 47665a 9a9a62 fff2b8 ffb070"],
  [8.4, "1f63b8 3b86d4 62aae6 95cdf2 c8e9f6 7f9fcf a5c0e4 cfe0f3 eef6fb ffffff 125a94 1c82ae 35adb8 7ed6c4 b4dfe6 ffffff a88560 cfa878 ecca94 fbe6b8 3a2c30 6a4e40 a07a54 d8b27c 123c2c 1f6438 4a9440 a0cc50 fffbe0 fff0c0"],
  [16, "2465b4 4488cc 70abda a4cbe4 dbe6dc 8398c6 abb8da d6d9e8 f6efe8 fffaf0 145890 207fa8 3da8b0 8ad0bc bcdcdc ffffff a47e5c cda274 eac48e fbe0ae 3a2a30 6c4c40 a67852 e0b070 143a2c 256036 548c3c b0c44c fff6d0 ffe6a8"],
  [18.2, "3a5a9c 7a7cb0 c48f9e f6ae74 ffd77e 6a5a90 a3708f dd8b78 f9b26c ffe2a0 17487e 2a6f8c 4f9a94 a3bf94 e3b49a fff3d6 7c5850 b07d5c dca468 f8cf8a 2c2036 5c3c42 9c6248 e6a05c 14302e 2c5436 657c3a c8b04c fff3b0 ffc060"],
  [19.7, "2e2a6a 5f3f92 b04a8c f2606a ffab5a 352e6c 5f3f84 a64b84 ee6a5e ffb05c 1c2160 3a3a8c 7a4c92 c86a84 b07ab0 ffd8c8 3c2c58 64406a 98566e d0806c 120e2c 2c1d44 5a3156 c8585a 0e1230 1c2442 3e3450 a85450 fff3a0 ff8a4a"],
  [20.9, "0e1446 26246c 4e3a86 8c4c88 d06e78 181c4e 2c2c6a 4c4084 7c5690 c47c90 0c1648 1e2e74 3a4c94 6672ac 7d82c0 d8ccf0 241e4a 3c305e 5e4674 8a6484 0a0a26 181638 30264e 5c4268 080c24 111c36 222e48 46485a fdf0d0 d07a88"],
  [22.4, NIGHT],
  [24, NIGHT],
]
const COLORS = KEYS.map(([, hexes]) =>
  hexes.split(" ").flatMap((x) => [0, 2, 4].map((i) => Number.parseInt(x.slice(i, i + 2), 16))),
)

export interface Sky {
  storm: number
  rain: number
  snow: number
  fog: number
  wind: number
}

const rgbOf = (hexes: string) => hexes.split(" ").flatMap((x) => [0, 2, 4].map((i) => Number.parseInt(x.slice(i, i + 2), 16)))
const MORNING = COLORS[3] as number[]
/** As cores próprias de algumas praias numa manhã de sol. A hora e o tempo mudam estas também. */
const TINTS: Partial<Record<BeachId, [number, string][]>> = {
  orla: [[LEAF, "0c2430 143c34 2c6840 74a850"]],
  varanda: [[SEA, "1a4f9a 1c80c4 2cb0d0 84dcd8"], [SAND, "b07464 d89474 f4ba90 ffdcb6"]],
  mata: [[SEA, "0c2a62 123e8a 1c56aa 4488c8"], [SAND, "b4683a d88c4c f2e4d0 fffaf0"], [ROCK, "5a2418 9c4028 d05c36 ee8a58"], [LEAF, "0a1a1c 14342a 38582e 94944c"]],
  "guarda-sol": [[SAND, "d88860 f0a878 f8c890 fde0b2"]],
  nuvem: [[SEA, "2c5480 3c7a98 4ca4a4 9cccd0"], [SAND, "74646c 948286 baa69e dac6b6"]],
  espelho: [[SEA, "1c3e64 2c5e88 4a8ab0 8ebccc"], [SAND, "54444e 6e5a60 8c7672 ac968a"]],
  canoas: [[SEA, "0c6474 128a90 20aca2 70d2ba"], [SAND, "8c6240 b88648 dcaa5e f2ce8a"]],
}

/** As 48 cores de um momento, em RGB. */
export function colorsAt(H: number, { storm, fog }: Sky, id?: BeachId): Uint8ClampedArray {
  let k = 0
  while (k < KEYS.length - 2 && H >= (KEYS[k + 1] as [number, string])[0]) k++
  const [h0] = KEYS[k] as [number, string]
  const [h1] = KEYS[k + 1] as [number, string]
  const f = clamp((H - h0) / (h1 - h0))
  const a = COLORS[k] as number[]
  const b = COLORS[k + 1] as number[]
  const out = new Uint8ClampedArray(144)
  const grey = Math.max(storm * 0.42, fog * 0.45)
  const own = new Float32Array(90).fill(1)
  for (const [from, hexes] of (id && TINTS[id]) || []) rgbOf(hexes).forEach((v, i) => (own[from * 3 + i] = clamp(v / Math.max(8, MORNING[from * 3 + i] as number), 0.3, 2.4)))
  for (let i = 0; i < 90; i += 3) {
    const [r, g, bl] = [0, 1, 2].map((c) => Math.min(255, lerp(a[i + c] as number, b[i + c] as number, f) * (own[i + c] as number))) as [number, number, number]
    const l = r * 0.3 + g * 0.55 + bl * 0.15
    const down = 1 - storm * 0.16
    // O cinza da chuva puxa para o azul-petróleo.
    out[i] = lerp(r, l * 0.86, grey) * down
    out[i + 1] = lerp(g, l * 0.98, grey) * down
    out[i + 2] = lerp(bl, l * 1.1 + 6, grey) * down
  }
  out.set([255, 255, 255, 6, 14, 36], 90)
  // Os objetos pegam a luz que a areia seca recebe agora; janelas e faróis têm a sua.
  const dark = 1 - smooth(5.6, 7, H) * (1 - smooth(17.8, 19.4, H))
  OBJECT_COLORS.forEach(({ day, night }, n) => {
    for (let c = 0; c < 3; c++) {
      const j = (SAND + 3) * 3 + c
      const seen = (day[c] as number) * Math.min(1.05, lerp(a[j] as number, b[j] as number, f) / (MORNING[j] as number)) * (1 - storm * 0.2)
      out[96 + n * 3 + c] = night ? lerp(seen, night[c] as number, Math.max(dark, storm * 0.6)) : seen
    }
  })
  return out
}

/* As praias -------------------------------------------------------------------------------------*/

export type BeachId = "enseada" | "coqueiros" | "costao" | "do-alto" | "orla" | "varanda" | "mata" | "poente" | "guarda-sol" | "nuvem" | "espelho" | "canoas"
export const BEACHES: { id: BeachId; name: string }[] = [
  { id: "coqueiros", name: "Coqueiros" },
  { id: "enseada", name: "Mar aberto" },
  { id: "costao", name: "Costão" },
  { id: "do-alto", name: "Vista do alto" },
  { id: "canoas", name: "Canoas" },
  { id: "varanda", name: "Varanda" },
  { id: "mata", name: "Mata" },
  { id: "poente", name: "Poente" },
  { id: "guarda-sol", name: "Guarda-sol" },
  { id: "nuvem", name: "Nuvem gigante" },
  { id: "espelho", name: "Espelho" },
  { id: "orla", name: "Avenida" },
]

interface Shape {
  /** Horizonte, de 0 a 1 na altura. */
  hz: number
  /** Inclinação da linha da água, em células por célula. */
  tilt: number
  sun: number
  /** Nuvens grandes: centro, largura e altura, em partes da tela. */
  clouds: [number, number, number][]
  /** Pedras na faixa que o mar cobre: x, posição de 0 (maré baixa) a 1 (alta) e raio. */
  stones: [number, number, number][]
  /** Vista de cima, sem horizonte: entre que alturas da tela a água anda. */
  aerial?: [number, number]
  /** Vista de cima com o mar embaixo e a terra em cima. */
  flip?: boolean
  /** Uma enseada: a altura da margem em cada ponto da largura, em partes do mar. */
  bay?: (u: number) => number
  /** Ondas altas paradas no mesmo lugar: centro, largura e altura. `curl` faz a crista cair. */
  breaker?: { at: number; peaks: [number, number, number][]; curl?: boolean }
  /** Quanto a faixa molhada é maior que o normal. */
  mirror?: number
  /** Fios de água que escorrem pela areia. */
  veins?: boolean
  /** Nuvens que ficam no lugar o dia todo, feitas de bolas menores. */
  still?: boolean
  /** Escurece as nuvens. */
  dim?: number
  /** Onde a terra está longe, e o ar a azula. */
  far?: (u: number) => boolean
}
const SHAPES: Record<BeachId, Shape> = {
  coqueiros: { hz: 0.5, tilt: -0.2, sun: 0.56, clouds: [[0.86, 0.34, 0.2], [0.52, 0.2, 0.08], [1.18, 0.2, 0.1]], stones: [[0.22, 0.42, 7], [0.29, 0.5, 4], [0.8, 0.3, 5]], far: (u) => u > 0.72 },
  enseada: { hz: 0.47, tilt: 0.03, sun: 0.52, clouds: [[0.08, 0.34, 0.27], [0.93, 0.36, 0.31], [0.4, 0.16, 0.06], [1.22, 0.2, 0.12]], stones: [[0.14, 0.5, 8], [0.2, 0.62, 5], [0.86, 0.36, 7], [0.78, 0.2, 4]], far: () => true },
  costao: { hz: 0.42, tilt: 0.16, sun: 0.26, clouds: [[0.2, 0.4, 0.2], [0.52, 0.2, 0.1], [1.15, 0.2, 0.14]], stones: [[0.6, 0.18, 8], [0.68, 0.3, 11], [0.52, 0.42, 5], [0.12, 0.66, 9]], far: (u) => u < 0.32 },
  "do-alto": { hz: 0, tilt: 0.34, sun: 0.7, clouds: [], stones: [[0.62, 0.35, 9], [0.7, 0.46, 6], [0.3, 0.55, 7]], aerial: [0.4, 0.7] },
  canoas: { hz: 0.42, tilt: 0, sun: 0.6, clouds: [[0.75, 0.4, 0.07], [0.2, 0.3, 0.05], [0.55, 0.3, 0.04]], stones: [], bay: (u) => 0.07 + 0.44 * u ** 0.8 },
  varanda: { hz: 0.44, tilt: 0, sun: 0.24, clouds: [[0.1, 0.3, 0.1], [0.6, 0.4, 0.16], [0.35, 0.3, 0.05], [1.15, 0.25, 0.1]], stones: [[0.1, 0.5, 8], [0.18, 0.62, 5]], bay: (u) => 0.5 - 0.4 * smooth(0.15, 1, u) },
  mata: { hz: 0.2, tilt: -0.24, sun: 0.75, clouds: [], stones: [], aerial: [0.35, 0.49], flip: true },
  poente: { hz: 0.42, tilt: 0.02, sun: 0.5, clouds: [[0.04, 0.42, 0.24], [0.96, 0.42, 0.24], [0.8, 0.3, 0.05], [0.2, 0.26, 0.08]], stones: [[0.18, 0.62, 5], [0.72, 0.66, 5], [0.9, 0.7, 7]], breaker: { at: 0.5, peaks: [[0.3, 0.12, 14], [0.72, 0.12, 13]] }, still: true },
  "guarda-sol": { hz: 0, tilt: -0.34, sun: 0.35, clouds: [], stones: [], aerial: [0.36, 0.53] },
  nuvem: { hz: 0.45, tilt: 0.12, sun: 0.22, clouds: [[0.74, 0.62, 0.4], [0.28, 0.4, 0.13], [0.1, 0.2, 0.03], [1.12, 0.3, 0.24]], stones: [], breaker: { at: 0.42, peaks: [[0.3, 0.2, 17], [0.82, 0.2, 7]], curl: true }, veins: true, still: true },
  espelho: { hz: 0.42, tilt: 0, sun: 0.48, clouds: [[0.02, 0.6, 0.27], [0.98, 0.6, 0.31], [0.75, 0.2, 0.05], [0.3, 0.24, 0.12], [0.68, 0.24, 0.13]], stones: [], bay: (u) => 0.54 - 0.45 * smooth(0.2, 1, u) + 0.045 * Math.sin(u * 9), mirror: 3.2, dim: 0.75, still: true },
  orla: { hz: 0.43, tilt: 0, sun: 0.38, clouds: [[0.25, 0.5, 0.12], [0.8, 0.5, 0.2], [0.5, 0.4, 0.05]], stones: [], bay: (u) => 0.05 + 0.36 * (1 - smooth(0, 0.62, u)) },
}

interface Relief {
  mat: Uint8Array
  nx: Float32Array
  ny: Float32Array
  z: Float32Array
}
const relief = (n: number): Relief => ({
  mat: new Uint8Array(n),
  nx: new Float32Array(n),
  ny: new Float32Array(n),
  z: new Float32Array(n),
})

/** Uma bola de volume com a borda roída: o tijolo das nuvens, das copas e das pedras. */
function puff(r: Relief, W: number, H: number, cx: number, cy: number, R: number, mat: number, rough: number, squash = 1, floor = 1e9, wrap = false) {
  const reach = R * (1 + rough * 0.6)
  for (let y = Math.max(0, Math.floor(cy - reach * squash)); y <= Math.min(H - 1, floor, cy + reach * squash); y++)
    for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      if (!wrap && (x < 0 || x >= W)) continue
      const px = wrap ? ((x % W) + W) % W : x
      const wob = (noise(x / (R * 0.28 + 1) + cx, y / (R * 0.28 + 1) + cy) - 0.5) * rough * 1.5
      const dx = (x - cx) / R
      const dy = (y - cy) / (R * squash)
      const d = dx * dx + dy * dy + wob
      if (d >= 1) continue
      const i = y * W + px
      const z = Math.sqrt(1 - Math.max(0, d)) * R - cy * 0.12
      if (r.mat[i] === mat && z < (r.z[i] as number)) continue
      r.mat[i] = mat
      r.z[i] = z
      r.nx[i] = dx + (noise(x / 2.4, y / 2.4 + 9) - 0.5) * rough
      r.ny[i] = dy + (noise(x / 2.4 + 33, y / 2.4) - 0.5) * rough
    }
}

const M_CLOUD = 1
const M_ROCK = 2
const M_LEAF = 3
const M_TRUNK = 4
/** Terra ao longe, azulada pelo ar. */
const M_FAR = 5

function buildClouds(W: number, H: number, hz: number, s: number, shape: Shape) {
  const TW = Math.round(W * 1.45)
  const r = relief(TW * H)
  shape.clouds.forEach(([cx, w, h], k) => {
    const base = hz - (k === 2 ? hz * 0.3 : 2 * s)
    const span = Math.max(w * W, (shape.still ? 22 : 46) * s)
    const tall = h * H
    const count = shape.still ? 120 : 46
    for (let i = 0; i < count; i++) {
      const a = cell(i * 7 + k * 31, 3) * 2 - 1
      const roof = (1 - a * a) * (0.55 + 0.45 * noise(a * 3 + k * 9, 2))
      const up = cell(i * 5 + k * 17, 8) * roof
      const R = (5 + 12 * (1 - up) * (0.5 + roof * 0.6)) * s * (0.55 + Math.min(shape.still ? 0.4 : 1.1, tall / (60 * s)))
      puff(r, TW, H, cx * W + a * span * 0.5, base - up * tall - R * 0.2, R, M_CLOUD, 0.42, 0.86, Math.round(base), true)
    }
  })
  return { TW, r }
}

/** Um coqueiro: tronco que se curva e folhas em arco, com os folíolos caindo. */
function palm(r: Relief, W: number, H: number, x: number, foot: number, tall: number, lean: number, L: number, seed: number, thin = 1) {
  const put = (px: number, py: number, m: number, nx: number, ny: number) => {
    const xx = Math.round(px)
    const yy = Math.round(py)
    if (xx < 0 || xx >= W || yy < 0 || yy >= H) return
    const i = yy * W + xx
    r.mat[i] = m
    r.nx[i] = nx
    r.ny[i] = ny
  }
  const wide = Math.max(1.4 * thin, tall * 0.045 * thin)
  for (let k = 0; k <= tall; k += 0.5) {
    const f = k / tall
    const w = wide * (1.25 - f * 0.6)
    for (let q = -w; q <= w; q++) put(x + lean * f * f + q, foot - k, M_TRUNK, q / w, (Math.floor(k / 2.5) & 1) * 0.6 - 0.2)
  }
  const tx = x + lean
  const ty = foot - tall
  const count = 11
  for (let n = 0; n < count; n++) {
    // De trás para a frente: as folhas de cima primeiro, as que caem por último.
    const turn = (n % 2 ? 1 : -1) * (0.12 + (n / count) * 1.75)
    const a = -Math.PI / 2 + turn + (cell(n + seed, 5) - 0.5) * 0.3
    const long = L * (0.8 + cell(n + seed, 6) * 0.35)
    const drop = 0.35 + Math.abs(turn) * 0.32
    for (let t = 0; t <= 1; t += 0.5 / long) {
      const px = tx + Math.cos(a) * long * t
      const py = ty + Math.sin(a) * long * t + drop * long * t * t
      const hang = L * 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))
      const comb = Math.round(t * long) % 3 !== 0 && t > 0.08
      for (let q = 0; q < hang; q++)
        if (comb || q < 1.5) put(px + Math.cos(a) * q * 0.45, py + q, M_LEAF, Math.cos(a) * 0.8, -0.7 + q / hang * 1.5)
      put(px, py - 0.5, M_LEAF, Math.cos(a) * 0.5, -1.1)
    }
  }
  for (let n = 0; n < 4; n++) puff(r, W, H, tx - 2 + n * 1.4, ty + 2 + (n % 2), Math.max(1.3, L * 0.07), M_TRUNK, 0.1)
}

function buildLand(id: BeachId, W: number, H: number, hz: number, s: number): Relief {
  const r = relief(W * H)
  /** Um morro: pedra embaixo, mata em cima. `top` dá a altura em células sobre o horizonte. */
  const hill = (from: number, to: number, top: (x: number) => number, base: (x: number) => number, green: number) => {
    for (let x = Math.max(0, Math.floor(from)); x < Math.min(W, to); x++) {
      const t = top(x)
      if (t <= 0) continue
      const y0 = Math.round(base(x) - t + (noise(x / (5 * s), 4) - 0.5) * 7 * s)
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, base(x)); y++) {
        const i = y * W + x
        const g = 9 * s
        // Blocos de pedra: o relevo muda aos saltos, como fraturas.
        const h = (px: number, py: number) => Math.abs(noise(px / g, py / (g * 1.5)) - 0.5) * 2 + noise(px / 3, py / 3) * 0.35
        r.mat[i] = M_ROCK
        r.nx[i] = clamp((h(x - 1, y) - h(x + 1, y)) * -5, -1.2, 1.2)
        r.ny[i] = clamp((h(x, y - 1) - h(x, y + 1)) * -5 - 0.25, -1.2, 1.2)
      }
    }
    // A mata: copas de trás para a frente.
    const step = 3.4 * s
    for (let row = 0; row < 12; row++)
      for (let x = from; x < to; x += step) {
        const t = top(x)
        const j = cell(Math.round(x) + row * 13, 21)
        const depth = row * 3.6 * s
        if (t < 6 * s || depth > t * green * (0.7 + 0.6 * noise(x / (14 * s), row))) continue
        puff(r, W, H, x + (j - 0.5) * 6 * s, base(x) - t + depth + j * 3 * s, (3.4 + j * 3.6) * s, M_LEAF, 0.55)
      }
  }
  /** O que já está desenhado fica ao longe. */
  const push = () => r.mat.forEach((m, i) => m && (r.mat[i] = M_FAR))
  if (id === "coqueiros") {
    const reach = Math.max(W * 0.44, 62 * s)
    // Um cabo distante, à direita, e o morro da esquerda descendo até o mar.
    hill(W * 0.74, W, (x) => smooth(W * 0.74, W * 1.02, x) * 13 * s, () => hz + 1, 0.8)
    hill(0, reach, (x) => (1 - smooth(0, reach, x) ** 0.8) * 58 * s + 2 * s, (x) => hz + 2 + (1 - x / reach) * 17 * s, 0.62)
    palm(r, W, H, reach * 0.62, hz - 13 * s, 30 * s, 5 * s, 15 * s, 40)
    palm(r, W, H, reach * 0.4, hz - 24 * s, 34 * s, -6 * s, 17 * s, 12)
    palm(r, W, H, reach * 0.1, hz + 12 * s, 74 * s, 13 * s, 30 * s, 3)
  } else if (id === "costao") {
    const reach = Math.max(W * 0.5, 74 * s)
    const x0 = W - reach
    hill(0, W * 0.3, (x) => (1 - smooth(0, W * 0.3, x)) * 9 * s, () => hz + 1, 0.8)
    hill(x0, W, (x) => smooth(x0, W, x) ** 1.15 * 86 * s, (x) => hz + 2 + ((x - x0) / reach) ** 1.4 * 40 * s, 0.42)
    // Blocos caídos no pé do costão.
    for (let n = 0; n < 16; n++) {
      const f = n / 16
      const x = x0 + reach * (0.02 + f)
      puff(r, W, H, x, hz + 1 + f ** 1.4 * 40 * s + cell(n, 9) * 4 * s, (4 + cell(n, 11) * 6 + f * 4) * s, M_ROCK, 0.5, 0.8)
    }
    const crown = (x: number) => hz + 2 + ((x - x0) / reach) ** 1.4 * 40 * s - smooth(x0, W, x) ** 1.15 * 86 * s + 5 * s
    for (const [f, tall, lean, L, seed] of [[0.52, 25, -9, 14, 7], [0.42, 30, 5, 16, 19], [0.14, 34, -12, 19, 28]] as const) {
      const x = W - reach * f
      palm(r, W, H, x, crown(x), tall * s, lean * s, L * s, seed)
    }
  } else if (id === "canoas") {
    hill(W * 0.12, W * 0.72, (x) => (1 - smooth(W * 0.2, W * 0.72, x)) * 9 * s + 1.5 * s, () => hz + 1, 0.9)
    push()
    const reach = Math.max(W * 0.3, 40 * s)
    hill(0, reach, (x) => (1 - smooth(0, reach, x)) * 24 * s + 3 * s, () => hz + 3 * s, 1.4)
    for (const [f, foot, tall, lean, L, seed] of [[0.95, 1, 18, 5, 10, 31], [0.72, 2, 25, -4, 12, 44], [0.5, 3, 33, 6, 15, 52], [0.28, 4, 28, -5, 14, 63], [0.1, 6, 42, 8, 19, 71]] as const)
      palm(r, W, H, reach * f, hz + foot * s, tall * s, lean * s, L * s, seed)
  } else if (id === "varanda") {
    hill(W * 0.2, W * 0.7, (x) => Math.sin(Math.PI * clamp((x - W * 0.2) / (W * 0.6))) * 20 * s, () => hz + 1, 0.3)
    push()
    const reach = Math.max(W * 0.36, 58 * s)
    hill(W - reach, W, (x) => smooth(W - reach, W, x) * 34 * s + 3 * s, (x) => hz + 2 * s + smooth(W - reach, W, x) * 14 * s, 1.5)
    palm(r, W, H, W - reach * 0.92, hz + 3 * s, 26 * s, -5 * s, 12 * s, 23)
    palm(r, W, H, W - reach * 0.7, hz + 2 * s, 50 * s, -9 * s, 21 * s, 35)
    palm(r, W, H, W - reach * 0.12, hz - 6 * s, 52 * s, 5 * s, 22 * s, 47)
    // O jardim, no canto de baixo.
    for (let x = Math.max(0, Math.round(W - reach * 1.08)); x < W; x++)
      for (let y = Math.round(H * (0.78 - 0.2 * ((x - W) / reach / 1.2 + 0.96))); y < H; y++) {
        r.mat[y * W + x] = M_LEAF
        r.ny[y * W + x] = 0.9
        r.z[y * W + x] = -1e9
      }
    for (let n = 0; n < 170; n++) {
      const f = cell(n, 61)
      const x = W - reach * 1.15 + f * reach * 1.2
      const crown = H * (0.76 - 0.2 * f)
      puff(r, W, H, x, lerp(crown, H, cell(n, 62) ** 1.2), (4 + cell(n, 63) * 5) * s, M_LEAF, 0.6)
    }
  } else if (id === "mata") {
    const ridge = (x: number) => H * (0.05 + 0.13 * smooth(0.45, 0.8, x / W)) + (noise(x / (16 * s), 3) - 0.5) * 12 * s
    const base = (x: number) => H * 0.37 + clamp((x - W / 2) / (150 * s), -1, 1) * 30 * s
    for (let x = 0; x < W; x++)
      for (let y = Math.max(0, Math.floor(ridge(x))); y < base(x); y++) {
        r.mat[y * W + x] = M_LEAF
        r.ny[y * W + x] = 0.6
      }
    const rows = 26
    for (let row = 0; row < rows; row++)
      for (let x = 0; x < W + 6 * s; x += 5 * s) {
        const j = cell(Math.round(x) + row * 17, 81)
        const f = (row + j) / rows
        puff(r, W, H, x + (j - 0.5) * 6 * s, lerp(ridge(x) + 4 * s, base(x) - 2 * s, f), (3.5 + j * 4) * s, M_LEAF, 0.6)
      }
    // A sombra do morro: só a mata perto da areia pega sol.
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x
        if (r.mat[i]) r.ny[i] = (r.ny[i] as number) + 1.25 * (1 - smooth(0.35, 0.95, (y - ridge(x)) / (base(x) - ridge(x))))
      }
    const count = Math.max(6, Math.round(W / (15 * s)))
    for (let n = 0; n < count; n++) {
      const x = W * (0.12 + (0.88 * (n + cell(n, 91) * 0.9)) / count)
      palm(r, W, H, x, base(x) - (2 + cell(n, 92) * 12) * s, (30 + cell(n, 93) * 20) * s, (cell(n, 94) - 0.5) * 16 * s, (12 + cell(n, 95) * 6) * s, n * 13, 0.45)
    }
    for (let x = 0; x < W + 5 * s; x += 3.5 * s) puff(r, W, H, x, base(x) - cell(Math.round(x), 96) * 4 * s, (2.6 + cell(Math.round(x), 97) * 3) * s, M_LEAF, 0.6)
  } else if (id === "orla") {
    hill(0, W * 0.7, (x) => (7 + 6 * noise(x / (30 * s), 7)) * s, () => hz + 1, 1)
    push()
    // A encosta escura de onde se olha, com o mirante.
    const crown = (u: number) => H * (0.66 - 0.13 * smooth(0.4, 1, u) - 0.02 * Math.sin(u * 14))
    for (let n = 0; n < Math.round(W / (1.1 * s)); n++) {
      const u = 0.36 + cell(n, 71) * 0.68
      const f = cell(n, 72)
      puff(r, W, H, u * W, lerp(crown(u), H, f * f), (3.5 + cell(n, 73) * 4.5) * s, M_LEAF, 0.6)
    }
    for (let n = 0; n < 34; n++) puff(r, W, H, cell(n, 74) * 26 * s - 4 * s, H * (0.64 + cell(n, 75) * 0.36), (4 + cell(n, 76) * 4) * s, M_LEAF, 0.6)
    palm(r, W, H, 8 * s, H * 0.7, 88 * s, 9 * s, 27 * s, 15)
    palm(r, W, H, W * 0.43, H * 0.68, 26 * s, -4 * s, 13 * s, 26)
    palm(r, W, H, W * 0.5, H * 0.67, 34 * s, 4 * s, 14 * s, 37)
  } else if (id === "poente" || id === "nuvem" || id === "espelho" || id === "guarda-sol") {
    // Só céu, mar e areia.
  } else if (id === "enseada") {
    // Mar aberto: só ilhas pequenas na linha do horizonte.
    hill(W * 0.68, W * 0.86, (x) => Math.sin((Math.PI * (x - W * 0.68)) / (W * 0.18)) * 9 * s, () => hz + 1, 0.7)
  } else {
    // Copas vistas de cima, no canto seco.
    const crown = (cx: number, cy: number, L: number, seed: number) => {
      for (let n = 0; n < 13; n++) {
        const a = (n / 13) * Math.PI * 2 + cell(n, seed) * 0.35
        const long = L * (0.82 + cell(n, seed + 1) * 0.3)
        for (let t = 0; t < 1; t += 0.4 / long) {
          const bend = a + t * 0.35
          const w = L * 0.17 * Math.sin(Math.PI * (t * 0.9 + 0.1))
          for (let q = -w; q <= w; q += 0.7) {
            if (Math.abs(q) > w * 0.45 && Math.round(t * long) % 3 === 0) continue
            const x = Math.round(cx + Math.cos(bend) * long * t - Math.sin(bend) * q)
            const y = Math.round(cy + Math.sin(bend) * long * t + Math.cos(bend) * q)
            if (x < 0 || y < 0 || x >= W || y >= H) continue
            const i = y * W + x
            r.mat[i] = M_LEAF
            r.nx[i] = Math.cos(bend) * 0.7 - (Math.sin(bend) * q) / w * 0.7
            r.ny[i] = Math.sin(bend) * 0.7 + (Math.cos(bend) * q) / w * 0.7 - (Math.abs(q) < 0.7 ? 0.8 : 0)
          }
        }
      }
      puff(r, W, H, cx, cy, L * 0.12, M_TRUNK, 0.2)
    }
    crown(6 * s, H - 24 * s, 30 * s, 50)
    crown(38 * s, H - 5 * s, 25 * s, 60)
    crown(-3 * s, H - 62 * s, 22 * s, 70)
  }
  return r
}

export interface Moment {
  /** Hora num dia que nasce às 6 e se põe às 20. */
  solar: number
  t: number
  /** Maré, de 0 a 1. */
  level: number
  sky: Sky
}

export interface Beach {
  /** Um índice de cor por célula. */
  idx: Uint8Array
  render: (m: Moment) => void
}

export function createBeach(id: BeachId, W: number, H: number): Beach {
  const shape = SHAPES[id]
  const s = H / 230
  const hz = Math.round(H * shape.hz)
  const aerial = !!shape.aerial
  const { TW, r: clouds } = buildClouds(W, H, hz, s, shape)
  const land = buildLand(id, W, H, hz, s)
  const idx = new Uint8Array(W * H)
  const backdrop = new Uint8Array(W * H)
  let kept = ""
  const shore = new Float32Array(W)
  const wet = new Float32Array(W)
  const STARS = Array.from({ length: Math.round((W * H) / 420) }, (_, i) => ({
    x: Math.floor(cell(i, 101) * W),
    y: Math.floor(cell(i, 102) ** 1.4 * Math.max(hz, 1)),
    m: cell(i, 103),
  }))
  const stones = shape.stones.map(([x, at, rad], n) => {
    const R = rad * s
    const w = Math.ceil(R * 2.8)
    const h = Math.ceil(R * 2.1)
    const r = relief(w * h)
    puff(r, w, h, w * 0.5, h * 0.66, R, M_ROCK, 0.5, 0.78)
    puff(r, w, h, w * 0.68, h * 0.78, R * 0.6, M_ROCK, 0.5, 0.7)
    puff(r, w, h, w * 0.26, h * 0.82, R * 0.45, M_ROCK, 0.5, 0.7)
    return { x: Math.round(x * W), at, w, h, r, n }
  })

  // Os objetos parados: os de trás da mata e os da frente.
  const back = new Uint8Array(W * H).fill(EMPTY)
  const front = new Uint8Array(W * H).fill(EMPTY)

  /** Escolhe uma cor da rampa, com a retícula só perto da troca, para as áreas ficarem chapadas. */
  const pick = (base: number, last: number, v: number, x: number, y: number) => {
    const c = v < 0 ? 0 : v > last ? last : v
    const f = Math.floor(c)
    return base + Math.min(last, f + ((c - f - 0.28) / 0.44 > dot(x, y) ? 1 : 0))
  }

  /** Linha da água em cada coluna, na maré `level`. */
  const line = (x: number, level: number) => {
    const wob = (noise(x / (42 * s) + 3, 1.5) - 0.5) * 20 * s + (noise(x / (13 * s), 7.5) - 0.5) * 6 * s
    if (shape.bay) {
      const f = shape.bay(x / W)
      return hz + (H - hz) * (f + (level - 0.5) * 0.17 * (0.3 + f * 1.6)) + wob * (0.15 + f)
    }
    const lean = (x - W / 2) * shape.tilt * Math.min(1, (150 * s) / (W / 2))
    return shape.aerial ? H * lerp(...shape.aerial, level) + lean + wob * 1.7 : lerp(hz + (H - hz) * 0.26, hz + (H - hz) * 0.66, level) + lean * 0.6 + wob
  }

  /** Onde começa a areia que nunca molha. */
  const dryAt = (x: number) => line(x, 1) + 8 * s
  {
    const [b, f] = [brush(back, W, H), brush(front, W, H)]
    if (id === "guarda-sol") {
      const wide = Math.min(W, 150 * s)
      const at = (u: number) => W / 2 + wide * u
      for (let n = 0; n < 26; n++) {
        const x = W * cell(n, 41)
        f.disc(x, dryAt(x) + (6 + cell(n, 42) * 70) * s, (1 + cell(n, 43) * 1.6) * s, (0.8 + cell(n, 43)) * s, SAND + 1)
      }
      const x = at(0.27)
      parasol(f, x, dryAt(x) + 20 * s, 11 * s, SAND)
      towel(f, at(0.02), dryAt(at(0.02)) + 14 * s, 0.8 * s, C.RED, C.CLOTH)
      f.disc(at(0.42) + 6 * s, dryAt(at(0.42)) + 8 * s, 6 * s, 1.3 * s, SAND)
      person(f, at(0.42), dryAt(at(0.42)) + 8 * s, s, C.HAIR, 0.8)
      f.disc(at(-0.1) + 6 * s, dryAt(at(-0.1)) + 2 * s, 6 * s, 1.3 * s, SAND)
      person(f, at(-0.1), dryAt(at(-0.1)) + 2 * s, s, C.BLUE, 0.4)
    } else if (id === "mata") {
      const x = W * 0.66
      const y = H - 1 - dryAt(x) + 1 * s
      f.rect(x, y, 5 * s, 1, SAND + 1)
      person(f, x, y, 0.7 * s, C.BLUE, 0.6)
    } else if (id === "varanda") {
      const reach = Math.max(W * 0.36, 58 * s)
      bungalow(f, W - reach * 0.8, hz + 9 * s, 0.92 * s)
      // Cerca, lampião e flores no jardim.
      const fence = (u: number): [number, number] => [W - reach * 1.1 + u * reach * 1.15, H * (0.77 - 0.2 * u)]
      for (const up of [0, 6]) f.line(fence(0)[0], fence(0)[1] - up * s, fence(1)[0], fence(1)[1] - up * s, 1.8 * s, C.WOOD)
      for (let u = 0; u <= 1; u += 0.24) f.rect(fence(u)[0] - 1.4 * s, fence(u)[1] - 10 * s, 2.8 * s, 20 * s, C.WOOD)
      lantern(f, fence(0.36)[0], fence(0.36)[1] - 12 * s, 0.9 * s)
      for (let n = 0; n < 15; n++) flower(f, W - reach * 0.75 * cell(n, 65), H * (0.63 + 0.2 * cell(n, 66)), (0.8 + cell(n, 67) * 0.7) * s)
    } else if (id === "orla") {
      const from = W * 0.4
      for (const layer of [0, 1])
        for (let x = from, n = layer * 50; x < W; n++) {
          const u = (x - from) / (W - from)
          const w = (6 + cell(n, 33) * (6 + 6 * u)) * s
          const h = (layer ? 7 + cell(n, 34) * 20 : 20 + cell(n, 34) * 38) * (0.5 + u * 1.1) * s
          tower(b, x, hz + (4 + u * 6) * s, w, h, 0.8 * s, (k) => cell(k + n * 31, 35))
          x += w * (layer ? 1.1 : 1.35)
        }
      // O mirante, com o carro parado.
      const x = W - Math.min(W * 0.27, 60 * s)
      f.poly([[x - 44 * s, H], [x - 28 * s, H * 0.64], [W, H * 0.6], [W, H]], C.ROAD)
      f.line(x - 28 * s, H * 0.645, W, H * 0.61, 1.6 * s, C.LANE)
      f.line(x - 28 * s, H * 0.66, W, H * 0.625, s, C.WALL)
      for (let q = x - 27 * s; q < W; q += 11 * s) f.rect(q, H * 0.625, 1.4 * s, 10 * s, C.WALL)
      coupe(f, x + 4 * s, H * 0.7, 1.25 * s)
      for (let q = 0; q < 3; q++) f.poly([[x - 21 * s - q * 2 * s, H * (0.76 + q * 0.09)], [x - 18 * s - q * 2 * s, H * (0.76 + q * 0.09)], [x - 20 * s - q * 2 * s, H * (0.81 + q * 0.09)], [x - 24 * s - q * 2 * s, H * (0.81 + q * 0.09)]], C.LANE)
    }
  }

  function render({ solar: h, t, level, sky }: Moment) {
    const a = (h - 6) / 14
    const day = h > 5.4 && h < 20.6
    // O sol nasce e se põe na linha do mar; a lua faz um arco mais baixo.
    const m = ((h < 12 ? h + 24 : h) - 20) / 10
    const sunX = W * (day ? shape.sun + (0.5 - a) * (aerial ? 0.6 : 0.16) : shape.sun + (0.5 - m) * 0.4)
    const sunY = day ? hz + 2 * s - Math.sin(Math.PI * clamp(a, -0.1, 1.1)) * H * 0.86 : hz + 4 * s - Math.sin(Math.PI * clamp(m, -0.1, 1.1)) * hz * 0.62
    const sunR = (day ? 9 : 7) * s
    const night = 1 - smooth(4.8, 6.2, h) * (1 - smooth(19.6, 21.2, h))
    const low = day ? 1 - smooth(0.12, 0.42, Math.sin(Math.PI * clamp(a))) : 0.55
    const open = clamp(1 - sky.storm * 1.05 - sky.fog * 0.8)
    // De onde vem a luz, para o relevo. Ao meio-dia, de cima; no fim do dia, de lado e de trás.
    const up = day ? Math.max(0.25, Math.sin(Math.PI * clamp(a))) : 0.7
    const light = (nx: number, ny: number, side: number) => nx * side * (1 - up * 0.55) - ny * (0.35 + up * 0.55)

    const same = `${h}|${sky.storm}|${sky.rain}|${sky.fog}|${sky.snow}|${Math.floor(t / 1.5)}`
    if (same !== kept) {
      kept = same
      const drift = shape.still ? 5 * s + Math.sin(t / 40) * 5 * s : Math.floor(t / 1.5) * 0.5 * (1 + sky.wind * 3) + h * 5 * s
      for (let y = 0; y < hz; y++) {
        const v = y / hz
        for (let x = 0; x < W; x++) {
          const i = y * W + x
          const dx = (x - sunX) / s
          const dy = (y - sunY) / s
          const d = Math.hypot(dx, dy * 1.25)
          const glow = Math.exp(-d / (day ? 46 : 26)) * open * (day ? 0.5 + low * 1.1 : 0.9)
          // O clarão corre pelo horizonte quando o sol está baixo.
          const band = low * open * Math.exp(-Math.abs(dy) / 16) * Math.exp(-Math.abs(dx) / 130) * 0.8
          let c = pick(SKY, 4, v ** 1.25 * 4.1 + glow * 1.6 + band + sky.fog * 2.4, x, y)
          if (glow > 0.62 + dot(x, y) * 0.3) c = GLOW
          // Faixas finas de nuvem alta.
          const wisp = noise((x + drift * 0.6) / (38 * s), y / (4.2 * s) + 20) * 0.7 + noise((x + drift * 0.6) / (9 * s), y / (2 * s)) * 0.3
          const thin = 0.72 - 0.16 * sky.storm
          if (wisp > thin && v > 0.14) c = pick(CLOUD, 4, 1.1 + (wisp - thin) * 9 + glow * 2 + v, x, y)
          // Céu fechado: camadas de nuvem que descem.
          if (sky.storm > 0.3) {
            const n = fbm((x + drift * 1.6) / (34 * s), y / (13 * s) + 50) + (0.35 - v * 0.55) * 0.5
            if (n > 0.86 - sky.storm * 0.5) c = pick(CLOUD, 4, (n - 0.5) * 5.5 + v * 0.8, x, y)
          }
          if (d < (sunR / s) && open > 0.25) c = SUN
          const ci = y * TW + ((x + Math.floor(drift)) % TW)
          if (clouds.mat[ci] && sky.fog < 0.7) {
            const side = clamp(dx / -40, -1, 1)
            const lit = light(clouds.nx[ci] as number, clouds.ny[ci] as number, side)
            // Contraluz: a borda da nuvem perto do sol acende.
            const rim = !clouds.mat[Math.max(0, ci - TW)] || !clouds.mat[Math.max(0, ci - TW * 2)] ? 0.9 : 0
            c = pick(CLOUD, 4, 1.75 + lit * 1.7 + rim + glow * 0.9 - (1 - v) * 0.2 - sky.storm * 0.8 - (shape.dim ?? 0) * (1 - glow * 0.8), x, y)
          }
          // A névoa come o horizonte.
          if (c >= CLOUD && c < SEA && sky.fog * (0.2 + v) > 0.5 + dot(x, y) * 0.2) c = pick(SKY, 4, 3 + v, x, y)
          backdrop[i] = c
        }
      }
      if (night > 0.2 && open > 0.2)
        for (const p of STARS) {
          const i = p.y * W + p.x
          if (p.y < hz - 6 && (backdrop[i] as number) < CLOUD && p.m < night * open && Math.hypot(p.x - sunX, p.y - sunY) > sunR * 2) backdrop[i] = p.m < 0.12 ? WHITE : p.m < 0.5 ? CLOUD + 4 : CLOUD + 3
        }
      // Crateras da lua.
      if (!day && open > 0.25 && !aerial)
        for (const [cx, cy, cr] of [[-0.3, -0.25, 0.26], [0.3, 0.2, 0.32], [-0.15, 0.45, 0.18], [0.35, -0.4, 0.15]] as const)
          for (let y = -9; y < 9; y++)
            for (let x = -9; x < 9; x++) {
              const px = Math.round(sunX + cx * sunR + x)
              const py = Math.round(sunY + cy * sunR + y)
              if (Math.hypot(x, y) < cr * sunR && py >= 0 && py < hz && px >= 0 && px < W && backdrop[py * W + px] === SUN) backdrop[py * W + px] = CLOUD + 4
            }
    }
    idx.set(backdrop.subarray(0, hz * W))

    const swash = Math.sin(t * 0.8) * 3 * s + Math.sin(t * 0.47 + 1) * 2 * s
    for (let x = 0; x < W; x++) {
      const base = line(x, level)
      shore[x] = base + swash * (0.8 + 0.5 * noise(x / (20 * s), t * 0.15))
      wet[x] = base + (7 + 5 * noise(x / (16 * s), 3)) * s * (shape.mirror ?? 1)
    }

    const FRONTS = aerial ? 3 : 4
    const speed = 0.05 * (1 + sky.wind * 0.5)
    const glitterOn = open * (day ? 0.35 + low * 0.65 : 0.8)
    const top = aerial ? 0 : hz
    const fronts = Array.from({ length: FRONTS }, (_, k) => {
      const p = (t * speed + k / FRONTS) % 1
      return { p, k, seed: k * 37 + Math.floor(t * speed + k / FRONTS) * 11 }
    })
    for (let x = 0; x < W; x++) {
      const sh = shore[x] as number
      const high = line(x, 1) + 6 * s
      // Onde está a crista de cada onda nesta coluna.
      const crest: number[] = []
      for (const f of fronts) {
        const bend = (noise(x / (46 * s) + f.seed, 2) - 0.5) * (aerial ? 26 : 12) * s * (0.4 + f.p)
        crest.push(aerial ? sh - (1 - f.p) * 105 * s + bend * (1 - f.p * 0.7) : lerp(hz + 5 * s, sh, f.p ** 1.5) + bend * f.p * (1 - f.p) * 2.4)
      }
      for (let y = top; y < H; y++) {
        const i = (shape.flip ? H - 1 - y : y) * W + x
        let c: number
        if (y < sh) {
          const q = aerial ? clamp(1 - (sh - y) / (150 * s)) : (y - hz) / Math.max(1, sh - hz)
          const near = 0.12 + q
          // Riscos deitados: finos no horizonte, largos perto de nós.
          const streak = aerial
            ? fbm(x / (15 * s) + t * 0.05, y / (9 * s) - t * 0.09)
            : noise(x / (30 * s * near) + t * 0.12, (y * 0.75) / (0.5 + q) + Math.sin(t * 0.5 + y) * 0.2)
          const large = aerial ? fbm(x / (60 * s) + 9, y / (44 * s) + t * 0.02) : noise(x / (70 * s), y / (13 * s) + t * 0.05)
          let v = aerial ? q ** 2.2 * 3 + (large - 0.5) * 2.2 + (streak - 0.5) * 1.3 : q ** 1.35 * 2.7 + (streak - 0.5) * 1.7 + (large - 0.5) * 0.9 + (1 - q) ** 6 * 1.4
          v -= sky.storm * 0.3
          let foam = 0
          for (let k = 0; k < FRONTS; k++) {
            const p = (fronts[k] as { p: number }).p
            const dy = y - (crest[k] as number)
            const size = (aerial ? 5 + 9 * p : 1.5 + 15 * p * (1 - p * 0.35)) * s
            if (dy > size * 1.5 || dy < -size * 3.2) continue
            const seed = (fronts[k] as { seed: number }).seed
            const ragged = noise(x / (5 * s) + seed, y / (3.2 * s) + t * 0.6)
            const strong = smooth(0.12, 0.5, p + (noise(x / (28 * s) + seed, 5) - 0.5) * 0.5)
            if (dy >= 0 && dy < size * (0.25 + 0.55 * strong * ragged + 0.35 * smooth(0.55, 0.8, p))) foam = Math.max(foam, strong * 1.25 - (dy / size) * 0.35)
            else if (dy >= 0 && dy < size * 1.35) v -= (1.25 - dy / size * 0.6) * (0.4 + strong * 0.7) // a parede da onda, em sombra
            else if (dy < 0) {
              // O rastro: uma renda que se abre atrás da crista.
              const ridge = Math.abs(noise(x / ((aerial ? 8 : 9 + 15 * q) * s) + seed, (y - (crest[k] as number)) / ((aerial ? 4.6 : 1.5 + 2.6 * q) * s) + t * 0.12) - 0.5)
              if (ridge < (aerial ? 0.07 : 0.055) * strong * (1 + dy / (size * 3.2))) foam = Math.max(foam, 0.6)
              else v += 0.5 * strong * (1 + dy / (size * 3.2))
            }
          }
          // A renda do raso, e a franja na areia.
          const toShore = sh - y
          const reach = (aerial ? 52 : 26) * s
          if (toShore < reach) {
            const web = Math.abs(noise(x / ((aerial ? 10 : 20) * s) + 70, y / ((aerial ? 7 : 3.2) * s) - t * 0.16) - 0.5)
            if (web < 0.09 * (1 - toShore / reach)) foam = Math.max(foam, 0.62)
            if (toShore < (1.5 + 3 * noise(x / (5 * s), t * 0.5)) * s) foam = 1.2
          }
          c = pick(SEA, 3, v, x, y)
          if (foam > 0.95) c = foam < 1.02 && dot(x, y) > 0.6 ? LACE : FOAM
          else if (foam > 0.5) c = foam + (dot(x, y) - 0.5) * 0.4 > 0.72 ? FOAM : LACE
          // O caminho de luz.
          if (glitterOn > 0.05) {
            const wide = aerial ? 60 * s : (5 + q * 30) * s
            const gx = (x - sunX) / wide
            const g = Math.exp(-gx * gx) * glitterOn * (aerial ? 0.22 : 0.95 - q * 0.25)
            const spark = noise(x / ((aerial ? 1.6 : 2 + q * 6) * s) + 5, y * (aerial ? 0.6 : 1.1) + Math.floor(t * 4) * 1.7)
            if (spark < g * 0.72) c = spark < g * 0.36 && (low > 0.5 || !day) ? SUN : day && low < 0.4 ? FOAM : GLOW
          }
        } else {
          const d = y - sh
          const dry = smooth(high - 4 * s, high + 7 * s, y)
          const ripple = Math.sin(y / (1.5 * s) + x * 0.07 + noise(x / (15 * s), y / (8 * s)) * 7) * 0.22
          const patch = (fbm(x / (26 * s), y / (10 * s) + 30) - 0.5) * 1.5
          let v = lerp(1.15, 2.55, dry) + patch * (0.7 + dry * 0.25) + smooth(24 * s, 2 * s, d) * -0.35 + ripple * (0.4 + dry * 0.6)
          c = 0
          if (y < (wet[x] as number)) {
            // Espelho fino de água: devolve o céu do horizonte.
            const gloss = 1 - d / Math.max(1, (wet[x] as number) - sh)
            v = 0.25 + patch * 0.4
            const mirror = noise(x / (22 * s), y / (1.6 * s))
            if (mirror < 0.34 + gloss * 0.22) c = !aerial && Math.abs(x - sunX) < (shape.mirror ? 19 : 13) * s && glitterOn > 0.3 ? GLOW : mirror < 0.3 ? SKY + 3 : 0
            // O fio de espuma que a onda deixou.
            if (Math.abs(noise(x / (13 * s), y / (5 * s) + 12) - 0.5) < 0.022) c = LACE
          }
          if (!c) c = pick(SAND, 3, v, x, y)
          if (shape.veins && Math.abs(noise(x / (34 * s) + 8, y / (13 * s) + 60) - 0.5) < 0.022 * (1 - smooth(20 * s, 60 * s, d) * 0.6)) c = dot(x, y) > 0.3 ? LACE : SKY + 3
          // Algas e conchas na marca da preamar; pedrinhas soltas.
          const grain = cell(x, y)
          if (Math.abs(y - high + 3 * s) < 1.3 * s && noise(x / (4 * s), 90) > 0.56 && grain > 0.35) c = grain > 0.93 ? FOAM : ROCK + 1
          else if (grain > 0.9975) c = ROCK + 1
          else if (grain < 0.0016) c = FOAM
        }
        idx[i] = c
      }
    }

    // Com a terra em cima, o céu cobre o fundo da areia.
    if (shape.flip) idx.set(backdrop.subarray(0, hz * W))

    // As ondas altas: a luz atravessa a parede de água, e a crista se desfaz.
    if (shape.breaker) {
      const { at, peaks, curl } = shape.breaker
      for (let x = 0; x < W; x++) {
        const u = x / W
        const room = (shore[x] as number) - hz
        const foot = hz + Math.max(12 * s, room * at) + (noise(x / (30 * s), 6) - 0.5) * 5 * s + Math.sin(t * 0.5) * 1.5 * s
        const crowd = peaks.reduce((n, [p, w, high], k) => n + high * Math.exp(-(((u - p) / w) ** 2)) * (0.88 + 0.12 * Math.sin(t * 0.7 + k * 2)), 2.5)
        const tall = Math.min(crowd * s * (1 + sky.wind * 0.2), Math.max(3 * s, (foot - hz) * 0.95)) + (noise(x / (4 * s), 8 + t * 0.4) - 0.5) * 3 * s
        const wall = smooth(4, 9, crowd)
        for (let y = Math.max(hz, Math.round(foot - tall)); y < Math.min(H, foot + 6 * s); y++) {
          if (y >= (shore[x] as number)) break
          const r = (foot - y) / tall
          const i = y * W + x
          if (r < 0) {
            // A espuma que rola na frente.
            const n = noise(x / (4 * s), y / (2 * s) + t * 0.8)
            if (n > 0.38 - r * 0.5) idx[i] = n > 0.55 ? FOAM : LACE
            continue
          }
          const combed = noise((x + r * r * 12 * s) / (2.6 * s), y / (13 * s) - t * 0.35)
          const fall = curl ? smooth(0.35, 0.62, combed + (0.5 - Math.abs(u - (peaks[0]?.[0] ?? 0)) * 3) * 0.35) * wall : 0
          let c = pick(SEA, 3, 0.2 + r * 2.3 + (combed - 0.5) * 1.3 - sky.storm * 0.4, x, y)
          if (wall < 0.5 && noise(x / (4 * s), y / (2 * s) + t * 0.6) > 0.36) c = combed > 0.5 ? FOAM : LACE
          if (fall > 0.5) c = fall > 0.8 ? FOAM : LACE
          if (y - (foot - tall) < 1.6 * s) c = day && low > 0.35 && open > 0.3 ? GLOW : FOAM
          idx[i] = c
        }
      }
    }

    const live = brush(idx, W, H)
    // De noite e na chuva, quem estava na praia vai para casa.
    const gone = (id === "guarda-sol" || id === "mata") && (night > 0.6 || sky.storm > 0.6)
    if (id === "orla") {
      // A avenida acompanha a praia; os faróis vêm e as lanternas vão.
      for (let x = 0; x < W; x++) {
        const high = line(x, 1)
        const e = Math.max(0, high - hz)
        const a0 = high + 3 * s + e * 0.12
        const wide = 3 * s + e * 0.42
        for (let y = Math.round(a0 - s); y < H; y++) {
          const k = (y - a0) / wide
          let c: number = LEAF + (dot(x, y) > 0.7 ? 1 : 0)
          if (k < 0) c = C.LANE
          else if (k < 1) {
            const go = (dir: number, gap: number) => ((x + dir * t * (14 + e * 0.2)) / (gap * s) + 1000) % 1
            c = Math.abs(k - 0.5) < 0.05 ? C.LANE : C.ROAD
            if (Math.abs(k - 0.27) < 0.1 && go(1, 17) < 0.45) c = C.LAMP
            if (Math.abs(k - 0.75) < 0.1 && go(-1, 21) < 0.4) c = C.TAIL
          } else if (k < 1.12) c = C.LANE
          idx[y * W + x] = c
        }
      }
      // As luzes da cidade descem pela água.
      if (night > 0.3 && open > 0.1)
        for (let x = Math.round(W * 0.2); x < W * 0.75; x++)
          if (cell(x, 37) > 0.72)
            for (let y = hz + 1; y < Math.min(shore[x] as number, hz + (8 + cell(x, 38) * 26) * s); y++) if (noise(x / 2, y / 1.6 + t * 1.5) > 0.5) idx[y * W + x] = C.LAMP
    } else if (id === "canoas")
      for (const [u, v, k, mast] of [[0.36, 0.09, 0.6, 1], [0.55, 0.13, 0.85, 1], [0.86, 0.16, 0.95, 1], [0.7, 0.28, 1.4, 0]] as const)
        canoe(live, u * W + Math.sin(t * 0.3 + u * 9) * 1.5 * s, hz + (H - hz) * v + Math.sin(t * 0.9 + u * 20) * 0.7 * s, k * s, !!mast, t, SEA)
    else if (id === "guarda-sol" && !gone)
      for (const [u, out, suit] of [[-0.28, 20, C.RED], [0.12, 34, C.HAIR]] as const) {
        const x = W / 2 + Math.min(W, 150 * s) * u
        const y = (shore[clamp(Math.round(x), 0, W - 1)] as number) - out * s + Math.sin(t * 1.1 + u * 9) * s
        live.disc(x + 3 * s, y, 5 * s, 1.4 * s, SEA)
        person(live, x, y, s, suit, 0, true)
        live.rect(x - 3 * s, y, 6 * s, 1, FOAM)
      }
    for (let i = 0; i < idx.length; i++) if (back[i] !== EMPTY) idx[i] = back[i] as number

    // Pedras da faixa de maré: o mar sobe por elas até cobrir.
    for (const st of stones) {
      const foot = Math.round(line(st.x, st.at) + 4 * s)
      const depth = Math.max(0, (shore[clamp(st.x, 0, W - 1)] as number) - foot) * (aerial ? 0.3 : 0.42)
      const cut = foot - Math.round(depth)
      const x0 = st.x - (st.w >> 1)
      const side = clamp((sunX - st.x) / (40 * s), -1, 1)
      for (let y = 0; y < st.h; y++)
        for (let x = 0; x < st.w; x++) {
          const k = y * st.w + x
          const px = x0 + x
          const py = foot - st.h + 1 + y
          if (px < 0 || px >= W || py < 0 || py >= H) continue
          const i = py * W + px
          if (!st.r.mat[k]) {
            // Sombra na areia, do lado oposto ao sol.
            if (depth === 0 && y > st.h * 0.72 && st.r.mat[y * st.w + clamp(x + Math.round(side * 3), 0, st.w - 1)] && (idx[i] as number) >= SAND) idx[i] = SAND
            continue
          }
          if (py > cut) continue
          const lit = light(st.r.nx[k] as number, st.r.ny[k] as number, side)
          const damp = clamp((y / st.h - 0.45) * 1.6) * 0.7
          idx[i] = pick(ROCK, 3, 1.25 + lit * 1.6 - damp, px, py)
          if (py >= cut - 1 && depth > 0 && noise(px / 2, t * 1.4) > 0.3) idx[i] = FOAM
        }
      if (depth > 0) {
        const wide = st.w * 0.62
        for (let x = -wide; x < wide; x++) {
          const px = Math.round(st.x + x)
          const py = cut + 1 + Math.round((1 - (x / wide) ** 2) * 1.6 * s + noise(x / 3, t) * 1.5)
          if (px >= 0 && px < W && py < H && noise(x / 2.5 + st.n * 9, t * 0.9) > 0.42) idx[py * W + px] = FOAM
        }
      }
    }

    // A terra fixa: morros, mata e coqueiros.
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x
        const mt = land.mat[i] as number
        if (!mt) {
          // Vistas do alto, as copas fazem sombra no chão.
          if (aerial && !shape.flip) {
            const far = Math.round((day ? 4 + low * 9 : 6) * s)
            const sx = x + Math.round(clamp((sunX - W / 2) / (W / 2), -1, 1) * far)
            const sy = y - Math.round(far * 0.6)
            if (sx >= 0 && sx < W && sy >= 0 && land.mat[sy * W + sx] && (idx[i] as number) >= SAND && (idx[i] as number) < ROCK) idx[i] = SAND
          }
          continue
        }
        const side = clamp((sunX - x) / (50 * s), -1, 1)
        const behind = low * open * (day ? 1 : 0.5)
        const lit = light(land.nx[i] as number, land.ny[i] as number, side)
        // Com o sol atrás, o meio escurece e a borda acende.
        const edge = (!aerial || shape.flip) && (!land.mat[Math.max(0, i - W)] || !land.mat[i + (side > 0 ? 1 : -1)]) ? 1.5 * behind : 0
        let v = (mt === M_LEAF ? 1.35 : 1.4) + lit * 1.55 - behind * 0.75 + edge * (0.4 + Math.abs(side) * 0.6)
        if (!aerial && y > hz && mt === M_ROCK) v -= smooth(hz, hz + 34 * s, y) * 0.3
        let c = pick(mt === M_LEAF ? LEAF : ROCK, 3, v, x, y)
        // O ar azula o que está longe.
        if (mt === M_FAR || shape.far?.(x / W)) c = pick(CLOUD, 4, 0.2 + v * 0.4 + sky.fog * 2, x, y)
        else if (sky.fog > 0.4) c = pick(CLOUD, 4, v * 0.55 + sky.fog * 1.5, x, y)
        idx[i] = c
      }
    if (!gone) for (let i = 0; i < idx.length; i++) if (front[i] !== EMPTY) idx[i] = front[i] as number
    // Espuma no pé do costão.
    if (!aerial && !shape.bay)
      for (let x = 0; x < W; x++)
        for (let y = Math.min(H - 2, hz + Math.round(60 * s)); y > hz + 2; y--) {
          if (!land.mat[y * W + x]) continue
          if (land.mat[(y + 1) * W + x]) break
          if (y + 1 < (shore[x] as number)) {
            const n = noise(x / (3 * s), t * 0.7)
            for (let k = 0; k < n * 4 * s; k++) if (y + k < H) idx[(y + k) * W + x] = k > 1.6 * s ? LACE : FOAM
          }
          break
        }

    if (sky.rain > 0.02) {
      const drops = Math.round((W * H * sky.rain) / 260)
      for (let n = 0; n < drops; n++) {
        const y = Math.floor((cell(n, 200) * H + t * (190 + cell(n, 201) * 70)) % H)
        const x = Math.floor((cell(n, 202) * (W + 60) + n * 3 - y * 0.25) % W)
        for (let k = 0; k < 5 * s + 2; k++) {
          const yy = y - k
          const xx = x + (k >> 2)
          if (yy >= 0 && xx >= 0 && xx < W) idx[yy * W + xx] = CLOUD + 3
        }
      }
    }
    if (sky.snow > 0.02)
      for (let n = 0; n < (W * H * sky.snow) / 170; n++) {
        const y = Math.floor((cell(n, 210) * H + t * (16 + cell(n, 211) * 22)) % H)
        const x = Math.floor((cell(n, 212) * W + Math.sin(t + n) * 5 + W) % W)
        idx[y * W + x] = WHITE
        if (n % 4 === 0 && x + 1 < W) idx[y * W + x + 1] = WHITE
      }
  }
  return { idx, render }
}

/* Os números: uma fonte própria de 5 por 7 --------------------------------------------------------*/

const FONT: Record<string, string> = {
  "0": "01110100011001110101110011000101110",
  "1": "00100011000010000100001000010001110",
  "2": "01110100010000100110010001000011111",
  "3": "11110000010000101110000010000111110",
  "4": "00010001100101010010111110001000010",
  "5": "11111100001111000001000011000101110",
  "6": "00110010001000011110100011000101110",
  "7": "11111000010001000100010000100001000",
  "8": "01110100011000101110100011000101110",
  "9": "01110100011000101111000010001001100",
}
/** Escreve "1,2 m" com `p` células por ponto. Devolve a largura. */
export function drawHeight(idx: Uint8Array, W: number, H: number, value: number, x0: number, y0: number, p: number) {
  const rect = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < W && j >= 0 && j < H) idx[j * W + i] = c
  }
  const text = value.toFixed(1)
  let end = 0
  for (const pass of [0, 1]) {
    const off = pass ? 0 : Math.max(1, Math.round(p / 2))
    const c = pass ? WHITE : INK
    let x = x0 + off
    const y = y0 + off
    for (const ch of text) {
      if (ch === ".") {
        rect(x, y + 6 * p, p, p, c)
        rect(x - Math.ceil(p / 2), y + 7 * p, p, p, c)
        x += 2 * p
        continue
      }
      ;[...(FONT[ch] as string)].forEach((b, i) => b === "1" && rect(x + (i % 5) * p, y + Math.floor(i / 5) * p, p, p, c))
      x += 6 * p
    }
    // O "m", com metade do ponto.
    const q = Math.max(1, Math.round(p * 0.6))
    ;["11010", "10101", "10101", "10001"].forEach((row, j) => [...row].forEach((b, i) => b === "1" && rect(x + i * q, y + 7 * p - 4 * q + j * q, q, q, c)))
    end = x + 5 * q
  }
  return end - x0
}

export const INKS = { SEA, FOAM, SUN, WHITE, INK, LACE }
