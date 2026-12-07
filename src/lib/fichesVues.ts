import { useCallback, useEffect, useState } from 'react'

/**
 * Les fiches « qui viennent d'arriver » : arrivées depuis moins d'un jour et pas encore
 * regardées sur ce téléphone (groupe déplié ou fiche ouverte). Gardé dans le navigateur,
 * partagé entre les composants par un événement.
 */
const CLE = 'taleem.fiches-vues'
const EVENEMENT = 'taleem-fiches-vues'
const RECENTE_MS = 24 * 3600e3
const MAX = 600

function lire(): string[] {
  try { return JSON.parse(localStorage.getItem(CLE) ?? '[]') } catch { return [] }
}

export function marquerVues(ids: string[]) {
  const vues = lire()
  const nouvelles = ids.filter(id => !vues.includes(id))
  if (!nouvelles.length) return
  localStorage.setItem(CLE, JSON.stringify([...vues, ...nouvelles].slice(-MAX)))
  window.dispatchEvent(new Event(EVENEMENT))
}

export function useFichesVues() {
  const [vues, setVues] = useState(() => new Set(lire()))
  useEffect(() => {
    const maj = () => setVues(new Set(lire()))
    window.addEventListener(EVENEMENT, maj)
    window.addEventListener('storage', maj)
    return () => { window.removeEventListener(EVENEMENT, maj); window.removeEventListener('storage', maj) }
  }, [])
  const estNouvelle = useCallback((f: { id: string; cree_le: string }) =>
    !vues.has(f.id) && Date.now() - Date.parse(f.cree_le) < RECENTE_MS, [vues])
  return { estNouvelle }
}

/** La petite pastille jaune « nouveau ». */
export const PASTILLE_NOUVELLE = 'inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-now ring-2 ring-card'
