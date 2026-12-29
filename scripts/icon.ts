// Os ícones do site e do app: node scripts/icon.ts. Um coqueiro contra o sol, numa grade de 32 células.
import { writePng } from "./png.ts"

const N = 32
const INK = { night: "02132b", deep: "05407f", blue: "0f6fd0", violet: "9a7fe8", pink: "e58fc9", orange: "ff9f5e", gold: "ffc774" }

/** Cada folha: a direção em que sai do tronco e o comprimento. Depois ela cai com o peso. */
const LEAVES = [[-2.9, 9], [-2.3, 8], [-0.85, 8], [-0.2, 9], [0.45, 7], [2.65, 7]] as const
const leaf = (x: number, y: number) =>
  LEAVES.some(([angle, length]) => {
    for (let t = 0; t < length; t += 0.3) {
      const px = 18 + Math.cos(angle) * t
      const py = 9.5 + Math.sin(angle) * t + t * t * 0.075
      if (Math.abs(x - px) < 0.75 && Math.abs(y - py) < 0.75) return true
    }
    return false
  })

function ink(x: number, y: number): keyof typeof INK {
  const trunk = 13 + ((26 - y) / 16) ** 2 * 5
  if (y >= 10 && y < 27 && Math.abs(x - trunk) < (y > 22 ? 1.3 : 0.9)) return "night"
  if (leaf(x, y)) return "night"
  if (y >= 26 - Math.max(0, 3 - Math.abs(x - 12) * 0.35)) return "night"
  if (y >= 23) return y % 2 ? "deep" : "blue"
  if (Math.hypot(x - 17, y - 15) < 9) return y < 13 ? "gold" : "orange"
  return y < 7 ? "blue" : y < 14 ? "violet" : "pink"
}

/** O desenho no meio, com a borda repetida até o fim da imagem. */
function save(out: string, size: number, cell: number) {
  const rgb = Buffer.alloc(size ** 2 * 3)
  const at = (v: number) => Math.min(N - 1, Math.max(0, Math.floor((v - (size - N * cell) / 2) / cell)))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const hex = INK[ink(at(x), at(y))]
      rgb.set([0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)), (y * size + x) * 3)
    }
  writePng(`public/${out}`, size, size, rgb)
}
save("icon.png", 180, 6)
// Ao mudar o desenho, mude também o nome destes: o Android só troca o ícone instalado se o endereço mudar.
save("coqueiro-192.png", 192, 6)
save("coqueiro-512.png", 512, 16)
// O iPhone corta os cantos sozinho.
save("../ios/App/Assets.xcassets/AppIcon.appiconset/icon.png", 1024, 32)
// O Android recorta este em círculo ou gota: o coqueiro fica menor, no centro.
save("coqueiro-maskable.png", 512, 13)
