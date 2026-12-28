// O botão de instalar. No Android e no computador, o navegador pergunta; no iPhone, a pessoa faz pelo menu.
import { useRef, useSyncExternalStore } from "react"

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}
let ready: InstallEvent | null = null
const watchers = new Set<() => void>()
const set = (e: InstallEvent | null) => {
  ready = e
  for (const f of watchers) f()
}
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault()
  set(e as InstallEvent)
})
addEventListener("appinstalled", () => set(null))

/** Aberto pelo ícone, sem a barra do navegador. */
export const installed =
  matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true
// O iPad se apresenta como Mac, mas tem tela de toque.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export function Install() {
  const event = useSyncExternalStore(
    (f) => {
      watchers.add(f)
      return () => watchers.delete(f)
    },
    () => ready,
  )
  const help = useRef<HTMLDialogElement>(null)
  if (installed || (!event && !apple)) return null
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!event) return help.current?.showModal()
          // Cada convite do navegador só vale uma vez.
          set(null)
          event.prompt()
        }}
      >
        Instalar
      </button>
      {apple && (
        <dialog ref={help} aria-label="Instalar o CÉU E MAR" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div>
            <form method="dialog">
              <h2>Instalar o CÉU E MAR</h2>
              <button type="submit">Fechar</button>
            </form>
            <ol>
              <li>Toque em Compartilhar, o quadrado com a seta para cima. Em algumas versões, ele fica no menu “…”.</li>
              <li>Escolha Adicionar à Tela de Início.</li>
              <li>Toque em Adicionar.</li>
            </ol>
          </div>
        </dialog>
      )}
    </>
  )
}
