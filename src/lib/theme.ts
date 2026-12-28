import { useCallback, useEffect, useState } from 'react'

export type Theme = 'jour' | 'nuit'
const CLE = 'taleem-theme', EVENEMENT = 'taleem-theme'
const actuel = (): Theme => (document.documentElement.dataset.theme === 'nuit' ? 'nuit' : 'jour')

/** Jour ou nuit : gardé sur l'appareil (public/theme.js le remet avant l'affichage). Jour par défaut. */
export function useTheme(): { theme: Theme; basculer: () => void } {
  const [theme, setTheme] = useState<Theme>(actuel)
  useEffect(() => {
    const suivre = () => setTheme(actuel())
    window.addEventListener(EVENEMENT, suivre)
    return () => window.removeEventListener(EVENEMENT, suivre)
  }, [])
  const basculer = useCallback(() => {
    const t: Theme = actuel() === 'nuit' ? 'jour' : 'nuit'
    if (t === 'nuit') document.documentElement.dataset.theme = 'nuit'
    else delete document.documentElement.dataset.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'nuit' ? '#10141F' : '#FFFFFF')
    try { localStorage.setItem(CLE, t) } catch { /* stockage refusé : le choix vaut pour cette visite */ }
    window.dispatchEvent(new Event(EVENEMENT))
  }, [])
  return { theme, basculer }
}
