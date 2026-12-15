import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Une action envoyée au site qui échoue sans que la page le traite (une suppression, par
// exemple) : on le dit au bénévole au lieu de rester muet (audit TAL-20). Les sessions
// expirées (401) renvoient déjà à l'écran de connexion.
window.addEventListener('unhandledrejection', ev => {
  const e = ev.reason as { status?: number; message?: string } | undefined
  if (e && typeof e.status === 'number' && e.status !== 401) {
    ev.preventDefault()
    window.alert(`Ce n’est pas fait : ${e.message ?? 'erreur inconnue'}`)
  }
})

