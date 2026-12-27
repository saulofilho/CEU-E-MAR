// Folha de contato: node scripts/sheet.ts saida.png clear:7,clear:19:rio,storm:16:sao-paulo [colunas]
import { CITIES } from "../src/cities.ts"
import { writePng } from "./png.ts"
import { CW, createDay, createScene, paletteAt, SH, type PixelWeatherCondition } from "../src/scene.ts"

const [out = "sheet.png", list = "clear:12", colsArg = "3"] = process.argv.slice(2)
const shots = list.split(",").map((s) => s.split(":") as [PixelWeatherCondition, string, string?])
const cols = Math.min(Number(colsArg), shots.length)
const rows = Math.ceil(shots.length / cols)
const Z = 2
const gap = 8
const W = cols * (CW * Z + gap) + gap
const H = rows * (SH * Z + gap) + gap
const rgb = Buffer.alloc(W * H * 3, 20)
shots.forEach(([condition, hour, city], n) => {
  const scene = createScene(CITIES.find((c) => c.id === city))
  const h = Number(hour)
  const day = createDay(Array.from({ length: 24 }, () => ({ temp: 10, condition })))
  const P = paletteAt(day, h)
  scene.render(day, P, { h, t: 3, rainT: 3, flash: 0, bolt: false })
  const inks = P.wave > 0.5 ? P.b : P.a
  const x0 = gap + (n % cols) * (CW * Z + gap)
  const y0 = gap + Math.floor(n / cols) * (SH * Z + gap)
  for (let y = 0; y < SH * Z; y++)
    for (let x = 0; x < CW * Z; x++) {
      const k = scene.idx[Math.floor(y / Z) * CW + Math.floor(x / Z)] as number
      rgb.set(inks[k] as number[], ((y0 + y) * W + x0 + x) * 3)
    }
})

writePng(out, W, H, rgb)
