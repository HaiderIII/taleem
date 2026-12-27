/** Les vidéos des fiches « Découverte » : YouTube seulement. */

/** L'identifiant (11 caractères) d'un lien YouTube, sous toutes ses formes ; null si ce n'en est pas un. */
export function idVideo(lien: unknown): string | null {
  if (typeof lien !== 'string') return null
  let u: URL
  try { u = new URL(/^https?:\/\//i.test(lien.trim()) ? lien.trim() : `https://${lien.trim()}`) } catch { return null }
  const hote = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  const id = hote === 'youtu.be' ? u.pathname.split('/')[1]
    : hote === 'youtube.com' || hote === 'youtube-nocookie.com'
      ? u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
      : null
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

/** Le lien rangé dans la base : toujours la même forme, sans suivi ni liste de lecture. */
export const lienVideo = (id: string) => `https://www.youtube.com/watch?v=${id}`

/** Un épisode de la bibliothèque : une question et une idée, un passage (secondes), une fiche. */
export interface Episode {
  n: number; titre: string; question: string; idee: string; voir: string; domaine: string; matiere: string
  de: number; a: number; classe: string; attention: string
}
export interface VideoIndexee { id: string; titre: string; chaine: string; duree_s: number; sujet: string; episodes: Episode[] }

export const cleEpisode = (video: string, n: number) => `${video}:${n}`
/** La clé d'un épisode, si elle appartient bien à cette vidéo. */
export const lireEpisode = (cle: unknown, video: string): string | null =>
  typeof cle === 'string' && /^[\w-]{11}:\d{1,2}$/.test(cle) && cle.startsWith(`${video}:`) ? cle : null

/** 130 → « 2:10 », 3725 → « 1:02:05 ». */
export function minutage(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(Math.floor(s % 60)).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
