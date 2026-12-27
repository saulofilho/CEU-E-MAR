// Grava um PNG RGB sem dependências.
import { writeFileSync } from "node:fs"
import { deflateSync } from "node:zlib"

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

export function writePng(out: string, W: number, H: number, rgb: Buffer) {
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
}
