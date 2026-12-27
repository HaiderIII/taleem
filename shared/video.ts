/** Les vidéos des fiches « Découverte » : YouTube seulement. */
import { CLASSES, estMatiere } from './scolaire'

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

/** Une vidéo dans la liste de recherche (sans ses épisodes). */
export interface VideoResumee { id: string; titre: string; chaine: string; duree_s: number; sujet: string; nb: number; rang_min: number }
export interface RechercheVideos { videos: VideoResumee[]; total: number; chaines: { chaine: string; n: number }[] }

export const rangClasse = (c: string) => CLASSES.indexOf(c as never)
/** Pour chercher : minuscules, sans accents, apostrophes simples. */
export const pourChercher = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim()

const phrase = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : ''
const entier = (v: unknown, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null

/** Une vidéo envoyée par le Mac, vérifiée champ par champ ; null si un épisode est inutilisable. */
export function lireVideoIndexee(o: unknown): (VideoIndexee & { publiee_le: string | null }) | null {
  const v = (o ?? {}) as Record<string, unknown>
  const id = idVideo(`https://youtu.be/${String(v.id)}`), duree_s = entier(v.duree_s, 86_400)
  const titre = phrase(v.titre, 200), chaine = phrase(v.chaine, 100)
  if (!id || duree_s === null || !titre || !chaine || !Array.isArray(v.episodes) || v.episodes.length > 12) return null
  const episodes: Episode[] = []
  for (const [i, x] of v.episodes.entries()) {
    const e = (x ?? {}) as Record<string, unknown>
    const de = entier(e.de, duree_s), a = entier(e.a, duree_s + 5)
    const f = { titre: phrase(e.titre, 200), question: phrase(e.question, 400), idee: phrase(e.idee, 1000), voir: phrase(e.voir, 1000), domaine: phrase(e.domaine, 120) }
    if (de === null || a === null || a <= de || rangClasse(String(e.classe)) < 0 || !estMatiere(e.matiere) || Object.values(f).some(t => !t)) return null
    episodes.push({ n: i + 1, ...f, matiere: e.matiere, de, a, classe: String(e.classe), attention: phrase(e.attention, 500) })
  }
  return { id, titre, chaine, duree_s, sujet: phrase(v.sujet, 500), episodes, publiee_le: /^\d{4}-\d{2}-\d{2}$/.test(String(v.publiee_le)) ? String(v.publiee_le) : null }
}
