import netlify from '@netlify/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Runs the functions and a local blob store in `npm run dev`. The features this
// project doesn't use are off, so the dev server needs neither Deno nor a login.
const netlifyDev = netlify({
  database: { enabled: false },
  edgeFunctions: { enabled: false },
  images: { enabled: false },
  // Vite already serves index.html for project pages, with hot reload added.
  redirects: { enabled: false },
})

export default defineConfig({
  plugins: [react(), process.env.VITEST ? null : netlifyDev],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
