/**
 * Le quiz en direct (onglet Quiz) : tirage des questions selon les élèves présents, points
 * de vitesse, classements. Les élèves jouent sur leur téléphone (/jouer/<code>).
 */
import { CLASSES, type Classe } from './scolaire'

export const QUESTIONS_PAR_PARTIE = 10
export const DUREE_QUESTION_S = 20

export interface QuestionBanque { id: string; classe: string; matiere: string; jouee: number; jouee_le?: string | null }

/** Points d'une réponse : rien si faux ; juste, de 1000 (tout de suite) à 500 (à la dernière seconde). */
export function pointsReponse(juste: boolean, ms: number, dureeS = DUREE_QUESTION_S) {
  if (!juste) return 0
  const t = Math.min(1, Math.max(0, ms / (dureeS * 1000)))
  return Math.round(1000 - 500 * t)
}

const rangClasse = (c: string) => CLASSES.indexOf(c as Classe)

/**
 * Les questions d'une partie : à tour de rôle pour chaque classe présente (chacun a des
 * questions à son niveau), dans des matières qui changent, les moins posées d'abord. Sans
 * question pour une classe : la classe la plus proche (en dessous de préférence).
 */
export function choisirQuestions(banque: QuestionBanque[], classes: string[], n = QUESTIONS_PAR_PARTIE): string[] {
  const presentes = [...new Set(classes)].filter(c => rangClasse(c) >= 0).sort((a, b) => rangClasse(a) - rangClasse(b))
  if (!presentes.length || !banque.length) return []
  const prises = new Set<string>(), matieres: string[] = [], out: string[] = []
  const usure = (q: QuestionBanque) => q.jouee * 1e13 + (q.jouee_le ? Date.parse(q.jouee_le) : 0)
  for (let i = 0; i < n; i++) {
    const cible = rangClasse(presentes[i % presentes.length])
    const libres = banque.filter(q => !prises.has(q.id) && rangClasse(q.classe) >= 0)
    if (!libres.length) break
    // Distance au niveau visé (une classe au-dessus coûte plus qu'une en dessous), matière
    // déjà prise juste avant pénalisée, puis la moins posée.
    const cout = (q: QuestionBanque) => {
      const d = rangClasse(q.classe) - cible
      return (d > 0 ? d * 3 : -d * 2) * 10 + (matieres.slice(-2).includes(q.matiere) ? 5 : 0)
    }
    const q = libres.sort((a, b) => cout(a) - cout(b) || usure(a) - usure(b))[0]
    prises.add(q.id); matieres.push(q.matiere); out.push(q.id)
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
