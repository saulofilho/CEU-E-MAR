// A faixa de dias acima da curva: escolher um dia muda a cena, os números e a curva.
import { type ReactNode, useEffect, useRef } from "react"
import type { ForecastDay } from "./openMeteo"
import type { PixelWeatherCondition } from "./scene"
import { metres, type Tide } from "./tide"

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00Z`).toLocaleDateString("pt-BR", { ...options, timeZone: "UTC" })
/** Como "qua 30/12". */
export const shortDay = (date: string) =>
  `${format(date, { weekday: "short" }).replace(".", "")} ${format(date, { day: "numeric", month: "numeric" })}`
const longDay = (date: string) => format(date, { weekday: "long", day: "numeric", month: "long" })

const CLOUD = ["............", "....www.....", "..wwwwww....", ".wwwwwwwww..", "wwwwwwwwwww.", "ccccccccccc."]
const ICONS: Record<PixelWeatherCondition, { name: string; art: string[] }> = {
  clear: {
    name: "Sol",
    art: [".....y......", ".y...y...y..", "..y.....y...", "....yyy.....", "...yyyyy....", "yy.yyyyy.yy.", "...ooooo....", "....ooo.....", "..y.....y...", ".y...y...y..", ".....y......"],
  },
  "partly-cloudy": {
    name: "Sol com nuvens",
    art: ["......y.....", "..y..yyy..y.", "....yyyyy...", "...yyyyyyy..", "...yywwyyy..", "...wwwwwoo..", "..wwwwwwww..", ".wwwwwwwwww.", ".cccccccccc.", "............", "............"],
  },
  cloudy: { name: "Nublado", art: ["............", "............", ...CLOUD, "............", "............", "............"] },
  rain: { name: "Chuva", art: [...CLOUD, "............", "..b..b..b...", ".b..b..b....", "............", "...b..b..b.."] },
  storm: { name: "Tempestade", art: [...CLOUD, "......yy....", ".b...yy...b.", "b...yyyy.b..", "......y.....", ".....y......"] },
  snow: { name: "Neve", art: [...CLOUD, "............", "..w...w...w.", "............", "w...w...w...", "............"] },
  fog: { name: "Neblina", art: ["............", "..wwwwwwww..", "............", "wwwwwwwww...", "............", "..cccccccccc", "............", "ccccccccc...", "............", "...cccccc...", "............"] },
  wind: { name: "Ventania", art: ["............", "......www...", ".........w..", "wwwwwwwww...", "............", "ccccccccccc.", "...........c", ".......cccc.", "wwwwww......", "......w.....", "....ww......"] },
}
const INKS: Record<string, string> = { y: "#ffc774", o: "#ff9f5e", w: "#ffffff", c: "#9cc8ff", b: "#7fb2ff" }

function Icon({ art }: { art: string[] }) {
  return (
    <svg viewBox="0 0 12 11" width="24" height="22" shapeRendering="crispEdges" aria-hidden>
      {art.flatMap((row, y) =>
        // Células vizinhas da mesma cor viram um retângulo só.
        [...row.matchAll(/([a-z])\1*/g)].map((m) => (
          <rect key={`${m.index}-${y}`} x={m.index} y={y} width={m[0].length} height={1} fill={INKS[m[1] as string]} />
        )),
      )}
    </svg>
  )
}

/** A maré do dia em degraus. Cada dia termina onde o próximo começa, e a faixa vira uma onda só. */
function Wave({ tide, d }: { tide: Tide; d: number }) {
  const top = (i: number) => 1 + Math.round((1 - tide.level(d * 24 + i / 2)) * 13)
  let line = `M0 ${top(0)}`
  for (let i = 0; i < 48; i++) line += `V${top(i)}h1`
  return (
    <svg className="onda" viewBox="0 0 48 18" preserveAspectRatio="none" aria-hidden>
      <path d={`${line}V18H0Z`} fill="#0f6fd0" />
      <path d={line} fill="none" stroke="#fff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function Strip({ days, chosen, onPick }: {
  days: { date: string; label: string; body: ReactNode }[]
  chosen: number
  onPick: (d: number) => void
}) {
  const list = useRef<HTMLUListElement>(null)
  // No celular a faixa rola: o dia escolhido fica à vista.
  useEffect(() => {
    const box = list.current
    const item = box?.children[chosen] as HTMLElement | undefined
    if (box && item) box.scrollTo({ left: item.offsetLeft - (box.clientWidth - item.offsetWidth) / 2 })
  }, [chosen])
  return (
    <ul className="dias" ref={list} aria-label="Dias">
      {days.map(({ date, label, body }, d) => (
        <li key={date}>
          <button
            type="button"
            aria-current={d === chosen ? "date" : undefined}
            aria-label={`${d === 0 ? "Hoje" : longDay(date)}: ${label}`}
            onClick={() => onPick(d)}
          >
            <b>{d === 0 ? "Hoje" : shortDay(date)}</b>
            {body}
          </button>
        </li>
      ))}
    </ul>
  )
}

export function WeatherDays({ days, ...rest }: { days: ForecastDay[]; chosen: number; onPick: (d: number) => void }) {
  return (
    <Strip
      {...rest}
      days={days.map((d) => {
        const icon = ICONS[d.condition]
        const rain = d.rain == null ? "" : `${Math.round(d.rain)}%`
        return {
          date: d.date,
          label: `${icon.name}, máxima de ${d.max}°, mínima de ${d.min}°${rain && `, ${rain} de chance de chuva`}`,
          body: (
            <>
              <span className="ceu">
                <Icon art={icon.art} />
                <small>{rain}</small>
              </span>
              <span>
                {d.max}° <small>{d.min}°</small>
              </span>
            </>
          ),
        }
      })}
    />
  )
}

export function TideDays({ tide, ...rest }: { tide: Tide; chosen: number; onPick: (d: number) => void }) {
  return (
    <Strip
      {...rest}
      days={tide.dates.map((date, d) => {
        const highs = tide.extremes.filter((e) => e.high && e.h >= d * 24 && e.h < d * 24 + 24).map((e) => e.height)
        const best = highs.length ? metres(Math.max(...highs)) : ""
        return {
          date,
          label: best ? `preamar mais alta de ${best}` : "sem preamar",
          body: (
            <>
              <Wave tide={tide} d={d} />
              <span>{best ? <><small>▲</small> {best}</> : <small>sem ▲</small>}</span>
            </>
          ),
        }
      })}
    />
  )
}
