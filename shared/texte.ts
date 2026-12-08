/**
 * Les textes de Claude (point sur l'élève, analyses de copies) arrivent en markdown léger :
 * titres en gras, listes à tirets ou numérotées, gras et italique dans le texte. Ce petit
 * découpage suffit à les afficher proprement, sans bibliothèque et sans HTML brut.
 */

export type Bloc =
  | { type: 'titre'; texte: string }
  | { type: 'liste'; ordonnee: boolean; items: string[] }
  | { type: 'para'; texte: string }

export type Morceau = { texte: string; gras?: boolean; italique?: boolean }

const TITRE_DIESE = /^#{1,4}\s+(.+?)\s*#*$/
// Une ligne entière en gras (« **Niveau observé** », « **Points forts :** ») est un titre.
const TITRE_GRAS = /^\*\*([^*]+?)\*\*\s*:?\s*$/
const PUCE = /^\s*[-•*]\s+(.*)$/
const NUMERO = /^\s*\d+[.)]\s+(.*)$/

export function blocs(texte: string): Bloc[] {
  const sortie: Bloc[] = []
  let para: string[] = []
  let liste: { ordonnee: boolean; items: string[] } | null = null
  const finir = () => {
    if (para.length) sortie.push({ type: 'para', texte: para.join('\n') })
    if (liste) sortie.push({ type: 'liste', ...liste })
    para = []; liste = null
  }
  for (const brute of texte.replace(/\r/g, '').split('\n')) {
    const ligne = brute.trimEnd()
    if (!ligne.trim() || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ligne)) { finir(); continue }
    const titre = ligne.trim().match(TITRE_DIESE) ?? ligne.trim().match(TITRE_GRAS)
    if (titre) { finir(); sortie.push({ type: 'titre', texte: titre[1].replace(/\s*:$/, '') }); continue }
    const puce = ligne.match(PUCE), numero = puce ? null : ligne.match(NUMERO)
    if (puce || numero) {
      const ordonnee = !!numero
      if (para.length || (liste && liste.ordonnee !== ordonnee)) finir()
      liste ??= { ordonnee, items: [] }
      liste.items.push((puce ?? numero)![1])
      continue
    }
    // Une ligne en retrait sous un élément de liste le continue.
    if (liste && /^\s{2,}\S/.test(brute)) { liste.items[liste.items.length - 1] += ` ${ligne.trim()}`; continue }
    if (liste) finir()
    para.push(ligne.trim())
  }
  finir()
  return sortie
}

/** « **gras** », « *italique* » ou « _italique_ » dans une ligne. */
export function morceaux(ligne: string): Morceau[] {
  const sortie: Morceau[] = []
  const motif = /\*\*([^*]+?)\*\*|(?<![\w*])\*(?!\s)([^*]+?)(?<!\s)\*(?![\w*])|(?<![\w])_(?!\s)([^_]+?)(?<!\s)_(?![\w])/g
  let i = 0
  for (const m of ligne.matchAll(motif)) {
    if (m.index! > i) sortie.push({ texte: ligne.slice(i, m.index) })
    if (m[1] !== undefined) sortie.push({ texte: m[1], gras: true })
    else sortie.push({ texte: m[2] ?? m[3], italique: true })
    i = m.index! + m[0].length
  }
  if (i < ligne.length) sortie.push({ texte: ligne.slice(i) })
  return sortie
}
