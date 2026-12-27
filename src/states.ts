// Uma cena por estado, para as cidades que não são capital: a paisagem que o estado tem de mais seu.
// O Distrito Federal usa a cena de Brasília.
import * as P from "./parts.ts"
import { hash, M, type Pen, type Plane, type Scenery } from "./scene.ts"

const { SHORE, land, bank, hills, sand } = P
const BANK = bank([-10, 94, 14, 98, 50, 102, 100, 103, 150, 98])
const LOW = land(M.DIST, [-10, 63, 30, 62, 70, 63.5, 110, 62, 150, 63], { rough: 0.6 })
/** Paredão de topo reto. */
const MESA = { fold: 2.4, relief: 1.35, rough: 0.6 }
/** Terra baixa na beira da água. */
const field = (y = 68) => land(M.NEAR, hills(y, 0.8), { shade: 0.8, rough: 0.5, relief: 0.8 })
const state = (id: string, planes: Plane[], draw?: (pen: Pen) => void): Scenery => ({ id: `uf-${id}`, planes: [...planes, BANK], draw })
/** Coqueirais e buritizais: posições e alturas sorteadas. */
const grove = (pen: Pen, one: (pen: Pen, x: number, foot: number, h: number, lean?: number) => void, from: number, to: number, gap: number, h: number, seed: number, foot = 70) => {
  const [a, b] = P.reach(pen, from, to)
  for (let k = Math.ceil(a / gap); k * gap < b; k++) one(pen, k * gap + hash(k, seed) * gap * 0.7, foot, h * (0.7 + hash(k, seed + 1) * 0.6), k % 2 ? 1.3 : -1.3)
}

export const STATES: Record<string, Scenery> = {
  // Seringueiras altas, a casa do ribeirinho e a canoa.
  AC: state("ac", [LOW], (pen) => {
    P.forest(pen, 0, 138, 8, 601)
    for (const [x, h] of [[30, 34], [84, 38], [122, 30]] as const) P.tree(pen, x, 70, h, h * 0.36, 0.55)
    P.stilts(pen, 48, 72, 602)
    P.poly(pen, [96, 69.6, 112, 69.6, 109, SHORE, 99, SHORE], 2.2)
    P.statue(pen, 103, 69.8, 5)
  }),
  // O coqueiral do Gunga, a falésia e as jangadas na lagoa.
  AL: state("al", [LOW, land(M.RANGE, [-10, 60, 20, 58, 60, 56, 100, 57.5, 118, 63, 128, 72, 150, 75], { ...MESA, shade: 1.7 })], (pen) => {
    grove(pen, P.palm, 0, 112, 4.6, 15, 611)
    grove(pen, P.palm, 22, 104, 6, 21, 612)
    P.sail(pen, 116, SHORE, 17)
    P.sail(pen, 132, SHORE, 12, -1)
  }),
  // Palafitas e açaizeiros na foz do Amazonas.
  AP: state("ap", [LOW], (pen) => {
    P.forest(pen, 0, 138, 6, 621)
    grove(pen, P.buriti, 0, 138, 7, 19, 622)
    P.stilts(pen, 26, 92, 623)
    pen.block({ x: 24, w: 74, top: 68.5, foot: 69.2, tone: 1.9, flat: true, windows: 0 })
    P.riverboat(pen, 106, 20)
  }),
  // A samaúma acima da floresta alagada e o barco regional.
  AM: state("am", [LOW], (pen) => {
    P.forest(pen, 0, 138, 9, 631)
    // As raízes tabulares abrem o pé da árvore.
    P.poly(pen, [42, 40, 45, 40, 47, 62, 52, SHORE, 35, SHORE, 40, 62], 1.1)
    P.crown(pen, 43.5, 37, 21, 8, 0.4, 5)
    P.crown(pen, 31, 42, 10, 4.5, 0.3, 6)
    P.crown(pen, 57, 43, 11, 4.5, 0.3, 8)
    P.tree(pen, 112, 70, 30, 12, 0.5)
    P.riverboat(pen, 72, 26)
    P.hut(pen, 126, 70, 11, 9)
  }),
  // O Morro do Pai Inácio e as mesas da Chapada Diamantina.
  BA: state("ba", [
    land(M.DIST, [-10, 50, 8, 47, 22, 47.5, 28, 56, 66, 58, 74, 49, 78, 47, 96, 47.5, 104, 56, 150, 58]),
    land(M.HERO, [-10, 70, 20, 66, 34, 58, 39, 40, 42, 37.5, 62, 37, 66, 40, 70, 56, 88, 63, 96, 60, 101, 49, 104, 47, 124, 47.5, 128, 58, 140, 64, 150, 66], MESA),
    field(),
  ], (pen) => {
    P.trees(pen, 0, 138, 2.6, 641)
    for (const [x, h] of [[24, 9], [82, 11], [118, 8]] as const) P.cactus(pen, x, 70, h)
  }),
  // Os monólitos de Quixadá, com a Galinha Choca, e as eólicas.
  CE: state("ce", [
    LOW,
    land(M.HERO, [-10, 72, 26, 70, 34, 62, 38, 50, 42, 41, 46, 38, 50, 41, 53, 48, 57, 50, 62, 44, 66, 43, 71, 52, 76, 64, 84, 70, 100, 71, 106, 62, 112, 54, 118, 56, 124, 68, 150, 72], { shade: 1.2, fold: 5, relief: 0.9, rough: 0.4, grain: 1.2 }),
    field(69),
  ], (pen) => {
    P.poly(pen, [38, 50, 34.5, 47.5, 39.5, 45.5], 1.1, { n: -1 })
    for (const [x, h] of [[86, 25], [96, 20], [130, 27]] as const) P.turbine(pen, x, 70, h, x)
    for (const [x, h] of [[24, 12], [30, 8], [78, 10], [104, 13]] as const) P.cactus(pen, x, 70, h)
    P.village(pen, 48, 70, 651, { h: 3.4, roof: 1.6 })
  }),
  // A Pedra Azul, com o lagarto subindo por ela, e o cafezal.
  ES: state("es", [
    land(M.DIST, [-10, 55, 14, 51, 36, 56, 90, 57, 110, 50, 126, 53, 150, 51]),
    land(M.HERO, [-10, 68, 26, 65, 40, 60, 47, 48, 53, 36, 58, 30, 64, 28, 70, 30, 75, 38, 79, 50, 86, 60, 100, 64, 150, 67], { shade: 1.6, fold: 6, relief: 0.8, grain: 0, rough: 0.35 }),
    field(66),
  ], (pen) => {
    P.poly(pen, [71, 46, 73.5, 43, 74.5, 51, 77, 56, 74, 55, 73, 60, 71.5, 53], 2.8, { m: M.HERO, n: 1 })
    P.pines(pen, 0, 40, 9, 661)
    P.pines(pen, 96, 138, 9, 662)
    P.trees(pen, 0, 138, 2.6, 663)
    P.village(pen, 80, 96, 664, { h: 4, roof: 3 })
  }),
  // Pirenópolis: a igreja, o casario e os buritis, com a serra atrás.
  GO: state("go", [
    land(M.RANGE, [-10, 54, 12, 50, 30, 47, 42, 49, 60, 55, 78, 51, 94, 45.5, 108, 48, 126, 54, 150, 51], { shade: 1.3 }),
    field(66),
  ], (pen) => {
    P.church(pen, 48, 68, 24, 1.8)
    P.village(pen, 0, 34, 671, { h: 4.6 })
    P.village(pen, 63, 100, 672, { h: 4.6 })
    P.trees(pen, 0, 138, 2.4, 673)
    grove(pen, P.buriti, 104, 138, 6, 15, 674)
    P.tree(pen, 80, 70, 17, 7.5, 0.8, 1.8)
  }),
  // As dunas e lagoas dos Lençóis.
  MA: state("ma", [
    land(M.DIST, [-10, 60, 20, 57, 40, 60, 66, 56.5, 90, 59.5, 116, 56, 150, 59], { rough: 0.1, shade: 2.3 }),
    sand([-10, 62, 12, 57, 30, 52, 38, 51.5, 48, 59, 66, 63, 84, 57, 102, 50.5, 110, 50, 122, 59, 150, 62], 67),
    sand([-10, 66, 10, 67, 30, 65, 52, 57, 62, 54, 68, 53.5, 78, 63, 92, 68, 112, 66.5, 130, 60, 150, 58], 74),
    sand([-10, 70, 30, 72, 60, 70, 84, 67.5, 96, 69, 120, 72, 150, 70], 81),
  ], (pen) => {
    for (const [x, h] of [[24, 9], [27, 12], [31, 8]] as const) P.palm(pen, x, 69.5, h)
  }),
  // A Chapada dos Guimarães, o Véu de Noiva e a mata no pé.
  MT: state("mt", [
    land(M.DIST, [-10, 49, 30, 48.5, 70, 49, 110, 47.5, 150, 48.5], MESA),
    land(M.HERO, [-10, 42, 20, 41, 46, 40, 58, 41, 62, 43, 66, 43, 70, 41, 88, 39.5, 96, 41, 100, 56, 112, 60, 120, 54, 124, 46, 150, 45], MESA),
  ], (pen) => {
    P.falls(pen, 62, 66, () => 43, 69)
    P.forest(pen, 0, 60, 5, 681)
    P.forest(pen, 69, 138, 5, 682)
    grove(pen, P.buriti, 104, 138, 7, 16, 683)
  }),
  // O Pantanal: ipês floridos, a água rasa e o tuiuiú.
  MS: state("ms", [LOW, land(M.NEAR, [-10, 67, 30, 68, 60, 70, 74, 73, 88, 73, 100, 70, 150, 67], { shade: 0.8, rough: 0.4 })], (pen) => {
    P.trees(pen, 0, 138, 3.6, 691)
    for (const [x, h] of [[28, 22], [50, 28], [122, 25]] as const) P.tree(pen, x, 70, h, h * 0.42, 0.75, 1.9)
    grove(pen, P.buriti, 104, 138, 9, 16, 693)
    // Tuiuiús em pé na água.
    for (const [x, h, d] of [[74, 15, 1], [94, 12, -1]] as const) {
      pen.line([x, SHORE, x, SHORE - h * 0.45], M.CITY, 0.4)
      pen.line([x + d, SHORE, x + d, SHORE - h * 0.45], M.CITY, 0.4)
      P.boulder(pen, x, SHORE - h * 0.4, h * 0.3, h * 0.36, 2.9)
      pen.line([x + d * 2, SHORE - h * 0.6, x + d * 2.6, SHORE - h], M.CITY, 0.3, 2)
      pen.line([x + d * 2.8, SHORE - h, x + d * 5.4, SHORE - h * 0.9], M.CITY, 0.3)
    }
    P.poly(pen, [100, 69.8, 114, 69.8, 112, SHORE, 102, SHORE], 1.8)
  }),
  // Ouro Preto: igrejas em cada morro e o Itacolomi.
  MG: state("mg", [
    land(M.DIST, [-10, 53, 20, 49, 46, 51, 76, 48, 92, 42, 98, 38.5, 101, 36, 104, 38, 105.5, 41, 112, 44, 130, 50, 150, 49]),
    land(M.HERO, [-10, 60, 12, 55, 34, 51, 52, 55, 66, 62, 84, 59, 104, 55, 122, 58, 150, 61], { shade: 0.8, relief: 1, rough: 0.8 }),
  ], (pen) => {
    P.church(pen, 34, 54, 17, 1.8)
    P.church(pen, 106, 58, 15, 1.8)
    P.village(pen, 46, 62, 701, { foot: 61, h: 4 })
    P.village(pen, 82, 98, 702, { foot: 62, h: 4 })
    P.village(pen, 0, 26, 703, { foot: 62, h: 4 })
    P.village(pen, 116, 138, 704, { foot: 64, h: 4 })
    P.trees(pen, 0, 138, 3, 705)
    P.oldtown(pen, 0, 138, 706, 63.5, 5)
    P.church(pen, 70, 70, 20, 1.8)
  }),
  // Alter do Chão: a ponta de areia, as cabanas e o morro. E os búfalos do Marajó.
  PA: state("pa", [
    LOW, land(M.HERO, [-10, 68, 20, 68, 60, 68, 78, 64, 90, 56, 99, 50, 104, 49, 110, 53, 122, 62, 136, 67, 150, 68], { shade: 0.7, relief: 1 }),
    sand([-10, 68, 30, 68.5, 70, 69, 96, 70, 112, 73, 150, 75], 88),
  ], (pen) => {
    P.forest(pen, 0, 26, 6, 711)
    for (const x of [36, 48, 60]) {
      P.poly(pen, [x - 5, 64, x, 58, x + 5, 64], 0.9)
      for (const d of [-3.4, 0, 3.4]) pen.line([x + d, 64, x + d, 69.5], M.CITY, 0.4)
      pen.cell(x * 2 + 2, 131, M.CITY, 2, 0, 0, 0.02)
    }
    grove(pen, P.buriti, 66, 92, 7, 14, 712)
    for (const x of [74, 86]) {
      P.boulder(pen, x, 69, 3.4, 4, 0.3)
      P.boulder(pen, x + 3.6, 68, 1.5, 2.4, 0.3)
      pen.line([x + 2.6, 64.8, x + 3.6, 66, x + 5, 64.6], M.CITY, 2.2)
      for (const d of [-2, 2]) pen.line([x + d, 68, x + d, 70.5], M.CITY, 0.2, 2)
    }
    P.riverboat(pen, 112, 18)
  }),
  // O Lajedo de Pai Mateus, no Cariri: matacões redondos sobre a laje.
  PB: state("pb", [
    land(M.DIST, [-10, 60, 30, 57, 60, 60, 100, 56, 150, 59]),
    land(M.HERO, [-10, 69, 16, 66, 40, 61, 70, 58.5, 96, 60, 122, 65, 150, 69], { shade: 1.5, relief: 0.7, fold: 7, grain: 0, rough: 0.3 }),
  ], (pen) => {
    for (const [x, y, rx, ry] of [[36, 63, 6, 8], [52, 61.5, 8.5, 12], [70, 60, 6, 7], [86, 61, 10, 15], [104, 63, 5.5, 7], [118, 66, 7, 9], [26, 66, 3.5, 4.5]] as const) P.boulder(pen, x, y, rx, ry, 1.2)
    // O Capacete, oco por baixo.
    P.shape(pen, 80, 92, 55, 61, M.CITY, (x, y) => (Math.hypot((x - 86) / 5.5, (y - 61) / 4.5) < 1 ? [0.1, 0, 0] : null))
    for (const [x, h] of [[44, 9], [96, 11], [128, 10], [22, 8]] as const) P.cactus(pen, x, 70, h)
    P.trees(pen, 0, 138, 1.8, 721)
  }),
  // As Cataratas do Iguaçu, entre araucárias.
  PR: state("pr", [
    land(M.DIST, [-10, 47, 40, 46, 90, 47, 150, 46], { rough: 0.8 }),
    land(M.HERO, [-10, 49, 30, 49.5, 56, 51, 70, 52, 88, 51, 110, 49.5, 150, 49], { ...MESA, shade: 0.7 }),
  ], (pen) => {
    P.shape(pen, pen.left, pen.right, 46, 51, M.CITY, (x, y) => {
      const top = 48.5 - hash(Math.round(x), 731) * 1.8 - Math.sin(x / 5)
      return y > top && y < 50 + Math.abs(Math.sin(x / 30)) ? [0.3 + hash(Math.round(x * 2), Math.round(y * 2)) * 0.4, Math.sin(x / 2), 0.9] : null
    })
    const top = (x: number) => 50 + 2 * Math.exp(-(((x - 72) / 26) ** 2))
    for (const [a, b, y] of [[30, 36, 71], [39, 50, 60], [41, 52, 71], [55, 64, 71], [66, 82, 71], [85, 92, 61], [84, 95, 71], [98, 104, 71], [108, 118, 71], [124, 130, 71]] as const) P.falls(pen, a, b, top, y)
    for (const [a, b] of [[38, 53], [83, 96]] as const) P.trees(pen, a, b, 1.6, a)
    P.trees(pen, 0, 28, 4, 732)
    P.trees(pen, 120, 138, 4, 733)
    P.araucaria(pen, 23, 70, 34)
    P.araucaria(pen, 134, 70, 31)
    P.araucaria(pen, 6, 70, 26)
  }),
  // O sertão: casario de platibanda, a igrejinha, mandacarus e a serra.
  PE: state("pe", [
    land(M.RANGE, [-10, 56, 16, 52, 30, 54, 56, 57, 72, 50, 80, 47, 98, 47.5, 106, 55, 128, 57, 150, 53], { ...MESA, shade: 1.5 }),
    field(67),
  ], (pen) => {
    P.church(pen, 66, 69, 22, 2)
    for (let n = 0, x = Math.min(0, pen.left); x < Math.max(138, pen.right); n++) {
      const w = 6 + hash(n, 741) * 2
      if (x + w < 54 || x > 78) {
        const top = 62.5 - hash(n, 742) * 1.5
        // Fachadas com platibanda recortada, uma cor em cada.
        P.house(pen, x, w, top, 70, [2.2, 0.8, 1.6][n % 3], 0)
        P.poly(pen, [x, top, x, top - 1.5, x + w * 0.3, top - 1.5, x + w * 0.5, top - 3.2, x + w * 0.7, top - 1.5, x + w, top - 1.5, x + w, top], [1.4, 2.6, 0.7][n % 3] as number)
      }
      x += w + 0.3
    }
    for (const [x, h] of [[28, 16], [98, 18], [130, 14]] as const) P.cactus(pen, x, 70, h)
    // Bandeirinhas de São João.
    for (const [a, b] of [[34, 57], [75, 98]] as const)
      for (let x = a; x < b; x += 1.5) {
        const y = 55 + 3 * (1 - (((x - a) / (b - a)) * 2 - 1) ** 2)
        P.poly(pen, [x, y, x + 1, y, x + 0.5, y + 1.8], Math.round(x) % 2 ? 2.6 : 1, { lamp: 0.2 })
      }
  }),
  // A Pedra Furada da Serra da Capivara.
  PI: state("pi", [
    land(M.DIST, [-10, 53, 20, 52, 50, 54, 92, 51, 130, 52, 150, 53], MESA),
    land(M.RANGE, [-10, 57, 14, 55, 30, 60, 100, 62, 112, 52, 118, 50, 150, 51], MESA),
    land(M.HERO, [-10, 74, 34, 70, 42, 60, 46, 44, 52, 36, 60, 33, 72, 33.5, 82, 37, 87, 46, 91, 60, 98, 70, 150, 74], { ...MESA, shade: 1.1 }),
  ], (pen) => {
    // O furo deixa ver o céu do outro lado.
    P.shape(pen, 54, 78, 41, 58, M.SKY, (x, y) => (((x - 66) / 9.5) ** 2 + ((y - 50) / 7.5) ** 2 < 1 ? [0, 0, 0] : null))
    P.trees(pen, 0, 138, 2.6, 751)
    for (const [x, h] of [[30, 13], [100, 11], [122, 15]] as const) P.cactus(pen, x, 70, h)
  }),
  // O Dedo de Deus e a Serra dos Órgãos.
  RJ: state("rj", [
    land(M.DIST, [-10, 54, 12, 48, 30, 52, 60, 55, 84, 50, 108, 47, 126, 52, 150, 49]),
    land(M.HERO, [-10, 66, 14, 60, 26, 52, 32, 45, 35, 44, 38, 50, 42, 49, 46, 42, 49, 40.5, 52, 48, 56, 47, 60, 41, 63, 40, 66, 47, 70, 46, 73.5, 38, 75, 29, 76.5, 25, 78.5, 25.5, 80, 32, 82, 42, 88, 50, 104, 58, 150, 66], { shade: 1, fold: 3.6, rough: 0.5 }),
    field(66),
  ], (pen) => {
    P.forest(pen, 0, 138, 4.4, 761)
    P.village(pen, 94, 122, 762, { h: 5, roof: 3.4 })
    P.pines(pen, 122, 138, 11, 763)
    P.church(pen, 108, 70, 15, 1.8)
  }),
  // As dunas de Genipabu, o cajueiro e as eólicas.
  RN: state("rn", [
    LOW,
    sand([-10, 58, 14, 54, 34, 58, 56, 61, 80, 54, 96, 48, 108, 46, 124, 52, 150, 56], 95),
    sand([-10, 62, 20, 65, 40, 62, 58, 56, 68, 54, 74, 55, 86, 65, 108, 69, 130, 66, 150, 64], 102),
  ], (pen) => {
    for (const [x, h] of [[26, 28], [38, 23], [118, 30], [132, 25]] as const) P.turbine(pen, x, 69, h, x)
    // O cajueiro se deita e ocupa o lugar de uma mata inteira.
    for (const [x, r] of [[82, 7], [92, 9], [103, 8]] as const) P.crown(pen, x, 66, r, 4.6, 0.3, x)
    grove(pen, P.palm, 46, 74, 8, 13, 771)
    P.sail(pen, 54, SHORE, 13)
  }),
  // As ruínas de São Miguel das Missões na coxilha, com araucárias.
  RS: state("rs", [
    land(M.DIST, hills(59, 1.6, 4), { rough: 0.3 }),
    land(M.NEAR, [-10, 66, 20, 63.5, 50, 65, 84, 66, 110, 63, 150, 65.5], { shade: 1.1, rough: 0.2, relief: 0.6, grain: 0 }),
  ], (pen) => {
    P.shape(pen, 44, 86, 32, 70, M.CITY, (x, y) => {
      const ragged = hash(Math.round(x), 781) * 1.6
      const tower = x > 74
      const u = Math.abs(x - 58) / 14
      const top = tower ? 34 + ragged : u < 1 ? 45 + u * u * 6 + ragged : 99
      if (y < top) return null
      const c = tower ? Math.abs(x - 80) : Math.abs(((x - 44) % 9.33) - 4.67)
      const arch = tower ? c < 2 && ((y > 39 && y < 45) || (y > 50 && y < 56)) : (c < 2.2 && y > 58 + c * c * 0.4) || (c < 1.3 && y > 50 && y < 54.5)
      if (arch) return [0.15, 0, 0, 0.12]
      const course = Math.floor(y * 2) % 5 === 0
      return [(course ? 0.9 : 1.6) + (hash(Math.round(x), Math.round(y)) - 0.5) * 0.5, tower ? (x < 80 ? -1 : 1) : x < 58 ? -0.8 : 0.8, 1, P.flood(x, y, 0.35 + (70 - y) / 50)]
    })
    P.araucaria(pen, 28, 70, 29)
    P.araucaria(pen, 104, 70, 25)
    P.araucaria(pen, 118, 70, 34)
    P.trees(pen, 0, 40, 2.4, 782)
    P.trees(pen, 90, 138, 2.4, 783)
  }),
  // A ponte de ferro da Madeira-Mamoré na floresta.
  RO: state("ro", [LOW], (pen) => {
    P.forest(pen, 0, 138, 9, 791)
    for (let k = 0, x = 34; x < 104; x += 23, k++) {
      // Vãos de treliça sobre pilares de pedra.
      for (let q = 0; q < 23; q += 0.5) {
        const y = 62 - 9 * Math.sqrt(1 - ((q - 11.5) / 11.5) ** 2 * 0.8)
        pen.cell(Math.round((x + q) * 2), Math.round(y * 2), M.CITY, 2.7, q < 11.5 ? -1 : 1, 1.1, k % 2 ? 9 : 0.06)
        pen.cell(Math.round((x + q) * 2), Math.round(y * 2) + 1, M.CITY, 1.6, 0, 0.4)
      }
      for (let q = 2; q < 22; q += 4) pen.line([x + q, 55, x + q + 2, 62, x + q + 4, 55], M.CITY, 2.2)
      pen.block({ x: x - 1.5, w: 3, top: 63, tone: 1.6, windows: 0 })
    }
    pen.block({ x: 24, w: 90, top: 62, foot: 63.4, tone: 2.2, flat: true, windows: 0 })
    P.tree(pen, 118, 70, 34, 13, 0.55)
    P.poly(pen, [60, 69.8, 72, 69.8, 70, SHORE, 62, SHORE], 2.2)
  }),
  // O Monte Roraima acima das nuvens.
  RR: state("rr", [
    land(M.DIST, [-10, 58, 6, 48, 9, 44, 24, 43.5, 28, 50, 34, 57, 96, 58, 112, 49, 116, 45, 134, 45.5, 140, 54, 150, 58], MESA),
    land(M.HERO, [-10, 68, 26, 63, 38, 54, 42, 36, 45, 31.5, 60, 30.5, 80, 31, 94, 32, 98, 37, 102, 53, 116, 62, 150, 67], { ...MESA, shade: 1 }),
    land(M.NEAR, hills(66, 1.2, 3), { shade: 1.2, rough: 0.3, relief: 0.7 }),
  ], (pen) => {
    P.falls(pen, 57, 58.5, () => 33, 58)
    P.falls(pen, 84, 85.5, () => 34, 60)
    // Uma faixa de nuvem na cintura do monte.
    for (const [x, y, r] of [[36, 55, 9], [50, 56.5, 12], [72, 55.5, 13], [94, 56, 12], [108, 57, 8]] as const) P.crown(pen, x, y, r, 1.8, 2.6, x)
    grove(pen, P.buriti, 0, 138, 13, 12, 801)
    P.hut(pen, 74, 70, 13, 9)
    P.hut(pen, 60, 70, 9, 6.5)
  }),
  // Casas de enxaimel no vale e a serra com araucárias.
  SC: state("sc", [
    land(M.DIST, [-10, 51, 16, 47, 40, 51, 62, 46, 90, 50, 116, 45, 150, 49]),
    land(M.RANGE, [-10, 58, 24, 54, 50, 58, 84, 57, 108, 52, 130, 56, 150, 54], { shade: 1 }),
    field(66),
  ], (pen) => {
    P.pines(pen, 0, 138, 7, 811)
    P.spire(pen, 88, 6, 48, 17, 70, 1.8, 0.4)
    P.house(pen, 90, 15, 60, 70, 1.9, 5)
    for (const [x, w, h, r] of [[24, 15, 11, 8], [42, 12, 9, 7], [57, 17, 13, 9], [110, 14, 11, 8]] as const) P.house(pen, x, w, 70 - h, 70, 2.5, r, true)
    P.araucaria(pen, 130, 70, 29)
    P.trees(pen, 0, 22, 3, 812)
    P.promenade(pen, 1, 138, 5)
  }),
  // O interior: a fazenda de café, a estação e o trem, com canaviais nas colinas.
  SP: state("sp", [
    land(M.DIST, hills(57, 1.8, 7), { rough: 0.3 }),
    land(M.RANGE, [-10, 60, 20, 57, 44, 61, 78, 58, 104, 55, 130, 59, 150, 57], { shade: 1.4, fold: 1.4, relief: 1.4, grain: 0, rough: 0.2 }),
    field(66),
  ], (pen) => {
    P.church(pen, 34, 70, 19, 1.9)
    P.village(pen, 0, 23, 821, { h: 5 })
    // A casa da fazenda, comprida, com o terreiro e a tulha.
    P.wing(pen, 50, 30, 61, 70, 2.3)
    P.poly(pen, [48, 61, 53, 56.5, 77, 56.5, 82, 61], 0.6)
    for (const x of [92, 99, 106]) {
      P.shaft(pen, x, 52, 70, 3, 3, 2, 0.3)
      pen.dome(x, 52, 3, 2.4, M.CITY, 1.2)
    }
    for (const x of [27, 45, 86, 114]) P.buriti(pen, x, 70, 17)
    P.trees(pen, 0, 138, 2.2, 822)
    // O trem passa na beira.
    pen.block({ x: Math.min(0, pen.left), w: Math.max(138, pen.right) - pen.left, top: 70, foot: SHORE, tone: 0.3, flat: true, windows: 0 })
    for (let k = 0; k < 4; k++) pen.block({ x: 98 + k * 9, w: 8.4, top: 65.5, foot: 70, tone: k ? 1.5 : 0.6, flat: true, windows: 0.95, seed: k })
  }),
  // O cânion do Xingó e o catamarã.
  SE: state("se", [
    land(M.DIST, [-10, 55, 40, 54, 80, 56, 150, 54], MESA),
    land(M.RANGE, [-10, 48, 30, 47, 46, 48, 52, 56, 58, 71, 78, 72, 84, 58, 88, 50, 112, 48, 150, 47], { ...MESA, shade: 1.4 }),
    land(M.NEAR, [-10, 40, 20, 41, 32, 42, 38, 48, 42, 66, 46, 73, 98, 74, 102, 62, 106, 45, 112, 41, 150, 39], { ...MESA, shade: 1 }),
  ], (pen) => {
    for (const [x, y, h] of [[24, 42, 7], [31, 43, 5], [116, 42, 8], [128, 41, 6]] as const) P.cactus(pen, x, y, h)
    P.poly(pen, [58, 68.6, 84, 68.6, 82, SHORE, 60, SHORE], 2.6)
    pen.block({ x: 62, w: 17, top: 65, foot: 68.6, tone: 1.4, flat: true, windows: 0.9 })
    pen.block({ x: 60, w: 21, top: 63.8, foot: 65, tone: 2.6, flat: true, windows: 0 })
    P.poly(pen, [69, 71, 77, 71, 73, 70], 1)
  }),
  // O Jalapão: a serra do Espírito Santo, as dunas alaranjadas e os buritis.
  TO: state("to", [
    land(M.RANGE, [-10, 53, 16, 52, 22, 58, 36, 60, 44, 46, 48, 43.5, 74, 42.5, 98, 43, 103, 47, 110, 58, 126, 60, 132, 53, 150, 52], { ...MESA, shade: 1.3 }),
    sand([-10, 66, 24, 66, 46, 62, 62, 56.5, 72, 55, 82, 60, 94, 65.5, 114, 63, 126, 59, 150, 63], 109),
    field(69),
  ], (pen) => {
    grove(pen, P.buriti, 0, 54, 6.5, 19, 841)
    grove(pen, P.buriti, 100, 138, 6, 16, 842)
    P.trees(pen, 0, 138, 1.7, 843)
  }),
}
