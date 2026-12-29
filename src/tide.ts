// A maré: nível do mar do Open-Meteo Marine (modelo SMOC, grade de ~8 km) virado em curva e tábua.
import type { Place } from "./openMeteo.ts"
import { getSaved, query, todayAt } from "./saved.ts"

/** O modelo dá a média de cada hora com o carimbo do começo dela: o valor é do meio da hora.
 *  Medido contra as tábuas da NOAA em 9 portos: sem isto, tudo sai uns 30 min adiantado. */
const MIDDLE = 0.5
const PAST = 24
/** O modelo do mar vai até uns 9 dias e meio; depois, só vêm vazios. */
const DAYS = 9

export interface Extreme {
  /** Horas desde a meia-noite de hoje, no lugar. */
  h: number
  height: number
  high: boolean
}
export interface Tide {
  key: string
  /** Os dias da tábua, de hoje em diante, como 2026-12-28. */
  dates: string[]
  /** Metros acima da maré mais baixa destes dias. */
  at: (h: number) => number
  /** De 0, a mais baixa destes dias, a 1, a mais alta. */
  level: (h: number) => number
  extremes: Extreme[]
  /** Altura das ondas e temperatura da água, por hora, desde a meia-noite de hoje. */
  waves: (number | null)[]
  water: (number | null)[]
  /** Meia-noite de hoje no lugar, como se fosse UTC. */
  midnight: number
  offset: number
  /** Quando foi baixada, se a internet falhou e esta é a cópia guardada. */
  savedAt?: number
}

export function createTide(
  sea: number[],
  rest: { waves?: (number | null)[]; water?: (number | null)[]; midnight?: number; offset?: number; savedAt?: number } = {},
): Tide {
  const v = (i: number) => sea[Math.min(sea.length - 1, Math.max(0, i))] as number
  const raw = (h: number) => {
    const x = h + PAST - MIDDLE
    const i = Math.floor(x)
    const f = x - i
    const [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  }
  const STEP = 1 / 12
  const from = -12
  const until = sea.length - PAST
  const days = Math.min(DAYS, Math.floor(until / 24))
  const line = Array.from({ length: Math.round((Math.min(days * 24 + 6, until) - from) / STEP) }, (_, i) => raw(from + i * STEP))
  const week = line.slice(12 / STEP, (12 + days * 24) / STEP)
  const low = Math.min(...week)
  const range = Math.max(0.2, Math.max(...week) - low)

  // Uma virada só conta quando o mar anda o bastante para o outro lado: ondulações do modelo não são marés.
  const turn = Math.max(0.05, range * 0.1)
  const extremes: Extreme[] = []
  let best = 0
  let up: boolean | null = null
  line.forEach((y, i) => {
    const top = line[best] as number
    if (up === null) {
      if (Math.abs(y - (line[0] as number)) > turn) {
        up = y > (line[0] as number)
        best = i
      }
    } else if (up ? y > top : y < top) best = i
    else if (Math.abs(y - top) > turn) {
      extremes.push({ h: from + best * STEP, height: Math.max(0, top - low), high: up })
      up = !up
      best = i
    }
  })
  return {
    key: `${sea.length}:${sea.join()}`,
    dates: Array.from({ length: days }, (_, d) => new Date((rest.midnight ?? 0) + d * 864e5).toISOString().slice(0, 10)),
    at: (h) => Math.max(0, raw(h) - low),
    level: (h) => Math.min(1, Math.max(0, (raw(h) - low) / range)),
    extremes: extremes.slice(1),
    waves: rest.waves ?? [],
    water: rest.water ?? [],
    midnight: rest.midnight ?? 0,
    offset: rest.offset ?? 0,
    savedAt: rest.savedAt,
  }
}

/** A mesma maré vista de outro dia: a hora 0 passa a ser a meia-noite dele. */
export function tideOn(tide: Tide, d: number): Tide {
  if (!d) return tide
  const by = d * 24
  return {
    ...tide,
    key: `${d}:${tide.key}`,
    at: (h) => tide.at(h + by),
    level: (h) => tide.level(h + by),
    extremes: tide.extremes.map((e) => ({ ...e, h: e.h - by })),
    waves: tide.waves.slice(by),
    water: tide.water.slice(by),
    midnight: tide.midnight + d * 864e5,
  }
}

export interface RawTide {
  utc_offset_seconds: number
  hourly: {
    time: string[]
    sea_level_height_msl: (number | null)[]
    wave_height: (number | null)[]
    sea_surface_temperature: (number | null)[]
  }
}

export const tideUrl = (place: Place) =>
  `https://marine-api.open-meteo.com/v1/marine?${query({
    latitude: place.latitude,
    longitude: place.longitude,
    hourly: "sea_level_height_msl,wave_height,sea_surface_temperature",
    timezone: "auto",
    past_days: 1,
    forecast_days: DAYS + 1,
  })}`

/** A maré de um lugar, ou null onde não há mar por perto. */
export async function getTide(place: Place, signal?: AbortSignal): Promise<Tide | null> {
  const { data, savedAt } = await getSaved<RawTide>(tideUrl(place), signal)
  return tideOf(data, savedAt)
}

/** A resposta do Open-Meteo virada em maré, ou null se ela veio vazia. */
export function tideOf(data: RawTide, savedAt?: number): Tide | null {
  const { hourly, utc_offset_seconds: offset } = data
  // A tábua começa à meia-noite do dia em que foi baixada: guardada, só vale nesse dia.
  if (savedAt && !hourly.time[PAST]?.startsWith(todayAt(offset))) throw new Error("A maré guardada é de outro dia.")
  const sea = [...hourly.sea_level_height_msl]
  while (sea.length && sea.at(-1) == null) sea.pop()
  if (sea.length < PAST + 48) return null
  if (!sea.every((x) => Number.isFinite(x))) return null
  return createTide(sea as number[], {
    waves: hourly.wave_height.slice(PAST),
    water: hourly.sea_surface_temperature.slice(PAST),
    midnight: Date.parse(`${hourly.time[PAST]}Z`),
    offset,
    savedAt,
  })
}

/** O modelo não é preciso ao minuto, então a hora vem de 10 em 10. */
export function clockOf(h: number) {
  const m = Math.round((h * 60) / 10) * 10
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}
export const metres = (v: number) => `${v.toFixed(1).replace(".", ",")} m`

/** O que o mar faz numa hora. */
export function tideLabel(tide: Tide, hour: number) {
  const near = tide.extremes.find((e) => Math.abs(e.h - hour) <= 0.5)
  if (near) return `${near.high ? "Preamar" : "Baixa-mar"} ${clockOf(near.h)}`
  const next = tide.extremes.find((e) => e.h > hour)
  if (!next) return tide.at(hour + 0.2) > tide.at(hour) ? "Enchendo" : "Vazando"
  return `${next.high ? "Enchendo" : "Vazando"} até ${clockOf(next.h)}`
}

const SYNODIC = 29.530588853
/** A lua de um instante, e a força que ela dá à maré. */
export function moonOf(ms: number) {
  const age = ((((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % SYNODIC) + SYNODIC) % SYNODIC
  const names = ["Lua nova", "Lua crescente", "Quarto crescente", "Crescente gibosa", "Lua cheia", "Minguante gibosa", "Quarto minguante", "Lua minguante"]
  const half = SYNODIC / 2
  const off = Math.min(age % half, half - (age % half)) // dias até a nova ou a cheia
  return {
    name: names[Math.round((age / SYNODIC) * 8) % 8] as string,
    // A maré responde à lua com um ou dois dias de atraso; a faixa larga cobre isso.
    pull: off <= 2.2 ? "maré de sizígia, a mais forte" : off >= half / 2 - 2.2 ? "maré de quadratura, a mais fraca" : "",
  }
}

const port = (id: number, name: string, state: string, latitude: number, longitude: number): Place => ({
  id: 100 + id, name, region: `${state}, Brasil`, latitude, longitude,
})
export const PORTS: Place[] = [
  port(1, "Belém", "Pará", -1.456, -48.49),
  port(2, "São Luís", "Maranhão", -2.53, -44.3),
  port(3, "Fortaleza", "Ceará", -3.717, -38.47),
  port(4, "Natal", "Rio Grande do Norte", -5.79, -35.2),
  port(5, "Recife", "Pernambuco", -8.05, -34.9),
  port(6, "Salvador", "Bahia", -12.97, -38.51),
  port(7, "Vitória", "Espírito Santo", -20.32, -40.32),
  port(8, "Rio de Janeiro", "Rio de Janeiro", -22.92, -43.2),
  port(9, "Santos", "São Paulo", -23.96, -46.33),
  port(10, "Paranaguá", "Paraná", -25.52, -48.5),
  port(11, "Florianópolis", "Santa Catarina", -27.6, -48.55),
  port(12, "Rio Grande", "Rio Grande do Sul", -32.03, -52.1),
]
/** O porto da lista mais perto de um lugar sem mar, se houver um a menos de 1.200 km. */
export function nearestPort(p: Place): Place | undefined {
  const far = (q: Place) =>
    Math.hypot((q.latitude - p.latitude) * 111, (q.longitude - p.longitude) * 111 * Math.cos((p.latitude * Math.PI) / 180))
  const best = PORTS.reduce((a, b) => (far(b) < far(a) ? b : a))
  return far(best) < 1200 ? best : undefined
}
