#!/usr/bin/env node
/**
 * Coder un message secret pour une fiche, sans erreur : la clé est une notion de sa classe.
 * Affiche le code, la vérification (décodé en sens inverse) et la ligne LaTeX \decoder{…}.
 *
 *   node outils/coder.mjs decalage 5 "BONJOUR"        chaque lettre avance de 5 (Z puis A) ; des lettres
 *   node outils/coder.mjs fonction 3 2 "BONJOUR"      A=1 … Z=26, x donne 3x + 2 ; des nombres : décoder, c'est chercher
 *                                                     l'antécédent (a ≠ 0 ; a et b peuvent être négatifs)
 *   node outils/coder.mjs binaire "BONJOUR"           A=1 … Z=26 en base deux, sur 5 chiffres
 *   node outils/coder.mjs grille "BONJOUR"            carré de 5 sur 5 (ligne, colonne ; I et J ensemble)
 *   node outils/coder.mjs premiers "BONJOUR"          A=1 … Z=26, x donne le x-ième nombre premier
 */
import { fileURLToPath } from 'node:url'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', CARRE = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'
const PREMIERS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101]
const rang = l => ALPHABET.indexOf(l) + 1

/** Majuscules sans accents, mots séparés par un espace ; un chiffre ne se code pas. */
export function preparer(texte) {
  const t = texte.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
  if (/\d/.test(t)) throw new Error('écris les nombres en lettres')
  if (!t) throw new Error('message vide')
  return t
}

const METHODES = {
  decalage: ([k]) => {
    if (!Number.isInteger(k) || k % 26 === 0) throw new Error('décalage : un entier, pas un multiple de 26')
    const tourner = (l, d) => ALPHABET[(((rang(l) - 1 + d) % 26) + 26) % 26]
    return { code: l => tourner(l, k), decode: c => tourner(c, -k), regle: `chaque lettre avance de ${k} dans l'alphabet (après Z, on reprend à A)` }
  },
  fonction: ([a, b]) => {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a === 0) throw new Error('fonction : deux entiers a et b, a différent de 0')
    return { code: l => String(a * rang(l) + b), decode: c => ALPHABET[(Number(c) - b) / a - 1], regle: `A = 1, B = 2, … Z = 26, puis f(x) = ${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}` }
  },
  binaire: () => ({ code: l => rang(l).toString(2).padStart(5, '0'), decode: c => ALPHABET[parseInt(c, 2) - 1], regle: 'A = 1, B = 2, … Z = 26, écrit en base deux sur 5 chiffres' }),
  grille: () => ({
    code: l => { const i = CARRE.indexOf(l === 'J' ? 'I' : l); return `${Math.floor(i / 5) + 1}${(i % 5) + 1}` },
    decode: c => CARRE[(Number(c[0]) - 1) * 5 + Number(c[1]) - 1], regle: 'carré de 5 sur 5 : ligne puis colonne (I et J dans la même case)',
  }),
  premiers: () => ({ code: l => String(PREMIERS[rang(l) - 1]), decode: c => ALPHABET[PREMIERS.indexOf(Number(c))], regle: 'A = 1er nombre premier (2), B = 2e (3), … Z = 26e (101)' }),
}

export function coder(methode, params, texte) {
  if (!Object.hasOwn(METHODES, methode)) throw new Error(`méthode inconnue : ${methode} (${Object.keys(METHODES).join(', ')})`)
  const m = METHODES[methode](params), clair = preparer(texte), mots = clair.split(' ').map(x => [...x].map(m.code))
  const retour = mots.map(x => x.map(m.decode).join('')).join(' ')
  if (retour !== (methode === 'grille' ? clair.replace(/J/g, 'I') : clair)) throw new Error('le message ne se décode pas : change la clé')
  return { clair: retour, regle: m.regle, mots, latex: `\\decoder{${mots.map(x => x.join(',')).join(',/,')}}` }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [methode, ...reste] = process.argv.slice(2), texte = reste.pop()
  try {
    if (!methode || !texte) throw new Error('usage : node outils/coder.mjs decalage 5 "MESSAGE" | fonction 3 2 "…" | binaire "…" | grille "…" | premiers "…"')
    const r = coder(methode, reste.map(Number), texte)
    console.log(`Règle : ${r.regle}\nMessage : ${r.clair}\nCode : ${r.mots.map(x => x.join(' ')).join('  /  ')}\nLaTeX : ${r.latex}\nVérifié : décodé en sens inverse, on retrouve le message.`)
  } catch (e) { console.error(e.message); process.exit(1) }
}
