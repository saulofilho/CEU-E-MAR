import { createHash } from "node:crypto"
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/** Grava dist/sw.js com a lista do que guardar e uma versão que muda quando qualquer arquivo muda. */
const offline = (): Plugin => ({
  name: "ceu-e-mar-offline",
  apply: "build",
  closeBundle() {
    const dist = fileURLToPath(new URL("./dist/", import.meta.url))
    const all = (readdirSync(dist, { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[])
      .filter((f) => f.isFile())
      .map((f) => `${f.parentPath}/${f.name}`.replace(/\/+/g, "/").slice(dist.length))
      .filter((f) => f !== "sw.js")
      .sort()
    const code = readFileSync(new URL("./src/sw.js", import.meta.url), "utf8")
    const hash = createHash("sha256").update(code)
    for (const f of all) hash.update(f).update(readFileSync(dist + f))
    const files = all.filter((f) => f !== "index.html" && f !== "share.png").map((f) => `./${f}`)
    writeFileSync(`${dist}sw.js`, `const VERSION = "${hash.digest("hex").slice(0, 12)}"\nconst FILES = ${JSON.stringify(files)}\n${code}`)
  },
})

export default defineConfig({
  // Caminhos relativos: o Pages serve o site em /CEU-E-MAR/.
  base: "./",
  plugins: [react(), tailwindcss(), offline()],
  // "@" é sempre o original intocado; a versão de trabalho em src/ usa caminhos relativos.
  resolve: { alias: { "@": fileURLToPath(new URL("./original", import.meta.url)) } },
})
