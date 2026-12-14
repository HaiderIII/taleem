/**
 * Le code imprimé sur chaque fiche à rapporter (en clair et en QR code) : il dit au site
 * de quelle fiche, donc de quel élève, vient la photo d'une copie.
 * Cinq caractères sans lettres ni chiffres qui se confondent (pas de O, 0, I, 1, L, B, 8…).
 * Le même alphabet est dans outils/codefiche.mjs (le Mac appose le code sur le PDF).
 */
export const ALPHABET_CODE = 'ACDEFHJKMNPRTUVWXY3479'
export const LONGUEUR_CODE = 5

/** « 7k3-qa », « 7K3PA » → « 7K3PA » ; null si ce n'est pas un code possible. */
export function lireCode(saisie: unknown): string | null {
  const brut = String(saisie ?? '').toUpperCase().replace(/[\s\-–.·]/g, '')
  if (brut.length !== LONGUEUR_CODE) return null
  return [...brut].every(c => ALPHABET_CODE.includes(c)) ? brut : null
}

/**
 * Le texte d'un QR code de fiche → son code et sa feuille. Feuille 1 : l'adresse
 * « https://…/f/7K3PA » ; feuilles suivantes : « TALEEM:7K3PA:2 ». null sinon.
 */
export function lireQr(texte: string): { code: string; feuille: number } | null {
  const t = texte.trim()
  const f = t.match(/^TALEEM:([A-Za-z0-9]+):(\d{1,2})$/i)
  if (f) { const code = lireCode(f[1]); return code ? { code, feuille: Number(f[2]) } : null }
  const m = t.match(/\/f\/([A-Za-z0-9]+)\/?$/)
  const code = lireCode(m ? m[1] : t)
  return code ? { code, feuille: 1 } : null
}
export const codeDuQr = (texte: string) => lireQr(texte)?.code ?? null
