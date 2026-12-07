import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/** Charge une adresse de l'API, avec rechargement à la demande. `null` : ne rien charger. */
export function useDonnees<T>(chemin: string | null) {
  const [donnees, setDonnees] = useState<T | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [charge, setCharge] = useState(true)
  const tour = useRef(0)

  const recharger = useCallback(async () => {
    if (!chemin) return
    const t = ++tour.current
    setCharge(true)
    try {
      const d = await api.get<T>(chemin)
      if (t === tour.current) { setDonnees(d); setErreur(null) }
    } catch (e) {
      if (t === tour.current) setErreur((e as Error).message)
    } finally {
      if (t === tour.current) setCharge(false)
    }
  }, [chemin])

  useEffect(() => { void recharger() }, [recharger])
  return { donnees, erreur, charge, recharger, setDonnees }
}
