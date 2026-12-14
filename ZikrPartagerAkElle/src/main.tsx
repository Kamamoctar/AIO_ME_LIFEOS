import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/amiri/400.css'
import '@fontsource/amiri/700.css'
import './styles.css'
import App from './App'
import { ensureDatabase } from './lib/db'

registerSW({
  immediate: true,
  onNeedRefresh() {
    window.dispatchEvent(new CustomEvent('misbaha:update-ready'))
  },
})

void ensureDatabase().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
})
