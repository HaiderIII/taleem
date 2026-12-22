import { useEffect } from 'react'
import { useDonnees } from './useDonnees'

const CLE = 'taleem.sans-seance'
const AUCUN: string[] = []
let connus: string[] | null = null
/** Ce que le téléphone savait la dernière fois : l'écran est juste dès l'ouverture, même sans réseau. */
function memoire(): string[] {
  if (!connus) try { connus = JSON.parse(localStorage.getItem(CLE) ?? '[]') as string[] } catch { connus = AUCUN }
  return connus
}

/** Les dimanches sans soutien, notés par les bénévoles sur l'accueil. */
export function useSansSeance() {
  const { donnees, recharger } = useDonnees<string[]>('/sans-seance')
  useEffect(() => {
    if (!donnees) return
    connus = donnees
    try { localStorage.setItem(CLE, JSON.stringify(donnees)) } catch { /* navigation privée */ }
  }, [donnees])
  return { sans: donnees ?? memoire(), recharger }
}
