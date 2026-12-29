// A última resposta de cada endereço, para o app abrir sem internet. Quem usa diz de quando ela é.
const KEY = "ceu-e-mar:dados"

// O nome antigo do app: leva a cidade e os dados de quem já usava, uma vez só.
for (const part of ["cidade", "dados"])
  try {
    const old = localStorage.getItem(`climax:${part}`)
    if (old === null) continue
    if (localStorage.getItem(`ceu-e-mar:${part}`) === null) localStorage.setItem(`ceu-e-mar:${part}`, old)
    localStorage.removeItem(`climax:${part}`)
  } catch {
    // Sem armazenamento, não há o que levar.
  }

const KEEP = 8

export interface Saved<T> {
  data: T
  /** Quando foi baixada, só se veio do aparelho e não da internet. */
  savedAt?: number
}
type Store = Record<string, { at: number; data: unknown }>

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}
  } catch {
    return {}
  }
}

/** Busca na internet; se falhar, devolve o que estiver guardado. */
export async function getSaved<T>(url: string, signal?: AbortSignal): Promise<Saved<T>> {
  try {
    const limit = AbortSignal.timeout(12_000)
    const r = await fetch(url, { signal: signal ? AbortSignal.any([signal, limit]) : limit })
    if (!r.ok) throw new Error(`Open-Meteo respondeu ${r.status}`)
    const data = (await r.json()) as T
    try {
      const all = Object.entries({ ...read(), [url]: { at: Date.now(), data } })
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all.sort((a, b) => b[1].at - a[1].at).slice(0, KEEP))))
    } catch {
      // Sem armazenamento, só não funciona sem internet.
    }
    return { data }
  } catch (e) {
    const old = signal?.aborted ? undefined : read()[url]
    if (!old) throw e
    return { data: old.data as T, savedAt: old.at }
  }
}

/** Os parâmetros de um endereço. O widget do iPhone não tem URLSearchParams. */
export const query = (params: Record<string, string | number>) =>
  Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&")

/** A data de hoje num lugar, como 2026-12-27. */
export const todayAt = (offset: number) => new Date(Date.now() + offset * 1000).toISOString().slice(0, 10)
