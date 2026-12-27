// Previsão real do Open-Meteo: sem chave, uma entrada por hora no horário local do lugar.
import { getSaved, todayAt } from "./saved.ts"
import { fromWeatherCode, type PixelWeatherHour } from "./scene.ts"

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

export interface Forecast {
  /** 25 horas: da meia-noite de hoje à próxima. */
  hourly: PixelWeatherHour[]
  sunrise: string
  sunset: string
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

interface Raw {
  utc_offset_seconds: number
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; wind_speed_10m: number[] }
  daily: { time: string[]; sunrise: string[]; sunset: string[]; daylight_duration: number[] }
}
/** Em que dia dos baixados o lugar está agora, ou -1. */
const daysIn = (r: Raw) => r.daily.time.indexOf(todayAt(r.utc_offset_seconds))

/** Acima disto, em km/h, um céu aberto conta como dia de vento. O código do tempo não traz vento. */
const WINDY = 35

export async function getForecast(place: Place, signal?: AbortSignal): Promise<Forecast> {
  const query = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      hourly: "temperature_2m,weather_code,wind_speed_10m",
      daily: "sunrise,sunset,daylight_duration",
      timezone: "auto",
      // Hoje e mais dois: a cópia guardada ainda serve amanhã.
      forecast_days: "3",
  })
  const { data, savedAt } = await getSaved<Raw>(`https://api.open-meteo.com/v1/forecast?${query}`, signal)
  const today = daysIn(data)
  if (savedAt && (today < 0 || today > 1)) throw new Error("A previsão guardada é antiga demais.")
  const d = Math.max(0, today)
  const { hourly, daily } = data
  // Perto dos polos há dias sem nascer ou sem pôr do sol, e os dois horários vêm iguais.
  const light = daily.daylight_duration[d] as number
  const polar = light <= 0 ? "Noite polar" : light >= 86_400 ? "Sol da meia-noite" : undefined
  return {
    hourly: hourly.time.slice(d * 24, d * 24 + 25).map((_, n): PixelWeatherHour => {
      const i = d * 24 + n
      const sky = fromWeatherCode(hourly.weather_code[i])
      const wind = hourly.wind_speed_10m[i] as number
      const open = sky.condition === "clear" || sky.condition === "partly-cloudy"
      const temp = hourly.temperature_2m[i]
      if (open && wind >= WINDY)
        return { temp, condition: "wind", intensity: Math.min(1, wind / 70) }
      return { temp, ...sky, label: open ? polar : undefined }
    }),
    sunrise: polar ? (light <= 0 ? "11:00" : "0:30") : (daily.sunrise[d] as string),
    sunset: polar ? (light <= 0 ? "13:00" : "23:30") : (daily.sunset[d] as string),
    offset: data.utc_offset_seconds,
    savedAt,
  }
}
