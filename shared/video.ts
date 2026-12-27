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
