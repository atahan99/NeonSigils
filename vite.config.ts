import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
  // The logo archive is one lazy ~590 kB chunk (~116 kB gzipped) by design.
  build: { chunkSizeWarningLimit: 700 },
})
