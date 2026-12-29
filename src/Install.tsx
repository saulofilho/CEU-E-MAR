// O botão de instalar. Onde o navegador deixa, ele abre o convite; no iPhone e nos outros, explica o caminho.
import { useRef, useSyncExternalStore } from "react"
import { native } from "./native"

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

/** Aberto pelo ícone, sem a barra do navegador, ou dentro do app de iPhone. */
export const installed =
  native !== undefined ||
  matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true
// O iPad se apresenta como Mac, mas tem tela de toque.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Seta para baixo entrando na bandeja, em células de 2 pixels. */
const Download = () => (
  <svg viewBox="0 0 11 11" width="22" height="22" shapeRendering="crispEdges" fill="currentColor" aria-hidden>
    <path d="M4 0h3v4h2v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h2zM0 7h2v2h7v-2h2v4h-11z" />
  </svg>
)

export function Install() {
  const event = useSyncExternalStore(
    (f) => {
      watchers.add(f)
      return () => watchers.delete(f)
    },
    () => ready,
  )
  const help = useRef<HTMLDialogElement>(null)
  if (installed) return null
  return (
    <>
      <button
        className="instalar"
        type="button"
        aria-label="Instalar o app"
        title="Instalar o app"
        onClick={() => {
          if (!event) return help.current?.showModal()
          // Cada convite do navegador só vale uma vez.
          set(null)
          event.prompt()
        }}
      >
        <Download />
        <span>Instalar</span>
      </button>
        <dialog ref={help} aria-label="Instalar o CÉU E MAR" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div>
            <form method="dialog">
              <h2>Instalar o CÉU E MAR</h2>
              <button type="submit">Fechar</button>
            </form>
            {apple ? (
            <ol>
              <li>Toque em Compartilhar, o quadrado com a seta para cima. Em algumas versões, ele fica no menu “…”.</li>
              <li>Escolha Adicionar à Tela de Início.</li>
              <li>Toque em Adicionar.</li>
            </ol>
            ) : (
              <ul>
                <li>No celular: abra o menu do navegador e escolha Instalar app ou Adicionar à tela inicial.</li>
                <li>No Chrome ou Edge do computador: clique no ícone de instalar, na barra de endereço.</li>
                <li>No Safari do Mac: menu Arquivo, Adicionar ao Dock.</li>
              </ul>
            )}
          </div>
        </dialog>
    </>
  )
}
