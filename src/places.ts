// Que cena cada lugar mostra: capital brasileira, estado brasileiro ou país.
import { CAPITALS } from "./capitals.ts"
import { CITIES, type City } from "./cities.ts"
import { COUNTRIES } from "./countries.ts"
import type { Place } from "./openMeteo.ts"
import type { Scenery } from "./scene.ts"
import { STATES } from "./states.ts"

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
const km = (a: Place, b: Place) =>
  Math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * Math.cos((b.latitude * Math.PI) / 180)) * 111

/** As cidades com cena própria, em ordem alfabética: as 27 capitais e Tóquio. */
export const MENU: City[] = [...CITIES, ...CAPITALS].sort((a, b) => a.place.name.localeCompare(b.place.name, "pt"))
const TOKYO = MENU.find((c) => c.id === "tokyo") as City
const BRASILIA = MENU.find((c) => c.id === "brasilia") as City
const HOME = MENU.filter((c) => c !== TOKYO)

/** Todas as cenas, sem repetição. */
export const SCENES: Scenery[] = [...MENU, ...Object.values(STATES), ...new Set(Object.values(COUNTRIES))]

const UF: Record<string, string> = Object.fromEntries(
  "Acre AC,Alagoas AL,Amapá AP,Amazonas AM,Bahia BA,Ceará CE,Espírito Santo ES,Goiás GO,Maranhão MA,Mato Grosso MT,Mato Grosso do Sul MS,Minas Gerais MG,Pará PA,Paraíba PB,Paraná PR,Pernambuco PE,Piauí PI,Rio de Janeiro RJ,Rio Grande do Norte RN,Rio Grande do Sul RS,Rondônia RO,Roraima RR,Santa Catarina SC,São Paulo SP,Sergipe SE,Tocantins TO"
    .split(",")
    .map((s) => [plain(s.slice(0, -3)), s.slice(-2)]),
)
const stateOf = (p: Place) => plain(p.region.split(",")[0] as string)

const names = new Intl.DisplayNames("pt", { type: "region" })
const BY_NAME = new Map([...Object.keys(COUNTRIES), "BR"].map((code) => [plain(names.of(code) ?? code), code]))
// O Open-Meteo chama estes de outro jeito.
for (const [name, code] of [["eua", "US"], ["republica checa", "CZ"], ["republica islamica do ira", "IR"]] as const) BY_NAME.set(name, code)
/** Lugares salvos antes de guardarmos o código só têm o nome do país, no fim da região. */
const countryOf = (p: Place) => p.country ?? BY_NAME.get(plain(p.region.split(",").at(-1) as string))

function brazil(p: Place): Scenery {
  // Há cidades com nome de capital em outros estados: o nome só vale perto da capital.
  const capital = HOME.find((c) => plain(c.place.name) === plain(p.name) && km(c.place, p) < 40)
  if (capital) return capital
  const state = stateOf(p)
  if (state === "distrito federal") return BRASILIA
  const near = HOME.reduce((a, b) => (km(b.place, p) < km(a.place, p) ? b : a))
  return STATES[UF[state] ?? UF[stateOf(near.place)] ?? ""] ?? near
}

/** A cena de um lugar, ou undefined, que mostra a montanha. */
export function sceneryFor(p: Place): Scenery | undefined {
  const country = countryOf(p)
  if (country === "BR") return brazil(p)
  if (country === "JP" && km(TOKYO.place, p) < 10) return TOKYO
  return country ? COUNTRIES[country] : undefined
}
