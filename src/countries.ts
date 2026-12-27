// O mundo: uma cena para os países de marcos mais conhecidos e, para os demais, a paisagem da região.
// São cenas genéricas do país, não da cidade buscada.
import * as P from "./parts.ts"
import { hash, M, type Pen, type Plane, type Scenery } from "./scene.ts"

const { SHORE, land, bank, hills, sand } = P
const BANK = bank([-10, 94, 14, 98, 50, 102, 100, 103, 150, 98])
const LOW = land(M.DIST, [-10, 63, 30, 62, 70, 63.5, 110, 62, 150, 63], { rough: 0.6 })
const MESA = { fold: 2.4, relief: 1.35, rough: 0.6 }
const field = (y = 67) => land(M.NEAR, hills(y, 0.8), { shade: 0.8, rough: 0.4, relief: 0.8 })
const RIDGE = land(M.DIST, [-10, 53, 14, 48, 32, 54, 56, 49, 78, 54, 100, 47, 122, 52, 150, 48])
/** Um pico nevado no meio da cena. */
const peak = (snow = 44, top = 27) =>
  land(M.HERO, [-10, 68, 20, 63, 40, 53, 52, 43, 62, top + 6, 68, top, 73, top + 3, 80, top + 11, 94, 50, 112, 59, 150, 66], { snow, shade: 0.95 })
const snowy = land(M.RANGE, [-10, 50, 10, 42, 22, 49, 36, 40, 52, 52, 86, 51, 100, 41, 112, 48, 126, 38, 150, 47], { snow: 47, shade: 1.3 })

const seen = (id: string, planes: Plane[], draw?: (pen: Pen) => void): Scenery => ({ id: `pais-${id}`, planes: [...planes, BANK], draw })
const skyline = (pen: Pen, seed: number, far = 10, near = 0, from = -2, to = 140) => {
  P.row(pen, { from, to, m: M.FARCITY, tone: 1.3, seed, w: 2.8, roof: (x) => far + far * 0.35 * Math.sin(x / 9 + seed) })
  if (near) P.row(pen, { from, to, m: M.CITY, tone: 0.65, seed: seed + 9, w: 3.8, roof: (x) => near + near * 0.35 * Math.sin(x / 7 + seed) })
}
const each = (pen: Pen, one: (pen: Pen, x: number, foot: number, h: number, lean?: number) => void, from: number, to: number, gap: number, h: number, seed: number, foot = 70) => {
  const [a, b] = P.reach(pen, from, to)
  for (let k = Math.ceil(a / gap); k * gap < b; k++) one(pen, k * gap + hash(k, seed) * gap * 0.7, foot, h * (0.7 + hash(k, seed + 1) * 0.6), k % 2 ? 1.2 : -1.2)
}
const acacia = (pen: Pen, x: number, foot: number, h: number) => P.tree(pen, x, foot, h, h * 0.62, 0.3)
/** Baobá: tronco grosso, copa pequena no alto. */
const baobab = (pen: Pen, x: number, foot: number, h: number) => {
  P.shaft(pen, x, foot - h * 0.85, foot, h * 0.09, h * 0.13, 1, 9)
  for (const s of [-1, 1]) pen.line([x, foot - h * 0.8, x + s * h * 0.22, foot - h * 0.97], M.CITY, 0.5, 2)
  for (const d of [-0.24, 0, 0.24]) P.crown(pen, x + d * h, foot - h, h * 0.17, h * 0.07, 0.3, Math.round(x + d * 9))
}
const balloon = (pen: Pen, x: number, y: number, r: number) => {
  P.shape(pen, x - r, x + r, y - r, y + r * 1.3, M.CITY, (px, py) => {
    const v = (py - y) / r
    const half = v < 0 ? Math.sqrt(1 - v * v) : 1 - v * 0.6
    const u = (px - x) / (r * half)
    return Math.abs(u) > 1 ? null : [Math.floor((u + 1) * 2.5) % 2 ? 2.7 : 0.9, u * 1.2, 1, v > 0.4 ? 0.05 : 9]
  })
  pen.block({ x: x - 0.7, w: 1.4, top: y + r * 1.6, foot: y + r * 1.6 + 1, tone: 0.4, windows: 0 })
}
/** Castelo de torres pontudas. */
const castle = (pen: Pen, x: number, foot: number, s: number) => {
  P.wall(pen, x - s, s * 2, foot - s * 0.55, foot, 2)
  for (const [d, h, w] of [[-0.95, 0.95, 0.24], [-0.45, 1.25, 0.26], [0.1, 1.7, 0.28], [0.6, 1.1, 0.26], [1, 0.8, 0.22]] as const)
    P.spire(pen, x + d * s, w * s, foot - h * s, s * 0.45, foot, 2, 0.3)
}
/** Ponte de pedra em arcos. */
const stoneBridge = (pen: Pen, from: number, to: number, y: number, step = 12) => {
  const [a, b] = P.reach(pen, from, to)
  P.shape(pen, a, b, y, SHORE, M.CITY, (x, py) => {
    const u = ((((x - from) % step) + step) % step) / (step / 2) - 1
    if (py > SHORE - (SHORE - y - 2) * Math.sqrt(Math.max(0, 1 - (u / 0.82) ** 2)) && Math.abs(u) < 0.82) return null
    return [py < y + 1 ? 2.6 : 1.2 + (hash(Math.round(x), Math.round(py)) - 0.5) * 0.5, u, 0.8, py < y + 0.5 && Math.floor(x) % 5 === 0 ? 0.02 : 9]
  })
}
/** Torre quadrada com relógio. */
const clockTower = (pen: Pen, x: number, w: number, top: number, cap: number, foot = 70, tone = 1.4) => {
  P.spire(pen, x, w, top, cap, foot, tone, 0.25)
  P.shape(pen, x - w * 0.36, x + w * 0.36, top + 1, top + 1 + w * 0.72, M.CITY, (px, py) => (Math.hypot(px - x, py - top - 1 - w * 0.36) < w * 0.36 ? [2.9, 0, 0, 0.01] : null))
}

/* Países ---------------------------------------------------------------------------------------*/

const COUNTRIES: Record<string, Scenery> = {
  // Américas
  AR: seen("ar", [snowy], (pen) => {
    skyline(pen, 901, 10, 6)
    P.trees(pen, 0, 138, 3.4, 902)
    pen.block({ x: 64, w: 7, top: 36, foot: 70, tone: 2.2, windows: 0 })
    P.poly(pen, [63.6, 36, 67.5, 30, 71.4, 36], 2)
    P.wing(pen, 90, 28, 60, 70, 1.7)
    P.poly(pen, [98, 60, 104, 56, 110, 60], 1.8)
    P.promenade(pen, 1, 138)
  }),
  CL: seen("cl", [RIDGE,
    land(M.HERO, [-10, 62, 16, 54, 34, 50, 46, 46, 49, 30, 52, 28.5, 55, 31, 58, 42, 62, 41, 66, 25, 70, 23.5, 73, 27, 76, 41, 80, 42, 84, 32, 87, 31, 91, 36, 95, 47, 116, 56, 150, 62], { snow: 40, fold: 2.8, relief: 1.4, rough: 0.7 })], (pen) => {
    P.trees(pen, 0, 138, 2.6, 911)
    P.pines(pen, 0, 44, 7, 912)
    P.pines(pen, 98, 138, 8, 913)
  }),
  PE: seen("pe", [RIDGE,
    land(M.HERO, [-10, 64, 30, 60, 60, 56, 76, 48, 84, 36, 89, 28, 92, 26.5, 96, 30, 101, 40, 106, 46, 111, 44, 116, 50, 130, 60, 150, 65], { shade: 0.8 }),
    land(M.NEAR, [-10, 66, 20, 60, 50, 56, 76, 56, 96, 60, 120, 66, 150, 68], { shade: 1, relief: 0.8 })], (pen) => {
    // Terraços e casas de pedra sem telhado.
    P.shape(pen, 20, 100, 55, 70, M.CITY, (x, y) => {
      const edge = 56 + Math.abs(x - 60) * 0.12
      return y > edge && Math.floor(y * 2) % 5 < 2 ? [2.2, x < 60 ? -0.7 : 0.7, 0.8] : null
    })
    for (const [x, y] of [[32, 60], [42, 57], [50, 60.5], [58, 56], [67, 58.5], [76, 56.5], [84, 62]] as const) {
      P.poly(pen, [x - 4, y, x - 4, y - 3, x, y - 6, x + 4, y - 3, x + 4, y], 1.8)
      pen.block({ x: x - 0.8, w: 1.6, top: y - 2.4, foot: y, tone: 0.2, windows: 0 })
    }
    for (const x of [110, 118]) {
      P.boulder(pen, x, 67.5, 3.2, 3.6, 2.6)
      pen.line([x + 2.4, 66, x + 3.4, 60, x + 4.8, 60.4], M.CITY, 2.4, 2)
      for (const d of [-2, 2]) pen.line([x + d, 67, x + d, 70], M.CITY, 1.6)
    }
  }),
  BO: seen("bo", [land(M.DIST, [-10, 58, 60, 57, 150, 58]), snowy, field()], (pen) => {
    P.village(pen, 0, 138, 921, { h: 3.6, roof: 1.6 })
    P.church(pen, 58, 70, 18, 1.9)
    P.poly(pen, [90, 68, 94, 66, 112, 66, 118, 64, 114, SHORE, 94, SHORE], 2.2)
    P.sail(pen, 104, 68.5, 15)
  }),
  CO: seen("co", [land(M.DIST, [-10, 51, 20, 47, 50, 52, 84, 46, 116, 50, 150, 46]), land(M.RANGE, [-10, 60, 20, 55, 48, 60, 76, 57, 104, 53, 150, 59], { shade: 0.9 }), field(65)], (pen) => {
    // As palmas-de-cera do Cocora, altíssimas.
    each(pen, P.buriti, 0, 138, 8, 32, 931)
    P.trees(pen, 0, 138, 2.6, 932)
    P.village(pen, 60, 90, 933, { h: 5, roof: 2.8 })
  }),
  EC: seen("ec", [RIDGE, land(M.HERO, [-10, 68, 24, 61, 46, 50, 60, 36, 66, 31, 74, 31, 80, 36, 94, 50, 114, 61, 150, 68], { snow: 45, fold: 3.4 }), field()], (pen) => {
    P.church(pen, 34, 69, 21, 1.9)
    P.village(pen, 0, 138, 941, { h: 4.4 })
    P.trees(pen, 0, 138, 2, 942)
  }),
  VE: seen("ve", [land(M.DIST, [-10, 48, 10, 45, 36, 46, 42, 55, 98, 57, 106, 47, 150, 46], MESA), land(M.HERO, [-10, 66, 34, 60, 44, 48, 48, 34, 52, 30, 90, 29.5, 96, 32, 101, 46, 112, 60, 150, 66], MESA)], (pen) => {
    P.falls(pen, 71, 73, () => 31, 66)
    P.crown(pen, 72, 65, 9, 2.4, 2.6)
    P.forest(pen, 0, 138, 4.6, 951)
    each(pen, P.buriti, 0, 44, 9, 15, 952)
  }),
  UY: seen("uy", [LOW], (pen) => {
    skyline(pen, 961, 9, 6)
    // Uma torre eclética sobre a rambla, com o farol na ponta.
    for (const [w, top] of [[17, 54], [11, 42], [7, 36], [4, 32]] as const) pen.block({ x: 52 - w / 2, w, top, foot: 70, tone: 1.6, windows: 0.7, seed: w })
    pen.dome(52, 32, 2.6, 3.4, M.CITY, 1)
    for (const d of [-7, 7]) pen.dome(52 + d, 54, 2, 2.6, M.CITY, 1)
    each(pen, P.palm, 0, 104, 11, 10, 962)
    P.promenade(pen, 1, 110)
    P.boulder(pen, 124, SHORE, 9, 3)
    P.lighthouse(pen, 124, 68.5, 19)
  }),
  PY: seen("py", [LOW], (pen) => {
    skyline(pen, 971, 7)
    P.trees(pen, 0, 138, 4, 972)
    // As ruínas das missões e um palácio branco.
    P.temple(pen, 60, 40, 60, 70, 0, 3.4)
    pen.block({ x: 74, w: 12, top: 52, foot: 60, tone: 2.2, windows: 0.8 })
    P.poly(pen, [73, 52, 80, 45, 87, 52], 0.7)
    for (const [x, h] of [[34, 20], [46, 16], [116, 22]] as const) P.tree(pen, x, 70, h, h * 0.42, 0.75, 1.9)
    P.promenade(pen, 1, 138)
  }),
  MX: seen("mx", [land(M.DIST, [-10, 57, 20, 53, 36, 46, 42, 43, 48, 47, 66, 56, 110, 55, 150, 57], { snow: 47 })], (pen) => {
    P.trees(pen, 0, 138, 2.6, 981)
    P.pyramid(pen, 72, 26, 40, 70, 9, 7)
    P.temple(pen, 65, 14, 34, 40.5, 0, 3.6)
    P.church(pen, 118, 70, 17, 1.8)
    P.village(pen, 0, 38, 982, { h: 4, roof: 1 })
    for (const [x, h] of [[32, 17], [42, 11], [103, 14], [134, 12]] as const) P.cactus(pen, x, 70, h)
  }),
  CU: seen("cu", [LOW], (pen) => {
    P.oldtown(pen, 0, 106, 991, 55, 5)
    pen.block({ x: 50, w: 24, top: 55, foot: 70, tone: 2, windows: 0.7, seed: 3 })
    P.temple(pen, 54, 16, 53, 70, 3)
    pen.block({ x: 57, w: 10, top: 47, foot: 53, tone: 1.8, windows: 0.8 })
    pen.dome(62, 47, 5.4, 8, M.CITY, 1.2)
    pen.line([62, 34, 62, 39], M.CITY, 1.4, 1, 0.01)
    each(pen, P.palm, 0, 104, 13, 12, 992)
    P.promenade(pen, 1, 108)
    P.wall(pen, 116, 18, 64)
    P.lighthouse(pen, 126, 64, 17)
  }),
  US: seen("us", [LOW], (pen) => {
    skyline(pen, 1001, 20, 0)
    P.row(pen, { from: 30, to: 104, m: M.CITY, tone: 0.7, seed: 1002, w: 4.4, roof: (x) => 20 + 8 * Math.sin(x / 7) })
    for (const [w, top] of [[11, 52], [8, 40], [5, 32], [2.4, 27]] as const) pen.block({ x: 58 - w / 2, w, top, tone: 0.95, windows: 0.9, seed: 4 })
    pen.line([58, 20, 58, 27], M.CITY, 0.6, 1, 0.01)
    P.spire(pen, 76, 6, 40, 13, 71, 1.2, 0.9)
    P.promenade(pen, 1, 106)
    // A Liberdade na ilha.
    P.boulder(pen, 124, SHORE, 11, 2, 0.6)
    P.wall(pen, 118, 12, 66.5, 69.5, 1.6)
    pen.block({ x: 121, w: 6, top: 59, foot: 66.5, tone: 1.8, windows: 0 })
    P.statue(pen, 124, 59, 19, true)
  }),
  CA: seen("ca", [snowy, peak(45, 31)], (pen) => {
    skyline(pen, 1011, 10, 0, 78, 128)
    P.shaft(pen, 100, 36, 70, 0.8, 1.7, 1.7, 0.4)
    P.shaft(pen, 100, 39, 43, 3.6, 2.4, 1.2, 0)
    pen.line([100, 24, 100, 36], M.CITY, 1, 1, 0.01)
    P.pines(pen, 0, 82, 13, 1012)
    P.pines(pen, 116, 138, 13, 1013)
    P.trees(pen, 0, 138, 2.4, 1014)
    P.poly(pen, [44, 69.4, 58, 69.4, 56, SHORE, 46, SHORE], 2.4)
  }),

  // Europa
  PT: seen("pt", [LOW, land(M.NEAR, [-10, 60, 16, 56, 40, 54, 64, 58, 78, 66, 88, 73, 150, 75], { shade: 0.8 })], (pen) => {
    P.wall(pen, 30, 20, 47, 56, 1.4)
    for (const x of [31, 40, 49]) pen.block({ x: x - 2, w: 4, top: 43, foot: 56, tone: 1.4, windows: 0 })
    P.village(pen, 0, 66, 1021, { h: 5, foot: 61 })
    P.oldtown(pen, 0, 74, 1022, 62, 5)
    P.promenade(pen, 1, 78)
    P.suspension(pen, 104, 134, 38, 60, 18)
    pen.block({ x: 86, w: Math.max(52, pen.right - 86), top: 60, foot: 61.4, tone: 1.3, flat: true, windows: 0 })
    // A torre na beira do rio.
    pen.block({ x: 80, w: 9, top: 52, foot: SHORE, tone: 2.1, windows: 0.15, seed: 2 })
    pen.block({ x: 82, w: 5, top: 48, foot: 52, tone: 2.1, windows: 0 })
    P.wall(pen, 76, 20, 65, SHORE, 2)
    for (const x of [80, 89]) pen.dome(x, 52, 1.2, 1.8, M.CITY, 1.6)
  }),
  ES: seen("es", [land(M.DIST, hills(57, 2, 3)), field(63)], (pen) => {
    for (const [x, h] of [[30, 17], [48, 15], [132, 14]] as const) P.windmill(pen, x, 66, h)
    P.village(pen, 0, 62, 1031, { h: 4.4 })
    // A catedral de muitas torres.
    for (const [x, h] of [[74, 28], [80, 34], [87, 42], [94, 34], [100, 28]] as const) {
      P.shape(pen, x - 2.8, x + 2.8, 70 - h, 70, M.CITY, (px, py) => {
        const t = (py - 70 + h) / h
        const u = (px - x) / (2.7 * Math.min(1, t ** 0.55 + 0.08))
        if (Math.abs(u) > 1) return null
        const gap = Math.floor(py * 2) % 4 === 0 && Math.abs(u) < 0.6 && t > 0.15
        return [gap ? 0.2 : 1.7, u * 1.2, 1, gap ? 0.1 : P.flood(px, py, 0.3 + (1 - t))]
      })
    }
    P.wing(pen, 72, 31, 61, 70, 1.8)
    P.village(pen, 106, 138, 1032, { h: 5 })
    for (const x of [66, 109, 120]) P.cypress(pen, x, 70, 13)
    P.promenade(pen, 1, 138)
  }),
  FR: seen("fr", [LOW], (pen) => {
    P.oldtown(pen, 0, 138, 1041, 58, 5)
    P.lattice(pen, 72, 24, 70, 13, M.CITY, 0.02)
    pen.line([72, 18, 72, 26], M.CITY, 0.6, 1, 0.01)
    pen.block({ x: 63.5, w: 17, top: 60, foot: 61.6, tone: 1.2, windows: 0 })
    pen.block({ x: 67.4, w: 9.2, top: 49, foot: 50.2, tone: 1.2, windows: 0 })
    P.trees(pen, 0, 138, 3, 1042)
    stoneBridge(pen, 92, 140, 65, 13)
    P.church(pen, 34, 70, 21, 1.6)
    P.promenade(pen, 1, 92)
  }),
  GB: seen("gb", [LOW], (pen) => {
    skyline(pen, 1051, 10)
    P.shape(pen, 24, 62, 56, 70, M.CITY, (x, y) => {
      const c = Math.floor((x - 24) * 2) % 6
      if (y < 58) return c < 1 ? [1.2, 0, 0.8] : null
      return c === 0 ? [1.9, -0.6, 1] : [c > 2 && Math.floor(y * 2) % 7 > 2 ? 0.3 : 1.2, x < 43 ? -0.7 : 0.7, 0.8, c > 2 && Math.floor(y * 2) % 7 > 2 ? 0.1 + hash(Math.floor(x / 3), Math.floor(y / 3.5)) * 0.5 : 9]
    })
    clockTower(pen, 64, 7, 38, 12, 70, 1.3)
    P.spire(pen, 25, 7, 46, 5, 70, 1.3, 0.3)
    P.promenade(pen, 1, 84)
    // A ponte da torre.
    for (const x of [96, 118]) {
      pen.block({ x: x - 3.5, w: 7, top: 46, tone: 1.4, windows: 0.4, seed: x })
      for (const d of [-2.8, 2.8]) P.spire(pen, x + d, 1.6, 44, 5, 48, 1.4, 0)
      P.poly(pen, [x - 3, 46, x, 38, x + 3, 46], 0.6)
    }
    pen.block({ x: 99, w: 16, top: 50, foot: 51.6, tone: 1.9, flat: true, windows: 0 })
    pen.block({ x: 84, w: 54, top: 63, foot: 64.6, tone: 1.4, flat: true, windows: 0 })
    pen.line([84, 63, 90, 58, 93, 47], M.CITY, 2.2, 2)
    pen.line([121, 47, 126, 58, 136, 63], M.CITY, 2.2, 2)
  }),
  IE: seen("ie", [land(M.DIST, hills(56, 2, 9)), land(M.HERO, [-10, 73, 60, 73, 74, 71, 80, 52, 84, 47, 104, 45, 124, 43, 150, 42], { ...MESA, shade: 0.9 }), land(M.NEAR, [-10, 64, 20, 63, 46, 66, 60, 72, 150, 75], { shade: 1 })], (pen) => {
    P.shaft(pen, 34, 40, 66, 1.7, 2.4, 1.5, 0.5)
    P.poly(pen, [32, 40, 34, 34.5, 36, 40], 1)
    P.house(pen, 40, 10, 60, 67, 1.6, 4)
    P.village(pen, 0, 28, 1061, { h: 3.4, foot: 66 })
    P.wall(pen, 100, 8, 38, 46, 1.5)
    P.sail(pen, 66, SHORE, 8)
  }),
  IT: seen("it", [land(M.DIST, hills(56, 2.4, 5)), field(65)], (pen) => {
    P.shape(pen, 44, 92, 47, 70, M.CITY, (x, y) => {
      const u = (x - 68) / 24
      const top = x > 78 ? 54.5 : 47 + u * u * 1.5
      if (y < top) return null
      const tier = (y - 47) % 7.4
      if (tier < 1) return [2.6, u * 1.3, 1.1]
      const a = ((x - 44) % 4) / 2 - 1
      const open = Math.abs(a) < 0.62 && tier > 2.6 + a * a * 1.6
      return open ? [0.2, 0, 0, 0.1 + hash(Math.floor((x - 44) / 4), Math.floor((y - 47) / 7.4)) * 0.5] : [1.6, u * 1.3, 0.9]
    })
    P.village(pen, 0, 42, 1071, { h: 5 })
    P.spire(pen, 33, 5, 45, 6, 70, 1.7, 0.2)
    pen.block({ x: 108, w: 16, top: 60, foot: 70, tone: 1.7, windows: 0.4 })
    pen.dome(116, 60, 7.5, 10, M.CITY, 1.2)
    pen.block({ x: 114.8, w: 2.4, top: 47, foot: 50.5, tone: 2.2, windows: 0 })
    for (const x of [41, 95, 100, 128, 134, 24]) P.cypress(pen, x, 70, 15)
    P.promenade(pen, 1, 138)
  }),
  GR: seen("gr", [land(M.DIST, [-10, 62, 40, 60, 90, 62, 120, 57, 150, 61]), land(M.HERO, [-10, 70, 20, 66, 36, 60, 44, 48, 48, 46, 86, 46, 91, 49, 98, 60, 116, 66, 150, 72], { ...MESA, shade: 1 })], (pen) => {
    P.temple(pen, 50, 32, 35, 46.5, 5, 3)
    for (let x = Math.min(0, pen.left), n = 0; x < Math.max(138, pen.right); n++) {
      const w = 5 + hash(n, 1081) * 4
      const top = 60 + hash(n, 1082) * 5
      pen.block({ x, w, top, foot: 70, tone: 2.5, windows: 0.4, seed: n })
      if (n % 4 === 1) pen.dome(x + w / 2, top, w * 0.4, w * 0.42, M.CITY, 0.7)
      x += w
    }
    P.promenade(pen, 1, 138)
    P.sail(pen, 112, SHORE, 12)
  }),
  DE: seen("de", [RIDGE, land(M.HERO, [-10, 62, 30, 58, 56, 54, 64, 50, 80, 50, 88, 55, 110, 60, 150, 62], { shade: 0.7 }), field(66)], (pen) => {
    castle(pen, 72, 51, 13)
    P.pines(pen, 0, 138, 8, 1091)
    for (const [x, w, h, r] of [[24, 13, 9, 7], [39, 11, 8, 6], [96, 14, 10, 7], [112, 12, 9, 6]] as const) P.house(pen, x, w, 70 - h, 70, 2.5, r, true)
    P.trees(pen, 0, 138, 1.8, 1092)
  }),
  CH: seen("ch", [snowy, land(M.HERO, [-10, 68, 24, 62, 44, 54, 56, 42, 63, 29, 66, 24.5, 69, 25.5, 73, 35, 80, 44, 96, 53, 116, 61, 150, 67], { snow: 48, fold: 5 }), field(65)], (pen) => {
    P.pines(pen, 0, 138, 7, 1101)
    for (const [x, w, h] of [[30, 13, 6], [48, 11, 5.5], [92, 14, 6.5], [112, 11, 5.5]] as const) P.house(pen, x, w, 70 - h, 70, 1.2, 4)
    P.spire(pen, 80, 5, 56, 11, 70, 2.3, 0.2)
    P.trees(pen, 0, 138, 1.6, 1102)
  }),
  NL: seen("nl", [land(M.DIST, [-10, 66, 150, 66], { rough: 0.2 })], (pen) => {
    for (const [x, h] of [[88, 25], [108, 21], [126, 27]] as const) P.windmill(pen, x, 70, h)
    // Casas estreitas de empena em degraus, na beira do canal.
    for (let n = 0, x = Math.min(0, pen.left); x < 74; n++) {
      const w = 5 + hash(n, 1111) * 1.4
      const top = 53 + hash(n, 1112) * 4
      P.townhouse(pen, x, w, top, 70, n * 7 + 3, [0.8, 1.7, 1.2][n % 3])
      for (let q = 0; q < 3; q++) pen.block({ x: x + 0.4 + q * 0.9, w: w - 0.8 - q * 1.8, top: top - 1 - q * 1.4, foot: top + 0.4, tone: [0.8, 1.7, 1.2][n % 3], windows: 0 })
      x += w
    }
    P.trees(pen, 74, 138, 1.6, 1113)
    P.promenade(pen, 1, 138, 4)
    P.sail(pen, 78, SHORE, 9)
  }),
  RU: seen("ru", [LOW], (pen) => {
    skyline(pen, 1121, 9)
    P.wall(pen, 0 + Math.min(0, pen.left), 56 - Math.min(0, pen.left), 61, 70, 0.9)
    clockTower(pen, 40, 7, 44, 13, 70, 1)
    for (const [x, half, body] of [[66, 3.4, 13], [98, 3.4, 13], [72, 3.8, 18], [92, 3.8, 18], [77, 3, 11], [87, 3, 11]] as const) P.onion(pen, x, 70, half, body)
    P.spire(pen, 82, 7, 46, 17, 70, 1.8, 0.4)
    P.onion(pen, 82, 33, 1.8, 2)
    P.pines(pen, 104, 138, 10, 1122)
    P.promenade(pen, 1, 138)
  }),
  NO: seen("no", [snowy, land(M.HERO, [-10, 38, 14, 34, 30, 42, 40, 58, 50, 72, 84, 73, 94, 58, 104, 42, 118, 33, 134, 38, 150, 32], { snow: 42, shade: 0.8 })], (pen) => {
    P.pines(pen, 0, 40, 7, 1131)
    P.pines(pen, 100, 138, 7, 1132)
    for (let n = 0; n < 5; n++) P.house(pen, 26 + n * 6.4, 5.6, 64, 70, n % 2 ? 2.2 : 0.8, 3.4)
    // Igreja de madeira, telhado sobre telhado.
    for (const [w, y, h] of [[15, 66, 5], [10, 61, 5], [6, 56, 5], [3, 51, 7]] as const) P.poly(pen, [112 - w / 2, y, 112, y - h, 112 + w / 2, y], 0.6)
    pen.block({ x: 107, w: 10, top: 65, foot: 70, tone: 1.2, windows: 0.4 })
    P.promenade(pen, 24, 60)
    P.riverboat(pen, 66, 14)
  }),
  IS: seen("is", [land(M.DIST, [-10, 56, 40, 54, 80, 57, 150, 52], { snow: 58 }), land(M.HERO, [-10, 66, 30, 62, 50, 54, 62, 44, 67, 41, 75, 41, 80, 45, 94, 57, 116, 63, 150, 66], { snow: 50, shade: 0.7 }), field(66)], (pen) => {
    P.falls(pen, 30, 40, () => 60, 71)
    // A igreja de colunas de basalto.
    for (let k = -7; k <= 7; k++) pen.block({ x: 104 + k * 1.3 - 0.6, w: 1.2, top: 40 + Math.abs(k) ** 1.35 * 1.7, foot: 70, tone: 1.8 + (k % 2) * 0.3, windows: 0 })
    P.spire(pen, 104, 2.6, 38, 6, 60, 2, 0)
    P.village(pen, 48, 92, 1141, { h: 4, roof: 2.6 })
    P.village(pen, 118, 138, 1142, { h: 4, roof: 2.6 })
  }),
  TR: seen("tr", [LOW, land(M.NEAR, hills(64, 2, 2), { shade: 0.7 })], (pen) => {
    P.village(pen, 0, 138, 1151, { h: 5, roof: 1.6 })
    P.mosque(pen, 74, 69, 27, 4)
    P.shaft(pen, 124, 48, 68, 3, 3.4, 1.4)
    P.poly(pen, [120, 48, 124, 40, 128, 48], 0.7)
    for (const [x, y, r] of [[34, 38, 4.4], [112, 30, 3.6], [128, 24, 2.6]] as const) balloon(pen, x, y, r)
    P.promenade(pen, 1, 138)
    P.riverboat(pen, 100, 14)
  }),

  // África e Oriente Médio
  EG: seen("eg", [LOW, sand([-10, 64, 30, 62, 60, 65, 100, 63, 150, 65])], (pen) => {
    P.pyramid(pen, 104, 23, 40, 68)
    P.pyramid(pen, 66, 29, 31, 69)
    P.pyramid(pen, 34, 13, 53, 69)
    each(pen, P.palm, 0, 138, 12, 12, 1161)
    P.trees(pen, 0, 138, 1.4, 1162)
    P.sail(pen, 50, SHORE, 18)
    P.sail(pen, 118, SHORE, 14, -1)
  }),
  MA: seen("ma", [snowy, sand([-10, 63, 30, 65, 70, 62, 110, 65, 150, 62])], (pen) => {
    // A casbá: cubos de barro com ameias.
    for (let n = 0; n < 11; n++) {
      const x = 48 + n * 6.4
      const top = 60 - (1 - Math.abs(n - 5) / 6) * 12 - hash(n, 1171) * 4
      pen.block({ x, w: 7.5, top, foot: 70, tone: 1.4, windows: 0.4, seed: n })
      for (const d of [0, 5.6]) pen.block({ x: x + d, w: 1.8, top: top - 1.6, foot: top, tone: 1.5, windows: 0 })
    }
    pen.block({ x: 31, w: 6, top: 36, foot: 70, tone: 1.8, windows: 0.2, seed: 5 })
    pen.block({ x: 32.6, w: 2.8, top: 31, foot: 36, tone: 1.9, windows: 0 })
    pen.dome(34, 31, 1.4, 1.8, M.CITY, 1.2)
    each(pen, P.palm, 0, 138, 11, 13, 1172)
    P.trees(pen, 0, 138, 1.4, 1173)
  }),
  ZA: seen("za", [land(M.DIST, [-10, 60, 60, 61, 150, 58]), land(M.HERO, [-10, 64, 16, 60, 26, 48, 30, 43, 33, 49, 40, 52, 46, 39, 50, 36, 92, 35.5, 97, 39, 103, 53, 108, 49, 114, 44, 119, 50, 130, 61, 150, 66], MESA)], (pen) => {
    P.row(pen, { from: 34, to: 112, m: M.CITY, tone: 0.9, seed: 1181, w: 3.4, roof: (x) => 9 + 4 * Math.sin(x / 7) })
    P.village(pen, 0, 34, 1182, { h: 3.6 })
    P.trees(pen, 0, 138, 2.4, 1183)
    P.promenade(pen, 1, 138)
  }),
  MG: seen("mg", [LOW, field(68)], (pen) => {
    each(pen, baobab, 0, 138, 19, 34, 1191)
    P.trees(pen, 0, 138, 1.6, 1192)
    P.hut(pen, 62, 70, 9, 7)
  }),
  AE: seen("ae", [sand([-10, 65, 40, 64, 80, 66, 150, 64])], (pen) => {
    skyline(pen, 1201, 15, 0)
    P.row(pen, { from: 58, to: 112, m: M.CITY, tone: 0.8, seed: 1202, w: 4, roof: (x) => 16 + 7 * Math.sin(x / 6) })
    for (const [w, top] of [[9, 52], [7, 42], [5, 33], [3, 25], [1.4, 18]] as const) pen.block({ x: 84 - w / 2, w, top, tone: 1.3, windows: 0.8, seed: w })
    pen.line([84, 11, 84, 18], M.CITY, 0.8, 1, 0.01)
    // A vela de concreto na água.
    P.shape(pen, 32, 48, 42, SHORE, M.CITY, (x, y) => {
      const t = (y - 42) / 29
      const w = 13 * Math.sqrt(t)
      return x < 33 + w ? [Math.floor(y * 2) % 4 ? 2.5 : 1.4, (x - 33 - w / 2) / 6, 1, Math.floor(y * 2) % 4 ? 9 : 0.1] : null
    })
    each(pen, P.palm, 100, 138, 8, 11, 1203)
    P.mosque(pen, 122, 70, 11, 2, 2)
    P.promenade(pen, 50, 138)
  }),
  IL: seen("il", [land(M.DIST, hills(60, 2, 6)), land(M.NEAR, hills(62, 1.4, 8), { shade: 1 })], (pen) => {
    P.village(pen, 0, 138, 1211, { h: 5, roof: 0.6, foot: 62 })
    pen.block({ x: 64, w: 20, top: 52, foot: 62, tone: 1.6, windows: 0.4 })
    P.shape(pen, 65, 83, 40, 52, M.CITY, (x, y) => {
      const u = (x - 74) / (8.4 * Math.sqrt(Math.max(0.01, 1 - ((52 - y) / 12) ** 2)))
      return Math.abs(u) > 1 ? null : [2.3 + u * 0.2, u * 1.3, 1.1, P.flood(x, y, 0.2 + (52 - y) / 14)]
    })
    pen.line([74, 36, 74, 40], M.CITY, 1.4)
    P.wall(pen, Math.min(0, pen.left), Math.max(138, pen.right) - Math.min(0, pen.left), 62, 70, 1.8)
    for (const x of [30, 48, 100, 118]) P.cypress(pen, x, 70, 15)
    P.trees(pen, 0, 138, 1.8, 1212)
  }),

  // Ásia e Oceania
  JP: seen("jp", [land(M.HERO, [-10, 65, 10, 61, 26, 54.5, 40, 46.5, 50, 38.5, 57, 32, 59.5, 30, 62, 30.6, 65, 30.2, 67.5, 31.5, 75, 38, 86, 46.5, 98, 54, 114, 60, 150, 66], { shade: 1.05, fold: 4, relief: 0.8, grain: 1.2, rough: 0.35, snow: 42 }), field(67)], (pen) => {
    P.village(pen, 0, 138, 1221, { h: 3.6, roof: 3 })
    P.pagoda(pen, 104, 70, 5, 17, 5.4)
    for (const [x, h] of [[30, 15], [88, 13], [122, 16]] as const) P.tree(pen, x, 70, h, h * 0.5, 0.6, 1.9)
    P.trees(pen, 0, 138, 1.8, 1222)
    // O torii na água.
    for (const x of [49, 63]) pen.line([x, 53, x, SHORE], M.CITY, 0.9, 3, 0.1)
    pen.line([44, 51.6, 56, 53, 68, 51.6], M.CITY, 0.7, 3, 0.1)
    pen.block({ x: 47, w: 18, top: 57, foot: 58.4, tone: 1, flat: true, windows: 0 })
  }),
  CN: seen("cn", [land(M.DIST, [-10, 48, 12, 43, 28, 50, 50, 42, 70, 50, 92, 41, 114, 49, 150, 42]), land(M.HERO, [-10, 58, 16, 52, 36, 58, 58, 49, 78, 56, 100, 48, 120, 55, 150, 50], { shade: 0.7 }), field()], (pen) => {
    // A muralha segue a crista.
    const line = [0, 55, 16, 52, 36, 58, 58, 49, 78, 56, 100, 48, 120, 55, 138, 52]
    if (pen.left < 0) line.unshift(pen.left, 57)
    if (pen.right > 138) line.push(pen.right, 51)
    for (const q of [0, 1, 2, 3]) pen.line(line.map((v, i) => (i % 2 ? v - 0.6 + q * 0.5 : v)), M.CITY, q ? 1.7 : 2.7, 2)
    for (const [x, y] of [[16, 52], [58, 49], [100, 48], [36, 58]] as const) P.wall(pen, x - 2.6, 5.2, y - 4.4, y + 2, 1.9)
    P.pagoda(pen, 78, 70, 6, 15, 5)
    P.house(pen, 90, 16, 64, 70, 1.4, 4)
    P.trees(pen, 0, 138, 3, 1231)
    P.sail(pen, 40, SHORE, 13)
  }),
  KR: seen("kr", [land(M.DIST, [-10, 50, 24, 44, 46, 50, 72, 41, 96, 49, 122, 44, 150, 50]), field(66)], (pen) => {
    skyline(pen, 1241, 14, 0, 92, 140)
    P.shaft(pen, 116, 32, 60, 0.8, 1.4, 1.6, 0.4)
    P.shaft(pen, 116, 37, 41, 2.8, 2, 1.2, 0)
    for (const [w, y, h] of [[52, 65, 5], [36, 57, 5]] as const) {
      pen.block({ x: 58 - w * 0.4, w: w * 0.8, top: y - 3, foot: y + 5, tone: 1.1, windows: 0.9, seed: w })
      P.shape(pen, 58 - w / 2, 58 + w / 2, y - h, y, M.CITY, (x, py) => {
        const u = Math.abs(x - 58) / (w / 2)
        const top = y - h + Math.max(0, u - 0.55) * 7 - (u > 0.9 ? 1 : 0)
        return py > top && py < y - 0.6 - u * 1.4 + 1 ? [0.4, x < 58 ? -1 : 1, 1.1] : null
      })
    }
    P.trees(pen, 0, 138, 2.6, 1242)
    P.promenade(pen, 1, 138)
  }),
  IN: seen("in", [LOW], (pen) => {
    P.trees(pen, 0, 138, 3.6, 1251)
    pen.block({ x: 40, w: 64, top: 65, foot: 70, tone: 2.5, flat: true, windows: 0 })
    P.wing(pen, 54, 36, 52, 65, 2.4)
    P.shape(pen, 67, 77, 50, 65, M.CITY, (x, y) => {
      const u = Math.abs(x - 72) / 3.4
      return u < 1 && y > 53.5 + u * u * 3 ? [0.3, 0, 0, 0.03] : [2.7, 0, 0.5]
    })
    P.onion(pen, 72, 53, 8, 4, 2.3)
    for (const d of [-13, 13]) pen.dome(72 + d, 52, 3.4, 4.6, M.CITY, 2.2)
    for (const x of [42, 102]) {
      P.shaft(pen, x, 38, 66, 1.1, 1.7, 2.4, 0.4)
      pen.dome(x, 38, 1.7, 2.6, M.CITY, 2)
      for (const y of [46, 54]) pen.block({ x: x - 1.9, w: 3.8, top: y, foot: y + 0.8, tone: 2.8, windows: 0 })
    }
    for (const x of [30, 36, 110, 116]) P.cypress(pen, x, 70, 9)
    P.promenade(pen, 1, 138)
  }),
  NP: seen("np", [snowy, land(M.HERO, [-10, 62, 16, 53, 30, 46, 42, 40, 54, 30, 60, 23, 63, 21.5, 67, 26, 74, 36, 82, 37, 88, 32, 92, 31, 98, 38, 112, 50, 150, 60], { snow: 60, fold: 3.4, relief: 1.4 }), field(65)], (pen) => {
    P.village(pen, 0, 60, 1261, { h: 4, roof: 1.4 })
    pen.dome(92, 70, 13, 11, M.CITY, 2.4)
    pen.block({ x: 88.6, w: 6.8, top: 54, foot: 59.5, tone: 1.8, windows: 0 })
    for (const x of [90.6, 93.4]) pen.cell(x * 2, 112, M.CITY, 0.1, 0, 0, 0.02)
    P.poly(pen, [89, 54, 92, 43, 95, 54], 1.9, { lamp: 0.06 })
    for (const s of [-1, 1]) for (let k = 1; k < 12; k++) P.poly(pen, [92 + s * k * 2.6, 44 + k * 2, 92 + s * k * 2.6 + 1.3, 44 + k * 2, 92 + s * k * 2.6 + 0.6, 46 + k * 2], k % 2 ? 2.7 : 0.8)
    P.trees(pen, 0, 138, 1.6, 1262)
  }),
  TH: seen("th", [LOW], (pen) => {
    P.forest(pen, 0, 138, 4, 1271)
    const stupa = (x: number, h: number, half: number) => P.shape(pen, x - half, x + half, 70 - h, 70, M.CITY, (px, py) => {
      const t = (py - 70 + h) / h
      const u = (px - x) / (half * (t < 0.45 ? t * 0.3 + 0.03 : t < 0.75 ? 0.15 + ((t - 0.45) / 0.3) ** 0.6 * 0.5 : 0.68 + (t - 0.75) * 1.28))
      return Math.abs(u) > 1 ? null : [Math.floor(py * 2) % 4 ? 2.1 : 1.1, u * 1.2, 1.1, P.flood(px, py, 0.3 + (1 - t) * 0.8)]
    })
    stupa(42, 34, 10)
    stupa(100, 27, 8)
    stupa(114, 21, 6)
    for (const [w, y] of [[34, 62], [25, 57], [16, 52]] as const) P.poly(pen, [70 - w / 2, y + 2, 70, y - 9, 70 + w / 2, y + 2], y % 2 ? 0.6 : 1)
    pen.block({ x: 57, w: 26, top: 63, foot: 70, tone: 2.2, windows: 0.8 })
    P.promenade(pen, 1, 138)
    P.riverboat(pen, 120, 14)
  }),
  KH: seen("kh", [LOW], (pen) => {
    P.forest(pen, 0, 138, 5, 1281)
    P.wing(pen, 30, 82, 62, 70, 1.4)
    for (const [x, h, half] of [[71, 36, 6.5], [55, 27, 5], [87, 27, 5], [39, 20, 4], [103, 20, 4]] as const)
      P.shape(pen, x - half, x + half, 70 - h, 70, M.CITY, (px, py) => {
        const t = (py - 70 + h) / h
        const u = (px - x) / (half * Math.min(1, 0.12 + t ** 0.7 * 1.35))
        return Math.abs(u) > 1 ? null : [Math.floor(py * 2) % 3 ? 1.1 : 1.9, u * 1.2, 1, P.flood(px, py, 0.3 + (1 - t))]
      })
    each(pen, P.buriti, 0, 138, 17, 21, 1282)
    P.promenade(pen, 1, 138, 5)
  }),
  VN: seen("vn", [
    land(M.DIST, [-10, 56, 6, 50, 14, 49, 20, 62, 36, 64, 44, 48, 52, 46, 58, 60, 78, 63, 86, 49, 95, 48, 101, 62, 118, 60, 126, 47, 136, 48, 150, 60]),
    land(M.HERO, [-10, 74, 18, 73, 23, 55, 28, 44, 34, 42, 39, 52, 44, 72, 88, 74, 95, 58, 100, 42, 106, 37, 113, 41, 119, 58, 125, 73, 150, 75], { shade: 0.7, fold: 3, relief: 1.2 })], (pen) => {
    // Juncos de velas nervuradas.
    for (const [x, h] of [[66, 24], [84, 15], [50, 13]] as const) {
      for (const [d, k] of [[-0.35, 0.75], [0.12, 1]] as const)
        P.shape(pen, x + d * h, x + d * h + h * 0.42, SHORE - h * k, SHORE - 2.4, M.CITY, (px, py) => {
          const t = (py - SHORE + h * k) / (h * k)
          return px - x - d * h < h * 0.42 * Math.sqrt(t) ? [Math.floor(py * 2) % 5 ? 1.5 : 0.4, 0.9, 1] : null
        })
      P.poly(pen, [x - h * 0.55, SHORE - 3.4, x + h * 0.65, SHORE - 3, x + h * 0.5, SHORE, x - h * 0.4, SHORE], 0.4, { lamp: 9 })
    }
  }),
  ID: seen("id", [LOW, land(M.HERO, [-10, 66, 60, 65, 78, 56, 92, 42, 99, 35, 102, 34, 106, 34.5, 109, 36, 117, 46, 132, 58, 150, 64], { shade: 0.8, fold: 3 })], (pen) => {
    P.crown(pen, 108, 30, 6, 2.4, 2.4)
    P.crown(pen, 115, 26.5, 8, 2.8, 2.5)
    // O templo em terraços, com sinos de pedra.
    P.pyramid(pen, 54, 28, 47, 70, 6, 5)
    for (const [y, half, n] of [[50, 6, 2], [54, 11, 4], [58, 15, 5], [62, 19, 6]] as const)
      for (let k = 0; k <= n; k++) pen.dome(54 - half + (2 * half * k) / n, y + 1, 1.3, 2.4, M.CITY, 1.9)
    pen.dome(54, 47, 4.4, 6, M.CITY, 1.8)
    pen.line([54, 36, 54, 41], M.CITY, 1.4)
    each(pen, P.palm, 0, 138, 10, 13, 1291)
    P.trees(pen, 0, 138, 3, 1292)
  }),
  MY: seen("my", [land(M.DIST, hills(57, 2, 2))], (pen) => {
    skyline(pen, 1301, 14, 8)
    for (const x of [66, 80]) {
      for (const [w, top] of [[9, 44], [7, 35], [4.6, 29], [2, 25]] as const) pen.block({ x: x - w / 2, w, top, tone: 1.7, windows: 0.8, seed: w })
      pen.line([x, 18, x, 25], M.CITY, 1.4, 1, 0.01)
    }
    pen.block({ x: 70, w: 6, top: 50, foot: 52, tone: 2.2, windows: 0.9 })
    P.forest(pen, 0, 138, 3.6, 1302)
    P.promenade(pen, 1, 138)
  }),
  SG: seen("sg", [LOW], (pen) => {
    skyline(pen, 1311, 18, 0)
    for (const x of [48, 62, 76]) pen.block({ x, w: 7, top: 42, tone: 1.4, windows: 0.8, seed: x })
    P.poly(pen, [42, 42, 44, 38.6, 90, 38.6, 96, 40, 88, 42], 2.4, { lamp: 0.05 })
    // As superárvores.
    for (const [x, h] of [[104, 26], [114, 20], [123, 28], [131, 18]] as const) {
      P.shaft(pen, x, 70 - h, 70, 0.8, 1.2, 1, 0.4)
      for (let k = -4; k <= 4; k++) pen.line([x, 70 - h * 0.72, x + k * 0.7, 70 - h * 0.9, x + k * h * 0.075, 70 - h], M.CITY, 1.2, 1, 0.1)
    }
    P.trees(pen, 0, 138, 2.6, 1312)
    P.promenade(pen, 1, 138)
  }),
  AU: seen("au", [LOW], (pen) => {
    skyline(pen, 1321, 14, 0, -2, 52)
    P.row(pen, { from: -2, to: 44, m: M.CITY, tone: 0.8, seed: 1322, w: 4, roof: (x) => 16 + 6 * Math.sin(x / 6) })
    // A ponte em arco.
    P.shape(pen, 66, 130, 40, 62, M.CITY, (x, y) => {
      const u = (x - 98) / 32
      const a = 61 - 20 * (1 - u * u)
      const b = 61 - 15 * (1 - u * u)
      if (Math.abs(y - a) < 0.7 || Math.abs(y - b) < 0.6) return [1, u, 1, 0.08]
      if (y > a && y < b) return (Math.floor(x * 2) + Math.floor(y * 2)) % 4 === 0 ? [0.8, u, 0.8] : null
      return y > b && Math.floor(x * 2) % 6 === 0 ? [1.4, 0, 0.4] : null
    })
    pen.block({ x: 58, w: Math.max(82, pen.right - 58), top: 60.5, foot: 62, tone: 1.2, flat: true, windows: 0 })
    for (const x of [64, 128]) pen.block({ x, w: 5, top: 50, tone: 1.9, windows: 0 })
    // A ópera: cascas brancas.
    pen.block({ x: 44, w: 42, top: 67.5, tone: 1.8, flat: true, windows: 0 })
    for (const [x, h, d] of [[82, 8, -1], [73, 18, 1], [62, 15, 1], [52, 11, 1]] as const)
      P.shape(pen, x - h * 0.7, x + h * 0.7, 67.5 - h, 67.5, M.CITY, (px, py) => {
        const t = (67.5 - py) / h
        const q = ((px - x) * d) / h
        const back = -0.6 + 1.1 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))
        const mouth = 0.25 + 0.25 * t
        if (q < back || q > mouth) return null
        // A boca da concha fica na sombra e separa uma casca da outra.
        return q > mouth - 0.13 ? [0.3, 0, 0, 0.3] : [2.9, (q - 0.1) * d * 1.5, 0.9, 9]
      })
    P.promenade(pen, 1, 42)
  }),
  NZ: seen("nz", [snowy, peak(46, 25), land(M.NEAR, hills(64, 2.4, 4), { shade: 1, relief: 0.8, rough: 0.2 })], (pen) => {
    // Ovelhas no pasto e samambaias-árvore.
    for (let k = 0; k < 14; k++) {
      const x = 44 + k * 6 + hash(k, 1331) * 4
      P.boulder(pen, x, 69 + hash(k, 1332), 1.7, 2, 2.9)
      pen.cell(Math.round(x * 2) + 4, 136, M.CITY, 0.3, 0, 0)
    }
    each(pen, P.buriti, 0, 40, 8, 13, 1333)
    P.trees(pen, 0, 138, 1.2, 1334)
  }),
}

/* Regiões --------------------------------------------------------------------------------------*/

const REGIONS: Record<string, Scenery> = {
  // Vila europeia: igreja, telhados e colinas.
  europa: seen("europa", [land(M.DIST, hills(55, 2.6, 1)), field(65)], (pen) => {
    clockTower(pen, 70, 7, 42, 13, 70, 1.8)
    P.house(pen, 73, 17, 58, 70, 1.8, 6)
    P.village(pen, 0, 64, 1401, { h: 6, w: 6.5, roof: 4 })
    P.village(pen, 92, 138, 1402, { h: 6, w: 6.5, roof: 4 })
    P.trees(pen, 0, 138, 2.4, 1403)
    stoneBridge(pen, 98, 140, 66, 12)
  }),
  // Leste europeu: castelo no morro e cúpulas em bulbo.
  leste: seen("leste", [land(M.DIST, hills(54, 2.6, 3)), land(M.HERO, [-10, 65, 50, 63, 76, 58, 84, 52, 108, 51, 118, 56, 150, 62], { shade: 0.7 }), field(66)], (pen) => {
    castle(pen, 96, 52, 11)
    for (const [x, half, body] of [[34, 3.2, 14], [42, 4.2, 21], [50, 3.2, 14]] as const) P.onion(pen, x, 70, half, body)
    P.village(pen, 0, 28, 1411, { h: 5.4, roof: 3.6 })
    P.village(pen, 56, 138, 1412, { h: 5.4, roof: 3.6 })
    P.pines(pen, 0, 138, 5, 1413)
  }),
  // Norte: lago, pinheiros e casas de madeira.
  norte: seen("norte", [land(M.DIST, hills(57, 1.6, 5)), field(66)], (pen) => {
    P.pines(pen, 0, 138, 16, 1421)
    P.pines(pen, 0, 138, 9, 1422, 3)
    for (const [x, w] of [[50, 10], [66, 8], [96, 10]] as const) P.house(pen, x, w, 64, 70, 0.9, 4)
    P.spire(pen, 82, 5, 54, 12, 70, 2.2, 0.2)
  }),
  // Alpes: serra nevada e chalés.
  alpes: seen("alpes", [snowy, peak(47, 30), field(65)], (pen) => {
    P.pines(pen, 0, 138, 8, 1431)
    for (const [x, w] of [[34, 12], [50, 10], [98, 12]] as const) P.house(pen, x, w, 64, 70, 1.5, 4)
    P.onion(pen, 80, 70, 2.8, 14)
    P.trees(pen, 0, 138, 1.6, 1432)
  }),
  // Mediterrâneo e Bálcãs: casario branco na encosta, ciprestes e veleiros.
  mediterraneo: seen("mediterraneo", [RIDGE, land(M.NEAR, [-10, 58, 24, 53, 56, 56, 86, 60, 108, 66, 120, 73, 150, 75], { shade: 1 })], (pen) => {
    P.village(pen, 22, 80, 1441, { h: 5, foot: 59 })
    P.village(pen, 0, 100, 1442, { h: 5, foot: 64.5 })
    P.oldtown(pen, 0, 108, 1443, 64, 5)
    P.spire(pen, 56, 5, 40, 7, 66, 2, 0.2)
    for (const x of [30, 72, 88, 100]) P.cypress(pen, x, 68, 14)
    P.promenade(pen, 1, 110)
    P.lighthouse(pen, 128, 69.5, 15)
    P.boulder(pen, 128, SHORE, 6, 2)
    P.sail(pen, 114, SHORE, 12)
  }),
  // Savana: acácias, cabanas e o monte ao longe.
  savana: seen("savana", [land(M.HERO, [-10, 64, 30, 61, 50, 53, 62, 44, 68, 41, 82, 41, 88, 45, 100, 54, 120, 61, 150, 64], { snow: 46, shade: 1.3, fold: 5 }), field(67)], (pen) => {
    each(pen, acacia, 0, 138, 24, 19, 1451)
    P.trees(pen, 0, 138, 1.4, 1452)
    // Girafas.
    for (const [x, h, d] of [[72, 17, 1], [82, 13, 1], [104, 15, -1]] as const) {
      P.boulder(pen, x, 70 - h * 0.36, h * 0.2, h * 0.22, 1.7)
      pen.line([x + d * h * 0.14, 70 - h * 0.5, x + d * h * 0.3, 70 - h, x + d * h * 0.44, 70 - h * 0.95], M.CITY, 1.5, 2)
      for (const q of [-0.14, 0.14]) pen.line([x + q * h, 70 - h * 0.38, x + q * h, 70], M.CITY, 1.2, 2)
    }
    P.hut(pen, 50, 70, 8, 6)
    P.hut(pen, 59, 70, 7, 5)
  }),
  // África úmida: floresta, rio e casas de palha.
  tropico: seen("tropico", [LOW, field(66)], (pen) => {
    P.forest(pen, 0, 138, 7, 1461)
    P.tree(pen, 44, 70, 33, 14, 0.5)
    for (const [x, w, h] of [[66, 12, 9], [79, 10, 7.5], [90, 13, 9.5]] as const) P.hut(pen, x, 70, w, h)
    each(pen, P.palm, 98, 138, 9, 18, 1462)
    P.poly(pen, [54, 69.6, 72, 69.6, 69, SHORE, 57, SHORE], 2.2)
  }),
  // Sahel: baobás, areia e a mesquita de barro.
  sahel: seen("sahel", [LOW, sand([-10, 65, 30, 63, 70, 66, 110, 63, 150, 65])], (pen) => {
    P.shape(pen, 56, 100, 46, 70, M.CITY, (x, y) => {
      const u = ((x - 56) % 11) - 5.5
      const tower = Math.abs(u) < 2.6 * Math.min(1, (y - 46) / 12 + 0.35)
      if (y < 57 && !tower) return null
      if (y < 57 + Math.abs(((x - 56) % 2.75) - 1.4) && !tower) return null
      const stick = Math.floor(y * 2) % 8 === 0 && Math.floor(x * 2) % 3 === 0
      return [stick ? 0.2 : tower ? 1.8 : 1.4, tower ? u / 2.4 : x < 78 ? -0.7 : 0.7, 1, P.flood(x, y, 0.5 + (70 - y) / 24)]
    })
    for (const [x, h] of [[34, 30], [118, 34]] as const) baobab(pen, x, 70, h)
    P.village(pen, 0, 26, 1471, { h: 4, roof: 0.4 })
    P.trees(pen, 0, 138, 1.2, 1472)
  }),
  // Deserto: dunas, palmeiras, muralha e minarete.
  deserto: seen("deserto", [land(M.DIST, hills(56, 2, 8), MESA), sand([-10, 60, 20, 55, 40, 62, 70, 64, 96, 58, 112, 54, 128, 61, 150, 58], 77), sand([-10, 66, 40, 64, 80, 67, 120, 64, 150, 66])], (pen) => {
    P.mosque(pen, 74, 70, 21, 2)
    P.wall(pen, 34, 24, 62, 70, 1.8)
    P.wall(pen, 94, 20, 62, 70, 1.8)
    for (const x of [36, 56, 94, 112]) P.wall(pen, x - 2.6, 5.2, 57, 70, 1.8)
    each(pen, P.palm, 0, 34, 7, 13, 1481)
    each(pen, P.palm, 114, 138, 7, 13, 1482)
    P.trees(pen, 0, 138, 1.2, 1483)
  }),
  // Ásia central: estepe, tendas e serra nevada.
  estepe: seen("estepe", [snowy, land(M.NEAR, hills(64, 1.6, 6), { shade: 1.2, rough: 0.2, relief: 0.6, grain: 0 })], (pen) => {
    for (const [x, w] of [[42, 14], [60, 18], [82, 13], [116, 15]] as const) {
      pen.block({ x: x - w / 2, w, top: 65, foot: 70, tone: 2.5, windows: 0 })
      pen.dome(x, 65.2, w / 2 + 0.4, w * 0.24, M.CITY, 2.2)
      pen.block({ x: x - 1, w: 2, top: 66, foot: 70, tone: 0.4, windows: 0 })
      pen.cell(x * 2, 136, M.CITY, 0.4, 0, 0, 0.02)
    }
    P.mosque(pen, 100, 70, 15, 2, 1.6)
    P.trees(pen, 0, 138, 1, 1491)
  }),
  // Sul e sudeste da Ásia: estupa, arrozais e palmeiras.
  asia: seen("asia", [land(M.DIST, hills(55, 3, 7)), land(M.NEAR, [-10, 60, 24, 62, 60, 66, 100, 62, 124, 57, 150, 59], { shade: 1 })], (pen) => {
    P.shape(pen, 84, Math.max(138, pen.right), 57, 70, M.CITY, (x, y) => {
      const edge = 66 - (Math.min(x, 128) - 84) * 0.2
      return y > edge && (y + Math.sin(x / 9)) % 2.4 < 1 ? [2.5, 0.6, 0.8] : null
    })
    P.pagoda(pen, 56, 70, 4, 18, 6)
    pen.dome(80, 70, 9, 9, M.CITY, 2.3)
    P.poly(pen, [77.4, 62, 80, 46, 82.6, 62], 2.1, { lamp: 0.05 })
    each(pen, P.palm, 0, 48, 8, 16, 1501)
    P.stilts(pen, 96, 120, 1502)
    P.trees(pen, 0, 138, 2, 1503)
  }),
  // Ilhas: vulcão verde, coqueiros e cabanas na água.
  ilhas: seen("ilhas", [LOW, land(M.HERO, [-10, 74, 34, 73, 48, 64, 60, 50, 68, 38, 73, 34, 78, 36, 84, 45, 90, 43, 96, 50, 110, 65, 122, 73, 150, 75], { shade: 0.6, fold: 3, relief: 1.4 })], (pen) => {
    P.trees(pen, 50, 114, 3, 1511)
    each(pen, P.palm, 48, 112, 7, 14, 1512)
    for (const x of [22, 32, 42]) {
      P.hut(pen, x, 67, 8, 6)
      for (const d of [-3, 0, 3]) pen.line([x + d, 67, x + d, SHORE], M.CITY, 0.3)
    }
    pen.block({ x: 18, w: 36, top: 67, foot: 67.8, tone: 1.7, flat: true, windows: 0 })
    P.sail(pen, 126, SHORE, 15)
  }),
  // Caribe e América Central: casas coloridas, igreja, vulcão e palmeiras.
  caribe: seen("caribe", [land(M.HERO, [-10, 67, 40, 64, 70, 58, 86, 46, 94, 37, 98, 36, 103, 39, 112, 50, 126, 60, 150, 66], { shade: 0.8, fold: 3 }), field(67)], (pen) => {
    P.church(pen, 58, 70, 20, 2)
    P.oldtown(pen, 0, 46, 1521, 61, 5)
    P.oldtown(pen, 70, 112, 1522, 62, 5)
    each(pen, P.palm, 0, 138, 9, 14, 1523)
    P.trees(pen, 0, 138, 1.8, 1524)
    P.promenade(pen, 1, 116)
    P.sail(pen, 124, SHORE, 13)
  }),
  // Polos: gelo, montanhas e casas coloridas.
  gelo: seen("gelo", [land(M.DIST, [-10, 48, 20, 42, 50, 49, 86, 41, 120, 47, 150, 42], { snow: 50 }), land(M.HERO, [-10, 60, 20, 56, 44, 62, 70, 52, 88, 47, 110, 58, 150, 60], { snow: 57, shade: 0.5 })], (pen) => {
    for (const [x, h, w] of [[104, 17, 10], [122, 24, 13], [90, 8, 8]] as const) P.poly(pen, [x - w, SHORE, x - w * 0.6, SHORE - h * 0.6, x - w * 0.1, SHORE - h, x + w * 0.4, SHORE - h * 0.7, x + w, SHORE], 2.6)
    P.village(pen, 26, 76, 1531, { h: 4, roof: 3 })
  }),
}

const BY_REGION: Record<string, string> = {
  europa: "BE LU CZ SK HU PL AD MC SM VA LI IM JE GG",
  leste: "UA BY MD RO BG RS LT LV EE",
  norte: "SE FI DK AX FO",
  alpes: "AT SI GE AM",
  mediterraneo: "HR ME AL MK BA XK MT CY GI",
  savana: "KE TZ UG RW BI ZM ZW MW MZ BW NA SZ LS AO ET SO SS ER",
  tropico: "CD CG GA GQ CM CF NG GH CI LR SL GN TG BJ ST",
  sahel: "ML BF NE TD SN GM GW MR SD",
  deserto: "SA YE OM QA BH KW IQ IR SY JO LB PS DZ TN LY DJ EH PK AF",
  estepe: "KZ KG TJ TM UZ MN AZ",
  asia: "MM LA BD LK BT PH BN TL TW HK MO KP",
  ilhas: "FJ PG SB VU NC PF WS AS TO TV KI NR FM MH PW GU MP CK NU TK WF PN NF CX CC MV SC MU RE YT KM CV SH IO",
  caribe: "GT HN SV NI CR PA BZ DO HT JM PR TT BB BS LC VC GD DM AG KN AI AW CW BQ SX MF BL GP MQ MS TC VG VI KY BM GY SR GF",
  gelo: "GL AQ SJ FK GS PM TF BV HM",
}
for (const [region, codes] of Object.entries(BY_REGION)) for (const c of codes.split(" ")) COUNTRIES[c] ??= REGIONS[region] as Scenery

export { COUNTRIES }
