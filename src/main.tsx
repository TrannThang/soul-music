import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { LockGate } from './components/LockGate'
import './index.css'
import { PlayerProvider } from './player/PlayerContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LockGate>
      <PlayerProvider>
        <App />
      </PlayerProvider>
    </LockGate>
  </StrictMode>,
)
