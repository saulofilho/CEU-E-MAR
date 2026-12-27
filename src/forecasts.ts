import type { PixelWeatherCondition, PixelWeatherHour } from "./scene"

/** Um dia inventado: temperatura em curva, com a mais fria às 5h e a mais quente às 15h. */
function dia(
  min: number,
  max: number,
  clima: (h: number) => [PixelWeatherCondition, number?],
): PixelWeatherHour[] {
  return Array.from({ length: 24 }, (_, h) => {
    const k = h >= 5 && h <= 15 ? (h - 5) / 10 : ((h - 15 + 24) % 24) / 14
    const subida = h >= 5 && h <= 15 ? k : 1 - k
    const [condition, intensity] = clima(h)
    const temp = min + (max - min) * (0.5 - 0.5 * Math.cos(Math.PI * subida))
    return { temp: Math.round(temp * 10) / 10, condition, intensity }
  })
}

export const FORECASTS: Record<string, PixelWeatherHour[]> = {
  Limpo: dia(12, 24, () => ["clear"]),
  Tempestade: dia(15, 23, (h) =>
    h < 11 ? ["partly-cloudy"] : h < 13 ? ["cloudy"] : h < 15 ? ["rain", 0.6] : h < 18 ? ["storm"] : ["clear"],
  ),
  Neve: dia(-9, 1, (h) => (h < 6 ? ["cloudy"] : h < 17 ? ["snow", 0.9] : ["clear"])),
  Neblina: dia(8, 15, (h) => (h < 14 ? ["fog"] : ["partly-cloudy"])),
  Vento: dia(10, 18, () => ["wind"]),
}
