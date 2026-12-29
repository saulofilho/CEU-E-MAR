// Previsão real do Open-Meteo: sem chave, uma entrada por hora no horário local do lugar.
import { getSaved, query, todayAt } from "./saved.ts"
import { fromWeatherCode, type PixelWeatherCondition, type PixelWeatherHour } from "./scene.ts"

export interface Place {
  id: number
  name: string
  /** Estado e país, para distinguir cidades de mesmo nome. */
  region: string
  /** Código do país, com duas letras. Falta em lugares salvos por versões antigas. */
  country?: string
  latitude: number
  longitude: number
}

export interface ForecastDay {
  /** Como 2026-12-28. */
  date: string
  /** 25 horas: da meia-noite deste dia à próxima. */
  hourly: PixelWeatherHour[]
  sunrise: string
  sunset: string
  max: number
  min: number
  /** O tempo que resume o dia claro. */
  condition: PixelWeatherCondition
  /** Maior chance de chuva do dia, em %. */
  rain: number | null
}
export interface Forecast {
  /** De hoje em diante. */
  days: ForecastDay[]
  /** Fuso do lugar, em segundos. */
  offset: number
  /** Quando foi baixada, se a internet falhou e esta é a cópia guardada. */
  savedAt?: number
}

async function get(url: string, params: Record<string, string>, signal?: AbortSignal) {
  const limit = AbortSignal.timeout(12_000)
  const r = await fetch(`${url}?${new URLSearchParams(params)}`, {
    signal: signal ? AbortSignal.any([signal, limit]) : limit,
  })
  if (!r.ok) throw new Error(`Open-Meteo respondeu ${r.status}`)
  return r.json()
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  const { results = [] } = await get(
    "https://geocoding-api.open-meteo.com/v1/search",
    { name, count: "6", language: "pt", format: "json" },
    signal,
  )
  return results.map(
    (r: Place & { admin1?: string; country_code?: string }): Place => ({
      id: r.id,
      name: r.name,
      region: [r.admin1, r.country].filter(Boolean).join(", "),
      country: r.country_code,
      latitude: r.latitude,
      longitude: r.longitude,
    }),
  )
}

export interface RawForecast {
  utc_offset_seconds: number
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; wind_speed_10m: number[] }
  daily: { time: string[]; sunrise: string[]; sunset: string[]; daylight_duration: number[]; precipitation_probability_max: (number | null)[] }
}
/** Em que dia dos baixados o lugar está agora, ou -1. */
const daysIn = (r: RawForecast) => r.daily.time.indexOf(todayAt(r.utc_offset_seconds))

/** Acima disto, em km/h, um céu aberto conta como dia de vento. O código do tempo não traz vento. */
const WINDY = 35
const DAYS = 10

/** Chuva, neve ou tempestade em pelo menos 3 horas do dia claro mandam; senão, vale o céu mais comum.
 *  O código diário do Open-Meteo é o pior do dia inteiro: neblina às 5h viraria um dia de neblina. */
function summary(hourly: PixelWeatherHour[]): PixelWeatherCondition {
  const seen = hourly.slice(7, 20).map((h) => h.condition ?? "clear")
  const wet = (["storm", "snow", "rain"] as const).filter((c) => seen.includes(c))
  if (wet[0] && seen.filter((c) => (wet as string[]).includes(c)).length >= 3) return wet[0]
  const dry = seen.filter((c) => !(wet as string[]).includes(c))
  const count = (c: PixelWeatherCondition) => dry.filter((x) => x === c).length
  return dry.reduce((a, b) => (count(b) > count(a) ? b : a), dry[0] ?? "clear")
}

export const forecastUrl = (place: Place) =>
  `https://api.open-meteo.com/v1/forecast?${query({
    latitude: place.latitude,
    longitude: place.longitude,
    hourly: "temperature_2m,weather_code,wind_speed_10m",
    daily: "sunrise,sunset,daylight_duration,precipitation_probability_max",
    timezone: "auto",
    // Dois a mais: a última meia-noite, e a cópia guardada ainda serve amanhã.
    forecast_days: DAYS + 2,
  })}`

export async function getForecast(place: Place, signal?: AbortSignal): Promise<Forecast> {
  const { data, savedAt } = await getSaved<RawForecast>(forecastUrl(place), signal)
  return forecastOf(data, savedAt)
}

/** A resposta do Open-Meteo virada em dias. */
export function forecastOf(data: RawForecast, savedAt?: number): Forecast {
  const today = daysIn(data)
  if (savedAt && (today < 0 || today > 1)) throw new Error("A previsão guardada é antiga demais.")
  const { hourly, daily } = data
  const dayAt = (d: number): ForecastDay => {
    // Perto dos polos há dias sem nascer ou sem pôr do sol, e os dois horários vêm iguais.
    const light = daily.daylight_duration[d] as number
    const polar = light <= 0 ? "Noite polar" : light >= 86_400 ? "Sol da meia-noite" : undefined
    const hours = hourly.time.slice(d * 24, d * 24 + 25).map((_, n): PixelWeatherHour => {
      const i = d * 24 + n
      const sky = fromWeatherCode(hourly.weather_code[i] as number)
      const wind = hourly.wind_speed_10m[i] as number
      const open = sky.condition === "clear" || sky.condition === "partly-cloudy"
      const temp = hourly.temperature_2m[i] as number
      if (open && wind >= WINDY) return { temp, condition: "wind", intensity: Math.min(1, wind / 70) }
      return { temp, ...sky, label: open ? polar : undefined }
    })
    const temps = hours.slice(0, 24).map((h) => h.temp)
    return {
      date: daily.time[d] as string,
      hourly: hours,
      sunrise: polar ? (light <= 0 ? "11:00" : "0:30") : (daily.sunrise[d] as string),
      sunset: polar ? (light <= 0 ? "13:00" : "23:30") : (daily.sunset[d] as string),
      max: Math.round(Math.max(...temps)),
      min: Math.round(Math.min(...temps)),
      condition: summary(hours),
      rain: daily.precipitation_probability_max[d] ?? null,
    }
  }
  const first = Math.max(0, today)
  return {
    days: Array.from({ length: Math.min(DAYS, daily.time.length - first) }, (_, n) => dayAt(first + n)),
    offset: data.utc_offset_seconds,
    savedAt,
  }
}
