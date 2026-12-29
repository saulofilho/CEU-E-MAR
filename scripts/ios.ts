// O que o app de iPhone leva do site: a página compilada e o motor do widget. Use npm run ios.
import { cpSync, mkdirSync, rmSync } from "node:fs"
import { build } from "vite"

const OUT = "ios/Generated"
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
// No app, a página já está no aparelho: não precisa do modo sem internet nem da imagem de compartilhar.
cpSync("dist", `${OUT}/web`, { recursive: true, filter: (f) => !/(sw\.js|share\.png|manifest\.webmanifest|coqueiro-.*)$/.test(f) })
await build({
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  build: { outDir: OUT, emptyOutDir: false, target: "safari17", lib: { entry: "src/widget.ts", formats: ["iife"], name: "engine", fileName: () => "engine.js" } },
})
