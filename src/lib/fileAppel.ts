import { api } from './api'
import type { Presence } from '../../shared/scolaire'

/**
 * La file de l'appel (audit TAL-02) : les pointages sont gardés dans le téléphone, par date,
 * et partent en un seul envoi. Ce qui n'est pas parti (réseau coupé) repart tout seul, depuis
 * n'importe quelle page du site (Layout relance toutes les 15 s et au retour du réseau).
 * Chaque changement de la file est annoncé par l'évènement « taleem-appel ».
 */
export type File = Record<string, Presence | null>
const PREFIXE = 'taleem.appel.'
const cle = (date: string) => PREFIXE + date
const annoncer = () => window.dispatchEvent(new Event('taleem-appel'))

export function lireFile(date: string): File {
  try { return JSON.parse(localStorage.getItem(cle(date)) ?? '{}') } catch { return {} }
}
function ecrire(date: string, f: File) {
  try { Object.keys(f).length ? localStorage.setItem(cle(date), JSON.stringify(f)) : localStorage.removeItem(cle(date)) } catch { /* navigation privée */ }
  annoncer()
}
export function mettreEnFile(date: string, changements: File) {
  ecrire(date, { ...lireFile(date), ...changements })
  return envoyerFile(date)
}

const enCours = new Set<string>()
/** Envoie ce qui attend pour une date ; renvoie le message d'échec, ou null. */
export async function envoyerFile(date: string): Promise<string | null> {
  const file = lireFile(date)
  if (enCours.has(date) || !Object.keys(file).length) return null
  enCours.add(date)
  try {
    await api.put('/presences/lot', { date, presences: Object.entries(file).map(([eleve_id, statut]) => ({ eleve_id, statut })) })
    // Ce qui a été pointé pendant l'envoi reste dans la file pour le prochain.
    const apres = lireFile(date)
    for (const [id, st] of Object.entries(file)) if (apres[id] === st) delete apres[id]
    ecrire(date, apres)
    return null
  } catch (e) {
    return (e as Error).message
  } finally { enCours.delete(date) }
}

/** Toutes les dates qui attendent, quelle que soit la page ouverte. */
export async function envoyerTout() {
  let dates: string[] = []
  try { dates = Object.keys(localStorage).filter(k => k.startsWith(PREFIXE)).map(k => k.slice(PREFIXE.length)) } catch { return }
  for (const d of dates) await envoyerFile(d)
}
