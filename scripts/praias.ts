// Folha de contato das praias: node scripts/praias.ts saida.png coqueiros:18.5:0.4[:clima],... [colunas] [largura] [altura]
import { type BeachId, colorsAt, createBeach } from "../src/praia.ts"
import { writePng } from "./png.ts"

const [out = "praias.png", list = "coqueiros:18.5:0.4", c = "2", w = "360", h = "225", z = "2"] = process.argv.slice(2)
const [W, H, Z] = [Number(w), Number(h), Number(z)]
const shots = list.split(",").map((s) => s.split(":"))
const cols = Math.min(Number(c), shots.length)
const rows = Math.ceil(shots.length / cols)
const TW = cols * (W * Z + 8)
const rgb = Buffer.alloc(TW * rows * (H * Z + 8) * 3, 20)
shots.forEach(([id, hour, level, climate], n) => {
  const beach = createBeach(id as BeachId, W, H)
  const sky = { storm: 0, rain: 0, snow: 0, fog: 0, wind: 0 }
  if (climate === "chuva") Object.assign(sky, { storm: 1, rain: 0.8 })
  if (climate === "nublado") sky.storm = 0.82
  if (climate === "neblina") sky.fog = 1
  const start = performance.now()
  beach.render({ solar: Number(hour), t: 7, level: Number(level), sky })
  const one = performance.now()
  for (let k = 0; k < 10; k++) beach.render({ solar: Number(hour), t: 7.1 + k / 12, level: Number(level), sky })
  console.log(id, "primeiro", (one - start).toFixed(0), "ms; seguintes", ((performance.now() - one) / 10).toFixed(1), "ms")
  const colors = colorsAt(Number(hour), sky, id as BeachId)
  const x0 = (n % cols) * (W * Z + 8)
  const y0 = Math.floor(n / cols) * (H * Z + 8)
  for (let y = 0; y < H * Z; y++)
    for (let x = 0; x < W * Z; x++) {
      const k = (beach.idx[Math.floor(y / Z) * W + Math.floor(x / Z)] as number) * 3
      rgb.set(colors.subarray(k, k + 3), ((y0 + y) * TW + x0 + x) * 3)
    }
})
writePng(out, TW, rows * (H * Z + 8), rgb)
