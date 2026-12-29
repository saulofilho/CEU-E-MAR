// O motor do widget do iPhone: roda no JavaScriptCore, sem página, fetch nem localStorage.
// O Swift baixa os dados e pede os textos e os pixels de cada hora.
import { sceneryFor } from "./places.ts"
import { forecastOf, forecastUrl, type Forecast, type Place, type RawForecast } from "./openMeteo.ts"
import { conditionLabel, createDay, createScene, frameOf, paletteAt, type PixelWeatherDay, type Scenery } from "./scene.ts"
import { drawTemperature } from "./temperature.ts"
import { clockOf, metres, nearestPort, type RawTide, type Tide, tideOf, tideUrl } from "./tide.ts"

let place: Place
let port: Place | undefined
let scenery: Scenery | undefined
let forecast: Forecast
let tide: Tide | null
let sea: Place
const days = new Map<string, PixelWeatherDay>()
let scene: { key: string; it: ReturnType<typeof createScene> } | undefined

/** Os endereços a baixar para um lugar. O do porto só é usado se o lugar não tiver mar. */
function plan(json: string) {
  place = JSON.parse(json)
  scenery = sceneryFor(place)
  port = nearestPort(place)
  return JSON.stringify({ forecast: forecastUrl(place), sea: tideUrl(place), port: port && tideUrl(port) })
}

const read = (json: string | null): RawTide | null => {
  try {
    const raw = json && JSON.parse(json)
    return raw?.hourly ? raw : null
  } catch {
    return null
  }
}
function load(weather: string, own: string | null, near: string | null) {
  forecast = forecastOf(JSON.parse(weather) as RawForecast)
  days.clear()
  const [a, b] = [read(own), read(near)]
  sea = place
  tide = a && tideOf(a)
  // Só vale o porto quando a resposta diz que não há mar ali, não quando ela falhou.
  if (a && !tide && b && port) {
    tide = tideOf(b)
    sea = port
  }
}

/** O dia e a hora do lugar num instante. */
function moment(ms: number) {
  const local = new Date(ms + forecast.offset * 1000)
  const date = local.toISOString().slice(0, 10)
  const day = forecast.days.find((d) => d.date === date)
  if (!day) return
  if (!days.has(date)) days.set(date, createDay(day.hourly, { sunrise: day.sunrise, sunset: day.sunset }))
  return { day, sky: days.get(date) as PixelWeatherDay, h: Math.min(23.99, local.getUTCHours() + local.getUTCMinutes() / 60) }
}

/** O que escrever num instante, ou null se a previsão não chega até ele. */
function info(ms: number) {
  const m = moment(ms)
  if (!m) return null
  const h = tide ? (ms + tide.offset * 1000 - tide.midnight) / 36e5 : 0
  const next = tide?.extremes.filter((e) => e.h > h).slice(0, 2) ?? []
  return JSON.stringify({
    place: place.name,
    temp: Math.round(m.sky.temp(m.h)),
    label: conditionLabel(m.sky, m.h, 24),
    max: m.day.max,
    min: m.day.min,
    port: sea.name === place.name ? null : sea.name,
    tides: next.map((e) => ({ high: e.high, clock: clockOf(e.h), height: metres(e.height) })),
  })
}

const PALETTE = 256 * 3
let out: Uint8Array | undefined

/** Um instante desenhado: 256 cores em RGB e depois um índice por célula. `corner` é onde começam os números, em células. */
function paint(ms: number, W: number, H: number, corner: number) {
  const m = moment(ms)
  if (!m) return null
  const key = `${place.id}|${place.name}|${W}|${H}`
  // Num quadro baixo, a margem desce para sobrar céu atrás dos textos.
  if (scene?.key !== key) scene = { key, it: createScene(scenery, frameOf(W, H, H < 200 ? 0.7 : 0.6)) }
  const P = paletteAt(m.sky, m.h)
  const { idx } = scene.it
  scene.it.render(m.sky, P, { h: m.h, t: 3, rainT: 3, flash: 0, bolt: false })
  drawTemperature(idx, W, H, Math.round(m.sky.temp(m.h)), corner, corner, 2)
  const inks = P.wave > 0.5 ? P.b : P.a
  // Paleta e índices em vez de RGBA: o iPhone dá pouca memória a um widget.
  if (out?.length !== PALETTE + W * H) out = new Uint8Array(PALETTE + W * H)
  out.fill(0, 0, PALETTE)
  inks.forEach((c, i) => out?.set([...c].slice(0, 3).map(Math.round), i * 3))
  out.set(idx.subarray(0, W * H), PALETTE)
  return out
}

;(globalThis as { widget?: unknown }).widget = { plan, load, info, paint }
