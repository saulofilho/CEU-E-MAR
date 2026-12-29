// O modo sem internet. O build acrescenta VERSION e FILES no topo e grava em dist/sw.js.
// Só guarda a página: as previsões ficam em src/saved.ts, que sabe de quando elas são.
/* global VERSION, FILES */
const CACHE = `ceu-e-mar-${VERSION}`
// O segundo é o nome antigo do app.
const OURS = /^(ceu-e-mar|climax)-/

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(FILES)
      // A versão no endereço evita a cópia antiga da página que o servidor pode guardar por minutos.
      const page = await fetch(`./?v=${VERSION}`, { cache: "reload" })
      if (!page.ok) throw new Error(`A página respondeu ${page.status}`)
      await cache.put("./", page)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      // Outros projetos dividem este endereço: só mexe no que é deste.
      for (const name of await caches.keys()) if (OURS.test(name) && name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})

const page = async (request) => {
  const saved = async () => (await caches.open(CACHE)).match("./")
  try {
    // Com sinal ruim, não espera mais que isto para abrir a cópia guardada.
    return await fetch(request, { signal: AbortSignal.timeout(3500) })
  } catch {
    return (await saved()) ?? Response.error()
  }
}
const file = async (request) => (await (await caches.open(CACHE)).match(request)) ?? fetch(request)

self.addEventListener("fetch", (e) => {
  const { request } = e
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return
  e.respondWith(request.mode === "navigate" ? page(request) : file(request))
})
