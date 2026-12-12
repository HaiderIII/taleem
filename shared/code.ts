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

/** Le texte d'un QR code de fiche (« https://…/f/7K3PA ») → son code ; null sinon. */
export function codeDuQr(texte: string): string | null {
  const m = texte.trim().match(/\/f\/([A-Za-z0-9]+)\/?$/)
  return lireCode(m ? m[1] : texte)
}
