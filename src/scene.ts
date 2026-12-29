// Baseado em "Pixel weather", do chatcn (https://chatcn.dev), de @AadiChowdhury7. Licença: ver NOTICE.md.
export type PixelWeatherCondition =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "rain"
  | "storm"
  | "snow"
  | "wind"
  | "fog"

export interface PixelWeatherHour {
  temp: number
  /** What the sky does. Default `clear`. */
  condition?: PixelWeatherCondition
  /** How strong it is, 0 to 1: a drizzle is rain at 0.35, a downpour rain at 1. */
  intensity?: number
  /** The words under the place name. Written for you when left out. */
  label?: string
}

/* -------------------------------------------------------------------------------------------------
 * Small maths
 * -----------------------------------------------------------------------------------------------*/

/** A read that is known to be in range. */
const at = (a: ArrayLike<number>, i: number) => a[i] as number

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** The 8 by 8 ordered screen, 0 to 1. */
const BAYER = (() => {
  // Each bit of x and y picks a quarter: the finest bit weighs most.
  const quarter = (x: number, y: number) => (y ? (x ? 1 : 3) : x ? 2 : 0)
  return Float32Array.from({ length: 64 }, (_, i) => {
    const x = i & 7
    const y = i >> 3
    let v = 0
    for (let bit = 0; bit < 3; bit++) v = v * 4 + quarter((x >> bit) & 1, (y >> bit) & 1)
    return (v + 0.5) / 64
  })
})()
export const screen = (x: number, y: number) => BAYER[(y & 7) * 8 + (x & 7)] as number

function random(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const noise = (x: number, y: number) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const u = smooth(0, 1, x - xi)
  const v = smooth(0, 1, y - yi)
  return lerp(
    lerp(hash(xi, yi), hash(xi + 1, yi), u),
    lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
    v,
  )
}
const fbm = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15

/** A smooth line through points given as a flat list: x, y, x, y. */
export const ridge = (p: number[]) => (x: number) => {
  let i = 0
  while (i < p.length - 4 && x > at(p, i + 2)) i += 2
  const x0 = at(p, i)
  const x1 = at(p, i + 2)
  const k = smooth(x0, x1, x) * 0.35 + clamp((x - x0) / (x1 - x0), 0, 1) * 0.65
  return lerp(at(p, i + 1), at(p, i + 3), k)
}
/** The same list read as values that ease from one to the next. */
const keyed = (p: number[]) => (x: number) => {
  for (let i = 0; i < p.length - 2; i += 2)
    if (x <= at(p, i + 2))
      return lerp(at(p, i + 1), at(p, i + 3), smooth(at(p, i), at(p, i + 2), x))
  return at(p, p.length - 1)
}

/* -------------------------------------------------------------------------------------------------
 * Inks
 * -----------------------------------------------------------------------------------------------*/

export type RGB = [number, number, number]

/** What a set of inks does with the picture, in this order. */
type Tone = [
  /** The sky at the top, at the horizon, and the curve between. */
  top: number,
  horizon: number,
  curve: number,
  /** Gain and lift of the land, and the haze over it. */
  gain: number,
  lift: number,
  haze: number,
  /** The sun's glow and how far it reaches. */
  glow: number,
  halo: number,
  cloud: number,
  mist: number,
  /** Light on the water. */
  glitter: number,
]
interface Inks {
  /** The hexes in the order they are written: four blues, ground, fading light, light, type. */
  lab: RGB[]
  /**
   * Ten. 0 to 3: the blue world, dark to light. 4: the ground. 5: the card's shadow on it.
   * 6 and 7: the one warm light, where it fades and where it strikes. 8: the type. 9: lit windows.
   */
  rgb: RGB[]
  tone: Tone
}
interface Stop extends Inks {
  h: number
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

function hexToLab(x: string): RGB {
  const [r, g, b] = [0, 2, 4].map((i) =>
    toLinear(Number.parseInt(x.slice(i, i + 2), 16) / 255),
  ) as RGB
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function labToRgb([L, a, b]: RGB): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.round(255 * clamp(toGamma(clamp(c, 0, 1)), 0, 1))) as RGB
}
const mixLab = (a: RGB, b: RGB, t: number) => a.map((v, i) => lerp(v, at(b, i), t)) as RGB

function inks(hexes: string, ...tone: Tone): Inks {
  // Windows are lit in the same amber at every hour.
  const lab = [...hexes.split(" "), "ffb868"].map(hexToLab)
  const ground = lab[4] as RGB
  const light = ground[0] > 0.5
  const shadow = mixLab(ground, lab[light ? 1 : 0] as RGB, light ? 0.26 : 0.6)
  return { lab, rgb: [...lab.slice(0, 5), shadow, ...lab.slice(5)].map(labToRgb), tone }
}

// Alpenglow Neon: one blue world, cut by one low warm light. Each set: four blues, the ground,
// the light as it fades (hot pink), the light where it strikes (tangerine), and the type.
// A clear day, on a day that runs from 6 to 20. Real days are stretched onto it.
const NIGHT = "021526 07305f 2a5fb8 8f86e6 06244a 7a6fe0 c0a8ff f4f1ff"
const CLEAR_DAY: [number, Inks][] = [
  [0, inks(NIGHT, 0.06, 1.85, 1.6, 0.7, 0, 0.6, 0, 30, 1.5, 1.35, 1)],
  [4.2, inks("031a30 083a72 3a6fd0 a384ea 0c3468 a07ae6 d39ae0 f6f2ff", 0.25, 2.2, 1.4, 0.75, 0, 0.6, 0.15, 30, 1.7, 1.5, 1)],
  [5.6, inks("022036 0a4586 5f7fe8 d78ad0 7d78dc e8718f f7a070 fdf6ff", 0.45, 2.8, 1.3, 0.85, 0, 0.8, 0.8, 40, 2.3, 1.9, 0.8)],
  [7, inks("022a40 0656a4 5a90f2 d39ae6 b79aec ea6f93 ff9f5e ffffff", 0.6, 2.9, 1.25, 0.95, 0.02, 0.9, 0.7, 40, 2.6, 2, 0.8)],
  [9.6, inks("022c46 075fb4 3595f6 b795f0 8fb0f6 e87f93 ffac6c ffffff", 0.7, 2.75, 1.3, 1, 0.05, 1, 0.3, 36, 2.7, 2, 0.8)],
  [12, inks("03345a 0a6cc8 45a4fa b3b0fa 7db8fa ee93a0 ffc08a ffffff", 0.8, 2.6, 1.35, 1.05, 0.08, 1, 0.1, 30, 2.8, 2, 0.8)],
  [15.2, inks("022c46 075fb4 3595f6 b795f0 8fb0f6 e87f93 ffac6c ffffff", 0.7, 2.75, 1.3, 1, 0.05, 1, 0.3, 36, 2.7, 2, 0.8)],
  [17.7, inks("022a40 0656a4 4a8cf4 c58ae4 a89af0 ea6f8c ff9a54 ffffff", 0.6, 2.9, 1.25, 0.95, 0.02, 0.9, 0.7, 40, 2.6, 2, 0.8)],
  [19, inks("02202f 0a4a94 6f78e6 f08fb4 e193a3 f0587f ff8a3c fff8f2", 0.5, 2.95, 1.2, 0.85, 0, 0.85, 1, 44, 2.4, 1.9, 0.8)],
  [20.3, inks("021b2e 0a3c7c 5f6ad8 c47ac6 6a5fb8 dc6a9a f79a78 fbf4ff", 0.35, 2.7, 1.35, 0.8, 0, 0.7, 0.6, 40, 2, 1.7, 0.9)],
  [21.5, inks("021729 073468 2f63bf 9885e6 08284f 8a70e0 c8a0f0 f5f1ff", 0.12, 2, 1.5, 0.72, 0, 0.6, 0.1, 30, 1.6, 1.4, 1)],
  [24, inks(NIGHT, 0.06, 1.85, 1.6, 0.7, 0, 0.6, 0, 30, 1.5, 1.35, 1)],
]
// What the weather puts over it by day.
const OVERCAST = inks("03263c 1b5590 5b8fd8 a9b0ea 86a5dc c888b4 eaa890 ffffff", 0.8, 2.5, 1.4, 1, 0.05, 1, 0.3, 36, 2.5, 2, 0.6)
const WET = inks("021c2e 14406e 4674b4 93a5dc 5a7fb8 8f83c8 c0a0d4 f4f3ff", 0.6, 2.1, 1, 0.8, 0.02, 1, 0.1, 30, 1.9, 1.8, 0.3)
const DRYING = inks("02263a 0f4f8e 4f86dc b09ae4 8a97de dc7f9c f5a276 ffffff", 0.7, 2.5, 1.1, 0.9, 0.03, 1, 0.5, 40, 2.1, 1.9, 0.5)
const SNOWY = inks("062a48 2a66ae 78a6ee cdc4fa b4c0f4 d58fc0 f3b4a8 ffffff", 0.6, 2.2, 1.1, 0.9, 0.08, 1, 0.2, 30, 2.2, 2.1, 0.3)
const FOGGY = inks("0a3050 2f6cae 7aa8ea c0bcf4 a4bcee c894c4 ecb0a8 ffffff", 0.7, 2.3, 1.1, 0.9, 0.08, 1.1, 0.2, 30, 2.2, 2.1, 0.3)

/* -------------------------------------------------------------------------------------------------
 * The day: a forecast turned into curves
 * -----------------------------------------------------------------------------------------------*/

/** How much of each kind of weather there is at a moment, 0 to 1. */
export interface Levels {
  storm: number
  rain: number
  bolt: number
  snow: number
  fog: number
  wind: number
}
const LEVELS = ["storm", "rain", "bolt", "snow", "fog", "wind"] as const

function levelsOf(hour: PixelWeatherHour): Levels {
  const v: Levels = { storm: 0, rain: 0, bolt: 0, snow: 0, fog: 0, wind: 0 }
  const c = hour.condition ?? "clear"
  const i = clamp(hour.intensity ?? (c === "rain" || c === "snow" ? 0.75 : 1), 0, 1)
  if (c === "partly-cloudy") v.storm = 0.18 * i
  else if (c === "cloudy") v.storm = 0.82 * i
  else if (c === "rain") {
    v.storm = lerp(0.75, 1, i)
    v.rain = i
  } else if (c === "storm") {
    v.storm = 1
    v.rain = i
    v.bolt = 1
  } else if (c === "snow") {
    v.storm = lerp(0.6, 0.9, i)
    v.snow = i
  } else if (c === "fog") v.fog = i
  else if (c === "wind") {
    v.storm = 0.12 * i
    v.wind = i
  }
  return v
}

export interface PixelWeatherDay {
  hours: PixelWeatherHour[]
  /** The last hour there is a forecast for: the end of the strip. */
  last: number
  /** Bars on the strip. */
  bars: number
  sunrise: number
  sunset: number
  temp: (h: number) => number
  levels: (h: number) => Levels
  /** How much snow lies on the land. */
  settled: (h: number) => number
  /** The same moment on a day that runs from 6 to 20. */
  solar: (h: number) => number
  /** Height of an hour's bar over the lowest one, in units. */
  rise: (h: number) => number
  stops: Stop[]
}

/** Reads "6:12", "06:12" or an ISO date time, in the place's own time, as hours. */
function parseTime(v: string | number | undefined, or: number) {
  if (typeof v === "number") return Number.isFinite(v) ? v : or
  const m = v ? /(\d{1,2}):(\d{2})/.exec(v) : null
  return m ? Number(m[1]) + Number(m[2]) / 60 : or
}

const SUNRISE = 6
const SUNSET = 20 + 2 / 60

export function createDay(
  hourly: readonly PixelWeatherHour[],
  options: { sunrise?: string | number; sunset?: string | number; unit?: "C" | "F" } = {},
): PixelWeatherDay {
  // A forecast that is still streaming in, or has holes: an hour without a number takes the one
  // before it, or the first there is.
  const known = (h?: PixelWeatherHour | null) => Number.isFinite(h?.temp)
  let before = hourly.find(known)?.temp ?? 0
  const hours = hourly.slice(0, 25).map((h) => {
    if (known(h)) before = h.temp
    return { ...h, temp: before }
  })
  if (!hours.length) hours.push({ temp: 0 })
  const last = hours.length - 1
  const sunrise = clamp(parseTime(options.sunrise, SUNRISE), 0.5, 21)
  // In a northern June the sun sets after midnight.
  const set = parseTime(options.sunset, SUNSET)
  const sunset = clamp(set < sunrise ? set + 24 : set, sunrise + 2, 23.5)

  const levels = hours.map(levelsOf)
  const span = (h: number) => {
    const a = clamp(Math.floor(h), 0, Math.max(0, last - 1))
    return { a, b: Math.min(last, a + 1), f: clamp(h - a, 0, 1) }
  }
  const temp = (h: number) => {
    const { a, b, f } = span(h)
    return lerp((hours[a] as PixelWeatherHour).temp, (hours[b] as PixelWeatherHour).temp, f)
  }
  const levelsAt = (h: number) => {
    const { a, b, f } = span(h)
    const out = {} as Levels
    // Weather arrives a little after the hour turns, then quickly.
    const k = smooth(0.25, 1, f)
    for (const n of LEVELS) out[n] = lerp((levels[a] as Levels)[n], (levels[b] as Levels)[n], k)
    return out
  }

  const marks = [
    [0, 0],
    [sunrise, SUNRISE],
    [sunset, SUNSET],
    [24, 24],
  ] as [number, number][]
  const warp = (from: 0 | 1, to: 0 | 1) => (v: number) => {
    let i = 0
    while (i < 2 && v > (marks[i + 1] as [number, number])[from]) i++
    const p = marks[i] as [number, number]
    const q = marks[i + 1] as [number, number]
    return p[to] + ((v - p[from]) / (q[from] - p[from])) * (q[to] - p[to])
  }
  const solar = warp(0, 1)

  // Bars share one scale, and a flat day stays flat: 14 degrees Celsius fill it at the least.
  const temps = hours.map((h) => h.temp)
  const low = Math.min(...temps)
  const range = Math.max(options.unit === "F" ? 25.2 : 14, Math.max(...temps) - low)

  return {
    hours,
    last,
    bars: Math.min(24, hours.length),
    sunrise,
    sunset,
    temp,
    levels: levelsAt,
    // A couple of hours of snow whiten everything, and it stays for the day.
    settled: (h) => {
      let sum = 0
      levels.forEach((l, i) => {
        if (l.snow && i <= h) sum += l.snow * (i === 0 ? 1.5 : Math.min(1, h - i))
      })
      return clamp(sum / 1.5, 0, 1)
    },
    solar,
    rise: (h) => ((temp(h) - low) / range) * 12.04,
    stops: createStops(levels, levelsAt, solar, warp(1, 0)),
  }
}

/** The day's ink sets in order: the clear day, with the weather's own sets laid over it. */
function createStops(
  levels: Levels[],
  levelsAt: (h: number) => Levels,
  solar: (h: number) => number,
  clock: (h: number) => number,
): Stop[] {
  let stops: Stop[] = CLEAR_DAY.map(([h, set]) => ({ ...set, h: clock(h) }))
  // No pink sky under a storm.
  stops = stops.filter((s) => {
    const H = solar(s.h)
    const edge = Math.abs(H - 5.6) < 0.05 || Math.abs(H - 20.3) < 0.05
    return !edge || levelsAt(s.h).storm < 0.55
  })
  const cover = (from: number, to: number, add: Stop[]) => {
    stops = stops.filter((s) => s.h < from || s.h > to || s.h === 0 || s.h === 24)
    stops.push(...add.filter((s) => s.h > 0.1 && s.h < 23.9))
  }
  const byDay = (h: number) => solar(h) > 6.6 && solar(h) < 19.6
  const falls = levels.map((l, h) => byDay(h) && Math.max(l.rain, l.snow) > 0.1)
  const each = (on: boolean[], done: (from: number, to: number) => void) => {
    for (let s = 0; s < on.length; s++) {
      if (!on[s]) continue
      let e = s
      // A dry hour between two showers is not a new sky.
      while (on[e + 1] || on[e + 2]) e++
      done(s, e)
      s = e
    }
  }
  const hold = (set: Inks) => (s: number, e: number) =>
    cover(
      s - 0.7,
      e + 0.7,
      (s === e ? [s] : [s, e]).map((h) => ({ ...set, h })),
    )

  // Grey hours right beside rain are the clouding over and the clearing, which rain brings itself.
  each(
    levels.map((l, h) => byDay(h) && l.storm > 0.6 && !falls[h - 1] && !falls[h] && !falls[h + 1]),
    hold(OVERCAST),
  )
  each(
    levels.map((l, h) => byDay(h) && solar(h) > 8.6 && l.fog > 0.5),
    hold(FOGGY),
  )
  each(falls, (s, e) => {
    const from = s - 1.4
    const to = e > s ? e + 0.5 : e + 1.2
    const kind = (h: number) => ((levels[h]?.snow ?? 0) > (levels[h]?.rain ?? 0) ? SNOWY : WET)
    const add: Stop[] = []
    if (byDay(from)) add.push({ ...OVERCAST, h: from })
    const end = Math.max(s, e - 1)
    for (let h = s; h <= end; h++)
      if (h === s || h === end || kind(h) !== kind(h - 1)) add.push({ ...kind(h), h })
    if (byDay(to)) add.push({ ...(kind(end) === SNOWY ? OVERCAST : DRYING), h: to })
    cover(from - 0.3, to + 0.3, add)
  })
  return stops
    .sort((a, b) => a.h - b.h)
    .filter((s, i, all) => !i || s.h - (all[i - 1] as Stop).h > 0.05)
}

export interface Palette {
  a: RGB[]
  b: RGB[]
  /** How far the second set has come in, 0 to 1. */
  wave: number
  /** For type and focus rings, which stay one colour. */
  mix: RGB[]
  tone: Tone
}

export function paletteAt(day: PixelWeatherDay, h: number): Palette {
  const { stops } = day
  let i = 0
  while (i < stops.length - 2 && h > (stops[i + 1] as Stop).h) i++
  const a = stops[i] as Stop
  const b = stops[i + 1] as Stop
  const k = (h - a.h) / (b.h - a.h)
  const t = smooth(0, 1, k)
  return {
    a: a.rgb,
    b: b.rgb,
    wave: smooth(0.16, 0.84, k),
    mix: a.lab.map((l, n) => labToRgb(mixLab(l, b.lab[n] as RGB, t))),
    tone: a.tone.map((v, n) => lerp(v, at(b.tone, n), t)) as Tone,
  }
}

/* -------------------------------------------------------------------------------------------------
 * Sun, moon and the light of the day. `H` is always a solar hour.
 * -----------------------------------------------------------------------------------------------*/

interface Body {
  x: number
  y: number
  up: boolean
}
const fairAt = keyed([
  0, 0, 6, 0.2, 8, 0.4, 10, 0.85, 12, 1, 14, 1, 17, 0.9, 19.5, 0.75, 21, 0.12, 24, 0,
])
export const nightAt = (H: number) => 1 - smooth(4.6, 6.4, H) * (1 - smooth(19.4, 21, H))
/**
 * The sun is never in the picture: it stands low beside it, on the left in the morning and on the
 * right in the evening. This is only where its light comes in from.
 */
const sunAt = (H: number): Body => {
  const t = (H - 6) / 14
  return {
    x: lerp(0, UNITS, clamp(t, 0, 1)),
    y: 58 - 39 * Math.sin(Math.PI * clamp(t, 0, 1)),
    up: t > -0.1 && t < 1.1,
  }
}
const lampsAt = keyed([
  0, 0.4, 2, 0.2, 4.6, 0.2, 5.6, 0.4, 6.8, 0, 17.9, 0, 19.2, 0.5, 20.2, 0.85, 22, 0.75, 24, 0.4,
])
/** Which side the light comes from: -1 full left, 1 full right, near 0 at noon. */
const sideAt = (H: number) => Math.sin(clamp((H - 13) / 6, -1, 1) * (Math.PI / 2))
const moonAt = (H: number): Body => {
  const t = ((H < 12 ? H + 24 : H) - 18.6) / 11.4
  return {
    x: lerp(14, 88, t),
    y: 64 - 40 * Math.sin(Math.PI * clamp(t, -0.2, 1.2)),
    up: t > -0.05 && t < 1.05,
  }
}
/** Where the light stands, in units: each new set of inks spreads out from here. */
export const lightAt = (H: number): Body => (H > 5 && H < 20.6 ? sunAt(H) : moonAt(H))

/* -------------------------------------------------------------------------------------------------
 * The land, which never changes
 * -----------------------------------------------------------------------------------------------*/

/** Cells per unit. */
export const K = 2
const UNITS = 138
const SHORE = 71
/** Cells across the card, down the landscape, and down the whole card. */
export const CW = UNITS * K
export const SH = 108 * K
export const CH = 142 * K

/** O quadro em volta da cena. O cartão é um; a tela inteira é outro, com terra e céu de sobra. */
export interface Frame {
  W: number
  H: number
  /** Células por baixo da paisagem, contando com ela. */
  whole: number
  /** Onde cai o ponto 0,0 das medidas da cena. */
  fx: number
  fy: number
}
const CARD: Frame = { W: CW, H: SH, whole: CH, fx: 0, fy: 0 }
/** Um quadro de qualquer tamanho, com a cidade no meio. `shore` é a altura da margem, de 0 a 1. */
export const frameOf = (W: number, H: number, shore = 0.56): Frame => ({
  W, H, whole: H, fx: Math.floor((W - CW) / 2), fy: Math.round(H * shore) - SHORE * K,
})
function measures(f: Frame) {
  const top = -f.fy / K
  const tall = SHORE / (SHORE - top)
  return {
    WATER: SHORE * K + f.fy,
    left: -f.fx / K,
    right: (f.W - f.fx) / K,
    bottom: (f.H - f.fy) / K,
    unitX: (cell: number) => unit(cell - f.fx),
    unitY: (cell: number) => unit(cell - f.fy),
    /** O céu do cartão esticado até o alto do quadro, e o caminho de volta. */
    skyY: (uy: number) => SHORE - (SHORE - uy) * tall,
    fromSky: (v: number) => SHORE - (SHORE - v) / tall,
  }
}
const unit = (cell: number) => (cell + 0.5) / K - 0.5

/** What a cell is made of: the sky, then five planes, nearer and nearer. */
export const M = {
  SKY: 0,
  DIST: 1,
  RANGE: 2,
  HERO: 3,
  NEAR: 4,
  BANK: 5,
  /** Buildings: the ones in the haze, and the ones on the shore. */
  FARCITY: 6,
  CITY: 7,
  WATER: 12,
} as const

export interface Plane {
  m: number
  line: (x: number) => number
  /** Tone in the shade, before the hour touches it. */
  shade: number
  /** Width of a fold, in units, and how strongly folds turn. */
  fold: number
  relief: number
  /** Size of a grain. 0 leaves the plane smooth, as far things are. */
  grain: number
  /** How rough the outline is. */
  rough: number
  /** The most light it takes: 1 stops at pink, 2 reaches tangerine. */
  most: number
  /** Snow lies above this height, in units from the top. */
  snow?: number
  seed: number
}
/** A place to look at: its land, and whatever people have built on it. */
export interface Scenery {
  id: string
  planes: Plane[]
  draw?: (pen: Pen) => void
}
export const MOUNTAIN: Plane[] = [
  {
    m: M.DIST,
    line: ridge([
      -10, 57, 4, 53, 14, 47, 22, 52, 34, 57, 66, 58, 80, 53, 92, 47.5, 101, 52, 111, 48, 121, 43.5,
      131, 49, 150, 54,
    ]),
    shade: 2.25, fold: 5, relief: 0.8, grain: 0, rough: 1, most: 1.15, seed: 11,
  },
  {
    m: M.RANGE,
    line: ridge([
      -10, 52, 3, 56, 14, 60, 26, 62, 60, 63, 84, 61, 100, 56, 109, 59, 120, 54, 129, 50.5, 150, 58,
    ]),
    shade: 1.6, fold: 4.6, relief: 1, grain: 1.2, rough: 1.4, most: 1.7, seed: 23,
  },
  {
    // The heroic one. Its crest leaves the lower right and climbs to the summit.
    m: M.HERO,
    line: ridge([
      -10, 74, 8, 66, 22, 55, 32, 44.5, 39, 38, 45, 29.5, 48, 27.5, 52, 31.5, 60, 37, 70, 44.5, 80,
      48, 92, 55, 106, 60, 122, 67, 150, 74,
    ]),
    shade: 0.95, fold: 4.4, relief: 1.25, grain: 1.5, rough: 1.5, most: 2, seed: 37,
  },
  {
    m: M.NEAR,
    line: ridge([
      -10, 58, 4, 61.5, 14, 66, 26, 70, 34, 73, 90, 73, 102, 70.5, 114, 67, 128, 61.5, 150, 55,
    ]),
    shade: 0.5, fold: 3.4, relief: 1.2, grain: 1.7, rough: 1.2, most: 2, seed: 53,
  },
  {
    // The slope we stand on, across the water.
    m: M.BANK,
    line: ridge([
      -10, 76, 6, 81, 22, 88, 40, 95.5, 58, 100.5, 80, 103, 102, 101.5, 122, 97, 150, 90,
    ]),
    shade: 0.55, fold: 5, relief: 1.1, grain: 2.1, rough: 1.4, most: 2, seed: 71,
  },
]

/** The nearest grain: how far the point is to its right, -1 to 1, and how deep in the gap, 0 to 1. */
function grainAt(x: number, y: number, seed: number): [number, number] {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let best = 9
  let side = 0
  for (let j = yi - 1; j <= yi + 1; j++)
    for (let i = xi - 1; i <= xi + 1; i++) {
      const dx = x - (i + 0.2 + hash(i + seed, j) * 0.6)
      const dy = y - (j + 0.2 + hash(i, j + seed) * 0.6)
      const d = dx * dx + dy * dy
      if (d < best) {
        best = d
        side = dx
      }
    }
  return [clamp(side * 1.9, -1, 1), clamp(Math.sqrt(best) * 1.35 - 0.2, 0, 1)]
}

/** Draws built things, in units. Faces turned to the left or the right take the light by turns. */
export interface Pen {
  /** As bordas do quadro, em unidades: 0 e 138 no cartão. */
  left: number
  right: number
  /** One cell. `n`: which way it faces, -1 to 1. `open`: 1 where the light reaches, 0 where not. */
  cell(x: number, y: number, m: number, tone: number, n: number, open: number, lamp?: number): void
  /** A block with a left and a right face. `turn` is where the corner stands, 0 to 1. */
  block(b: Block): void
  /** A straight member, `w` cells thick. `lamp` lights it at night. */
  line(p: number[], m: number, tone: number, w?: number, lamp?: number): void
  /** The upper half of an ellipse, or the lower one with `bowl`. */
  dome(x: number, foot: number, rx: number, ry: number, m: number, tone: number, bowl?: boolean): void
}
export interface Block {
  x: number
  w: number
  top: number
  foot?: number
  m?: number
  tone?: number
  turn?: number
  /** Share of windows that are ever lit. */
  windows?: number
  /** One face, straight ahead: it takes no light from the side. */
  flat?: boolean
  seed?: number
}

function createPen(
  { mat, base, turn, crest, lamps }: Land,
  frame: Frame,
): Pen {
  const { W: CW, fx, fy } = frame
  const { WATER, left, right } = measures(frame)
  const cell: Pen['cell'] = (x, y, m, tone, n, open, lamp = 9) => {
    x += fx
    y += fy
    if (x < 0 || y < 0 || x >= CW || y >= WATER) return
    const i = y * CW + x
    mat[i] = m
    base[i] = tone
    turn[i] = n
    crest[i] = open
    lamps[i] = lamp
  }
  return {
    left,
    right,
    cell,
    block({ x, w, top, foot = SHORE, m = M.CITY, tone = 0.6, turn: corner = 0.5, windows = 0.6, flat = false, seed = 1 }) {
      const x0 = Math.round(x * K)
      const x1 = Math.round((x + w) * K)
      const y0 = Math.round(top * K)
      const y1 = Math.round(foot * K)
      const edge = x0 + Math.round((x1 - x0) * corner)
      for (let cx = x0; cx < x1; cx++)
        for (let y = y0; y < y1; y++) {
          const d = (y - y0) / K
          const right = cx >= edge
          const inX = right ? cx - edge : cx - x0
          // Windows: a cell of glass, a cell of wall.
          const glass = inX % 2 === 1 && (y - y0) % 3 === 1 && cx < x1 - 1
          const room = hash(cx * 7 + seed, y * 13)
          cell(
            cx, y, m,
            tone + (flat ? 0 : right ? 0.16 : -0.1) + (glass ? -0.3 : 0) + (y === y0 ? 0.25 : 0),
            flat ? 0 : right ? 1 : -1,
            y === y0 ? 1.15 : clamp(0.98 - d * 0.05 - (glass ? 0.3 : 0), 0, 1.05),
            glass && room < windows ? room / windows : 9,
          )
        }
    },
    line(p, m, tone, w = 1, lamp = 9) {
      for (let k = 0; k + 3 < p.length; k += 2) {
        const x0 = at(p, k) * K
        const y0 = at(p, k + 1) * K
        const x1 = at(p, k + 2) * K
        const y1 = at(p, k + 3) * K
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
        for (let j = 0; j <= steps; j++) {
          const x = Math.round(lerp(x0, x1, j / steps))
          const y = Math.round(lerp(y0, y1, j / steps))
          for (let q = 0; q < w; q++) {
            // One cell is too thin for two faces: it shows them by turns.
            const n = tone > 2.7 ? 0 : w === 1 ? ((x + y) & 1 ? 1 : -1) : q < w / 2 ? -1 : 1
            cell(x + q - (w >> 1), y, m, tone, n, 1, lamp)
          }
        }
      }
    },
    dome(x, foot, rx, ry, m, tone, bowl = false) {
      const y0 = Math.round((foot - ry) * K)
      const y1 = Math.round(foot * K)
      for (let y = y0; y < y1; y++) {
        const t = (y1 - y - 0.5) / (y1 - y0)
        const half = rx * K * Math.sqrt(1 - (bowl ? 1 - t : t) ** 2)
        for (let cx = Math.round(x * K - half); cx < Math.round(x * K + half); cx++) {
          const n = (cx + 0.5 - x * K) / (rx * K)
          cell(cx, y, m, tone + n * 0.2 + (bowl ? 0.1 : t * 0.2), n * 1.25, bowl ? 0.6 + t * 0.5 : 0.75 + t * 0.35, (1 - t) * 0.9 > screen(cx, y) ? 0.02 : 9)
        }
      }
    },
  }
}

interface Land {
  mat: Uint8Array
  base: Float32Array
  turn: Float32Array
  crest: Float32Array
  /** When a lamp comes on: 0 the first, 1 the last, 9 never. */
  lamps: Float32Array
  most: number[]
}

/** Quanto o relevo ondula fora do cartão, em unidades. */
const ROLL = [0, 8, 10, 5, 3, 7]

function buildLand({ planes, draw }: Scenery, frame: Frame): Land {
  const { W: CW, H: SH } = frame
  const { WATER, bottom, unitX, unitY } = measures(frame)
  const mat = new Uint8Array(CW * SH)
  const base = new Float32Array(CW * SH) // tone in the shade
  const turn = new Float32Array(CW * SH) // how much the face turns to the right
  const crest = new Float32Array(CW * SH) // how open to the light: 1 on a crest, less down the slope
  for (let y = WATER; y < SH; y++) mat.fill(M.WATER, y * CW, (y + 1) * CW)

  const lamps = new Float32Array(CW * SH).fill(9)
  const most: number[] = []
  for (const p of planes) {
    most[p.m] = p.most
    // Folds run down from the crest, leaning the way the slope falls. Followed back up to where
    // they start, they are a single line of noise.
    const height = (x: number, d: number, fall: number) => {
      const from = x - d * fall * 0.85
      const a = 1 - Math.abs(2 * noise(from / p.fold, d / 26 + p.seed) - 1)
      const b = 1 - Math.abs(2 * noise(from / (p.fold * 0.42) + 40, d / 11 + p.seed) - 1)
      return a * 0.68 + b * 0.32
    }
    // A encosta de cá acompanha o pé do quadro, acima da curva do dia.
    const drop = p.m === M.BANK && frame !== CARD ? bottom - 108 - 8 : 0
    const lineAt = (u: number) => {
      const out = Math.max(-u, u - UNITS, 0)
      const roll = out ? (noise(u / 24, p.seed + 9) - 0.5) * 2 * at(ROLL, p.m) * smooth(0, 20, out) : 0
      return p.line(u) + drop + roll
    }
    for (let x = 0; x < CW; x++) {
      const ux = unitX(x)
      const line =
        lineAt(ux) +
        (noise(ux / 3.4, p.seed) - 0.5) * 2 * p.rough +
        (noise(ux / 1.1, p.seed + 5) - 0.5) * p.rough
      const fall = clamp((lineAt(ux + 5) - lineAt(ux - 5)) / 10, -1, 1)
      const end = p.m === M.BANK ? SH : WATER
      for (let y = Math.max(0, Math.round(line * K) + frame.fy); y < end; y++) {
        const d = unitY(y) - line
        const h = height(ux, d, fall)
        const slope = (height(ux - 0.7, d, fall) - height(ux + 0.7, d, fall)) * 2.1 * p.relief
        let n = slope + fall * 0.55
        let b = p.shade + (h - 0.62) * (p.m === M.DIST ? 0.5 : 1.25)
        if (p.grain) {
          const from = ux - d * fall * 0.85
          const [side, gap] = grainAt(from / p.grain, d / (p.grain * 1.9), p.seed)
          n += side * 0.75
          b += 0.22 - gap * 0.6
        }
        if (p.snow && unitY(y) < p.snow + (noise(ux / 1.4, p.seed) - 0.5) * 12) b = 2.35 + (h - 0.5) * 0.9
        const i = y * CW + x
        mat[i] = p.m
        base[i] = b
        turn[i] = clamp(n, -1.4, 1.4)
        crest[i] = clamp(0.42 + h * 0.4 + Math.exp(-d / 5) * 0.4 - d * 0.007, 0, 1.15)
      }
    }
  }
  const land = { mat, base, turn, crest, lamps, most }
  draw?.(createPen(land, frame))
  return land
}

/* -------------------------------------------------------------------------------------------------
 * The things that move
 * -----------------------------------------------------------------------------------------------*/

// x at 13:00, base row, drift (units an hour), scale, seed.
const cloudOf = ([x, y, drift, s, seed]: [number, number, number, number, number]) => {
  const r = random(seed)
  const n = 7
  const puffs: RGB[] = [] // x, y, radius
  const top = 0.3 + r() * 0.4
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const hump = Math.max(0, 1 - Math.abs(u - top) * 2.1)
    puffs.push([
      (u - 0.5) * 36 * s + (r() - 0.5) * 3,
      -(hump * 5.5 + r() * 1.5) * s,
      (2.4 + hump * 3.6 + r() * 2) * s,
    ])
  }
  // Small billows riding on the big ones.
  for (let i = 0; i < 12; i++) {
    const p = puffs[Math.floor(r() * n)] as RGB
    const an = -Math.PI * (0.1 + r() * 0.8)
    puffs.push([
      p[0] + Math.cos(an) * p[2] * 0.8,
      p[1] + Math.sin(an) * p[2] * 0.8,
      p[2] * (0.28 + r() * 0.2),
    ])
  }
  return { x, y, drift, s, seed, puffs }
}
const CLOUDS = (
  [
    [22, 33, 3, 0.42, 3],
    [104, 47.5, 2.2, 0.5, 9],
    [-22, 46, 3.4, 0.45, 21],
    [152, 36, 2.6, 0.4, 12],
  ] as [number, number, number, number, number][]
).map(cloudOf)

// A drawn bolt: straight runs, hard kicks, tapering to the ridge. Cells as x, y, width.
const BOLT = (() => {
  const out: number[] = []
  const line = (p: number[], w0: number, w1: number) => {
    const n = p.length / 2 - 1
    for (let k = 0; k < n; k++) {
      const x0 = at(p, k * 2) * K
      const y0 = at(p, k * 2 + 1) * K
      const x1 = at(p, k * 2 + 2) * K
      const y1 = at(p, k * 2 + 3) * K
      const steps = Math.ceil(Math.max(Math.abs(y1 - y0), Math.abs(x1 - x0)))
      for (let j = 0; j <= steps; j++) {
        const f = j / steps
        const w = Math.round(lerp(w0, w1, (k + f) / n))
        out.push(Math.round(lerp(x0, x1, f)), Math.round(lerp(y0, y1, f)), Math.max(1, w))
      }
    }
  }
  line([67, 12, 60, 21, 58, 25, 65, 25.5, 58, 34, 54, 39, 61, 39.5, 54, 50, 49, 57], 7, 1)
  line([57, 40, 66, 51, 64, 51.5, 68, 57], 3, 1)
  line([60, 22, 50, 30, 51, 31, 43, 37], 2, 1)
  return out
})()

export interface SceneState {
  /** The hour, 0 to just under 24. */
  h: number
  /** Seconds, stepped: 12 a second for the water, the birds and the snow. */
  t: number
  /** The same clock for rain, 24 a second. */
  rainT: number
  /** The glow of a lightning strike, 0 to 1. */
  flash: number
  /** Whether the bolt itself is there. */
  bolt: boolean
}

const built = new Map<string, Land>()

export function createScene(scenery: Scenery = { id: "mountain", planes: MOUNTAIN }, frame: Frame = CARD) {
  // The land is the same on every card with the same view, so a page full of them builds it once.
  const card = frame === CARD
  const land = (card && built.get(scenery.id)) || buildLand(scenery, frame)
  if (card) built.set(scenery.id, land)
  const { W: CW, H: SH, whole: CH, fx, fy } = frame
  const { WATER, left, right, bottom, unitX, unitY, skyY, fromSky } = measures(frame)
  const across = right - left
  /** Quantas vezes o quadro é maior que o cartão: para chuva, neve e estrelas. */
  const more = Math.min(3, (CW * SH) / (CARD.W * CARD.H))
  const clouds = [...CLOUDS]
  if (!card)
    for (let y = 44, j = 0; y > -fy / K + 6; y -= 21, j++)
      for (let x = Math.floor(left / 58) * 58, i = 0; x < right + 40; x += 58, i++) {
        // No miolo já há as nuvens do cartão.
        if (y > 26 && x > -40 && x < 160) continue
        const a = hash(x, j + 40)
        clouds.push(cloudOf([x + a * 34, y - hash(x, j + 41) * 12, 2.2 + a * 1.4, 0.4 + hash(x, j + 42) * 0.32, 60 + i * 7 + j]))
      }
  /** O lugar da lua. No quadro grande ela cruza mais céu e fica longe dos números. */
  const moonIn = (H: number): Body => {
    const b = moonAt(H)
    if (card) return b
    return { ...b, x: lerp(Math.max(left + 70, 46), right - 16, (b.x - 14) / 74), y: fromSky(b.y) }
  }
  const { mat, base, turn, crest, lamps, most } = land
  /** Lamps that are on, and what the water makes of them. */
  const lampOn = new Uint8Array(CW * SH)
  const tone = new Float32Array(CW * SH)
  const still = new Float32Array(CW * SH)
  const moved = new Float32Array(CW * SH)
  // The warm light has a layer of its own: 0 none, 1 pink, 2 tangerine.
  const warm = new Float32Array(CW * SH)
  const warmStill = new Float32Array(CW * SH)
  const warmMoved = new Float32Array(CW * SH)
  const kept: { day: PixelWeatherDay | null; h: number; flash: number; t: number } = {
    day: null,
    h: 0,
    flash: 0,
    t: 0,
  }
  const idx = new Uint8Array(CW * CH)
  const r = random(77)
  const stars = Array.from({ length: Math.round(110 * more) }, () => ({
    x: Math.floor(r() * CW),
    y: Math.floor(r() * (52 * K + fy)),
    m: r(),
    ph: r(),
  }))
  const drops = Array.from({ length: Math.round(400 * more) }, (_, i) => ({
    x: ((i * 0.61803) % 1) * (card ? CW + 40 * K : CW + 14 * K + SH * 0.34),
    y: r() * SH,
    v: (74 + r() * 24) * K,
    near: r() > 0.55,
  }))
  const rings = Array.from({ length: 32 }, (_, i) => ({
    x: left + 4 + ((i * 0.61803) % 1) * (across - 8),
    y: SHORE + 3 + ((i + r()) / 32) * (bottom - SHORE - 6),
    ph: r(),
    per: 0.6 + r() * 0.3,
  }))
  const flakes = Array.from({ length: Math.round(420 * more) }, (_, i) => ({
    x: ((i * 0.61803) % 1) * CW,
    y: r() * SH,
    v: (7 + r() * 9) * K,
    sway: r() * 6.28,
    size: r(),
  }))

  /**
   * Fills `idx` with an ink (0 darkest to 3 lightest, 6 and 7 the warm light) for every cell of the landscape, and clears
   * the strip under it.
   */
  function render(day: PixelWeatherDay, P: Palette, state: SceneState) {
    const { h, t, rainT, flash, bolt } = state
    const H = day.solar(h)
    const [top, horizon, curve, gain, lift, haze, glow, halo, cloud, mistTone, glitter] = P.tone
    const { storm: sto, rain, snow, wind, fog } = day.levels(h)
    // Discs move a whole cell at a time, so they stay round.
    const snap = (b: Body) => ({ x: Math.round(b.x * K) / K, y: Math.round(b.y * K) / K, up: b.up })
    const moon = snap(moonIn(H))
    const night = nightAt(H)
    // A little mist lies on the lake through every night.
    const mist = Math.max(fog, 0.15 * (H > 8.4 ? smooth(8.4, 24, H) : 1 - smooth(4.6, 6.4, H)))
    // Fog that stays into the day swallows more than the shore.
    const murk = fog * smooth(8.4, 9.6, H) * (1 - smooth(18.4, 20, H))
    const fair = fairAt(H) * (1 - smooth(0.55, 1, sto)) * (1 - murk)
    const daylight = 1 - night
    const lit = daylight * (1 - sto * 0.85) * (1 - murk * 0.7)
    const lx = sideAt(H)
    const mlx = clamp((moon.x - 66) / 40, -1, 1)
    const moonR = 7.45
    const skyOn = (1 - sto) * (1 - murk * 0.8)
    // How hard the light strikes from the side, and how much comes from above at midday.
    const strike = lit * (1 - snow * 0.4)
    const over = strike * (1 - Math.abs(lx)) * 0.8
    const moonlight = moon.up ? night * 0.75 * (1 - sto) * (1 - fog * 0.6) : 0
    const litBy = (i: number, most: number, moonShare = 1) => {
      const n = turn[i] as number
      const c = crest[i] as number
      const day = smooth(0.3, 1.15, n * lx * c + 0.1 * Math.abs(lx)) * strike
      const top = smooth(0.45, 1.35, (n * 0.8 + 0.25) * c) * over
      const byMoon = smooth(0.3, 1.1, n * (mlx < 0 ? -1 : 1) * c) * moonlight * moonShare
      return Math.min(most, Math.max(day, top, byMoon) * 2.1)
    }
    // Windows: most of them after dusk, few in the small hours, some again in a storm.
    const on = Math.max(lampsAt(H), 0.45 * Math.max(smooth(0.3, 1, rain), snow * 0.7, murk * 0.6))
    const settled = day.settled(h)
    const white = settled * (1 - night * 0.45)
    const haze1 = clamp(haze, 0, 1.2)

    // Rain falls between two steps of everything else: then only the rain is new.
    const same = kept.day === day && kept.h === h && kept.flash === flash
    if (same && kept.t === t) {
      tone.set(moved)
      warm.set(warmMoved)
    } else {
      // The sky and the land only change with the hour. While the card rests, they are kept.
      if (same) {
        tone.set(still)
        warm.set(warmStill)
      } else {
        warm.fill(0)
        for (let i = 0; i < WATER * CW; i++) lampOn[i] = (lamps[i] as number) < on ? 1 : 0
        for (let y = 0; y < WATER; y++) {
          const uy = unitY(y)
          const up = skyY(uy)
          const v = clamp((up - 14) / 42, 0, 1)
          const sky = lerp(top, horizon, v ** (curve * 0.82))
          for (let x = 0; x < CW; x++) {
            const ux = unitX(x)
            const i = y * CW + x
            const m = mat[i] as number
            const b = base[i] as number
            const n = turn[i] as number
            let o = sky
            let w = 0
            // Where the light comes in, the sky blushes low on that side.
            if (m === M.SKY && lit > 0.02 && Math.abs(lx) > 0.05) {
              const away = lx < 0 ? ux - left : right - ux
              const blush = Math.exp((-away * UNITS) / across / halo) * glow * skyOn * Math.abs(lx) * daylight
              o += blush * 0.5 * smooth(10, 50, up)
              w = blush * 0.72 * smooth(38, 72, uy)
            }
            if (m === M.SKY) {
              if (night > 0.02) {
                // The milky band, then the moon.
                const band = Math.exp(-(((ux * 0.62 + uy * 1.1 - 78) / 13) ** 2))
                o += band * (fbm(ux / 7, uy / 5) - 0.28) * 1.15 * night * (1 - v * 0.6)
                if (moon.up) {
                  const dx = ux - moon.x
                  const dy = uy - moon.y
                  const d = Math.hypot(dx, dy)
                  if (d < moonR) {
                    const sea =
                      Math.hypot(dx + 2.2, dy + 1.8) < 2.3 ||
                      Math.hypot(dx + 0.2, dy + 3) < 1.5 ||
                      Math.hypot(dx - 2.6, dy - 1.6) < 1.7 ||
                      Math.hypot(dx - 1.6, dy + 3.6) < 1 ||
                      Math.hypot(dx + 1.6, dy - 3.6) < 0.9 ||
                      Math.hypot(dx - 4.6, dy + 1.4) < 0.7
                    const face = sea ? 2.05 + (fbm(dx + 20, dy + 20) - 0.5) * 0.7 : 3.2
                    o = lerp(o, face, smooth(0.15, 0.7, night))
                  } else o += Math.exp(-(d - moonR) / 8) * 0.95 * night
                }
              }
            } else {
              // Shade, then the blue air in front of it: thick on far planes, pooled at every foot.
              const town = m === M.CITY || m === M.FARCITY
              const c = crest[i] as number
              o = b * gain + lift
              if (white > 0)
                o += white * (town ? (c > 1.1 ? 1.8 : 0.1) : (0.55 + c * 0.75 + n * 0.2) * (m === M.DIST ? 0.4 : 1))
              const air = m === M.DIST ? 0.45 : m === M.FARCITY ? 0.42 : m === M.RANGE ? 0.3 : m === M.HERO ? 0.06 : 0
              const foot =
                m === M.HERO ? 0.72 * smooth(48, 71, uy) : m === M.NEAR ? 0.3 * smooth(65, 72, uy) : m === M.CITY ? 0.16 * smooth(62, 72, uy) : m === M.FARCITY ? 0.3 * smooth(54, 70, uy) : 0.6 * smooth(50, 66, uy)
              const veil = clamp((air + foot) * haze1, 0, 0.92)
              o = lerp(o, mistTone, veil)
              w = litBy(i, most[m] ?? (m === M.CITY ? 2 : 1.3), town ? 0.45 : 1) * (1 - foot * 0.95) * (1 - white * 0.25)
              if (sto > 0) o -= sto * 0.12
            }
            // Fog takes the far things first. The top stays dark enough to read the type on.
            if (murk > 0) {
              const deep = m === M.SKY ? 0.62 : m === M.DIST ? 0.9 : m === M.RANGE ? 0.82 : m === M.HERO ? 0.66 : m === M.FARCITY ? 0.8 : m === M.CITY ? 0.5 : 0.3
              const drifts = 0.72 + 0.5 * fbm((ux + h * 5) / 16, uy / 5)
              const f = clamp(murk * deep * drifts * smooth(18, 46, up), 0, 0.92)
              o = lerp(o, mistTone, f)
              w *= 1 - f
            }
            if (flash > 0) o += flash * (m === M.SKY ? 0.9 : 0.35 + Math.max(0, -n) * 0.9)
            warm[i] = w
            tone[i] = o
          }
        }

        // Fair weather clouds, sliding with the hour.
        if (fair > 0.01)
          for (const c of clouds) {
            const ox = c.x + (h - 13) * c.drift
            const x0 = Math.max(0, Math.floor((ox - 25 * c.s) * K) + fx)
            const x1 = Math.min(CW - 1, Math.ceil((ox + 25 * c.s) * K) + fx)
            const y0 = Math.max(0, Math.floor((c.y - 9 * c.s) * K) + fy)
            const topLit = lerp(cloud, cloud - 0.9, sto)
            for (let y = y0; y <= Math.min(WATER - 1, Math.round(c.y * K) + fy); y++) {
              const ly = (unitY(y) - c.y) * 2 // flat, twice as wide as they are tall
              for (let x = x0; x <= x1; x++) {
                const i = y * CW + x
                if ((mat[i] as number) !== M.SKY) continue
                const px = unitX(x) - ox
                let best = 0
                let shade = 0
                for (const p of c.puffs) {
                  const dx = (px - p[0]) / p[2]
                  const dy = (ly - p[1]) / p[2]
                  const q = 1 - dx * dx - dy * dy
                  if (q > best) {
                    best = q
                    shade = -dy * 0.62 + dx * lx * 0.55
                  }
                }
                if (best <= 0) continue
                // A cloud comes and goes through the screen, edge first.
                if (fair * (0.35 + Math.min(1, best * 2.2)) < screen(x + 5, y + 3)) continue
                const under = smooth(-5 * c.s, 0.5, ly) * lerp(0.95, 0.35, sto)
                const wisp = (fbm(px / 2.6 + c.seed, ly / 1.5) - 0.5) * 0.7
                tone[i] = clamp(topLit + shade * 0.75 + wisp - under, 0, 3.1) + flash * 0.6
                warm[i] = Math.max(0, shade * 1.5 + 0.35 + wisp) * strike * Math.abs(lx)
              }
            }
          }

        // The storm bank comes down from the top.
        if (sto > 0.01) {
          for (let k = 0; k < 3; k++) {
            const bot0 = lerp(-18 - k * 4, k === 0 ? 45 : k === 1 ? 32 : 18, sto)
            const dark = k === 0 ? 1 : k === 1 ? 0.62 : 0.22
            const w = k === 0 ? 7.2 : k === 1 ? 10.5 : 14
            const drift = h * (3 + k * 3)
            for (let x = 0; x < CW; x++) {
              const ux = unitX(x)
              const q = (ux + drift) / w + k * 1.7
              const belly =
                Math.sqrt(Math.abs(Math.sin(q + Math.sin(q * 0.37) * 1.2))) * (3 + k * 1.2)
              const rag =
                (noise((ux + drift) / 20, 2 + k) - 0.5) * 12 +
                (noise((ux + drift) / 1.8, 8 + k) - 0.5) * 1.6
              const low = bot0 + belly + rag
              for (let y = 0; y < Math.min(WATER, fromSky(low) * K + fy); y++) {
                const i = y * CW + x
                if ((mat[i] as number) !== M.SKY) continue
                const uy = unitY(y)
                const roll = fbm((ux + drift) / 10, uy / 4 + k * 5)
                let o = dark + (roll - 0.45) * 0.75 + smooth(9, 0, low - skyY(uy)) * 0.62
                o += flash * (0.5 + roll * 0.9)
                tone[i] = lerp(tone[i] as number, o, smooth(0, 0.3, sto))
                warm[i] = (warm[i] as number) * (1 - smooth(0, 0.3, sto))
              }
            }
          }
          // Rain shafts lean across the far slopes.
          if (rain > 0.02)
            for (let y = Math.max(0, 42 * K + fy); y < WATER; y++)
              for (let x = 0; x < CW; x++) {
                const i = y * CW + x
                if ((mat[i] as number) !== M.SKY) continue
                const q = Math.sin((unitX(x) + unitY(y) * 0.5 + h * 9) / 8.5)
                if (q > 0.1)
                  tone[i] =
                    (tone[i] as number) +
                    Math.min(1.95 - (tone[i] as number), (q - 0.1) * 0.6) * rain
              }
        }
        still.set(tone)
        warmStill.set(warm)
      }

      const starry = Math.max(night, 0.3 * (1 - smooth(6.5, 9, H) * (1 - smooth(17, 19, H)))) * clamp(1 - sto * 1.3, 0, 1) * (1 - fog * 0.6)
      if (starry > 0.02)
        for (const s of stars) {
          const ux = unitX(s.x)
          const uy = unitY(s.y)
          // None under the type, and none in the moon's own light.
          if (card && uy < 25 && ux < 46) continue
          const i = s.y * CW + s.x
          if ((mat[i] as number) !== M.SKY || s.m > starry * 1.15 - 0.1) continue
          if (Math.hypot(ux - moon.x, uy - moon.y) < moonR + 3) continue
          const twinkle = (s.ph + t / 2.4) % 1
          tone[i] = s.m < 0.22 ? 3.2 : twinkle < 0.16 ? 1.4 : s.m < 0.6 ? 2.9 : 2.1
        }

      // Mist lies on the far shore.
      if (mist > 0.02)
        for (let y = Math.max(0, 52 * K + fy); y < WATER; y++) {
          const uy = unitY(y)
          for (let x = 0; x < CW; x++) {
            const i = y * CW + x
            if ((mat[i] as number) >= M.BANK) continue
            const ux = unitX(x)
            const shore = Math.exp(-(((uy - 67) / 3.2) ** 2)) * 0.85
            const above = Math.exp(-(((uy - 60 - Math.sin(ux / 17) * 1.5) / 2) ** 2)) * 0.5
            const n = 0.55 + 0.6 * fbm((ux + h * 5) / 12, uy / 2.5)
            const lie = (shore + above * smooth(90, 40, ux)) * n * mist
            tone[i] = lerp(tone[i] as number, mistTone, clamp(lie, 0, 0.9))
            warm[i] = (warm[i] as number) * (1 - clamp(lie, 0, 0.9))
          }
        }

      // The lake.
      const lightX = moon.x
      const lightK = moon.up ? night * 0.95 * (1 - sto) * glitter : 0
      const squeeze = Math.min(1.55, (WATER - 1) / (SH - WATER))
      for (let y = WATER; y < SH; y++) {
        const n = y - WATER // rows of cells
        const d = n / K
        const u = n / (SH - WATER)
        const amp = (0.4 + u * 37 * 0.085) * (1 + wind * 0.9)
        const row = n + (Math.floor(t * 2.5 + 1e-6) % 24)
        const wob =
          Math.sin(d * 1.15 + t * 5.235) * 0.6 +
          Math.sin(d * 0.47 - t * 2.618 + 1) * 0.9 +
          Math.sin(n * 1.9 + t * 5.235) * 0.45
        // The reflection is squeezed, so the whole sky fits.
        const sy = clamp(WATER - 1 - Math.round(n * squeeze), 0, WATER - 1)
        for (let x = 0; x < CW; x++) {
          const i = y * CW + x
          if ((mat[i] as number) !== M.WATER) {
            // The near slope, sinking into the dark of the strip.
            const sink = card ? smooth(SH, SH - 9 * K, y) : 1
            const o = (base[i] as number) * gain + white * (crest[i] as number) * 1.1 - (1 - sink) * 0.8
            tone[i] = o + flash * 0.3 * sink
            warm[i] = litBy(i, 2) * sink * 0.9
            continue
          }
          const ux = unitX(x)
          const chop =
            Math.sin(ux * 0.33 + d * 0.9 + t * 2.618) * 0.5 +
            Math.sin(ux * 0.17 - d * 0.6 - t * 5.235) * 0.5
          const sx = clamp(Math.round(x + (wob + chop * 0.9) * amp * K), 0, CW - 1)
          let o = tone[sy * CW + sx] as number
          let w = (warm[sy * CW + sx] as number) * (0.8 - u * 0.3)
          // Calm reflections near the shore, broken towards us.
          o = lerp(o, lerp(horizon, top, u), 0.16 + u * 0.14) - 0.22 - u * 0.2
          // Glints: hair thin near the shore, longer and thicker towards us.
          const glint =
            noise(ux / (5 + u * 4) + row * 3.7, n * (0.8 - u * 0.35)) +
            Math.sin(d * 2.1 + ux * 0.05 + t * 2.618) * 0.12
          if (glint > 0.76 - wind * 0.1) {
            // On the side of the light, glints catch it.
            const away = lx < 0 ? ux - left : right - ux
            w += Math.exp((-away * UNITS) / across / 34) * strike * Math.abs(lx) * glow * 1.3
            o += 0.42 * (1 - rain * 0.7)
          } else if (glint < 0.2) {
            o -= 0.27 * (1 - rain * 0.7)
            w *= 0.4
          }
          // The light's broken path.
          if (lightK > 0.02) {
            const dx = Math.abs(ux - lightX + wob * 1.2) / (2.2 + u * 37 * 0.4)
            if (dx < 1.5) {
              const band = Math.sin(n * (1.9 - u * 0.5) - t * 5.235 + Math.sin(ux * 0.8 + d) * 1.2)
              const kk = (1.35 - dx) * lightK
              if ((band * 0.5 + 0.5) * kk > 0.36) o = Math.max(o, 2.1 + kk * 1.1)
            }
          }
          tone[i] = o + flash * 0.5
          warm[i] = w
          // Lamps run down the water in broken streaks.
          const below = lampOn[sy * CW + sx] || lampOn[clamp(sy - 3, 0, WATER) * CW + sx]
          lampOn[i] = below && glint > 0.36 + u * 0.12 && (n & 1) === 0 ? 1 : 0
        }
      }

      moved.set(tone)
      warmMoved.set(warm)
      Object.assign(kept, { day, h, flash, t })
    }

    // Rain rings on the water.
    if (rain > 0.02)
      for (const p of rings.slice(0, Math.round(rings.length * rain))) {
        const cycle = Math.floor(rainT / p.per + p.ph)
        const a = (rainT / p.per + p.ph) % 1
        const cx = left + ((p.x - left + cycle * 37) % across)
        const near = (p.y - SHORE) / (bottom - SHORE - 3)
        const rx = (0.8 + a * (2.2 + near * 6)) * K
        const ry = rx * (0.26 + near * 0.1)
        const steps = Math.ceil(rx * 5)
        for (let q = 0; q < steps; q++) {
          const an = (q / steps) * Math.PI * 2
          const x = Math.round(cx * K + fx + Math.cos(an) * rx)
          const y = Math.round(p.y * K + fy + Math.sin(an) * ry)
          if (x < 0 || x >= CW || y < WATER + 2 || y >= SH) continue
          const i = y * CW + x
          if ((mat[i] as number) === M.WATER) tone[i] = Math.max(tone[i] as number, 3.2 - a * 1.5)
        }
        if (a < 0.2) {
          const x = Math.round(clamp(cx * K + fx, 1, CW - 2))
          const y = Math.round(p.y * K) + fy - (a < 0.1 ? 4 : 2)
          tone[y * CW + x] = 3
          tone[(y + 1) * CW + x] = 3
          tone[(y + 1) * CW + x + (a < 0.1 ? 1 : -1)] = 2.6
        }
      }

    // To ink. The ramp is tightened round each ink, so flats stay flat.
    for (let y = 0; y < SH; y++)
      for (let x = 0; x < CW; x++) {
        const i = y * CW + x
        const v = clamp(tone[i] as number, 0, 3)
        const f = Math.floor(v)
        const fr = clamp((v - f - 0.06) / 0.88, 0, 1)
        const s = screen(x, y)
        idx[i] = Math.min(3, f + (fr > s ? 1 : 0))
        // The light goes over the blue in its own two inks: pink first, then tangerine.
        const l = warm[i] as number
        if (l > 1 && clamp((l - 1.06) / 0.88, 0, 1) > s) idx[i] = 7
        else if (clamp((l - 0.06) / 0.88, 0, 1) > s) idx[i] = 6
        if (lampOn[i] && (mat[i] as number) !== M.BANK) idx[i] = 9
      }

    // Nothing falls over the type: the place name on the left, the temperature on the right.
    const clear = (x: number) => card ? (x > 74 * K ? 41 : 25) * K : 0
    if (rain > 0.02)
      for (const p of drops.slice(0, Math.round(drops.length * rain))) {
        const y = Math.floor((p.y + rainT * p.v) % SH)
        for (let j = 0; j < (p.near ? 11 : 6); j++) {
          const yy = y - j
          const xx = Math.round(p.x - 14 * K - yy * 0.34)
          if (yy < clear(xx) || yy >= SH - 1 || xx < 0 || xx >= CW) continue
          const i = yy * CW + xx
          const under = idx[i] as number
          idx[i] = under > 3 ? 3 : Math.min(3, under + (p.near ? 2 : 1))
        }
      }
    if (snow > 0.02)
      for (const p of flakes.slice(0, Math.round(flakes.length * snow))) {
        const y = Math.floor((p.y + t * p.v) % SH)
        const x = Math.round((p.x + Math.sin(t * 1.3 + p.sway) * 5 + CW) % CW)
        if (y < clear(x)) continue
        // The near ones are small crosses, the far ones a single cell.
        const size = p.size > 0.86 ? 3 : p.size > 0.5 ? 2 : 1
        for (let j = 0; j < size; j++)
          for (let k = 0; k < size; k++) {
            if (size === 3 && j !== 1 && k !== 1) continue
            if (y + j < SH - 1 && x + k < CW) idx[(y + j) * CW + x + k] = size === 1 ? 2 : 3
          }
      }

    if (bolt)
      for (let q = 0; q < BOLT.length; q += 3)
        for (let k = 0; k < at(BOLT, q + 2); k++) {
          const x = at(BOLT, q) + fx + k
          const y = at(BOLT, q + 1) + fy
          if (x >= 0 && x < CW && y >= 0) idx[y * CW + x] = 8
        }
    idx.fill(0, SH * CW)
  }

  /** De onde vem a luz, em células: é dali que as tintas novas se espalham. */
  const light = (H: number) => {
    const b = H > 5 && H < 20.6 ? sunAt(H) : moonIn(H)
    const x = !card && H > 5 && H < 20.6 ? lerp(left, right, b.x / UNITS) : b.x
    return { x: x * K + fx, y: b.y * K + fy }
  }
  return { idx, render, light }
}

/* -------------------------------------------------------------------------------------------------
 * The numerals: a 5 by 10 skeleton set on the print's own cells
 * -----------------------------------------------------------------------------------------------*/

const O = "#...#"
const dots = (rows: string[], from = 0) =>
  rows.flatMap((r, y) =>
    [...r].flatMap((c, x) => (c === "#" ? [[x, y + from] as [number, number]] : [])),
  )
/** A slanted run, from one point to another in equal steps. */
const slant = (x0: number, y0: number, x1: number, y1: number) =>
  Array.from({ length: y1 - y0 + 1 }, (_, i): [number, number] => [
    Math.round(lerp(x0, x1, i / (y1 - y0)) * 100) / 100,
    y0 + i,
  ])
const GLYPHS: [number, number][][] = [
  dots([".###.", O, O, O, "#.#.#", "#.#.#", O, O, O, ".###."]),
  dots(["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"]),
  [...dots([".###.", O, O, "....#"]), ...slant(3.67, 4, 1, 8), ...dots(["#####"], 9)],
  dots([".###.", O, "....#", "....#", "..##.", "....#", "....#", "....#", O, ".###."]),
  [
    ...slant(2.67, 0, 1, 5),
    [0.33, 6],
    [0.67, 6],
    ...dots(["...#.", "...#.", "#####", "...#.", "...#."], 5),
  ],
  dots(["#####", "#....", "#....", "#....", "####.", "....#", "....#", "....#", O, ".###."]),
  dots([".###.", O, "#....", "#....", "####.", O, O, O, O, ".###."]),
  [...dots(["#####", O, "....#"]), ...slant(3.67, 3, 1.67, 9)],
  dots([".###.", O, O, O, ".###.", O, O, O, O, ".###."]),
  dots([".###.", O, O, O, O, ".####", "....#", "....#", O, ".###."]),
]
/** A numeral's cells across and down. */
export const DIGIT_W = 16 * K
export const DIGIT_H = 31 * K
export const DIGITS = GLYPHS.map((glyph) => {
  const E = 4 * K
  const b = new Uint8Array(DIGIT_W * DIGIT_H)
  for (const [mx, my] of glyph) {
    const x0 = Math.round(mx * 3 * K)
    const y0 = Math.round(my * 3 * K)
    for (let y = y0; y < Math.min(DIGIT_H, y0 + E); y++)
      for (let x = x0; x < Math.min(DIGIT_W, x0 + E); x++) b[y * DIGIT_W + x] = 1
  }
  // Soften the true outer corners only: nothing beyond them, and a straight run along both sides.
  const on = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < DIGIT_W && y < DIGIT_H && at(b, y * DIGIT_W + x) === 1
  const cut: number[] = []
  for (let y = 0; y < DIGIT_H; y++)
    for (let x = 0; x < DIGIT_W; x++)
      for (const dx of [1, -1])
        for (const dy of [1, -1]) {
          let ok = on(x, y)
          for (let n = 0; n < 5 && ok; n++)
            ok =
              on(x + dx * n, y) &&
              on(x, y + dy * n) &&
              !on(x + dx * n, y - dy) &&
              !on(x - dx, y + dy * n)
          if (ok) cut.push(y * DIGIT_W + x, y * DIGIT_W + x + dx, (y + dy) * DIGIT_W + x)
        }
  for (const i of cut) b[i] = 0
  return b
})
export const DEGREE_W = 11 * K
export const DEGREE = Uint8Array.from({ length: DEGREE_W * DEGREE_W }, (_, i) => {
  const c = (DEGREE_W - 1) / 2
  const d = Math.hypot((i % DEGREE_W) - c, Math.floor(i / DEGREE_W) - c)
  return d < DEGREE_W / 2 && d > DEGREE_W / 2 - 6 ? 1 : 0
})

/* -------------------------------------------------------------------------------------------------
 * Words
 * -----------------------------------------------------------------------------------------------*/

export type Clock = 12 | 24

export function hourLabel(h: number, clock: Clock) {
  const n = ((Math.round(h) % 24) + 24) % 24
  if (clock === 24) return `${String(n).padStart(2, "0")}:00`
  if (n === 0) return "Meia-noite"
  if (n === 12) return "Meio-dia"
  return n < 12 ? `${n} am` : `${n - 12} pm`
}
function timeLabel(v: number, clock: Clock) {
  const m = Math.round(v * 60)
  const h = Math.floor(m / 60) % 24
  const mm = String(m % 60).padStart(2, "0")
  if (clock === 24) return `${String(h).padStart(2, "0")}:${mm}`
  return `${h % 12 || 12}:${mm} ${h < 12 ? "am" : "pm"}`
}

/** What an hour is like, in two or three words. */
export function conditionLabel(day: PixelWeatherDay, hour: number, clock: Clock) {
  // O tempo vem de hora em hora; o sol, não: às 18:30 um pôr do sol às 18:40 ainda não passou.
  const h = clamp(hour, 0, day.last)
  const { label, condition = "clear", intensity: i = 0.75 } = day.hours[Math.round(h)] as PixelWeatherHour
  if (label) return label
  if (condition === "storm") return "Tempestade"
  if (condition === "rain") return i < 0.45 ? "Chuva fraca" : i > 0.85 ? "Chuva forte" : "Chuva"
  if (condition === "snow") return i < 0.45 ? "Neve fraca" : i > 0.85 ? "Neve forte" : "Neve"
  if (condition === "fog") return h > 3 && h < 10 ? "Névoa da manhã" : i < 0.5 ? "Névoa" : "Neblina"
  if (condition === "cloudy") return "Nublado"
  if (condition === "wind") return "Ventania"
  if (h <= day.sunset && h > day.sunset - 1.6) return `Pôr do sol ${timeLabel(day.sunset, clock)}`
  if (condition === "partly-cloudy") return "Parcialmente nublado"
  if (nightAt(day.solar(h)) > 0.55) return "Noite limpa"
  return h < day.sunrise || h > day.sunset ? "Céu limpo" : "Ensolarado"
}

/**
 * A WMO weather code, the kind Open-Meteo and most public forecasts send, as a condition and how
 * strong it is. Spread it into an hour: `{ temp, ...fromWeatherCode(code) }`.
 */
export function fromWeatherCode(code: number): {
  condition: PixelWeatherCondition
  intensity: number
} {
  const is = (condition: PixelWeatherCondition, intensity = 1) => ({ condition, intensity })
  if (code >= 95) return is("storm", code === 95 ? 0.8 : 1)
  if (code >= 85) return is("snow", code === 85 ? 0.5 : 1)
  if (code >= 80) return is("rain", code === 80 ? 0.5 : code === 81 ? 0.75 : 1)
  if (code >= 71) return is("snow", code === 73 ? 0.7 : code === 75 ? 1 : 0.4)
  if (code >= 61) return is("rain", code === 65 || code === 67 ? 1 : code === 63 ? 0.7 : 0.4)
  if (code >= 51) return is("rain", code === 55 || code === 57 ? 0.4 : code === 53 ? 0.3 : 0.2)
  if (code >= 45) return is("fog")
  if (code === 3) return is("cloudy")
  if (code === 2) return is("partly-cloudy")
  return is("clear")
}
