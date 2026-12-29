import { type ComponentType, type FormEvent, lazy, StrictMode, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { shortDay, TideDays, WeatherDays } from "./DayStrip"
import { FORECASTS } from "./forecasts"
import { Install, installed } from "./Install"
import { native } from "./native"
import { type Forecast, getForecast, type Place, searchPlaces } from "./openMeteo"
import { MENU, sceneryFor } from "./places"
import { BEACHES, type BeachId } from "./praia"
import { TideView } from "./TideView"
import { clockOf, getTide, metres, moonOf, nearestPort, PORTS, type Tide, tideOn } from "./tide"
import { WeatherView } from "./WeatherView"
import "./style.css"

// O componente de origem não vai para o repositório nem para o app: só compara quem roda com a pasta original/.
const origin = import.meta.env.DEV
  ? Object.values(
      import.meta.glob<{ PixelWeather: ComponentType<Record<string, unknown>> }>(
        "../original/components/ui/chatcn/pixel-weather.tsx",
      ),
    ).at(0)
  : undefined
// O cartão só existe para essa comparação: a aba usa a tela inteira.
const Card = lazy(() => import("./PixelWeather").then((m) => ({ default: m.PixelWeather })))
const Original = origin && lazy(() => origin().then((m) => ({ default: m.PixelWeather })))

const SAVED = "ceu-e-mar:cidade"
const FIRST: Place = (MENU.find((c) => c.id === "sao-paulo") as (typeof MENU)[number]).place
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

/** A hora de agora no lugar, arredondada para 15 minutos. */
const exactNow = (offset: number) => {
  const d = new Date(Date.now() + offset * 1000)
  return Math.round((d.getUTCHours() + d.getUTCMinutes() / 60) * 4) / 4
}

type Tab = "tempo" | "mare"
const tabNow = (): Tab => (location.hash === "#mare" ? "mare" : "tempo")

/** A tábua: as viradas do mar em cada dia da semana. */
function TideTable({ tide, chosen, hour, onHour }: { tide: Tide; chosen: number; hour: number; onHour: (d: number, h: number) => void }) {
  const n = tide.dates.length
  const seen = tideOn(tide, chosen)
  const moon = moonOf(seen.midnight + 432e5 - tide.offset * 1000)
  const wave = seen.waves[hour]
  const water = seen.water[hour]
  return (
    <section className="tabua" aria-label="Tábua de maré">
      <p>
        {[
          chosen ? shortDay(tide.dates[chosen] as string) : "Hoje",
          moon.name + (moon.pull && `: ${moon.pull}`),
          wave != null && `Ondas de ${metres(wave)}`,
          water != null && `Água a ${Math.round(water)} °C`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <table>
        <caption>Preamar ▲ e baixa-mar ▼ em {n} dias. Toque num horário para ver a cena.</caption>
        <tbody>
          {tide.dates.map((date, d) => (
            <tr key={date}>
              <th scope="row">{d === 0 ? "Hoje" : shortDay(date)}</th>
              <td>
                <ul>
                  {tide.extremes
                    // O arredondamento de 10 min pode levar uma virada para a meia-noite seguinte.
                    .filter((e) => Math.floor((Math.round(e.h * 6) / 6 + 1e-6) / 24) === d)
                    .map((e) => (
                      <li key={e.h} data-high={e.high}>
                        <button type="button" onClick={() => onHour(d, e.h - d * 24)}>
                          <span aria-label={e.high ? "Preamar" : "Baixa-mar"} role="img">
                            {e.high ? "▲" : "▼"}
                          </span>{" "}
                          {clockOf(e.h)} <small>{metres(e.height)}</small>
                        </button>
                      </li>
                    ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="aviso">
        Altura acima da maré mais baixa destes dias, não do zero das cartas náuticas. É uma estimativa de
        modelo, e os dias mais distantes são os menos certos: perto da costa aberta costuma errar até meia hora, e em baías, rios e no Sul, mais. Não use
        para navegar; para isso, siga a{" "}
        <a href="https://www.marinha.mil.br/chm/tabuas-de-mare">tábua da Marinha</a>.
      </p>
    </section>
  )
}

function App() {
  const [chosen, setPlace] = useState(savedPlace)
  const [tab, setTab] = useState(tabNow)
  /** A hora na tela, a mesma nas duas abas. Corre de 15 em 15 minutos. */
  const [exact, setExact] = useState(() => new Date().getHours())
  /** O dia na tela, ou null para hoje. Também vale nas duas abas. */
  const [date, setDate] = useState<string | null>(null)
  const dated = useRef(date)
  dated.current = date
  const [view, setView] = useState<BeachId | null>(null)
  const page = useRef<HTMLElement>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  /** A maré do lugar escolhido, ou do porto mais próximo quando ele não tem mar. */
  const [sea, setSea] = useState<{ of: Place; at: Place; tide: Tide | null } | null>(null)
  const [seaFailed, setSeaFailed] = useState(false)
  const tidal = tab === "mare"
  const found = sea?.of === chosen ? sea : null
  const place = tidal && found ? found.at : chosen
  const [real, setReal] = useState<Forecast | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  /** Nome de um exemplo inventado, ou null para a previsão real. */
  const [sample, setSample] = useState<string | null>(null)
  const [compare, setCompare] = useState(false)

  useEffect(() => {
    const follow = () => setTab(tabNow())
    addEventListener("hashchange", follow)
    return () => removeEventListener("hashchange", follow)
  }, [])

  useEffect(() => {
    if (!tidal) return
    const stop = new AbortController()
    const load = async (first: boolean) => {
      try {
        let at = chosen
        let tide = await getTide(chosen, stop.signal)
        const port = tide ? undefined : nearestPort(chosen)
        if (port) {
          at = port
          tide = await getTide(port, stop.signal)
        }
        if (stop.signal.aborted) return
        setSea({ of: chosen, at, tide })
        setSeaFailed(false)
      } catch {
        if (!stop.signal.aborted && first) setSeaFailed(true)
      }
    }
    setSeaFailed(false)
    load(true)
    const timer = setInterval(load, REFRESH, false)
    return () => {
      stop.abort()
      clearInterval(timer)
    }
  }, [chosen, tidal, attempt])

  useEffect(() => {
    const stop = new AbortController()
    let first = true
    const load = async () => {
      try {
        const f = await getForecast(place, stop.signal)
        if (stop.signal.aborted) return
        setReal(f)
        setFailed(false)
        // Só a primeira carga leva à hora atual, e não se a pessoa está vendo outro dia.
        if (first && !f.days.some((d) => d.date === dated.current)) {
          setDate(null)
          setExact(exactNow(f.offset))
        }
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

  // Um app instalado fica dias parado no fundo: ao voltar, ou quando a internet volta, busca de novo.
  const savedAt = (tidal ? found?.tide?.savedAt : undefined) ?? real?.savedAt
  const hidden = useRef(0)
  useEffect(() => {
    const again = () => setAttempt((n) => n + 1)
    const turn = () => {
      if (document.hidden) hidden.current = Date.now()
      else if (hidden.current && Date.now() - hidden.current > REFRESH) again()
    }
    const online = () => (savedAt || failed || seaFailed) && again()
    document.addEventListener("visibilitychange", turn)
    addEventListener("online", online)
    return () => {
      document.removeEventListener("visibilitychange", turn)
      removeEventListener("online", online)
    }
  }, [savedAt, failed, seaFailed])

  /** O dia escolhido na previsão, ou hoje se ela não chega até ele. */
  const dayAt = (days: string[]) => Math.max(0, days.indexOf(date ?? ""))
  const goNow = () => {
    setDate(null)
    if (real) setExact(exactNow(real.offset))
  }

  // O widget do iPhone mostra a cidade escolhida aqui.
  useEffect(() => native?.postMessage(JSON.stringify(chosen)), [chosen])

  const pick = useCallback((p: Place) => {
    setPlace(p)
    setSample(null)
    try {
      localStorage.setItem(SAVED, JSON.stringify(p))
    } catch {
      // Sem armazenamento, vale só para esta visita.
    }
  }, [])

  const scenery = sceneryFor(place)
  const listed = MENU.find((c) => c === scenery && c.place.name === place.name)
  const header = (
    <header>
      <h1>CÉU E MAR</h1>
      <nav className="abas" aria-label="Seções">
        <a href="#tempo" aria-current={tidal ? undefined : "page"}>
          Tempo
        </a>
        <a href="#mare" aria-current={tidal ? "page" : undefined}>
          Maré
        </a>
      </nav>
      <Install />
    </header>
  )

  const old = savedAt && (
    <p className="nota" role="status">
      Sem conexão com a previsão. Estes são os dados baixados em{" "}
      {new Date(savedAt).toLocaleString("pt-BR", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}.
    </p>
  )

  const fullscreen = !installed && document.fullscreenEnabled && (
    <button
      type="button"
      onClick={() => (document.fullscreenElement ? document.exitFullscreen() : page.current?.requestFullscreen())}
    >
      Tela cheia
    </button>
  )

  if (tidal) {
    const dry = found && !found.tide
    const wrong = (seaFailed && !found) || (failed && !real)
    // Cada lugar tem a sua praia, sempre a mesma, até a pessoa trocar.
    const own = [...place.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % BEACHES.length
    const beach = BEACHES.find((b) => b.id === view) ?? (BEACHES[own] as (typeof BEACHES)[number])
    const tide = !wrong && real ? (found?.tide ?? undefined) : undefined
    const n = dayAt(tide?.dates ?? [])
    const today = tide?.dates[n]
    const sky = real?.days.find((d) => d.date === today) ?? real?.days[0]
    const go = (d: number) => setDate(d ? (tide?.dates[d] ?? null) : null)
    return (
      <main className="tela" ref={page}>
        <TideView
          beach={beach.id}
          name={place.name}
          tide={tide && tideOn(tide, n)}
          when={n && today ? shortDay(today) : undefined}
          strip={tide && <TideDays tide={tide} chosen={n} onPick={go} />}
          hourly={sky?.hourly}
          sunrise={sky?.sunrise}
          sunset={sky?.sunset}
          hour={exact}
          onHour={setExact}
          note={
            wrong ? (
              <p role="alert">
                <strong>A maré não carregou.</strong> Confira a conexão.{" "}
                <button type="button" onClick={() => setAttempt((n) => n + 1)}>
                  Tentar de novo
                </button>
              </p>
            ) : dry ? (
              <p role="alert">
                <strong>{chosen.name} não tem mar por perto.</strong> Escolha um porto.
              </p>
            ) : (
              <p role="status">Carregando a maré…</p>
            )
          }
        >
          <div className="topo">
            {header}
            <div className="controles" role="group" aria-label="Controles">
              <label>
                <span className="so-leitor">Porto</span>
                <select
                  value={PORTS.find((p) => p.name === place.name)?.id ?? ""}
                  onChange={(e) => {
                    const p = PORTS.find((q) => q.id === Number(e.target.value))
                    if (p) pick(p)
                  }}
                >
                  {!PORTS.some((p) => p.name === place.name) && <option value="">{place.name}</option>}
                  {PORTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <CitySearch onPick={pick} />
              <button type="button" disabled={!tide} onClick={() => sheet.current?.showModal()}>
                Tábua de {tide?.dates.length ?? 9} dias
              </button>
              <button type="button" onClick={goNow}>
                Agora
              </button>
              <select aria-label="Praia" value={beach.id} onChange={(e) => setView(e.target.value as BeachId)}>
                {BEACHES.map((b) => (
                  <option key={b.id} value={b.id}>
                    Praia: {b.name}
                  </option>
                ))}
              </select>
              {fullscreen}
            </div>
            {old}
            {found?.tide && found.at !== chosen && (
              <p className="nota" role="status">
                {chosen.name} não tem mar. Esta é a maré de {found.at.name}, o porto mais próximo da lista.
              </p>
            )}
          </div>
        </TideView>
        <dialog
          ref={sheet}
          aria-label={`Tábua de maré de ${place.name}`}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        >
          <div>
            <form method="dialog">
              <h2>{place.name}</h2>
              <button type="submit">Fechar</button>
            </form>
            {tide && (
              <TideTable
                tide={tide}
                chosen={n}
                hour={Math.round(exact)}
                onHour={(d, h) => {
                  go(d)
                  setExact(Math.min(24, Math.max(0, Math.round(h * 4) / 4)))
                  sheet.current?.close()
                }}
              />
            )}
            <p className="aviso">
              Dados: <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0).
            </p>
          </div>
        </dialog>
      </main>
    )
  }

  const wrong = !sample && failed && !real
  const n = dayAt(real?.days.map((d) => d.date) ?? [])
  const day = sample ? undefined : real?.days[n]
  const forecast = {
    hourly: sample ? FORECASTS[sample] : day?.hourly,
    sunrise: day?.sunrise,
    sunset: day?.sunset,
  }
  const controls = (
    <div className="controles" role="group" aria-label="Controles">
      <label>
        <span className="so-leitor">Cidade</span>
        <select
          value={listed?.id ?? ""}
          onChange={(e) => {
            const c = MENU.find((q) => q.id === e.target.value)
            if (c) pick(c.place)
          }}
        >
          {!listed && <option value="">{place.name}</option>}
          {MENU.map((c) => (
            <option key={c.id} value={c.id}>
              {c.place.name}
            </option>
          ))}
        </select>
      </label>
      <CitySearch onPick={pick} />
      <button
        type="button"
        onClick={() => {
          setSample(null)
          goNow()
        }}
      >
        Agora
      </button>
      <label>
        <span className="so-leitor">Exemplos</span>
        <select value={sample ?? ""} onChange={(e) => setSample(e.target.value || null)}>
          <option value="">Previsão real</option>
          {Object.keys(FORECASTS).map((name) => (
            <option key={name} value={name}>
              Exemplo: {name}
            </option>
          ))}
        </select>
      </label>
      {!compare && fullscreen}
      {Original && (
        <label>
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
          Comparar com o original
        </label>
      )}
    </div>
  )
  const credit = (
    <>
      Previsão: <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0). Baseado no{" "}
      <a href="https://chatcn.dev/docs/components/pixel-weather">Pixel weather</a>, do chatcn.
    </>
  )

  // Só na máquina de quem tem a pasta original/: os dois cartões lado a lado.
  if (compare && Original) {
    const card = {
      ...forecast,
      location: place.name,
      loading: !sample && !real && !failed,
      onRetry: () => setAttempt((n) => n + 1),
      hour: Math.round(exact),
      defaultHour: Math.round(exact),
      onHourChange: setExact,
      clock: 24 as const,
    }
    return (
      <main className="pagina">
        {header}
        {controls}
        <Suspense>
          <div className="par">
            <figure>
              <Card {...card} scenery={scenery} error={wrong ? "A previsão não carregou." : undefined} />
              <figcaption>Minha versão (src/)</figcaption>
            </figure>
            <figure>
              <Original {...card} error={wrong ? "The forecast did not load." : undefined} />
              <figcaption>Original (original/)</figcaption>
            </figure>
          </div>
        </Suspense>
        <footer>{credit}</footer>
      </main>
    )
  }

  return (
    <main className="tela" ref={page}>
      <WeatherView
        {...forecast}
        when={n && day ? shortDay(day.date) : undefined}
        strip={
          !sample &&
          real && <WeatherDays days={real.days} chosen={n} onPick={(d) => setDate(d ? (real.days[d]?.date ?? null) : null)} />
        }
        scenery={scenery}
        name={place.name}
        hour={exact}
        onHour={setExact}
        note={
          wrong ? (
            <p role="alert">
              <strong>A previsão não carregou.</strong> Confira a conexão.{" "}
              <button type="button" onClick={() => setAttempt((n) => n + 1)}>
                Tentar de novo
              </button>
            </p>
          ) : (
            <p role="status">Carregando a previsão…</p>
          )
        }
      >
        <div className="topo">
          {header}
          {controls}
          {!sample && old}
          <p className="credito">{credit}</p>
        </div>
      </WeatherView>
    </main>
  )
}

// Só no site publicado: em desenvolvimento, uma cópia guardada esconderia as mudanças.
if (import.meta.env.PROD && !native) navigator.serviceWorker?.register("./sw.js").catch(() => {})

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
