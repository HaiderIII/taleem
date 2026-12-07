export { aujourdhui } from '../../shared/scolaire'

const jour = (d: string) => new Date(`${d}T12:00:00`)

/** « lundi 7 décembre » */
export const dateLongue = (d: string) =>
  jour(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/** « 7 déc. » */
export const dateCourte = (d: string) =>
  jour(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

/** « il y a 3 min », « hier à 17:40 », « 2 déc. » */
export function quand(iso: string, maintenant = Date.now()): string {
  const t = Date.parse(iso)
  const s = Math.round((maintenant - t) / 1000)
  if (s < 60) return 'à l’instant'
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`
  const d = new Date(t)
  const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  if (s < 86400 && d.getDate() === new Date(maintenant).getDate()) return `aujourd’hui à ${heure}`
  if (s < 2 * 86400) return `hier à ${heure}`
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

export function decaler(d: string, jours: number): string {
  const x = jour(d)
  x.setDate(x.getDate() + jours)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
