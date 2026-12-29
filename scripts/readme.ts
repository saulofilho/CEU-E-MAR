// As imagens do README, em docs/: npm run build && node scripts/readme.ts
// Precisa do Google Chrome (telas e folhas com legenda), do ffmpeg (GIF) e de internet (previsão real).
import { spawn, spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { extname, join } from "node:path"
import { COUNTRIES } from "../src/countries.ts"
import { MENU, SCENES } from "../src/places.ts"
import { BEACHES, colorsAt, createBeach } from "../src/praia.ts"
import { createDay, createScene, frameOf, paletteAt, type PixelWeatherCondition } from "../src/scene.ts"
import { writePng } from "./png.ts"

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
/** A largura do texto no GitHub: nela, cada célula cai num número inteiro de pixels. */
const WIDE = 838
const tmp = mkdtempSync(join(tmpdir(), "ceu-e-mar-"))
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Uma cena em PNG, uma célula por pixel. */
function scenePng(file: string, id: string, hour: number, condition: PixelWeatherCondition = "clear", size?: [number, number], t = 3) {
  const frame = frameOf(...(size ?? [276, 176]))
  const scene = createScene(SCENES.find((s) => s.id === id), frame)
  const day = createDay(Array.from({ length: 25 }, () => ({ temp: 10, condition })))
  const P = paletteAt(day, hour)
  scene.render(day, P, { h: hour, t, rainT: t, flash: 0, bolt: false })
  const inks = P.wave > 0.5 ? P.b : P.a
  const rgb = Buffer.alloc(frame.W * frame.H * 3)
  scene.idx.forEach((k, i) => rgb.set((inks[k] as number[]).map(Math.round), i * 3))
  writePng(file, frame.W, frame.H, rgb)
}
function beachPng(file: string, id: (typeof BEACHES)[number]["id"], hour: number, level: number) {
  const [W, H] = [208, 130]
  const beach = createBeach(id, W, H)
  const sky = { storm: 0, rain: 0, snow: 0, fog: 0, wind: 0 }
  // A espuma se forma aos poucos.
  for (let t = 0; t < 8; t += 0.5) beach.render({ solar: hour, t, level, sky })
  const colors = colorsAt(hour, sky, id)
  const rgb = Buffer.alloc(W * H * 3)
  beach.idx.forEach((k, i) => rgb.set(colors.subarray(k * 3, k * 3 + 3), i * 3))
  writePng(file, W, H, rgb)
}

type Tile = { file: string; label: string }
let count = 0
const tile = (label: string, draw: (file: string) => void): Tile => {
  const file = join(tmp, `${count++}.png`)
  draw(file)
  return { file, label }
}
const sheet = (tiles: Tile[], cols: number, zoom: number) => {
  const cells = tiles.map(
    ({ file, label }) => `<figure><img src="data:image/png;base64,${readFileSync(file).toString("base64")}"><figcaption>${label}</figcaption></figure>`,
  )
  return `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;width:${WIDE}px;display:grid;grid-template-columns:repeat(${cols},auto);justify-content:space-between;gap:6px 0;background:#060e24;font:600 13px system-ui;color:#fff}
    figure{margin:0} img{display:block;image-rendering:pixelated;zoom:${zoom}} figcaption{padding:4px 6px 5px}</style>${cells.join("")}`
}

// Sem luz artificial demais nem céu repetido: as horas se alternam de cena em cena.
const HOURS = [18.4, 21, 7.2, 18.8, 17.6]
const all = (ids: { id: string; label: string }[]) =>
  ids.map(({ id, label }, n) => tile(label, (f) => scenePng(f, id, HOURS[n % HOURS.length] as number)))
const region = new Intl.DisplayNames("pt", { type: "region" })
const shared: Record<string, string> = {
  europa: "Europa Central", leste: "Leste Europeu", norte: "Nórdicos", alpes: "Alpes e Cáucaso", mediterraneo: "Mediterrâneo", savana: "Savana",
  tropico: "África tropical", sahel: "Sahel", deserto: "Deserto", estepe: "Estepe", asia: "Sul e Sudeste da Ásia", ilhas: "Ilhas", caribe: "Caribe", gelo: "Gelo",
}
const STATE_NAMES = Object.fromEntries(
  "ac Acre,al Alagoas,ap Amapá,am Amazonas,ba Bahia,ce Ceará,es Espírito Santo,go Goiás,ma Maranhão,mt Mato Grosso,ms Mato Grosso do Sul,mg Minas Gerais,pa Pará,pb Paraíba,pr Paraná,pe Pernambuco,pi Piauí,rj Rio de Janeiro,rn Rio Grande do Norte,rs Rio Grande do Sul,ro Rondônia,rr Roraima,sc Santa Catarina,sp São Paulo,se Sergipe,to Tocantins"
    .split(",").map((s) => [s.slice(0, 2), s.slice(3)]),
)
const worlds = [...new Set(Object.values(COUNTRIES))].map((s) => ({ id: s.id as string, code: (s.id as string).slice(5) }))
const pick = (label: string, id: string, hour: number, c: PixelWeatherCondition = "clear") => tile(label, (f) => scenePng(f, id, hour, c))

const SHEETS: Record<string, string> = {
  cenas: sheet([
    pick("Manaus, 18h", "manaus", 18.3), pick("Belém, 21h", "belem", 21), pick("Porto Velho, chuva", "porto-velho", 15, "rain"),
    pick("Minas Gerais, 18h", "uf-mg", 18.4), pick("Paraná, 7h", "uf-pr", 7.2), pick("Bahia, 18h", "uf-ba", 18.6),
    pick("França, 21h", "pais-fr", 21), pick("Egito, 18h", "pais-eg", 18.3), pick("Reino Unido, neve", "pais-gb", 10, "snow"),
  ], 3, 1),
  clima: sheet([
    pick("Sol", "sao-paulo", 12), pick("Nublado", "sao-paulo", 16, "cloudy"), pick("Neblina", "sao-paulo", 11, "fog"),
    pick("Chuva", "sao-paulo", 15, "rain"), pick("Tempestade", "sao-paulo", 17, "storm"), pick("Noite limpa", "sao-paulo", 21.5),
  ], 3, 1),
  capitais: sheet(all(MENU.filter((c) => c.id !== "tokyo").map((c) => ({ id: c.id as string, label: c.place.name }))), 3, 1),
  estados: sheet(all(SCENES.filter((s) => s.id?.startsWith("uf-")).map((s) => ({ id: s.id as string, label: STATE_NAMES[(s.id as string).slice(3)] as string }))), 3, 1),
  paises: sheet(all([{ id: "tokyo", label: "Tóquio" }, ...worlds.filter((w) => !shared[w.code]).map((w) => ({ id: w.id, label: region.of(w.code.toUpperCase()) as string }))]), 3, 1),
  regioes: sheet(all(worlds.filter((w) => shared[w.code]).map((w) => ({ id: w.id, label: shared[w.code] as string }))), 3, 1),
  praias: sheet([
    ["coqueiros", 18.3, 0.35], ["enseada", 8, 0.6], ["costao", 12, 0.8], ["do-alto", 14, 0.4],
    ["canoas", 9, 0.3], ["varanda", 19.3, 0.5], ["mata", 10, 0.4], ["poente", 19.2, 0.5],
    ["guarda-sol", 11, 0.5], ["nuvem", 18.4, 0.4], ["espelho", 19.5, 0.4], ["orla", 20.6, 0.5],
  ].map(([id, h, level]) => {
    const b = BEACHES.find((x) => x.id === id) as (typeof BEACHES)[number]
    return tile(b.name, (f) => beachPng(f, b.id, h as number, level as number))
  }), 3, 1.33),
}

// O dia inteiro num GIF, com uma paleta por quadro.
const FRAMES = 48
for (let n = 0; n < FRAMES; n++) scenePng(join(tmp, `dia-${String(n).padStart(2, "0")}.png`), "rio", ((n / FRAMES) * 24 + 5) % 24, "clear", [WIDE / 2, 200], n / 12)
const gif = spawnSync("ffmpeg", ["-y", "-v", "error", "-framerate", "8", "-i", join(tmp, "dia-%02d.png"), "-vf",
  "scale=iw*2:ih*2:flags=neighbor,split[a][b];[a]palettegen=stats_mode=single:max_colors=16[p];[b][p]paletteuse=new=1:dither=none", "docs/um-dia.gif"])
if (gif.status !== 0) throw new Error(`ffmpeg: ${gif.stderr ?? gif.error}`)

// As telas saem do site compilado, com a previsão real do dia.
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" }
const server = createServer((q, r) => {
  const path = new URL(q.url as string, "http://x").pathname
  const name = path === "/" ? "/index.html" : path
  try {
    const body = SHEETS[name.slice(1)] ?? readFileSync(join("dist", name))
    r.writeHead(200, { "content-type": TYPES[extname(name)] ?? "text/html" }).end(body)
  } catch {
    r.writeHead(404).end()
  }
})
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
const site = `http://127.0.0.1:${(server.address() as { port: number }).port}/`

const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--no-first-run", `--user-data-dir=${join(tmp, "perfil")}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] })
try {
  const port = await new Promise<string>((r) => {
    let text = ""
    chrome.stderr.on("data", (d) => {
      const m = /127\.0\.0\.1:(\d+)/.exec((text += d))
      if (m) r(m[1] as string)
    })
  })
  const pages = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
  const ws = new WebSocket(pages.find((p) => p.type === "page")?.webSocketDebuggerUrl as string)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const waiting = new Map<number, (x: any) => void>()
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data as string)
    waiting.get(m.id)?.(m.result ?? m.error)
  }
  const send = (method: string, params = {}) =>
    new Promise<any>((r) => {
      waiting.set(++id, r)
      ws.send(JSON.stringify({ id, method, params }))
    })
  const run = async (code: string) => {
    const r = await send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description)
    return r.result.value
  }
  const shoot = async (out: string, clip?: object) =>
    writeFileSync(`docs/${out}.png`, Buffer.from((await send("Page.captureScreenshot", { clip, captureBeyondViewport: Boolean(clip) })).data, "base64"))
  const size = (width: number, height: number, scale: number, mobile = false) =>
    send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile })
  await send("Page.enable")

  await size(WIDE, 600, 1)
  for (const name of Object.keys(SHEETS)) {
    await send("Page.navigate", { url: site + name })
    await wait(400)
    const height = await run("await Promise.all([...document.images].map(i=>i.decode()));return document.body.offsetHeight")
    await shoot(name, { x: 0, y: 0, width: WIDE, height, scale: 1 })
  }

  // O botão de comparar só existe na máquina de quem tem a pasta original/.
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=".controles label:has([type=checkbox]){display:none}";document.head.append(s)})`,
  })
  const hour = (h: number) =>
    run(`const i=document.querySelector(".curva input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,${h});i.dispatchEvent(new Event("input",{bubbles:true}))`)
  // Um dia de sol, se houver: as cores do pôr do sol dependem do céu aberto.
  const sunny = () => run(`const d=[...document.querySelectorAll(".dias button")];(d.find(b=>/: Sol/.test(b.ariaLabel))??d[0]).click()`)
  await size(WIDE, 560, 2)
  await send("Page.navigate", { url: `${site}#tempo` })
  await wait(4000)
  await run(`const s=document.querySelector(".controles select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,"rio");s.dispatchEvent(new Event("change",{bubbles:true}))`)
  await wait(3500)
  await sunny()
  await hour(18.5)
  await wait(2000)
  await shoot("tela-tempo")
  await size(360, 740, 2, true)
  await wait(1500)
  await shoot("celular-tempo")
  await run(`location.hash="#mare"`)
  await wait(4000)
  await hour(16)
  await wait(2000)
  await shoot("celular-mare")
  await run(`[...document.querySelectorAll(".controles button")].find(b=>b.innerText.startsWith("Tábua")).click();document.activeElement?.blur()`)
  await wait(600)
  await shoot("celular-tabua")
  await run(`document.querySelector("dialog[open]").close()`)
  await size(WIDE, 560, 2)
  await wait(2000)
  await shoot("tela-mare")
} finally {
  chrome.kill()
  server.close()
  await wait(800)
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
