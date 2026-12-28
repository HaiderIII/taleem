import EclipseSwitch from './eclipse/EclipseSwitch'
import { useTheme } from '../lib/theme'

/** Jour ou nuit : l'interrupteur éclipse, à la taille demandée. */
export default function BoutonTheme({ largeur }: { largeur?: number }) {
  const { theme, basculer } = useTheme()
  const nuit = theme === 'nuit'
  return <EclipseSwitch nuit={nuit} largeur={largeur} onChange={n => { if (n !== nuit) basculer() }} />
}
