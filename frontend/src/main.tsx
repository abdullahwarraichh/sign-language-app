import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootEl = document.getElementById('root')!

try {
  console.log('[frontend] Mounting app...')
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} catch (e) {
  console.error('[frontend] Failed to mount app:', e)
  const div = document.createElement('div')
  div.style.padding = '16px'
  div.style.fontFamily = 'system-ui, sans-serif'
  div.style.color = '#b91c1c'
  div.innerText = 'App failed to load. Open DevTools → Console and share errors.'
  rootEl.appendChild(div)
}
