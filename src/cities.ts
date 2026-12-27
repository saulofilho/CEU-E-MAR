// Um cenário por cidade. Medidas em unidades: 138 de largura, a água começa em 71.
// O nome fica no alto à esquerda (até y 25) e a temperatura à direita (x 79 a 135, até y 41).
import {
  araucaria, bank, church, flood, land, lattice, palm, promenade, row, shape, townhouse, trees,
} from "./parts.ts"
import { hash, M, type Scenery } from "./scene.ts"
import type { Place } from "./openMeteo.ts"

export interface City extends Scenery {
  place: Place
}

/* São Paulo: a ponte estaiada sobre o Pinheiros, o Altino Arantes, as antenas da Paulista e o Jaraguá. */
const SAO_PAULO: City = {
  id: "sao-paulo",
  place: { id: 1, name: "São Paulo", region: "São Paulo, Brasil", latitude: -23.55, longitude: -46.633 },
  planes: [
    land(M.DIST, [-10, 58, 6, 54, 14, 48, 18, 46.5, 23, 49, 32, 55, 60, 58, 100, 56, 124, 53, 150, 56]),
    bank([-10, 96, 20, 99, 60, 102, 100, 102, 150, 98]),
  ],
  draw(pen) {
    pen.line([17, 40, 17, 47], M.DIST, 1.4)
    pen.line([19.5, 42, 19.5, 47], M.DIST, 1.4)
    const far = (x: number) => 15 + 4 * Math.sin(x / 9) + 3 * Math.sin(x / 3.7)
    row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.2, seed: 11, roof: far, w: 3 })
    // Antenas da Paulista, na crista.
    for (const [x, top] of [[88, 43], [101, 46], [121, 44]] as const) lattice(pen, x, top, 60, 1.6, M.FARCITY, 0.04)
    row(pen, {
      from: -2, to: 140, m: M.CITY, tone: 0.55, seed: 29, w: 4,
      roof: (x) => 11 + 5 * Math.sin(x / 11 + 1) + (x < 26 || x > 92 ? 6 : 0),
    })
    // Altino Arantes: degraus até o mastro.
    for (const [w, top] of [[11, 50], [8, 43], [5.4, 38], [3, 34.5], [1.5, 32]] as const)
      pen.block({ x: 20 - w / 2, w, top, tone: 0.95, windows: 0.9, seed: 5 })
    pen.line([20, 27.5, 20, 32], M.CITY, 0.6, 1, 0.03)
    // A ponte: um X de concreto, dois tabuleiros em alturas diferentes e os estais.
    const deck = (x: number, up: number) => 64 - up + ((x - 57) / 34) ** 2 * 2.5
    for (const [y, x] of [[31, 1], [31, -1]] as const)
      for (let k = 1; k <= 11; k++) {
        const reach = 5 + k * 3
        const from = y + 1 + (11 - k) * 1.35
        const spread = 57 + x * (9.6 - (from - 31) * 0.37)
        pen.line([spread, from, 57 + x * reach, deck(57 + x * reach, 0)], M.CITY, 3, 1, k % 2 ? 0.06 : 9)
      }
    pen.line([47, 30, 57, 57, 62, 71], M.CITY, 1.15, 4)
    pen.line([67, 30, 57, 57, 52, 71], M.CITY, 1.15, 4)
    pen.line([49, 36.5, 65, 36.5], M.CITY, 1.15, 1)
    for (const up of [0, 5])
      for (let x = 16; x < 98; x += 0.5)
        for (let j = 0; j < 3; j++)
          pen.cell(x * 2, Math.round(deck(x, up) * 2) + j, M.CITY, j ? 0.35 : 1.9, x < 57 ? -0.7 : 0.7, j ? 0.2 : 1, !j && x % 3 === 0 ? 0.03 : 9)
    promenade(pen, 1, 138, 4)
  },
}

/* Rio: o Pão de Açúcar e o morro da Urca com o bondinho, o Corcovado com o Cristo, Botafogo na orla. */
const RIO: City = {
  id: "rio",
  place: { id: 2, name: "Rio de Janeiro", region: "Rio de Janeiro, Brasil", latitude: -22.92, longitude: -43.2 },
  planes: [
    land(M.DIST, [-10, 57, 6, 54, 20, 58, 60, 60, 74, 55, 86, 51, 94, 53, 102, 56, 112, 54, 126, 57, 150, 55]),
    // Corcovado: a encosta sobe devagar e cai de uma vez.
    land(M.RANGE, [
      -10, 66, 60, 69, 74, 66, 84, 62, 94, 58, 102, 53.5, 107, 49.5, 110, 48, 112, 49, 114, 55, 119, 60, 130, 60, 150, 57,
    ], { shade: 1.25, most: 2, rough: 0.8 }),
    // Urca e Pão de Açúcar: rocha lisa, quase sem grão.
    land(M.HERO, [
      -10, 71, 4, 68, 9, 61, 13, 56, 18, 54, 24, 54.5, 27, 58, 30, 63, 32.5, 63.5, 35, 58, 37.5, 49, 40.5, 41.5, 44.5, 35.5, 49.5, 33,
      54, 33.6, 58.5, 37, 62.5, 44, 66, 53.5, 69, 61.5, 73.5, 67, 81, 71.5, 150, 74,
    ], { shade: 0.9, fold: 5.5, relief: 0.95, grain: 1.2, rough: 0.35 }),
    bank([-10, 88, 8, 92, 26, 97, 48, 101.5, 80, 104, 110, 102, 150, 95]),
  ],
  draw(pen) {
    row(pen, {
      from: 74, to: 140, m: M.CITY, tone: 0.95, seed: 47, w: 2.6,
      roof: (x) => 5.5 + 2 * Math.sin(x / 6) + (x > 116 ? 2 : 0),
    })
    // O Cristo: pedestal, corpo e os braços abertos, aceso à noite.
    const cx = 110 * 2
    for (let j = 0; j < 9; j++)
      for (let k = -1; k < 1; k++) pen.cell(cx + k, 48 * 2 - j, M.CITY, 2.2, k ? 1.3 : -1.3, 1.1, 0.01)
    for (let k = -5; k < 5; k++) pen.cell(cx + k, 48 * 2 - 7, M.CITY, 2.3, k < 0 ? -1.3 : 1.3, 1.1, 0.01)
    pen.cell(cx - 1, 48 * 2 - 9, M.CITY, 2.2, -1.3, 1.1, 0.01)
    // O bondinho: dois cabos, as estações e a cabine.
    pen.line([21, 53.5, 30, 46.5, 40, 38.5, 48, 32.5], M.CITY, 0.3)
    pen.block({ x: 19, w: 4, top: 52.5, foot: 54.5, tone: 1.4, windows: 1, seed: 3 })
    pen.block({ x: 47.5, w: 4, top: 31.5, foot: 33.5, tone: 1.4, windows: 1, seed: 4 })
    pen.block({ x: 32, w: 2.5, top: 45.6, foot: 47.3, tone: 1.6, windows: 1, seed: 6 })
    promenade(pen, 73, 138, 2.5)
  },
}

/* Brasília: o Congresso no horizonte reto do cerrado, a Catedral e a ponte JK no Paranoá. */
const BRASILIA: City = {
  id: "brasilia",
  place: { id: 3, name: "Brasília", region: "Distrito Federal, Brasil", latitude: -15.79, longitude: -47.88 },
  planes: [
    land(M.DIST, [-10, 63, 20, 62, 50, 63.5, 90, 62, 120, 61, 150, 62.5], { rough: 0.5 }),
    land(M.NEAR, [-10, 67, 20, 68, 60, 68.5, 100, 68, 150, 67], { shade: 0.7, rough: 0.7 }),
    bank([-10, 94, 14, 98, 50, 102, 100, 103, 150, 99]),
  ],
  draw(pen) {
    // O cerrado dos dois lados.
    if (pen.left < 0) trees(pen, pen.left, -1, 3.4, 301)
    if (pen.right > 138) trees(pen, 138, pen.right, 3.4, 302)
    // Ministérios, em perspectiva para os dois lados.
    for (const [x, h] of [[1, 5], [7, 4.5], [13, 4], [112, 4], [118, 4.5], [124, 5], [130, 5.5]] as const)
      pen.block({ x, w: 4.6, top: 68 - h, foot: 69, m: M.FARCITY, tone: 1.3, windows: 0.8, seed: x })
    // Catedral: dezesseis colunas que se fecham e abrem outra vez.
    for (let k = -5; k <= 5; k++) {
      const a = k / 5
      pen.line([27 + a * 3.4, 54.5, 27 + a * 1.7, 58.5, 27 + a * 3, 64, 27 + a * 6.5, 69.5], M.CITY, 1.9 - Math.abs(a) * 0.6, 1, 0.05)
    }
    pen.line([27, 50, 27, 56], M.CITY, 1.4)
    pen.line([26, 51.5, 28, 51.5], M.CITY, 1.4)
    // As torres gêmeas e a passarela que faz o H.
    pen.block({ x: 58, w: 5, top: 31, foot: 66, tone: 1.1, turn: 0.55, windows: 0.85, seed: 8 })
    pen.block({ x: 65.6, w: 5, top: 31, foot: 66, tone: 1.1, turn: 0.45, windows: 0.85, seed: 9 })
    pen.block({ x: 63, w: 2.6, top: 47, foot: 49.5, tone: 1.3, windows: 0.9, seed: 10 })
    // A plataforma, a cúpula do Senado e a cuia da Câmara.
    pen.dome(48, 64.5, 7, 4.6, M.CITY, 1)
    pen.dome(79.5, 64.5, 8, 4.6, M.CITY, 1, true)
    pen.block({ x: 38, w: 50, top: 64.5, foot: 66, tone: 2.4, flat: true, windows: 0 })
    pen.block({ x: 40, w: 46, top: 66, foot: 69.5, tone: 0.7, flat: true, windows: 0.95, seed: 12 })
    // Ponte JK: três arcos que saltam de um lado ao outro da pista.
    for (const [a, b, lean] of [[91, 107, 1.5], [106, 122, -1.5], [121, 137, 1.5]] as const) {
      const arc: number[] = []
      for (let k = 0; k <= 14; k++) {
        const t = k / 14
        arc.push(a + (b - a) * t + lean * Math.sin(Math.PI * t), 69 - 11.5 * Math.sin(Math.PI * t))
      }
      for (let k = 2; k <= 12; k++) {
        const x = arc[k * 2] as number
        pen.line([x, arc[k * 2 + 1] as number, a + (b - a) * (k / 14), 67], M.CITY, 1.7)
      }
      pen.line(arc, M.CITY, 2.2, 2, 0.04)
    }
    pen.block({ x: 88, w: Math.max(52, pen.right - 88), top: 67, foot: 68, tone: 2.2, flat: true, windows: 0 })
    promenade(pen, 1, 138, 3)
  },
}

/* Tóquio: o Fuji atrás de tudo, a Torre de Tóquio e a Skytree. */
const TOKYO: City = {
  id: "tokyo",
  place: { id: 4, name: "Tóquio", region: "Tóquio, Japão", latitude: 35.68, longitude: 139.75 },
  planes: [
    land(M.DIST, [-10, 60, 20, 59, 60, 60, 100, 58, 118, 55, 150, 58]),
    land(M.HERO, [
      -10, 65, 10, 60.5, 24, 54.5, 36, 46.5, 45, 38.5, 51, 32, 53.5, 30, 56, 30.6, 59, 30.2, 61.5, 31.5, 68, 38, 78, 46.5, 90, 54, 106, 60, 150, 66,
    ], { shade: 1.05, fold: 4, relief: 0.8, grain: 1.2, rough: 0.35, snow: 42 }),
    bank([-10, 95, 14, 98.5, 50, 102, 100, 103, 150, 98]),
  ],
  draw(pen) {
    row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.2, seed: 61, w: 2.8, roof: (x) => 9 + 3 * Math.sin(x / 8) + (x > 86 ? 3 : 0) })
    // Skytree: um lápis com dois miradouros.
    const sky = 114
    for (let y = 48; y < 71; y += 0.5) {
      const w = 0.8 + ((y - 48) / 23) ** 1.6 * 1.9
      for (let x = Math.round((sky - w) * 2); x < Math.round((sky + w) * 2); x++)
        pen.cell(x, y * 2, M.CITY, 1.5 + ((x + y * 2) & 1) * 0.5, x < sky * 2 ? -1 : 1, 1, (x + y * 2) % 5 === 0 ? 0.05 : 9)
    }
    pen.line([sky, 42.5, sky, 48], M.CITY, 1.2, 1, 0.03)
    pen.block({ x: sky - 1.8, w: 3.6, top: 50.5, foot: 52.5, tone: 1.8, windows: 1, seed: 2 })
    pen.block({ x: sky - 1.4, w: 2.8, top: 47.5, foot: 48.8, tone: 1.8, windows: 1, seed: 2 })
    row(pen, { from: -2, to: 140, m: M.CITY, tone: 0.55, seed: 83, w: 3.6, roof: (x) => 7.5 + 3.5 * Math.sin(x / 7 + 2) + (x > 92 && x < 108 ? 5 : 0) })
    // Torre de Tóquio.
    lattice(pen, 22, 33, 69, 7.5, M.CITY, 0.02)
    pen.line([22, 28.5, 22, 35], M.CITY, 0.6, 1, 0.02)
    pen.block({ x: 19, w: 6, top: 55, foot: 57.5, tone: 1.7, windows: 1, seed: 7 })
    pen.block({ x: 20.8, w: 2.4, top: 44, foot: 45.5, tone: 1.7, windows: 1, seed: 7 })
    promenade(pen, 1, 138, 3)
  },
}

/* Salvador: a cidade alta na escarpa, o Elevador Lacerda, o Mercado Modelo e o Forte São Marcelo. */
const SALVADOR: City = {
  id: "salvador",
  place: { id: 5, name: "Salvador", region: "Bahia, Brasil", latitude: -12.97, longitude: -38.51 },
  planes: [
    land(M.DIST, [-10, 64, 60, 65, 86, 63.5, 104, 61.5, 122, 62.5, 150, 61], { rough: 0.6 }),
    land(M.NEAR, [-10, 47, 4, 48, 20, 48, 34, 48.5, 40, 49.5, 43, 54, 46, 61, 51, 66, 60, 70, 68, 74, 150, 76],
      { shade: 0.6, rough: 0.6, fold: 4 }),
    bank([-10, 93, 14, 97, 50, 102, 100, 103, 150, 98]),
  ],
  draw(pen) {
    // Cidade alta: casario colonial e a igreja na beira da escarpa.
    for (let n = 300, x = pen.left; x < -1; n++) {
      const w = 4 + Math.round(hash(n, 91) * 2)
      townhouse(pen, x, w, 41 + hash(n, 92) * 3.5, 53, n + 90, n % 2 ? 0.8 : 1.6)
      x += w
    }
    for (let n = 0, x = -1; x < 32; n++) {
      const w = 4 + Math.round(hash(n, 91) * 2)
      const roof = 40.5 + hash(n, 92) * 3
      townhouse(pen, x, w, roof, 50, n + 90, n % 2 ? 0.8 : 1.6)
      x += w
    }
    church(pen, 14, 49, 17)
    // Elevador Lacerda: a torre, a passarela e o mirante.
    pen.block({ x: 34, w: 6, top: 43, foot: 50, tone: 1.6, windows: 0.9, seed: 21 })
    pen.block({ x: 38, w: 22, top: 41.5, foot: 45, tone: 1.9, flat: true, windows: 0 })
    shape(pen, 38, 60, 42, 44.5, M.CITY, (x, y) => (y > 42.6 && y < 44 && Math.floor(x * 2) % 3 ? [0.4, 0, 0, 0.03] : null))
    pen.block({ x: 44, w: 1.5, top: 45, foot: 60, tone: 1.2, windows: 0 })
    pen.block({ x: 57, w: 9, top: 36, foot: 71, tone: 1.6, turn: 0.45, windows: 0 })
    pen.block({ x: 56, w: 11, top: 35, foot: 36.5, tone: 2.1, windows: 0 })
    // As frestas compridas da torre, acesas.
    shape(pen, 57, 66, 37.5, 69, M.CITY, (x, y) => {
      const c = Math.floor((x - 57) * 2)
      return c === 3 || c === 11 || c === 14 ? [0.25, 0, 0, Math.floor(y * 2) % 4 ? 0.04 : 9] : null
    })
    // Cidade baixa: prédios do Comércio e o Mercado Modelo.
    row(pen, { from: 67, to: 100, m: M.FARCITY, tone: 1.3, seed: 131, roof: () => 13, w: 3.4 })
    pen.block({ x: 73, w: 26, top: 62.5, tone: 1.7, turn: 0.5, windows: 0 })
    shape(pen, 73, 99, 60.5, 70, M.CITY, (x, y) => {
      const mid = Math.abs(x - 86)
      if (y < 62.5) return mid < 5 * (y - 60.5) / 2 ? [2, x < 86 ? -1 : 1, 1.1] : null
      const arch = Math.abs(((x - 73) % 2.6) - 1.3) < 0.65
      return arch && ((y > 64 && y < 65.7) || y > 67) ? [0.2, 0, 0, 0.1 + hash(Math.floor((x - 73) / 2.6), y > 66 ? 1 : 2) * 0.5] : null
    })
    palm(pen, 70, 70, 9, -1)
    palm(pen, 102, 70, 8, 1.2)
    promenade(pen, 1, 104, 3)
    // Forte São Marcelo: redondo, sozinho na água.
    shape(pen, 112, 134, 63, 71, M.CITY, (x, y) => {
      const u = (x - 123) / 11
      const tower = Math.abs(x - 123) < 4.5
      if (y < 65.5 && !tower) return null
      if (y < 63.5 && Math.floor(x * 2) % 2) return null
      const gap = y > 67.4 && y < 68.6 && Math.floor((x - 112) * 2) % 5 === 2
      if ((y > 65.4 && y < 66.4) || (tower && y > 63.4 && y < 64)) return [2.8, u, 1.1]
      return [gap ? 0.1 : 0.75 + u * 0.2, u * 1.35, 0.8, gap ? 0.03 : y > 69 ? flood(x, y, 0.6) : 9]
    })
  },
}

/* Recife: os sobrados da rua da Aurora, a ponte, a Coluna de Cristal e as torres do cais. */
const RECIFE: City = {
  id: "recife",
  place: { id: 6, name: "Recife", region: "Pernambuco, Brasil", latitude: -8.05, longitude: -34.9 },
  planes: [bank([-10, 95, 20, 99, 60, 102, 100, 102, 150, 97])],
  draw(pen) {
    row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.35, seed: 151, w: 2.6, roof: (x) => 14 + 5 * Math.sin(x / 13 + 2) + (x > 92 ? 4 : 0) })
    // As torres gêmeas do cais.
    pen.block({ x: 112, w: 5.5, top: 43.5, tone: 0.9, windows: 0.8, seed: 161 })
    pen.block({ x: 121, w: 5.5, top: 43.5, tone: 0.9, windows: 0.8, seed: 162 })
    church(pen, 38, 62, 18)
    for (let n = 300, x = pen.left; x < -1; n++) {
      const w = 5 + Math.round(hash(n, 171) * 2)
      townhouse(pen, x, w, 55.5 + hash(n, 172) * 4, 70, n + 170, n % 2 ? 0.75 : 1.6 + hash(n, 173) * 0.5)
      x += w
    }
    for (let n = 0, x = -1; x < 78; n++) {
      const w = 5 + Math.round(hash(n, 171) * 2)
      townhouse(pen, x, w, 55.5 + hash(n, 172) * 4, 70, n + 170, n % 2 ? 0.75 : 1.6 + hash(n, 173) * 0.5)
      x += w
    }
    // Coluna de Cristal, de Brennand: um fuste que afina, com a flor aberta no alto.
    shape(pen, 53, 63, 30, 70, M.CITY, (x, y) => {
      const u = x - 58
      if (y < 36) {
        const r = y < 32 ? (y - 30) * 0.7 : 1.4 + Math.sin(((y - 32) / 4) * Math.PI) * 1.5
        return Math.abs(u) < r ? [2, u * 0.9, 1.1, 0.02] : null
      }
      const r = 1.1 + ((y - 36) / 34) * 1.5
      const twist = Math.floor((y + u * 1.4) * 0.9) % 3 === 0
      return Math.abs(u) < r ? [twist ? 0.8 : 1.8, u, 1, flood(x, y, 0.25 + (70 - y) / 50)] : null
    })
    // Ponte de arcos baixos.
    shape(pen, 77, Math.max(139, pen.right), 63.5, 71, M.CITY, (x, y) => {
      const u = ((x - 77) % 12.4) / 6.2 - 1
      if (y < 64.5) return Math.floor(x * 2) % 2 ? [0.5, 0, 0] : null
      if (y > 66.4 && Math.abs(u) < 0.84 && y > 71 - 4.6 * Math.sqrt(1 - (u / 0.84) ** 2)) return null
      return [y < 65.5 ? 2.8 : 0.55, y < 65.5 ? 0 : u, 0.7, y < 65.5 && Math.floor(x * 2) % 7 === 0 ? 0.02 : 9]
    })
    for (let x = 83; x < Math.max(138, pen.right); x += 12.4) {
      pen.line([x, 60, x, 64], M.CITY, 0.5)
      pen.cell(Math.round(x * 2), 119, M.CITY, 2, 0, 0, 0.01)
    }
    palm(pen, 6, 70, 13, 1.5)
    palm(pen, 68, 70, 12, -1.4)
    palm(pen, 73, 70, 9, 1)
    promenade(pen, 1, 77, 3)
  },
}

/* Belo Horizonte: a igrejinha da Pampulha, o Mineirão e a serra do Curral. */
const BELO_HORIZONTE: City = {
  id: "belo-horizonte",
  place: { id: 7, name: "Belo Horizonte", region: "Minas Gerais, Brasil", latitude: -19.92, longitude: -43.94 },
  planes: [
    land(M.RANGE, [-10, 54, 6, 50.5, 20, 45, 30, 41.5, 38, 43, 50, 47.5, 62, 50.5, 72, 49, 84, 45.5, 94, 47, 108, 52, 122, 50, 134, 47, 150, 50],
      { shade: 1.35, grain: 1.3, most: 1.9, rough: 1.5, fold: 9, relief: 1.1 }),
    bank([-10, 91, 12, 96, 46, 101.5, 90, 103, 150, 96]),
  ],
  draw(pen) {
    row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.3, seed: 181, w: 2.6, roof: (x) => 11 + 4 * Math.sin(x / 10 + 1) })
    trees(pen, 0, 30, 6, 187)
    trees(pen, 78, 138, 5, 188)
    // Mineirão: o anel e os pórticos.
    shape(pen, 92, 134, 56.5, 69, M.CITY, (x, y) => {
      const u = (x - 113) / 21
      const rim = 56.5 + 2.4 * u * u
      const side = 1 - Math.max(0, y - 60) * 0.012
      if (y < rim || Math.abs(u) > side) return null
      if (y < rim + 1.6) return [2, u * 1.3, 1.1, y > rim + 1 ? 0.03 : 9]
      const rib = Math.floor((x - 92) * 2) % 5 < 2
      return [rib ? 1.6 : 0.3, u * 1.3, rib ? 0.9 : 0.1, rib ? 9 : 0.1 + hash(Math.floor(x), Math.floor(y / 2)) * 0.8]
    })
    // As abóbadas da igrejinha, com o painel de azulejos na maior.
    const vault = (cx: number, half: number, high: number, tiles: boolean) =>
      shape(pen, cx - half - 0.5, cx + half + 0.5, 69.5 - high, 69.5, M.CITY, (x, y) => {
        const u = Math.abs(x - cx) / half
        const line = 69.5 - high * (1 - u * u)
        if (y < line) return null
        const shell = y < line + 1.3 || u > 0.86
        if (shell) return [2.9, x < cx ? -1.1 : 1.1, 1.1, 0.04]
        const tile = hash(Math.floor(x * 0.8) + cx, Math.floor(y * 0.8))
        return [tiles ? 0.95 + (tile > 0.62 ? 1.3 : tile > 0.3 ? 0.1 : -0.5) : 0.8, 0, 0, tiles && tile > 0.62 ? 0.05 : 9]
      })
    vault(35.5, 4, 7.5, true)
    vault(43, 4.5, 9.5, true)
    vault(73, 5, 9.5, true)
    vault(58, 11.5, 20.5, true)
    // O campanário: mais largo no alto, de ripas.
    shape(pen, 21, 30, 46, 69.5, M.CITY, (x, y) => {
      const half = 3.6 - ((y - 46) / 23.5) * 1.6
      const u = (x - 25.5) / half
      if (Math.abs(u) > 1) return null
      const slat = Math.floor(x * 2) % 2 === 0 || y < 47
      return [slat ? 1.5 : 0.2, u * 1.2, 1 - (y - 46) * 0.012, slat ? flood(x, y, 0.4 + (69 - y) / 40) : 9]
    })
    pen.line([25.5, 42, 25.5, 46], M.CITY, 0.8)
    pen.line([24.5, 43.2, 26.5, 43.2], M.CITY, 0.8)
    palm(pen, 84, 70, 12, 1)
    palm(pen, 88, 70, 9.5, -0.8)
    promenade(pen, 1, 138, 4)
  },
}

/* Porto Alegre: a Usina do Gasômetro na beira do Guaíba, a Catedral e a ponte de vão móvel. */
const PORTO_ALEGRE: City = {
  id: "porto-alegre",
  place: { id: 8, name: "Porto Alegre", region: "Rio Grande do Sul, Brasil", latitude: -30.03, longitude: -51.23 },
  planes: [
    land(M.DIST, [-10, 59, 10, 56, 26, 58, 50, 61, 90, 59, 112, 56.5, 128, 58, 150, 60], { rough: 0.7 }),
    bank([-10, 95, 16, 99, 60, 102.5, 104, 102, 150, 97]),
  ],
  draw(pen) {
    row(pen, { from: -2, to: 104, m: M.FARCITY, tone: 1.3, seed: 201, w: 2.8, roof: (x) => 15 + 4 * Math.sin(x / 9 + 3) })
    row(pen, { from: 58, to: 100, m: M.CITY, tone: 0.6, seed: 211, w: 3.8, roof: (x) => 13 + 4 * Math.sin(x / 6) })
    row(pen, { from: -2, to: 24, m: M.CITY, tone: 0.6, seed: 217, w: 3.8, roof: () => 12 })
    // Catedral: a cúpula acima dos prédios.
    pen.block({ x: 78, w: 12, top: 53, foot: 60, tone: 1.5, windows: 0.4, seed: 5 })
    pen.dome(84, 53, 5, 7.5, M.CITY, 1.3)
    pen.line([84, 42.5, 84, 46], M.CITY, 1)
    // A usina: três corpos de tijolo com janelões, e a chaminé.
    shape(pen, 30, 60, 50, 70, M.CITY, (x, y) => {
      const top = x < 36 ? 57 : x < 52 ? 52 : 55
      if (y < top) return null
      if (y < top + 1) return [2.8, x < 45 ? -0.9 : 0.9, 1.1]
      const bay = (x - 30) % 3
      const glass = bay > 0.8 && bay < 2.2 && y > top + 2.5 && y < 67.5 && Math.floor(y * 2) % 7 !== 0
      return [glass ? 0.3 : 1.2, x < 45 ? -0.9 : 0.9, glass ? 0.15 : 0.85 - (y - top) * 0.03, glass && hash(Math.floor(x / 3), Math.floor(y / 3.5)) > 0.25 ? 0.06 + hash(Math.floor(x / 3), 9) * 0.4 : 9]
    })
    shape(pen, 40, 48, 27.5, 60, M.CITY, (x, y) => {
      const half = 1.6 + ((y - 27.5) / 32) * 1.1
      const u = (x - 44) / half
      if (Math.abs(u) > 1) return null
      const ring = y < 28.6 || (y > 30 && y < 30.6)
      return [ring ? 2 : 1.1 + u * 0.3, u * 1.25, 1.05 - (y - 27.5) * 0.008, ring ? 0.02 : flood(x, y, 0.3 + (60 - y) / 26)]
    })
    // Ponte do Guaíba: quatro torres e o vão erguido.
    for (const x of [109, 113, 124, 128]) {
      pen.block({ x, w: 2.5, top: 48, tone: 0.55, windows: 0 })
      pen.cell(Math.round(x * 2) + 2, 95, M.CITY, 1, 0, 0, 0.01)
    }
    pen.block({ x: 115, w: 9, top: 55, foot: 56.5, tone: 0.45, flat: true, windows: 0 })
    pen.block({ x: 100, w: 14, top: 64, foot: 65.5, tone: 0.45, flat: true, windows: 0 })
    pen.block({ x: 125, w: Math.max(14, pen.right - 125), top: 64, foot: 65.5, tone: 0.45, flat: true, windows: 0 })
    for (const x of [103, 106, 133, 137]) pen.block({ x, w: 1.5, top: 65.5, tone: 0.5, windows: 0 })
    for (let x = 141; x < pen.right; x += 4) pen.block({ x, w: 1.5, top: 65.5, tone: 0.5, windows: 0 })
    for (let x = 100; x < Math.max(138, pen.right); x += 3) if (x < 113 || x > 126) pen.cell(x * 2, 127, M.CITY, 1, 0, 0, 0.02)
    trees(pen, 0, 30, 4, 223)
    trees(pen, 61, 100, 4, 224)
    promenade(pen, 1, 100, 3)
  },
}

/* Curitiba: a estufa do Jardim Botânico, a Torre Panorâmica, o olho do MON e as araucárias. */
const CURITIBA: City = {
  id: "curitiba",
  place: { id: 9, name: "Curitiba", region: "Paraná, Brasil", latitude: -25.43, longitude: -49.27 },
  planes: [
    // Serra do Mar.
    land(M.DIST, [-10, 55, 8, 52, 18, 48, 30, 53, 44, 50, 56, 46.5, 66, 51, 82, 54, 98, 49.5, 112, 47, 124, 52, 150, 50]),
    bank([-10, 90, 10, 94.5, 40, 100.5, 80, 103, 112, 101, 150, 93]),
  ],
  draw(pen) {
    row(pen, { from: -2, to: 140, m: M.FARCITY, tone: 1.3, seed: 231, w: 2.6, roof: (x) => 10 + 4 * Math.sin(x / 12) })
    // Torre Panorâmica.
    shape(pen, 78, 88, 42, 70, M.CITY, (x, y) => {
      const u = x - 83
      const half = y < 47 ? 0.4 : y < 51 ? 3 - Math.abs(y - 48.6) * 0.5 : 0.9 + ((y - 51) / 19) * 0.5
      if (Math.abs(u) > half) return null
      const deck = y > 48 && y < 49.6
      return [deck ? 0.4 : 1.4, u * 1.1, 1, deck ? 0.03 : y < 43 ? 0.01 : 9]
    })
    trees(pen, 0, 138, 4.5, 241)
    // A estufa: três corpos de vidro, o do meio mais alto, com costelas brancas.
    const glass = (cx: number, half: number, top: number) =>
      shape(pen, cx - half, cx + half, top, 69.5, M.CITY, (x, y) => {
        const u = (x - cx) / half
        const crown = top + (69.5 - top) * 0.5 * (1 - Math.sqrt(1 - u * u))
        if (y < crown) return null
        const rim = y < crown + 0.9 || Math.abs(u) > 0.94
        // As costelas seguem a curva: apertam nas bordas.
        const rib = Math.abs(((Math.asin(u) / Math.PI) * 9 + 20.5) % 1 - 0.5) < 0.13
        const band = Math.floor((y - top) * 2) % 8 === 0
        if (rim || rib || band) return [2.7, u * 1.2, rim ? 1.1 : 0.6, 0.03]
        return [1.1 + hash(Math.round(x), Math.round(y)) * 0.5, u, 0.45, hash(Math.round(x * 2), Math.round(y * 2)) > 0.62 ? 0.05 : 9]
      })
    glass(40.5, 7.5, 57)
    glass(65.5, 7.5, 57)
    glass(53, 10, 47)
    pen.dome(53, 47, 2.6, 2.6, M.CITY, 2.5)
    pen.line([53, 42.5, 53, 45], M.CITY, 1.2)
    // MON: o olho sobre o pilar, com a rampa.
    pen.block({ x: 107, w: 6, top: 61, foot: 70, tone: 1.5, windows: 0 })
    shape(pen, 92, 128, 51, 64, M.CITY, (x, y) => {
      const u = (x - 110) / 18
      const lid = 5.6 * (1 - u * u)
      const d = y - 57.5
      if (Math.abs(u) > 1 || d < -lid || d > lid * 0.85) return null
      if (d < -lid + 1.1 || d > lid * 0.85 - 1) return [2.7, u * 1.3, 1.1, 0.03]
      const pane = Math.floor((x - 92) * 2) % 5 === 0
      return [pane ? 0.9 : 0.35, u, 0.35, !pane && hash(Math.floor((x - 92) / 2.5), Math.floor(y / 2)) > 0.35 ? 0.08 : 9]
    })
    pen.block({ x: 94, w: 32, top: 67.5, foot: 69, tone: 1.8, flat: true, windows: 0 })
    araucaria(pen, 24, 70, 23)
    araucaria(pen, 10, 70, 33)
    araucaria(pen, 132, 70, 21)
    promenade(pen, 1, 138, 4)
  },
}

export const CITIES: City[] = [
  SAO_PAULO, RIO, BRASILIA, SALVADOR, RECIFE, BELO_HORIZONTE, PORTO_ALEGRE, CURITIBA, TOKYO,
]
