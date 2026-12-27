// A imagem que aparece quando alguém compartilha o link: node scripts/share.ts
// Quatro cidades lado a lado, da manhã à noite, com o nome no céu.
import { CITIES } from "../src/cities.ts"
import { CW, createDay, createScene, paletteAt } from "../src/scene.ts"
import { writePng } from "./png.ts"

const Z = 3
const W = 400
const H = 210
const TOP = 6
// Cidade, hora e a primeira coluna do recorte de 100 células.
const SLICES = [
  ["rio", 7.4, 48],
  ["curitiba", 12, 56],
  ["sao-paulo", 18.8, 64],
  ["tokyo", 21.5, 26],
] as const
const GLYPHS: Record<string, string> = {
  C: ".###.#...##....#....#....#...#.###.",
  L: "#....#....#....#....#....#....#####",
  I: "#####..#....#....#....#....#..#####",
  M: "#...###.###.#.##.#.##...##...##...#",
  A: ".###.#...##...#######...##...##...#",
  X: "#...##...#.#.#...#...#.#.#...##...#",
}

const day = createDay(Array.from({ length: 24 }, () => ({ temp: 10 })))
const picture = Array.from({ length: W * H }, () => [0, 0, 0] as number[])
const wide = W / SLICES.length
const inksAt = SLICES.map(([id, h, from], n) => {
  const scene = createScene(CITIES.find((c) => c.id === id))
  const P = paletteAt(day, h)
  const inks = P.wave > 0.5 ? P.b : P.a
  scene.render(day, P, { h, t: 3, rainT: 0, flash: 0, bolt: false })
  for (let y = 0; y < H; y++)
    for (let x = 0; x < wide; x++)
      picture[y * W + n * wide + x] = inks[scene.idx[(y + TOP) * CW + from + x] as number] as number[]
  return inks
})

// As letras seguem os números do widget: passo de 5 células, traço de 7, sombra dura.
const STEP = 5
const PEN = 7
const word = "CLIMAX"
const each = STEP * 4 + PEN + 7
const x0 = Math.round((W - (each * word.length - 7)) / 2)
for (const pass of [0, 1])
  [...word].forEach((letter, n) => {
    ;[...(GLYPHS[letter] as string)].forEach((c, i) => {
      if (c !== "#") return
      const x = x0 + n * each + (i % 5) * STEP + (pass ? 0 : 2)
      const y = 8 + Math.floor(i / 5) * STEP + (pass ? 0 : 2)
      for (let j = 0; j < PEN; j++)
        for (let k = 0; k < PEN; k++) {
          const inks = inksAt[Math.floor((x + k) / wide)] as number[][]
          picture[(y + j) * W + x + k] = (pass ? inks[8] : inks[0]) as number[]
        }
    })
  })

const rgb = Buffer.alloc(W * Z * H * Z * 3)
for (let y = 0; y < H * Z; y++)
  for (let x = 0; x < W * Z; x++)
    rgb.set(picture[Math.floor(y / Z) * W + Math.floor(x / Z)] as number[], (y * W * Z + x) * 3)
writePng("public/share.png", W * Z, H * Z, rgb)
