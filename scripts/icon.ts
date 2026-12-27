// Os ícones do site e do app: node scripts/icon.ts. Uma grade de 18 células.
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
/** O desenho no meio, com a borda repetida até o fim da imagem. */
function save(out: string, size: number, cell: number) {
  const rgb = Buffer.alloc(size ** 2 * 3)
  const at = (v: number) => Math.min(N - 1, Math.max(0, Math.floor((v - (size - N * cell) / 2) / cell)))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const hex = INK[ART[at(y)]?.[at(x)] as string] as string
      rgb.set([0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)), (y * size + x) * 3)
    }
  writePng(`public/${out}`, size, size, rgb)
}
save("icon.png", 180, 10)
save("icon-192.png", 192, 10)
save("icon-512.png", 512, 28)
// O Android recorta este em círculo ou gota: a montanha fica menor, no centro.
save("icon-maskable.png", 512, 22)
