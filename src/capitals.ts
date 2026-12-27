// As capitais que completam o mapa do Brasil. As oito primeiras estão em cities.ts.
// São composições: os marcos aparecem juntos numa vista só, não na posição real.
import type { City } from "./cities.ts"
import * as P from "./parts.ts"
import { hash, M, type Pen, type Plane } from "./scene.ts"

const { SHORE, land, bank, hills } = P
const BANK = bank([-10, 95, 14, 98.5, 50, 102, 100, 102.5, 150, 98])
const LOW = land(M.DIST, [-10, 63, 30, 62, 70, 63.5, 110, 62, 150, 63], { rough: 0.6 })

const capital = (id: string, name: string, state: string, latitude: number, longitude: number, planes: Plane[], draw: (pen: Pen) => void): City => ({
  id, planes: [...planes, BANK], draw,
  place: { id: Math.round(-latitude * 1000 - longitude * 10), name, region: `${state}, Brasil`, latitude, longitude },
})
/** Prédios ao fundo e à frente. */
const skyline = (pen: Pen, seed: number, far = 9, near = 0, from = -2, to = 140) => {
  P.row(pen, { from, to, m: M.FARCITY, tone: 1.3, seed, w: 2.8, roof: (x) => far + far * 0.35 * Math.sin(x / 9 + seed) })
  if (near) P.row(pen, { from, to, m: M.CITY, tone: 0.65, seed: seed + 9, w: 3.8, roof: (x) => near + near * 0.35 * Math.sin(x / 7 + seed) })
}
const palms = (pen: Pen, at: number[], h = 10) => at.forEach((x, i) => P.palm(pen, x, 70, h * (0.8 + hash(i, x) * 0.4), i % 2 ? -1.2 : 1.2))

export const CAPITALS: City[] = [
  // Ponte Aracaju–Barra, os arcos da Orla de Atalaia e a catedral.
  capital("aracaju", "Aracaju", "Sergipe", -10.91, -37.05, [LOW], (pen) => {
    skyline(pen, 311, 8, 0, -2, 66)
    P.trees(pen, 0, 66, 3.4, 312)
    P.church(pen, 28, 69, 16)
    for (const x of [44, 51, 58]) {
      P.shape(pen, x - 3.4, x + 3.4, 55, 70, M.CITY, (px, py) => {
        const u = (px - x) / 3.4
        const top = 55 + 7 * (1 - Math.sqrt(1 - u * u))
        const hole = Math.abs(u) < 0.62 && py > 58 + 6 * (1 - Math.sqrt(Math.max(0, 1 - (u / 0.62) ** 2)))
        return py < top || hole ? null : [2.7, u * 1.2, 1.1, 0.04]
      })
    }
    palms(pen, [21, 39.5, 64], 11)
    P.promenade(pen, 1, 67)
    P.deck(pen, 66, 140, 62, 7)
    P.stayed(pen, [88, 116], 37, 62, 13, "H", 8)
  }),
  // Ver-o-Peso, com as quatro torres de ferro, o casario e os barcos.
  capital("belem", "Belém", "Pará", -1.455, -48.5, [LOW], (pen) => {
    skyline(pen, 321, 15, 0)
    P.oldtown(pen, 0, 40, 322, 60)
    P.church(pen, 28, 66, 19)
    // Theatro da Paz.
    P.temple(pen, 104, 22, 56, 70, 4, 3.2)
    P.wing(pen, 101, 28, 61, 70)
    P.trees(pen, 90, 101, 6, 323)
    P.trees(pen, 130, 140, 6, 324)
    // O mercado de ferro.
    P.shape(pen, 48, 86, 54, 70, M.CITY, (x, y) => {
      const u = Math.abs(x - 67) / 19
      const roof = 54 + u * 5
      if (y < roof) return null
      if (y < 60.5) return [Math.floor(x * 2) % 4 ? 1.7 : 0.9, x < 67 ? -0.9 : 0.9, 1.05]
      const c = (x - 48) % 3
      return c < 0.7 ? [2.2, 0, 0.2] : [0.3, 0, 0, 0.03 + hash(Math.floor(x / 3), 3) * 0.3]
    })
    for (const x of [49, 85]) P.spire(pen, x, 5.4, 52, 13, 70, 1.8, 0.8)
    for (const x of [58, 76]) P.spire(pen, x, 3, 54, 8, 60, 1.8, 0.6)
    P.promenade(pen, 1, 138)
    P.sail(pen, 92, SHORE, 13)
    P.sail(pen, 43, SHORE, 10, -1)
  }),
  // Ponte dos Macuxis, a catedral em forma de maloca e a serra ao longe.
  capital("boa-vista", "Boa Vista", "Roraima", 2.82, -60.67,
    [land(M.DIST, [-10, 62, 20, 60, 44, 57, 60, 56, 74, 59, 96, 61, 120, 57, 150, 60])], (pen) => {
      skyline(pen, 331, 5, 0, -2, 84)
      P.trees(pen, 0, 84, 4.5, 332)
      // Catedral Cristo Redentor: um grande telhado redondo em pé.
      P.shape(pen, 28, 52, 46, 70, M.CITY, (x, y) => {
        const u = (x - 40) / 12
        const t = (y - 46) / 24
        if (Math.abs(u) > Math.sqrt(t) * 0.98) return null
        const rib = Math.abs(((u / Math.sqrt(t)) * 4 + 8.5) % 1 - 0.5) < 0.16
        const door = Math.abs(u) < 0.16 && y > 60
        return [door ? 0.1 : rib ? 2.6 : 1, u * 1.2, 1, door ? 0.02 : rib ? P.flood(x, y, 1 - t * 0.7) : 9]
      })
      pen.line([40, 39, 40, 46], M.CITY, 1.8)
      pen.line([38.4, 41, 41.6, 41], M.CITY, 1.8)
      // Monumento ao Garimpeiro.
      pen.block({ x: 61, w: 7, top: 64, foot: 70, tone: 1.6, windows: 0 })
      P.statue(pen, 64.5, 64, 11)
      pen.line([61, 58, 69, 60.5], M.CITY, 1.4)
      for (const x of [23, 56, 74, 80]) P.buriti(pen, x, 70, 10 + hash(x, 2) * 4)
      P.promenade(pen, 1, 84)
      P.deck(pen, 82, 140, 63, 6.5, 2, 1.4)
    }),
  // O obelisco, o relógio da 14, o Bioparque Pantanal e os ipês.
  capital("campo-grande", "Campo Grande", "Mato Grosso do Sul", -20.45, -54.62, [LOW], (pen) => {
    skyline(pen, 341, 12)
    P.trees(pen, 0, 138, 4.6, 342)
    P.poly(pen, [27, 70, 28.4, 40, 30, 36, 31.6, 40, 33, 70], 2.2, { lamp: 0.06 })
    pen.block({ x: 24, w: 12, top: 67, foot: 70, tone: 1.4, windows: 0 })
    pen.block({ x: 47, w: 5, top: 48, foot: 70, tone: 1.5, windows: 0.1, seed: 4 })
    pen.dome(49.5, 48, 3, 2.4, M.CITY, 1)
    P.shape(pen, 47.6, 51.4, 49.5, 53.3, M.CITY, (x, y) => (Math.hypot(x - 49.5, y - 51.4) < 1.8 ? [2.9, 0, 0, 0.01] : null))
    // Bioparque: uma elipse comprida sobre um pé recuado.
    pen.block({ x: 74, w: 40, top: 65, foot: 70, tone: 0.5, flat: true, windows: 0.8, seed: 8 })
    P.shape(pen, 66, 122, 54, 66, M.CITY, (x, y) => {
      const u = (x - 94) / 28
      const v = (y - 60) / 6
      if (u * u + Math.abs(v) ** 2.2 > 1) return null
      const rib = Math.floor((x - 66) * 2 + v * 3) % 6 === 0
      return [rib ? 1.1 : 2.3, u * 1.3, 0.95 - v * 0.3, v > 0.5 ? 0.04 : 9]
    })
    for (const [x, h] of [[60, 14], [128, 16], [40, 10]] as const) P.tree(pen, x, 70, h, h * 0.42, 0.8, 1.7)
    P.promenade(pen, 1, 138, 4)
  }),
  // A catedral de duas torres, a ponte Sérgio Motta e os paredões da Chapada.
  capital("cuiaba", "Cuiabá", "Mato Grosso", -15.6, -56.1,
    [land(M.RANGE, [-10, 52, 10, 51, 26, 52, 30, 58, 48, 60, 62, 52, 66, 50, 92, 50.5, 96, 57, 110, 59, 122, 51, 150, 50],
      { fold: 2.4, relief: 1.3, rough: 0.7, shade: 1.3 })], (pen) => {
      skyline(pen, 351, 9)
      P.trees(pen, 0, 80, 4.4, 352)
      for (const x of [29, 47]) {
        P.spire(pen, x, 6, 42, 6, 70, 1.5, 0.35)
        P.shape(pen, x - 2, x + 2, 44, 48, M.CITY, (px, py) => (Math.hypot(px - x, py - 46) < 1.7 ? [2.9, 0, 0, 0.01] : null))
      }
      P.poly(pen, [31.5, 57, 38, 50, 44.5, 57, 44.5, 70, 31.5, 70], 1.7)
      P.shape(pen, 35, 41, 57, 70, M.CITY, (x, y) => (Math.abs(x - 38) < 1.6 && y > 63 ? [0.1, 0, 0, 0.02] : Math.hypot(x - 38, y - 58.5) < 1.6 ? [0.3, 0, 0, 0.02] : null))
      palms(pen, [58, 64, 72], 12)
      P.promenade(pen, 1, 80)
      P.deck(pen, 78, 140, 62.5, 8)
      P.stayed(pen, [104], 34, 62.5, 24, "A", 11)
    }),
  // A ponte Hercílio Luz entre a ilha e o continente.
  capital("florianopolis", "Florianópolis", "Santa Catarina", -27.6, -48.55, [
    land(M.DIST, [-10, 57, 14, 53, 36, 55, 58, 60, 86, 61, 104, 56, 122, 51, 138, 53, 150, 55]),
    land(M.RANGE, [-10, 58, 8, 59, 22, 64, 32, 70, 50, 74, 96, 74, 108, 66, 120, 58, 134, 55, 150, 57], { shade: 1.1 }),
  ], (pen) => {
    P.row(pen, { from: 108, to: 140, m: M.CITY, tone: 0.9, seed: 361, w: 3.2, roof: (x) => 12 + 4 * Math.sin(x / 5) })
    P.row(pen, { from: -2, to: 28, m: M.CITY, tone: 0.9, seed: 362, w: 3.2, roof: () => 9 })
    P.promenade(pen, 1, 29)
    P.promenade(pen, 107, 138)
    for (const [a, b] of [[24, 42], [98, 116]] as const) {
      pen.block({ x: a, w: b - a, top: 58, foot: 59.5, tone: 1.2, flat: true, windows: 0 })
      for (let x = a + 1; x < b; x += 4) pen.line([x, 59, x + 2, SHORE], M.CITY, 0.9), pen.line([x + 4, 59, x + 2, SHORE], M.CITY, 0.9)
    }
    pen.block({ x: 24, w: 92, top: 58, foot: 59.5, tone: 1.3, flat: true, windows: 0 })
    P.suspension(pen, 46, 94, 34, 58, 20, true)
    P.sail(pen, 70, SHORE, 8)
  }),
  // A Beira-Mar de prédios altos, a catedral de agulhas, a ponte dos Ingleses e as jangadas.
  capital("fortaleza", "Fortaleza", "Ceará", -3.72, -38.54, [LOW], (pen) => {
    P.row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.4, seed: 371, w: 3, roof: (x) => 15 + 6 * Math.sin(x / 12 + 1) })
    P.row(pen, { from: 104, to: 140, m: M.CITY, tone: 0.9, seed: 372, w: 4, roof: (x) => 20 + 6 * Math.sin(x / 6) })
    for (const x of [30, 46]) {
      P.spire(pen, x, 5, 47, 14, 70, 1.4, 0.3)
      for (const d of [-2.6, 2.6]) pen.line([x + d, 42, x + d, 48], M.CITY, 1.2)
    }
    P.poly(pen, [32, 57, 38, 47, 44, 57, 44, 70, 32, 70], 1.6)
    P.shape(pen, 35, 41, 52, 70, M.CITY, (x, y) => (Math.hypot(x - 38, y - 56) < 2 ? [0.4, 0, 0, 0.01] : Math.abs(x - 38) < 1.3 && y > 63 ? [0.1, 0, 0, 0.02] : null))
    palms(pen, [21, 54, 60, 73, 86, 96, 110, 124, 134], 11)
    P.promenade(pen, 1, 138)
    // A ponte de madeira que avança no mar.
    pen.block({ x: 100, w: 36, top: 66, foot: 67, tone: 1.9, flat: true, windows: 0 })
    for (let x = 101; x < 136; x += 3) pen.line([x, 67, x, SHORE], M.CITY, 0.3)
    P.sail(pen, 64, SHORE, 21)
    P.sail(pen, 82, SHORE, 16, -1)
    P.sail(pen, 94, SHORE, 12)
  }),
  // O Centro Cultural Oscar Niemeyer, a torre do relógio e os prédios do Setor Bueno.
  capital("goiania", "Goiânia", "Goiás", -16.68, -49.25, [LOW], (pen) => {
    P.row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.35, seed: 381, w: 2.8, roof: (x) => 17 + 6 * Math.sin(x / 11) })
    P.trees(pen, 0, 138, 4.8, 382)
    // Torre do relógio, art déco.
    for (const [w, top] of [[7, 60], [5, 46], [3.4, 42], [1.4, 38]] as const) pen.block({ x: 32 - w / 2, w, top, foot: 70, tone: 1.9, windows: 0 })
    P.shape(pen, 30, 34, 47.5, 51.5, M.CITY, (x, y) => (Math.hypot(x - 32, y - 49.5) < 1.8 ? [2.9, 0, 0, 0.01] : null))
    // Três Raças: três figuras que erguem um pilar.
    pen.block({ x: 48.6, w: 1.8, top: 43, foot: 68, tone: 1.6, windows: 0 })
    for (const x of [45, 49.5, 54]) P.statue(pen, x, 68, 10)
    pen.block({ x: 42, w: 15, top: 68, foot: 70, tone: 1.4, windows: 0 })
    // Niemeyer: o cilindro sobre um pé, a pirâmide e a cúpula.
    pen.block({ x: 70, w: 6, top: 62, foot: 70, tone: 0.8, windows: 0 })
    P.shape(pen, 62, 84, 53, 63, M.CITY, (x, y) => {
      const u = (x - 73) / 11
      return [y < 54.3 || y > 61.7 ? 2.8 : 0.5, u * 1.3, 0.95, y > 55.5 && y < 60 ? 0.05 + hash(Math.floor(x), 3) * 0.4 : 9]
    })
    P.pyramid(pen, 100, 14, 45, 70)
    P.shape(pen, 98, 102, 60, 70, M.CITY, (x, y) => (Math.abs(x - 100) < (y - 60) * 0.2 ? [0.1, 0, 0, 0.02] : null))
    pen.dome(126, 70, 9, 8, M.CITY, 2.3)
    pen.block({ x: 58, w: 78, top: 69.4, foot: 70, tone: 2.7, flat: true, windows: 0 })
    P.promenade(pen, 1, 138, 4)
  }),
  // A Estação Cabo Branco, o farol da ponta mais oriental e a falésia.
  capital("joao-pessoa", "João Pessoa", "Paraíba", -7.12, -34.86, [
    LOW, land(M.NEAR, [-10, 68, 40, 69, 62, 70, 70, 66, 76, 57, 82, 54, 96, 53, 124, 53, 136, 54.5, 141, 62, 146, 73, 156, 76], { shade: 1.4, fold: 2.4, relief: 1, rough: 0.6 }),
  ], (pen) => {
    skyline(pen, 391, 9, 0, -2, 74)
    // Hotel Tambaú: o anel baixo na areia.
    P.shape(pen, 30, 64, 63.5, 70, M.CITY, (x, y) => {
      const u = (x - 47) / 17
      const top = 63.5 + 1.6 * u * u
      if (y < top) return null
      return [y < top + 1 ? 2.8 : Math.floor(x * 2) % 4 === 0 ? 1.9 : 0.5, u * 1.3, 0.95, y > top + 2 && Math.floor(x * 2) % 4 ? 0.1 + hash(Math.floor(x / 2), 2) : 9]
    })
    palms(pen, [22, 28, 66, 71], 11)
    P.trees(pen, 80, 88, 2.4, 392)
    P.crown(pen, 118, 53, 6, 3)
    P.crown(pen, 127, 55, 5, 3)
    // Estação: a torre de vidro facetada, mais larga no alto.
    P.shaft(pen, 97, 44, 55, 5.4, 4.6, 2.7)
    P.shape(pen, 87, 107, 36, 45, M.CITY, (x, y) => {
      const u = (x - 97) / 10
      const facet = Math.floor((u + 1) * 3)
      return [y < 37 || y > 44 ? 2.8 : 0.7 + (facet % 2) * 0.5, u * 1.3, 1, y > 38 && y < 43 && hash(Math.floor(x), Math.floor(y / 2)) > 0.4 ? 0.06 : 9]
    })
    // Farol do Cabo Branco: triangular, com as abas do sisal.
    P.poly(pen, [113, 54, 114.6, 36, 116.4, 36, 118, 54], 2.4)
    P.poly(pen, [109.5, 48, 115.5, 43, 121.5, 48, 115.5, 46.5], 0.8)
    pen.cell(231, 71, M.CITY, 2.8, 0, 0, 0.001)
    P.promenade(pen, 1, 76)
  }),
  // A Fortaleza de São José, o Marco Zero do Equador e as casas do rio.
  capital("macapa", "Macapá", "Amapá", 0.03, -51.07, [LOW], (pen) => {
    P.forest(pen, 0, 138, 5, 401)
    skyline(pen, 402, 5, 0, 70, 140)
    // Marco Zero: o obelisco com o furo por onde passa o sol dos equinócios.
    P.shape(pen, 27, 35, 38, 70, M.CITY, (x, y) => {
      const half = y < 46 ? 3.4 : 1.8
      const u = (x - 31) / half
      if (Math.abs(u) > 1 || Math.hypot(x - 31, y - 41.8) < 1.8) return null
      return [2.3, u * 1.2, 1, P.flood(x, y, 0.5 + (70 - y) / 40)]
    })
    // O forte: muralhas em estrela, com guaritas.
    P.wall(pen, 50, 78, 62.5)
    P.poly(pen, [44, SHORE, 48, 60, 62, 60, 66, SHORE], 1.5)
    P.poly(pen, [112, SHORE, 116, 60, 130, 60, 134, SHORE], 1.5)
    for (const x of [48, 62, 116, 130]) {
      pen.block({ x: x - 1.2, w: 2.4, top: 56, foot: 60.5, tone: 2, windows: 0 })
      pen.dome(x, 56, 1.5, 1.6, M.CITY, 1)
    }
    for (const x of [72, 84, 96]) P.house(pen, x, 9, 58, 62.5, 2, 2.6)
    P.promenade(pen, 1, 44)
    P.riverboat(pen, 74, 16)
  }),
  // Pajuçara: as jangadas, o farol da Ponta Verde e os coqueiros.
  capital("maceio", "Maceió", "Alagoas", -9.66, -35.73, [LOW], (pen) => {
    P.row(pen, { from: -2, to: 96, m: M.FARCITY, tone: 1.4, seed: 411, w: 3.2, roof: (x) => 12 + 4 * Math.sin(x / 9) })
    P.row(pen, { from: 34, to: 92, m: M.CITY, tone: 1, seed: 412, w: 4, roof: (x) => 13 + 3 * Math.sin(x / 5) })
    P.trees(pen, 0, 98, 3, 413)
    for (let x = 22, i = 0; x < 100; x += 6.5, i++) P.palm(pen, x, 70, 11 + hash(i, 414) * 7, i % 2 ? 1.6 : -1.4)
    // O Gogó da Ema: o coqueiro que dobrou e subiu de novo.
    pen.line([104, 70, 108, 63, 113, 62, 114.5, 57, 114, 50], M.CITY, 0.4, 2)
    for (const [dx, dy] of [[-5, 3], [-4.5, -0.5], [-2, -3], [2, -3], [4.5, -0.5], [5, 3]] as const)
      pen.line([114, 50, 114 + dx * 0.55, 49.5 + dy * 0.5, 114 + dx, 50 + dy], M.CITY, 0.35)
    P.promenade(pen, 1, 106)
    P.lighthouse(pen, 128, 70, 24, 2.2, 5)
    P.boulder(pen, 128, SHORE, 6, 2)
    P.sail(pen, 92, SHORE, 14)
    P.sail(pen, 76, SHORE, 10, -1)
  }),
  // O Teatro Amazonas, a ponte do Rio Negro e os barcos regionais.
  capital("manaus", "Manaus", "Amazonas", -3.12, -60.02, [LOW], (pen) => {
    skyline(pen, 421, 10, 0, -2, 84)
    P.forest(pen, 0, 84, 4, 422)
    // O teatro: corpo rosado, colunas, frontão e a cúpula de escamas.
    pen.block({ x: 28, w: 40, top: 56, foot: 70, tone: 1.5, turn: 0.5, windows: 0.5, seed: 5 })
    P.temple(pen, 38, 20, 53, 70, 4, 3.4)
    pen.block({ x: 41, w: 14, top: 46, foot: 50, tone: 1.9, windows: 0.9, seed: 6 })
    P.shape(pen, 39, 57, 34, 46, M.CITY, (x, y) => {
      const u = (x - 48) / (8.4 * Math.sqrt(1 - ((46 - y) / 12) ** 2))
      if (Math.abs(u) > 1) return null
      return [(Math.floor(x) + Math.floor(y)) % 2 ? 0.7 : 1.9, u * 1.25, 1.05, P.flood(x, y, 0.35 + (46 - y) / 14)]
    })
    pen.block({ x: 46.6, w: 2.8, top: 31, foot: 34.5, tone: 2.2, windows: 1 })
    pen.line([48, 27, 48, 31], M.CITY, 1.4, 1, 0.01)
    P.promenade(pen, 1, 84)
    P.deck(pen, 82, 140, 62, 6)
    P.stayed(pen, [110], 33, 62, 20, "A", 10)
    P.riverboat(pen, 74, 15)
  }),
  // A ponte Newton Navarro, o Forte dos Reis Magos e o Morro do Careca.
  capital("natal", "Natal", "Rio Grande do Norte", -5.79, -35.21, [
    LOW,
    land(M.HERO, [-10, 74, 88, 74, 98, 68, 106, 58, 114, 48, 120, 45, 127, 46, 136, 50, 150, 55], { shade: 0.8, fold: 5, relief: 0.8, rough: 0.7 }),
  ], (pen) => {
    skyline(pen, 431, 9, 0, -2, 40)
    // A faixa de areia que dá nome ao morro.
    P.shape(pen, 100, 124, 47, 71, M.HERO, (x, y) => {
      const mid = 118 - (y - 47) * 0.42
      const half = 1.2 + (y - 47) * 0.13
      const u = (x - mid) / half
      return Math.abs(u) < 1 ? [2.8, 0.5, 0.8] : null
    })
    P.deck(pen, -2, 98, 59, 8)
    P.stayed(pen, [42, 74], 31, 59, 15.5, "H", 9)
    // O forte, uma estrela baixa na ponta da areia.
    P.wall(pen, 82, 22, 66, SHORE, 1.8)
    P.poly(pen, [79, SHORE, 82, 64.5, 87, SHORE], 2.1)
    P.poly(pen, [99, SHORE, 104, 64.5, 107, SHORE], 2.1)
    pen.block({ x: 90, w: 6, top: 62, foot: 66, tone: 2, windows: 0.5 })
    palms(pen, [128, 134], 9)
  }),
  // O Palácio Araguaia e seus arcos, a ponte no lago e a serra do Carmo.
  capital("palmas", "Palmas", "Tocantins", -10.18, -48.33,
    [land(M.RANGE, [-10, 54, 8, 50, 30, 47.5, 58, 47, 78, 48, 90, 53, 104, 51, 122, 47.5, 150, 48], { fold: 3, relief: 1.2, rough: 0.6, shade: 1.3 })], (pen) => {
      skyline(pen, 441, 7)
      P.trees(pen, 0, 138, 4, 442)
      // Dois andares de arcos e o globo dourado.
      P.shape(pen, 32, 82, 54, 70, M.CITY, (x, y) => {
        if (y < 55 || (y > 61.5 && y < 62.8)) return [2.8, x < 57 ? -0.6 : 0.6, 1.1]
        const low = y > 62.8
        const step = low ? 6.25 : 5
        const u = ((((x - 32) % step) / step) * 2 - 1) / 0.72
        const top = low ? 64 : 56.5
        const open = Math.abs(u) < 1 && y > top + 2.4 * (1 - Math.sqrt(1 - u * u))
        return open ? [0.25, 0, 0, 0.08 + hash(Math.floor((x - 32) / step), low ? 1 : 2) * 0.4] : [2.2, x < 57 ? -0.7 : 0.7, 0.95]
      })
      pen.block({ x: 50, w: 14, top: 51, foot: 54, tone: 1.6, windows: 0.8 })
      P.shape(pen, 53, 61, 43.5, 51.5, M.CITY, (x, y) => (Math.hypot(x - 57, y - 47.5) < 3.9 ? [2.1, (x - 57) / 3.4, 1.1, 0.02] : null))
      for (const x of [25, 89]) P.buriti(pen, x, 70, 15)
      P.promenade(pen, 1, 92)
      P.deck(pen, 90, 140, 64, 7, 1.5, 1.6)
      P.shape(pen, 98, 122, 54, 64, M.CITY, (x, y) => {
        const line = 64 - 9.5 * (1 - ((x - 110) / 12) ** 2)
        return Math.abs(y - line) < 0.6 || (y > line && Math.floor(x * 2) % 5 === 0) ? [2.3, x < 110 ? -1 : 1, 1, 0.06] : null
      })
    }),
  // As Três Caixas-d'Água, a locomotiva da Madeira-Mamoré e a ponte do rio Madeira.
  capital("porto-velho", "Porto Velho", "Rondônia", -8.76, -63.9, [LOW], (pen) => {
    P.forest(pen, 0, 138, 5, 451)
    skyline(pen, 452, 8, 0, 60, 140)
    for (const x of [31, 45, 59]) {
      for (const s of [-1, 1]) pen.line([x + s * 3.4, 51, x + s * 4.6, 70], M.CITY, 0.5, 2)
      for (let y = 52; y < 70; y += 6) pen.line([x - 4, y, x + 4, y + 5], M.CITY, 0.7), pen.line([x + 4, y, x - 4, y + 5], M.CITY, 0.7)
      P.shaft(pen, x, 41, 51.5, 5, 5, 1.7)
      P.poly(pen, [x - 5.8, 41, x, 35, x + 5.8, 41], 0.6)
    }
    // A Maria Fumaça sobre o trilho.
    pen.block({ x: 70, w: 34, top: 69.3, foot: 70.4, tone: 0.3, flat: true, windows: 0 })
    P.shape(pen, 74, 90, 61.5, 66.5, M.CITY, (x, y) => [x % 4 < 0.6 ? 0.4 : 2.1 - (y - 61.5) * 0.25, (64 - y) * 0.4, 0.9])
    pen.block({ x: 90, w: 7, top: 58, foot: 67, tone: 1.9, windows: 0.8, seed: 3 })
    pen.block({ x: 89, w: 9, top: 57, foot: 58, tone: 1.5, windows: 0 })
    pen.block({ x: 76, w: 1.8, top: 57, foot: 61.5, tone: 1.8, windows: 0 })
    pen.cell(147, 126, M.CITY, 2.9, 0, 0, 0.001)
    for (const [x, r] of [[78, 1.6], [84, 2.4], [90, 2.4], [95, 1.6]] as const)
      P.shape(pen, x - r, x + r, 70 - r * 2, 70, M.CITY, (px, py) => {
        const d = Math.hypot(px - x, py - 70 + r) / r
        return d < 1 ? [d > 0.7 ? 2.8 : 0.3, 0, 0] : null
      })
    // Vapor.
    for (const [x, y, r] of [[79, 53, 2], [83, 49.5, 3], [89, 46, 4]] as const) P.crown(pen, x, y, r, r * 0.6, 2.6, x)
    P.promenade(pen, 1, 108)
    P.deck(pen, 108, 140, 63, 7)
  }),
  // A passarela Joaquim Macedo, a Gameleira de casas coloridas e a bandeira do Acre.
  capital("rio-branco", "Rio Branco", "Acre", -9.97, -67.81, [LOW], (pen) => {
    P.forest(pen, 0, 138, 5.5, 461)
    skyline(pen, 462, 5, 0, 20, 90)
    // Palácio Rio Branco.
    pen.block({ x: 26, w: 30, top: 59, foot: 70, tone: 2, windows: 0.7, seed: 2 })
    P.temple(pen, 34, 14, 56, 70, 4, 2.8)
    // O mastro e a bandeira.
    pen.line([64, 30, 64, 70], M.CITY, 2.4)
    P.shape(pen, 64.5, 76, 30.5, 39, M.CITY, (x, y) => {
      const wave = Math.sin(x * 0.8) * 0.6
      if (y + wave < 31 || y + wave > 38.4) return null
      const star = Math.hypot(x - 67, y - 33) < 1.1
      return [star ? 0.3 : (x - 64.5) / 11.5 > (y - 31) / 7.4 ? 2.9 : 0.6, Math.cos(x * 0.8) * 0.5, 0.5]
    })
    P.oldtown(pen, 100, 140, 463, 61, 5)
    P.promenade(pen, 1, 138)
    // A passarela, com os dois mastros inclinados.
    for (const [x, s] of [[78, -1], [100, 1]] as const) {
      pen.line([x, SHORE, x + s * 5, 42], M.CITY, 1.9, 2, 0.1)
      for (let k = 1; k < 8; k++) pen.line([x + s * 5, 42 + k * 0.6, x - s * k * 1.6, 65], M.CITY, 2.7, 1, 0.1), pen.line([x + s * 5, 42 + k * 0.6, x + s * (6 + k * 1.6), 65], M.CITY, 2.7)
    }
    pen.line([60, 66.5, 78, 65, 89, 64.6, 100, 65, 120, 66.5], M.CITY, 2.2, 2, 0.05)
  }),
  // Os casarões de azulejo, o Palácio dos Leões e os barcos de vela colorida.
  capital("sao-luis", "São Luís", "Maranhão", -2.53, -44.3, [
    LOW, land(M.NEAR, [-10, 60, 20, 59, 60, 58, 96, 59, 106, 63, 114, 70, 122, 75, 150, 77], { shade: 0.7, rough: 0.4 }),
  ], (pen) => {
    skyline(pen, 471, 8, 0, 100, 140)
    // Na parte alta: o palácio comprido e a Sé.
    pen.block({ x: 54, w: 40, top: 49, foot: 60, tone: 2.1, windows: 0, flat: true })
    P.shape(pen, 54, 94, 49, 60, M.CITY, (x, y) => {
      if (y < 50) return [2.9, 0, 0.6]
      const c = (x - 54) % 3.3
      return c > 1 && c < 2.3 && ((y > 51 && y < 53.8) || (y > 55.5 && y < 58.8)) ? [0.3, 0, 0, 0.1 + hash(Math.floor((x - 54) / 3.3), y > 55 ? 1 : 2)] : null
    })
    P.church(pen, 38, 60, 17)
    P.trees(pen, 94, 104, 4, 472)
    // Na praia Grande: sobrados com fachadas de azulejo.
    for (let n = 0, x = Math.min(-1, pen.left); x < 112; n++) {
      const w = 6 + Math.round(hash(n, 473) * 3)
      const top = 60 + hash(n, 474) * 2
      P.townhouse(pen, x, w, top, 70, n + 480, 1.5)
      if (n % 2) P.shape(pen, x, x + w - 0.6, top + 1, 70, M.CITY, (px, py) => {
        const col = Math.floor((px - x) * 2) % 4 >= 2
        const line = Math.floor((py - top) * 2) % 7
        return col && line > 2 && line < 6 ? null : [(Math.floor(px * 2) + Math.floor(py * 2)) % 2 ? 2.4 : 0.9, px < x + w / 2 ? -0.7 : 0.7, 0.9]
      })
      x += w
    }
    P.promenade(pen, 1, 114)
    P.sail(pen, 122, SHORE, 15)
    P.sail(pen, 134, SHORE, 11, -1)
  }),
  // A ponte estaiada com o mirante no alto, a igreja de São Benedito e as carnaúbas.
  capital("teresina", "Teresina", "Piauí", -5.09, -42.8, [LOW], (pen) => {
    skyline(pen, 491, 11, 0)
    P.trees(pen, 0, 138, 4.2, 492)
    P.church(pen, 32, 69, 19)
    for (const [x, h] of [[21, 13], [46, 15], [52, 11], [120, 14], [127, 11], [134, 15]] as const) P.buriti(pen, x, 70, h)
    P.promenade(pen, 1, 138)
    pen.block({ x: 54, w: 86, top: 63, foot: 64.6, tone: 1.5, flat: true, windows: 0 })
    // Um mastro só, com cabos dos dois lados.
    for (let k = 1; k <= 13; k++)
      for (const s of [-1, 1]) pen.line([86, 34 + (13 - k) * 1.2, 86 + s * (3 + k * 2.2), 63], M.CITY, 2.8, 1, k % 2 ? 0.05 : 9)
    P.poly(pen, [83.6, 30, 88.4, 30, 90, SHORE, 82, SHORE], 1.5, { lamp: 9 })
    P.shape(pen, 81, 91, 27, 32, M.CITY, (x, y) => [y < 28 || y > 31 ? 2.6 : 0.4, (x - 86) / 4, 1, y > 28 && y < 31 ? 0.01 : 9])
    P.sail(pen, 62, SHORE, 7)
  }),
  // O Convento da Penha no alto da pedra, a Terceira Ponte e o porto.
  capital("vitoria", "Vitória", "Espírito Santo", -20.32, -40.34, [
    land(M.DIST, [-10, 55, 10, 50, 24, 53, 40, 58, 76, 60, 100, 56, 116, 51, 132, 55, 150, 53]),
    land(M.HERO, [-10, 76, 18, 72, 26, 64, 32, 53, 37, 47, 43, 45, 50, 46, 55, 52, 60, 62, 66, 70, 76, 75, 150, 77], { shade: 0.9, fold: 5, relief: 0.9, rough: 0.5, grain: 1.2 }),
  ], (pen) => {
    P.row(pen, { from: 66, to: 140, m: M.FARCITY, tone: 1.3, seed: 501, w: 3, roof: (x) => 11 + 4 * Math.sin(x / 8) })
    // O convento, branco, na crista.
    pen.block({ x: 35, w: 17, top: 39, foot: 47, tone: 2.9, windows: 0.4, seed: 4 })
    P.poly(pen, [34, 39, 38, 35.6, 49, 35.6, 53, 39], 0.6)
    P.spire(pen, 47, 4, 32, 4, 40, 2.9, 0)
    P.crown(pen, 33.5, 49, 3, 3)
    P.crown(pen, 54, 50, 3, 3)
    // A ponte: longa, alta, com o vão central mais largo.
    const y = (x: number) => 54 + ((x - 92) / 50) ** 2 * 12
    for (const x of [62, 70, 78, 104, 112, 120, 128, 136, 144, 152, 160, 168]) if (x < Math.max(138, pen.right)) pen.block({ x, w: 1.8, top: y(x), tone: 1.1, windows: 0 })
    for (let x = 54; x < Math.max(138, pen.right); x += 0.5) {
      const thick = x > 78 && x < 106 ? 2 + (Math.abs(x - 92) / 14) ** 2 * 3 : 3
      for (let q = 0; q < thick * 2; q++) pen.cell(Math.round(x * 2), Math.round(Math.min(68, y(x)) * 2) + q, M.CITY, q ? 1 : 2.4, q ? 0.4 : 0, 0.7, !q && x % 4 === 0 ? 0.02 : 9)
    }
  }),
]
