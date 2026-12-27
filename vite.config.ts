import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  // Caminhos relativos: o Pages serve o site em /CLIMAX/.
  base: "./",
  plugins: [react(), tailwindcss()],
  // "@" é sempre o original intocado; a versão de trabalho em src/ usa caminhos relativos.
  resolve: { alias: { "@": fileURLToPath(new URL("./original", import.meta.url)) } },
})
