// O ícone do site: node scripts/icon.ts. Uma grade de 18, com 10 pixels por célula.
import { writePng } from "./png.ts"

const N = 18
const Z = 10
const INK: Record<string, string> = { n: "05407f", b: "0f6fd0", c: "4a93f5", p: "e58fc9", o: "ff9f5e", w: "ffffff", d: "02202f" }
// Montanha com a contraluz do lado direito e o reflexo no lago.
const ART = [
  "nnnnnnnnnnnnnnnnnn",
  "nnnnnnnnnnnnnnnnnn",
  "nbnbnbnbnbnbnbnbnb",
  "bbbbbbbbbbbbbbbbbb",
  "bbbbbbbbdobbbbbbbb",
  "bcbcbcbddoobcbcbcb",
  "ccccccdddoooccccccc",
  "cccccdddddooocccccc",
  "ccccddddddpooocccc",
  "pcpcddddddppooopcp",
  "ppddddddddpppooopp",
  "pddddddddddpppooop",
  "wwwwwwwwwwwwwwwwww",
  "bbdddddddddpppoobb",
  "bbbbdddddddppobbbb",
  "nnbnbddddddpobnbnn",
  "nnnnnnnddppnnnnnnn",
  "nnnnnnnnnnnnnnnnnn",
]
const rgb = Buffer.alloc((N * Z) ** 2 * 3)
for (let y = 0; y < N * Z; y++)
  for (let x = 0; x < N * Z; x++) {
    const hex = INK[ART[Math.floor(y / Z)]?.[Math.floor(x / Z)] as string] as string
    rgb.set([0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)), (y * N * Z + x) * 3)
  }
writePng("public/icon.png", N * Z, N * Z, rgb)
