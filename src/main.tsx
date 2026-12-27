import '@fontsource-variable/schibsted-grotesk'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { PrototypeProvider } from './state/PrototypeProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PrototypeProvider>
      <App />
    </PrototypeProvider>
  </StrictMode>,
)
