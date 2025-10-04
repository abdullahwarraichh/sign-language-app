import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const envPort = Number(process.env.PORT) || Number(process.env.VITE_PORT)
  const port = Number.isFinite(envPort) ? envPort : 5173

  return {
    plugins: [react()],
    css: {
      postcss: {
        plugins: [tailwindcss, autoprefixer],
      },
    },
    server: {
      host: true,
      port,
      strictPort: false, // fall back to next free port if occupied
      open: false,
    },
    preview: {
      host: true,
      port,
      strictPort: false,
      open: false,
    },
  }
})
