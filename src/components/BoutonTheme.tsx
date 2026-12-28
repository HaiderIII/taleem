import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme'

/** Le bouton jour / nuit. Tout son dessin est ici : le changer ne touche rien d'autre. */
export default function BoutonTheme() {
  const { theme, basculer } = useTheme()
  const nuit = theme === 'nuit'
  return (
    <button type="button" role="switch" aria-checked={nuit} aria-label="Mode nuit" title={nuit ? 'Passer en mode jour' : 'Passer en mode nuit'} onClick={basculer}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-court hover:bg-sunken hover:text-ink">
      {nuit ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </button>
  )
}
