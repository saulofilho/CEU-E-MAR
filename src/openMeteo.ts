// Previsão real do Open-Meteo: sem chave, uma entrada por hora no horário local do lugar.
import { fromWeatherCode, type PixelWeatherHour } from "./scene.ts"

export interface Place {
  id: number
  name: string
  /** Estado e país, para distinguir cidades de mesmo nome. */
  region: string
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
    (r: Place & { admin1?: string; country?: string }): Place => ({
      id: r.id,
      name: r.name,
      region: [r.admin1, r.country].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
    }),
  )
}

/** Acima disto, em km/h, um céu aberto conta como dia de vento. O código do tempo não traz vento. */
const WINDY = 35

export async function getForecast(place: Place, signal?: AbortSignal): Promise<Forecast> {
  const data = await get(
    "https://api.open-meteo.com/v1/forecast",
    {
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      hourly: "temperature_2m,weather_code,wind_speed_10m",
      daily: "sunrise,sunset,daylight_duration",
      timezone: "auto",
      forecast_days: "2",
    },
    signal,
  )
  const { hourly, daily } = data
  // Perto dos polos há dias sem nascer ou sem pôr do sol, e os dois horários vêm iguais.
  const light = daily.daylight_duration[0] as number
  const polar = light <= 0 ? "Noite polar" : light >= 86_400 ? "Sol da meia-noite" : undefined
  return {
    hourly: hourly.time.slice(0, 25).map((_: string, i: number): PixelWeatherHour => {
      const sky = fromWeatherCode(hourly.weather_code[i])
      const wind = hourly.wind_speed_10m[i] as number
      const open = sky.condition === "clear" || sky.condition === "partly-cloudy"
      const temp = hourly.temperature_2m[i]
      if (open && wind >= WINDY)
        return { temp, condition: "wind", intensity: Math.min(1, wind / 70) }
      return { temp, ...sky, label: open ? polar : undefined }
    }),
    sunrise: polar ? (light <= 0 ? "11:00" : "0:30") : daily.sunrise[0],
    sunset: polar ? (light <= 0 ? "13:00" : "23:30") : daily.sunset[0],
    offset: data.utc_offset_seconds,
  }
}

/** A hora cheia de agora no lugar, que pode não ser a de quem olha. */
export const hourNow = (offset: number) => new Date(Date.now() + offset * 1000).getUTCHours()
