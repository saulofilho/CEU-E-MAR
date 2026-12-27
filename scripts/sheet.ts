// Folha de contato: node scripts/sheet.ts saida.png clear:7,clear:19:rio,storm:16:sao-paulo [colunas]
import { writeFileSync } from "node:fs"
import { deflateSync } from "node:zlib"
import { CITIES } from "../src/cities.ts"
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

const crc = (b: Buffer) => {
  let c = ~0
  for (const v of b) {
    c ^= v
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  const sum = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  sum.writeUInt32BE(crc(body))
  return Buffer.concat([len, body, sum])
}
const head = Buffer.alloc(13)
head.writeUInt32BE(W, 0)
head.writeUInt32BE(H, 4)
head.set([8, 2, 0, 0, 0], 8)
const raw = Buffer.alloc(H * (W * 3 + 1))
for (let y = 0; y < H; y++) rgb.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3)
writeFileSync(
  out,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]),
)
