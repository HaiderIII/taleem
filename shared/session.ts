/**
 * Sessions des bénévoles : un code commun à l'association, et le prénom de chacun
 * pour savoir qui a écrit quoi. Le cookie porte « prénom.expiration.signature »,
 * signé en HMAC-SHA256 avec TALEEM_SECRET. Rien n'est gardé côté serveur.
 */

export const COOKIE = 'taleem_session'
// 30 jours, renouvelés à l'usage (audit TAL-08) : un bénévole parti perd l'accès au bout d'un mois
// au plus, et tout de suite si le code change (la clé de signature contient le code).
export const DUREE_S = 60 * 60 * 24 * 30
/** En dessous de cette durée restante, le jeton est renouvelé. */
export const RENOUVELER_S = 60 * 60 * 24 * 20

const enc = new TextEncoder()

async function cle(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
}

function b64url(buf: ArrayBuffer): string {
  let s = ''
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function signer(texte: string, secret: string): Promise<string> {
  return b64url(await crypto.subtle.sign('HMAC', await cle(secret), enc.encode(texte)))
}

/** Comparaison en temps constant. */
export function egal(a: string, b: string): boolean {
  const x = enc.encode(a), y = enc.encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

/** Prénom propre : lettres, espaces, tirets, 1 à 30 caractères. */
export function nettoyerPrenom(p: unknown): string | null {
  if (typeof p !== 'string') return null
  const s = p.trim().replace(/\s+/g, ' ')
  return /^[\p{L}][\p{L} '-]{0,29}$/u.test(s) ? s : null
}

export async function creerJeton(prenom: string, secret: string, maintenant = Date.now()): Promise<string> {
  const corps = `${encodeURIComponent(prenom)}.${Math.floor(maintenant / 1000) + DUREE_S}`
  return `${corps}.${await signer(corps, secret)}`
}

/** Le prénom du bénévole si le jeton est valide et pas expiré, sinon null. */
export async function lireJeton(jeton: string | undefined | null, secret: string, maintenant = Date.now()): Promise<string | null> {
  if (!jeton) return null
  const parts = jeton.split('.')
  if (parts.length !== 3) return null
  const [nom, exp, sig] = parts
  if (!egal(sig, await signer(`${nom}.${exp}`, secret))) return null
  if (Number(exp) * 1000 < maintenant) return null
  try { return decodeURIComponent(nom) } catch { return null }
}

/** Les secondes qui restent à un jeton (déjà vérifié). */
export function resteJeton(jeton: string, maintenant = Date.now()): number {
  return Number(jeton.split('.')[1] ?? 0) - Math.floor(maintenant / 1000)
}

export function lireCookie(entete: string | null, nom = COOKIE): string | null {
  if (!entete) return null
  for (const morceau of entete.split(';')) {
    const [k, ...v] = morceau.trim().split('=')
    if (k === nom) return v.join('=')
  }
  return null
}
