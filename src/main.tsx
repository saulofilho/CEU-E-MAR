import { type ComponentType, type FormEvent, lazy, StrictMode, Suspense, useCallback, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { CITIES, type City, sceneryFor } from "./cities"
import { FORECASTS } from "./forecasts"
import { type Forecast, getForecast, hourNow, type Place, searchPlaces } from "./openMeteo"
import { PixelWeather } from "./PixelWeather"
import "./style.css"

// O componente de origem não vai para o repositório. Quem tem a pasta original/ pode comparar.
const origin = Object.values(
  import.meta.glob<{ PixelWeather: ComponentType<Record<string, unknown>> }>(
    "../original/components/ui/chatcn/pixel-weather.tsx",
  ),
).at(0)
const Original = origin && lazy(() => origin().then((m) => ({ default: m.PixelWeather })))

const SAVED = "climax:cidade"
const FIRST: Place = (CITIES[0] as City).place
const REFRESH = 30 * 60 * 1000

function savedPlace(): Place {
  try {
    const p = JSON.parse(localStorage.getItem(SAVED) ?? "null")
    if (p?.name && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) return p
  } catch {
    // Sem armazenamento, começa pela cidade padrão.
  }
  return FIRST
}

function CitySearch({ onPick }: { onPick: (p: Place) => void }) {
  const [text, setText] = useState("")
  const [found, setFound] = useState<Place[]>([])
  const [note, setNote] = useState("")
  const search = async (e: FormEvent) => {
    e.preventDefault()
    const name = text.trim()
    setFound([])
    if (name.length < 2) return setNote("Digite pelo menos 2 letras.")
    setNote("Buscando…")
    try {
      const places = await searchPlaces(name)
      setFound(places)
      setNote(places.length ? "" : `Nenhuma cidade chamada “${name}”.`)
    } catch {
      setNote("A busca falhou. Confira a conexão e tente de novo.")
    }
  }
  return (
    <form className="busca" role="search" onSubmit={search}>
      <input
        type="search"
        aria-label="Cidade"
        placeholder="Buscar cidade"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit">Buscar</button>
      <p role="status">{note}</p>
      {found.length > 0 && (
        <ul>
          {found.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(p)
                  setFound([])
                  setText("")
                }}
              >
                {p.name} <small>{p.region}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

function App() {
  const [place, setPlace] = useState(savedPlace)
  const [real, setReal] = useState<Forecast | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  /** Nome de um exemplo inventado, ou null para a previsão real. */
  const [sample, setSample] = useState<string | null>(null)
  const [hour, setHour] = useState(() => new Date().getHours())
  const [compare, setCompare] = useState(false)

  useEffect(() => {
    const stop = new AbortController()
    let first = true
    const load = async () => {
      try {
        const f = await getForecast(place, stop.signal)
        if (stop.signal.aborted) return
        setReal(f)
        setFailed(false)
        // Só a primeira carga leva à hora atual: atualizar não tira a pessoa de onde está.
        if (first) setHour(hourNow(f.offset))
        first = false
      } catch {
        // Uma atualização que falha mantém a previsão que já está na tela.
        if (!stop.signal.aborted && first) setFailed(true)
      }
    }
    setReal(null)
    setFailed(false)
    load()
    const timer = setInterval(load, REFRESH)
    return () => {
      stop.abort()
      clearInterval(timer)
    }
  }, [place, attempt])

  const pick = useCallback((p: Place) => {
    setPlace(p)
    setSample(null)
    try {
      localStorage.setItem(SAVED, JSON.stringify(p))
    } catch {
      // Sem armazenamento, vale só para esta visita.
    }
  }, [])

  const props = {
    location: place.name,
    hourly: sample ? FORECASTS[sample] : real?.hourly,
    sunrise: sample ? undefined : real?.sunrise,
    sunset: sample ? undefined : real?.sunset,
    loading: !sample && !real && !failed,
    onRetry: () => setAttempt((n) => n + 1),
    hour,
    defaultHour: hour,
    onHourChange: setHour,
    clock: 24 as const,
  }
  const wrong = !sample && failed
  const scenery = sceneryFor(place)
  return (
    <main>
      <h1>CLIMAX</h1>
      <nav aria-label="Controles">
        <CitySearch onPick={pick} />
        <button
          type="button"
          onClick={() => {
            setSample(null)
            if (real) setHour(hourNow(real.offset))
          }}
        >
          Agora
        </button>
        <label>
          Exemplos
          <select value={sample ?? ""} onChange={(e) => setSample(e.target.value || null)}>
            <option value="">Previsão real</option>
            {Object.keys(FORECASTS).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {Original && (
          <label>
            <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
            Comparar com o original
          </label>
        )}
      </nav>
      <ul className="cidades" aria-label="Cidades desenhadas">
        {CITIES.map((c) => (
          <li key={c.id}>
            <button type="button" aria-pressed={scenery === c} onClick={() => pick(c.place)}>
              {c.place.name}
            </button>
          </li>
        ))}
      </ul>
      <div className={compare ? "par" : "um"}>
        <figure>
          <PixelWeather
            {...props}
            scenery={scenery}
            error={wrong ? "A previsão não carregou. Confira a conexão e tente de novo." : undefined}
          />
          {compare && <figcaption>Minha versão (src/)</figcaption>}
        </figure>
        {compare && Original && (
          <figure>
            <Suspense>
              <Original {...props} error={wrong ? "The forecast did not load." : undefined} />
            </Suspense>
            <figcaption>Original (original/)</figcaption>
          </figure>
        )}
      </div>
      <footer>
        Previsão: <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0). Baseado no{" "}
        <a href="https://chatcn.dev/docs/components/pixel-weather">Pixel weather</a>, do chatcn.
      </footer>
    </main>
  )
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
