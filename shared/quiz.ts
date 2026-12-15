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

/** Une partie : 5 questions sur la culture de l'islam et 10 autres (cours surtout, culture, sport). */
export const QUESTIONS_ISLAM = 5
export const QUESTIONS_AUTRES = 10
export const QUESTIONS_PAR_PARTIE = QUESTIONS_ISLAM + QUESTIONS_AUTRES
export const DUREE_QUESTION_S = 20

export interface QuestionBanque { id: string; classe: string; matiere: string; theme?: string; jouee: number; jouee_le?: string | null }

/** Points d'une réponse : 0 si faux ; juste, de 100 (tout de suite) à 50 (à la dernière seconde). */
export function pointsReponse(juste: boolean, ms: number, dureeS = DUREE_QUESTION_S) {
  if (!juste) return 0
  const t = Math.min(1, Math.max(0, ms / (dureeS * 1000)))
  return Math.round(100 - 50 * t)
}

const rangClasse = (c: string) => CLASSES.indexOf(c as Classe)

/** Le niveau moyen des joueurs (rang dans CLASSES), arrondi. */
export function niveauMoyen(classes: string[]) {
  const r = classes.map(rangClasse).filter(x => x >= 0)
  return r.length ? Math.round(r.reduce((s, x) => s + x, 0) / r.length) : -1
}

/**
 * Les questions d'une partie, au niveau moyen des joueurs (une classe au-dessus coûte plus
 * qu'une en dessous) : 5 de culture de l'islam, glissées une sur trois, et 10 autres où
 * le cours domine, avec de la culture générale et du sport ; les moins posées d'abord.
 */
export function choisirQuestions(banque: QuestionBanque[], classes: string[], nIslam = QUESTIONS_ISLAM, nAutres = QUESTIONS_AUTRES): string[] {
  const cible = niveauMoyen(classes)
  if (cible < 0 || !banque.length) return []
  const usure = (q: QuestionBanque) => q.jouee * 1e13 + (q.jouee_le ? Date.parse(q.jouee_le) : 0)
  const distance = (q: QuestionBanque) => { const d = rangClasse(q.classe) - cible; return d > 0 ? d * 3 : -d * 2 }
  const prises = new Set<string>()
  const tirer = (filtre: (q: QuestionBanque) => boolean, n: number) => {
    const out: QuestionBanque[] = []
    for (let i = 0; i < n; i++) {
      const recents = out.slice(-2).map(q => q.matiere)
      const libres = banque.filter(q => !prises.has(q.id) && rangClasse(q.classe) >= 0 && filtre(q))
      if (!libres.length) break
      const q = libres.sort((a, b) => (distance(a) + (recents.includes(a.matiere) ? 2 : 0)) - (distance(b) + (recents.includes(b.matiere) ? 2 : 0)) || usure(a) - usure(b))[0]
      prises.add(q.id); out.push(q)
    }
    return out
  }
  const theme = (q: QuestionBanque) => estTheme(q.theme) ? q.theme : 'cours'
  const islam = tirer(q => theme(q) === 'islam', nIslam)
  // Les autres : deux de cours pour une de culture ou de sport.
  const autres: QuestionBanque[] = []
  for (let i = 0; i < nAutres; i++) {
    const voulu = i % 3 === 2 ? (q: QuestionBanque) => theme(q) === 'culture' || theme(q) === 'sport' : (q: QuestionBanque) => theme(q) === 'cours'
    const pris = tirer(voulu, 1)
    autres.push(...(pris.length ? pris : tirer(x => theme(x) !== 'islam', 1)))
  }
  // Une question de l'islam toutes les trois.
  const out: string[] = []
  while (islam.length || autres.length) {
    for (let k = 0; k < 2 && autres.length; k++) out.push(autres.shift()!.id)
    if (islam.length) out.push(islam.shift()!.id)
  }
  return out
}

/** Le classement d'une liste de scores : les ex aequo ont le même rang. */
export function classer<T extends { points: number }>(l: T[]): (T & { rang: number })[] {
  const tries = [...l].sort((a, b) => b.points - a.points)
  return tries.map(x => ({ ...x, rang: tries.findIndex(y => y.points === x.points) + 1 }))
}

/** Un code de partie : 5 chiffres. */
export const codePartie = (hasard = Math.random) => String(Math.floor(hasard() * 90000) + 10000)
