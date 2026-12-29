// A ponte com o app de iPhone (ios/), ou undefined no navegador.
export const native = (
  window as { webkit?: { messageHandlers?: { place?: { postMessage: (json: string) => void } } } }
).webkit?.messageHandlers?.place
