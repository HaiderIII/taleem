/**
 * Le quiz en direct (onglet Jeux) : tirage des questions au niveau moyen des joueurs, points
 * de vitesse, classements. Les élèves jouent sur leur téléphone (/jouer/<code>), seuls ou à
 * deux sur le même téléphone.
 */
import { CLASSES, type Classe } from './scolaire'

export const THEMES = {
  cours:   'Cours',
  culture: 'Culture générale',
  sport:   'Sport',
  islam:   'Culture de l’islam',
} as const
export type Theme = keyof typeof THEMES
export const estTheme = (t: unknown): t is Theme => typeof t === 'string' && t in THEMES

/** Une partie : 5 de cours, 5 de culture de l'islam, 5 de culture générale ou de sport. */
export interface Repartition { cours: number; islam: number; culture: number }
export const PARTIE: Repartition = { cours: 5, islam: 5, culture: 5 }
export const QUESTIONS_PAR_PARTIE = PARTIE.cours + PARTIE.islam + PARTIE.culture
/** Les longueurs proposées au bénévole, et celle par défaut. */
export const LONGUEURS = [15, 20, 30] as const
export const LONGUEUR_DEFAUT = 20
/** La culture de l'islam : 4 questions au plus par partie, quelle que soit sa longueur. */
export const ISLAM_MAX = 4
/** L'islam (4 au plus, un tiers sinon), puis le cours et la culture à parts égales (20 → 8, 8, 4). */
export function repartition(n: number): Repartition {
  const islam = Math.min(ISLAM_MAX, Math.floor(n / 3)), reste = n - islam
  return { cours: Math.ceil(reste / 2), culture: Math.floor(reste / 2), islam }
}
export const DUREE_QUESTION_S = 20

export interface QuestionBanque { id: string; classe: string; matiere: string; theme?: string; notion?: string; jouee: number; jouee_le?: string | null }

/** Une bonne réponse vaut 500 points, plus un bonus de rapidité jusqu'à 500 (1000 tout de suite, 500 à la fin) ; 0 si faux. */
export const POINTS_BONNE = 500
export const BONUS_RAPIDITE = 500
const rangClasse = (c: string) => CLASSES.indexOf(c as Classe)

/** Bonus d'une bonne réponse à une question d'une classe au-dessus de la sienne. */
export const BONUS_NIVEAU = 250
export const auDessus = (classeQuestion: string, classeEleve: string) => rangClasse(classeQuestion) > rangClasse(classeEleve) && rangClasse(classeEleve) >= 0
export function pointsReponse(juste: boolean, ms: number, dureeS = DUREE_QUESTION_S) {
  if (!juste) return 0
  const t = Math.min(1, Math.max(0, ms / (dureeS * 1000)))
  return POINTS_BONNE + Math.round(BONUS_RAPIDITE * (1 - t))
}


/** Le niveau moyen des joueurs (rang dans CLASSES), arrondi. */
export function niveauMoyen(classes: string[]) {
  const r = classes.map(rangClasse).filter(x => x >= 0)
  return r.length ? Math.round(r.reduce((s, x) => s + x, 0) / r.length) : -1
}

/** Le groupe d'une question pour la répartition : la culture générale et le sport vont ensemble. */
const groupe = (q: QuestionBanque): keyof Repartition =>
  q.theme === 'islam' ? 'islam' : q.theme === 'culture' || q.theme === 'sport' ? 'culture' : 'cours'

/**
 * Les questions d'une partie, au niveau moyen des joueurs (une classe au-dessus coûte plus
 * qu'une en dessous), réparties par groupe (cours, islam, culture générale et sport), les
 * moins posées d'abord. Puis l'ordre est bien mélangé : les groupes alternent dans un ordre
 * tiré au hasard, jamais deux questions du même groupe ni de la même matière d'affilée.
 */
export function choisirQuestions(banque: QuestionBanque[], classes: string[], nb: Repartition = PARTIE, hasard = Math.random, aRevoir: string[] = []): string[] {
  // Les notions ratées récemment par les joueurs passent devant (répétition espacée).
  const revoir = new Set(aRevoir.map(x => x.toLowerCase()))
  const cible = niveauMoyen(classes)
  if (cible < 0 || !banque.length) return []
  const usure = (q: QuestionBanque) => q.jouee * 1e13 + (q.jouee_le ? Date.parse(q.jouee_le) : 0)
  const distance = (q: QuestionBanque) => { const d = rangClasse(q.classe) - cible; return d > 0 ? d * 3 : -d * 2 }
  const prises = new Set<string>()
  const tirer = (g: keyof Repartition, n: number) => {
    const out: QuestionBanque[] = []
    for (let i = 0; i < n; i++) {
      const recentes = out.slice(-2).map(q => q.matiere)
      const libres = banque.filter(q => !prises.has(q.id) && rangClasse(q.classe) >= 0 && groupe(q) === g)
      if (!libres.length) break
      const cout = (q: QuestionBanque) => distance(q) + (recentes.includes(q.matiere) ? 2 : 0) + hasard() * 0.5 - (q.notion && revoir.has(q.notion.toLowerCase()) ? 3 : 0)
      const q = libres.sort((a, b) => cout(a) - cout(b) || usure(a) - usure(b))[0]
      prises.add(q.id); out.push(q)
    }
    return out
  }
  const piles = (Object.keys(nb) as (keyof Repartition)[]).map(g => tirer(g, nb[g]))
  // Un groupe manque de questions : on complète avec les autres, sauf l'islam qui garde son compte.
  const manque = (Object.keys(nb) as (keyof Repartition)[]).reduce((s, g, k) => s + (g === 'islam' ? 0 : nb[g] - piles[k].length), 0)
  for (let k = 0, reste = manque; reste > 0 && k < piles.length; k++) {
    const g = (Object.keys(nb) as (keyof Repartition)[])[k]
    if (g === 'islam') continue
    const plus = tirer(g, reste); piles[k].push(...plus); reste -= plus.length
  }
  // Mélange : à chaque tour, une question par groupe dans un ordre au hasard, sans jamais
  // reprendre le groupe ni la matière de la question d'avant.
  const out: QuestionBanque[] = []
  while (piles.some(p => p.length)) {
    const ordre = piles.map((_, k) => k).filter(k => piles[k].length).sort(() => hasard() - 0.5)
    // Le tour d'après ne commence pas par le groupe qui a fini le tour d'avant.
    const dernier = out.length ? piles.findIndex((_, k) => (Object.keys(nb) as (keyof Repartition)[])[k] === groupe(out[out.length - 1])) : -1
    if (ordre.length > 1 && ordre[0] === dernier) [ordre[0], ordre[1]] = [ordre[1], ordre[0]]
    for (const k of ordre) {
      const avant = out[out.length - 1]
      let i = piles[k].findIndex(q => !avant || (groupe(q) !== groupe(avant) && q.matiere !== avant.matiere))
      if (i < 0) i = 0
      out.push(...piles[k].splice(i, 1))
    }
  }
  return out.map(q => q.id)
}

/** Le classement d'une liste de scores : les ex aequo ont le même rang. */
export function classer<T extends { points: number }>(l: T[]): (T & { rang: number })[] {
  const tries = [...l].sort((a, b) => b.points - a.points)
  return tries.map(x => ({ ...x, rang: tries.findIndex(y => y.points === x.points) + 1 }))
}

/**
 * Un code de partie : 6 caractères sans lettres qui se confondent (plus de 100 millions de
 * possibilités, contre 90 000 pour 5 chiffres : on ne le devine plus en essayant).
 */
const ALPHABET_PARTIE = 'ACDEFHJKMNPRTUVWXY3479'
export const codePartie = (hasard = Math.random) => Array.from({ length: 6 }, () => ALPHABET_PARTIE[Math.floor(hasard() * ALPHABET_PARTIE.length)]).join('')
export const lireCodePartie = (v: unknown) => { const c = String(v ?? '').trim().toUpperCase(); return /^[A-Z0-9]{5,8}$/.test(c) ? c : null }
