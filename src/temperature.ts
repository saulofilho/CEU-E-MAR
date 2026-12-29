// A temperatura em números de pixel.
import { DEGREE, DEGREE_W, DIGIT_H, DIGIT_W, DIGITS, K } from "./scene.ts"

/** A tinta das letras. */
export const TYPE = 8
const GAP = 4 * K

/** A temperatura com os números do cartão, e uma sombra dura para ler sobre qualquer céu.
 *  `step` 2 desenha na metade do tamanho, para o widget. */
export function drawTemperature(idx: Uint8Array, W: number, H: number, value: number, x0: number, y0: number, step = 1) {
  const parts: { w: number; h: number; on: (x: number, y: number) => boolean }[] = []
  if (value < 0) parts.push({ w: 9 * K, h: DIGIT_H, on: (_, y) => Math.abs(y - DIGIT_H / 2 + 0.5) < 2 * K })
  for (const c of String(Math.abs(value))) {
    const digit = DIGITS[Number(c)] as Uint8Array
    parts.push({ w: DIGIT_W, h: DIGIT_H, on: (x, y) => digit[y * DIGIT_W + x] === 1 })
  }
  parts.push({ w: DEGREE_W, h: DEGREE_W, on: (x, y) => DEGREE[y * DEGREE_W + x] === 1 })
  for (const pass of [K / step, 0]) {
    let left = x0 + pass
    for (const p of parts) {
      for (let y = 0; y < p.h / step; y++)
        for (let x = 0; x < p.w / step; x++) {
          const [cx, cy] = [left + x, y0 + pass + y]
          if (cx < W && cy < H && p.on(x * step, y * step)) idx[cy * W + cx] = pass ? 0 : TYPE
        }
      left += (p.w + GAP) / step
    }
  }
}
