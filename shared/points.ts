/**
 * Les points de récompense de l'année, vus seulement par les bénévoles.
 *
 * Bienveillants : on ne retire jamais de points, une absence excusée ne coûte rien,
 * l'effort et le progrès comptent autant que le niveau, et une journée rapporte au plus
 * PLAFOND_JOUR points. Tout est recalculé à partir de ce que le site sait déjà (appel,
 * comportement, fiches, copies lues par Claude, carte des notions) : une correction
 * faite après coup s'applique d'elle-même.
 */

export const FAMILLES = {
  assiduite:    { label: 'Assiduité',          mention: 'Mention assiduité',   aide: 'Présent : 2 points, en retard : 1. Trois dimanches de suite : 3 de plus. Excusé : rien de perdu.' },
  comportement: { label: 'Comportement',       mention: 'Mention comportement', aide: 'Vert : 2 points, orange : 1. Mieux que la fois d’avant : 1 de plus.' },
  travail:      { label: 'Travail',            mention: 'Mention travail',     aide: 'Fiche faite ou contrôle de leçon : 2 points, mini-jeu fini : 1, devoirs ou cours apportés : 1.' },
  qualite:      { label: 'Qualité du travail', mention: 'Mention travail soigné', aide: 'D’après la lecture des copies, pour son niveau : complet 1, soigné 1, réussi 2 (en progrès 1), erreurs corrigées 2.' },
  progres:      { label: 'Progrès',            mention: 'Mention progrès',     aide: 'Une notion difficile qui avance : 2 points, une notion acquise : 3, un contrôle de leçon refait mieux : 3, une note de l’école en hausse : 3.' },
  quiz:         { label: 'Quiz',               mention: 'Mention quiz',        aide: 'Une partie de quiz : 1 point, chaque bonne réponse : 1 (5 au plus par partie), chaque bonne réponse en moins de 5 secondes : 1 de plus (3 au plus), le podium : 2 de plus.' },
  attitude:     { label: 'Attitude',           mention: 'Mention attitude',    aide: 'Coché par le bénévole avec la couleur : persévérance 2, entraide 2, autonomie 1, curiosité 1.' },
} as const
export type Famille = keyof typeof FAMILLES
const ORDRE = Object.keys(FAMILLES) as Famille[]

/** Ce que le bénévole coche à côté de la couleur de comportement. */
export const QUALITES = {
  perseverance: { label: 'Persévérance', aide: 'n’a pas lâché sur un exercice difficile', points: 2 },
  entraide:     { label: 'Entraide',     aide: 'a aidé un camarade',                       points: 2 },
  autonomie:    { label: 'Autonomie',    aide: 's’est mis au travail seul',                points: 1 },
  curiosite:    { label: 'Curiosité',    aide: 'a posé une bonne question',                points: 1 },
} as const
export type Qualite = keyof typeof QUALITES
export const estQualite = (q: unknown): q is Qualite => typeof q === 'string' && q in QUALITES

/** Ce que Claude note en lisant une copie, toujours par rapport au niveau de l'élève. */
export interface QualiteCopie {
  complet?: boolean
  soigne?: boolean
  reussite?: 'bien' | 'en_progres' | 'difficile'
  corrige?: boolean
  note10?: number | null
}

export const PLAFOND_JOUR = 12

/** Des journées qui ne comptent pas : la séance d'essai du site (6 décembre 2026). */
export const JOURS_HORS_POINTS = ['2026-12-06']
export const SERIE = 3

/** Le 1er septembre de l'année scolaire en cours (en août, celle qui arrive). */
export function rentree(d = new Date()) {
  return `${d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1}-09-01`
}

export interface DonneesPoints {
  eleves: { id: string }[]
  presences: { eleve_id: string; date: string; statut: string }[]
  comportements: { eleve_id: string; date: string; couleur: string | null; qualites?: string | string[] | null }[]
  fiches: { id: string; eleve_id: string; type: string; statut: string; lecon_id?: string | null; faite_le?: string | null; imprimee_le?: string | null; cree_le: string }[]
  copies: {
    id: string; eleve_id: string; date: string; matiere: string; fiche_id?: string | null; travail_id?: string | null
    origine?: string | null; note_ecole?: string | null; qualite?: string | QualiteCopie | null
  }[]
  notions: { eleve_id: string; matiere: string; notion: string; avant: string | null; apres: string; date: string }[]
  quiz?: { eleve_id: string; date: string; justes: number; rapides?: number; rang: number }[]
}

export interface Gain { date: string; famille: Famille; points: number; quoi: string }
export interface PointsEleve {
  eleve_id: string
  total: number
  familles: Record<Famille, number>
  /** Les gains comptés, le plus récent d'abord. */
  gains: Gain[]
  /** Ce que le plafond par jour a retenu. */
  plafonne: number
}

const jour = (d: string | null | undefined) => String(d ?? '').slice(0, 10)
const json = <T>(v: unknown, defaut: T): T => {
  if (v == null || v === '') return defaut
  if (typeof v !== 'string') return v as T
  try { return JSON.parse(v) as T } catch { return defaut }
}

/** « 12/20 », « 7,5 / 10 » → 0,6 ; 0,75. Une note sans barème (« A », « TB ») : null. */
export function noteSur1(note: string | null | undefined): number | null {
  const m = String(note ?? '').match(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/)
  if (!m) return null
  const [n, sur] = [Number(m[1].replace(',', '.')), Number(m[2].replace(',', '.'))]
  return sur > 0 && n >= 0 && n <= sur ? n / sur : null
}

const RANG_COULEUR: Record<string, number> = { rouge: 0, orange: 1, vert: 2 }
const POINTS_FICHE: Record<string, number> = { exercices: 2, quiz: 2, evaluation: 2, melange: 2, jeu: 1 }

/** Les points de chaque élève depuis `depuis` (date ISO, le 1er septembre en général). */
export function calculerPoints(d: DonneesPoints, depuis: string, horsPoints: string[] = JOURS_HORS_POINTS): Map<string, PointsEleve> {
  const gains = new Map<string, Gain[]>(d.eleves.map(e => [e.id, []]))
  const exclus = new Set(horsPoints)
  const gagner = (eleve: string, date: string, famille: Famille, points: number, quoi: string) => {
    if (points > 0 && jour(date) >= depuis && !exclus.has(jour(date)) && gains.has(eleve)) gains.get(eleve)!.push({ date: jour(date), famille, points, quoi })
  }
  const parEleve = <T extends { eleve_id: string }>(l: T[]) => {
    const m = new Map<string, T[]>()
    for (const x of l) m.set(x.eleve_id, [...(m.get(x.eleve_id) ?? []), x])
    return m
  }

  // Assiduité. Les séances : les dates où l'appel a été fait pour quelqu'un.
  const seances = [...new Set(d.presences.map(p => jour(p.date)))].filter(s => !exclus.has(s)).sort()
  for (const [eleve, ps] of parEleve(d.presences)) {
    const statut = new Map(ps.map(p => [jour(p.date), p.statut]))
    let suite = 0
    for (const s of seances) {
      const st = statut.get(s)
      if (st === 'present' || st === 'retard') {
        gagner(eleve, s, 'assiduite', st === 'present' ? 2 : 1, st === 'present' ? 'Présent' : 'Présent, en retard')
        if (++suite % SERIE === 0) gagner(eleve, s, 'assiduite', 3, `${suite} dimanches de suite`)
      } else if (st !== 'excuse') suite = 0  // excusé : la série continue
    }
  }

  // Comportement et attitude.
  for (const [eleve, ks] of parEleve(d.comportements)) {
    let avant: number | null = null
    for (const k of [...ks].sort((a, b) => a.date.localeCompare(b.date))) {
      if (k.couleur && k.couleur in RANG_COULEUR) {
        const r = RANG_COULEUR[k.couleur]
        gagner(eleve, k.date, 'comportement', r, k.couleur === 'vert' ? 'Séance en vert' : 'Séance en orange')
        if (avant !== null && r > avant) gagner(eleve, k.date, 'comportement', 1, 'Mieux que la fois d’avant')
        avant = r
      }
      for (const q of json<string[]>(k.qualites, [])) {
        if (estQualite(q)) gagner(eleve, k.date, 'attitude', QUALITES[q].points, QUALITES[q].label)
      }
    }
  }

  // Travail : fiches faites, contrôles de leçon (faits ou dont les réponses sont photographiées).
  const copiesDeFiche = new Map<string, typeof d.copies>()
  for (const c of d.copies) if (c.fiche_id) copiesDeFiche.set(c.fiche_id, [...(copiesDeFiche.get(c.fiche_id) ?? []), c])
  const fiches = new Map(d.fiches.map(f => [f.id, f]))
  for (const f of d.fiches) {
    if (f.type === 'controle') {
      const reponses = copiesDeFiche.get(f.id)
      if (f.statut === 'faite' || reponses?.length) {
        gagner(f.eleve_id, f.faite_le ?? reponses?.[0]?.date ?? f.imprimee_le ?? f.cree_le, 'travail', 2, 'Contrôle de leçon fait')
      }
    } else if (f.statut === 'faite' && POINTS_FICHE[f.type]) {
      gagner(f.eleve_id, f.faite_le ?? f.imprimee_le ?? f.cree_le, 'travail', POINTS_FICHE[f.type], f.type === 'jeu' ? 'Mini-jeu fini' : 'Fiche faite')
    }
  }

  // Les copies, regroupées par travail rendu (plusieurs photos = un seul rendu).
  const rendus = new Map<string, typeof d.copies>()
  for (const c of d.copies) {
    const k = `${c.eleve_id}|${c.travail_id ?? c.fiche_id ?? c.id}`
    rendus.set(k, [...(rendus.get(k) ?? []), c])
  }
  for (const pages of rendus.values()) {
    const c = [...pages].sort((a, b) => a.date.localeCompare(b.date))[0]
    if (!c.fiche_id && c.origine !== 'fiche') gagner(c.eleve_id, c.date, 'travail', 1, 'Devoirs ou cours apportés')
    const q = pages.map(p => json<QualiteCopie | null>(p.qualite, null)).filter((x): x is QualiteCopie => !!x)
    if (!q.length) continue
    if (q.some(x => x.complet)) gagner(c.eleve_id, c.date, 'qualite', 1, 'Travail complet')
    if (q.some(x => x.soigne)) gagner(c.eleve_id, c.date, 'qualite', 1, 'Travail soigné')
    if (q.some(x => x.reussite === 'bien')) gagner(c.eleve_id, c.date, 'qualite', 2, 'Réussi pour son niveau')
    else if (q.some(x => x.reussite === 'en_progres')) gagner(c.eleve_id, c.date, 'qualite', 1, 'En progrès')
    if (q.some(x => x.corrige)) gagner(c.eleve_id, c.date, 'qualite', 2, 'Erreurs corrigées')
  }

  // Progrès : un contrôle de la même leçon refait mieux.
  const parLecon = new Map<string, { eleve: string; date: string; note: number }[]>()
  for (const [ficheId, cs] of copiesDeFiche) {
    const f = fiches.get(ficheId)
    if (!f || f.type !== 'controle' || !f.lecon_id) continue
    const notes = cs.map(c => json<QualiteCopie | null>(c.qualite, null)?.note10).filter((n): n is number => typeof n === 'number')
    if (!notes.length) continue
    const k = `${f.eleve_id}|${f.lecon_id}`
    parLecon.set(k, [...(parLecon.get(k) ?? []), { eleve: f.eleve_id, date: cs[0].date, note: Math.max(...notes) }])
  }
  for (const l of parLecon.values()) {
    const tries = l.sort((a, b) => a.date.localeCompare(b.date))
    for (let i = 1; i < tries.length; i++) {
      if (tries[i].note > tries[i - 1].note) gagner(tries[i].eleve, tries[i].date, 'progres', 3, 'Contrôle de leçon refait mieux')
    }
  }

  // Progrès : une note de l'école en hausse dans la même matière.
  const notesEcole = new Map<string, { date: string; note: number }[]>()
  for (const pages of rendus.values()) {
    const c = pages.find(p => noteSur1(p.note_ecole) !== null)
    if (!c || !c.matiere) continue
    const k = `${c.eleve_id}|${c.matiere}`
    notesEcole.set(k, [...(notesEcole.get(k) ?? []), { date: c.date, note: noteSur1(c.note_ecole)! }])
  }
  for (const [k, l] of notesEcole) {
    const eleve = k.split('|')[0]
    const tries = l.sort((a, b) => a.date.localeCompare(b.date))
    for (let i = 1; i < tries.length; i++) {
      if (tries[i].note > tries[i - 1].note + 1e-9) gagner(eleve, tries[i].date, 'progres', 3, 'Note de l’école en hausse')
    }
  }

  // Progrès : la carte des notions.
  for (const n of d.notions) {
    // Une notion notée acquise dès sa première lecture était déjà sue : ce n'est pas un progrès.
    if (n.apres === 'acquis' && n.avant && n.avant !== 'acquis') gagner(n.eleve_id, n.date, 'progres', 3, `Acquis : ${n.notion}`)
    else if (n.avant === 'difficile' && n.apres === 'en_cours') gagner(n.eleve_id, n.date, 'progres', 2, `Avance : ${n.notion}`)
  }

  // Le quiz en direct : participer, bien répondre, le podium.
  for (const q of d.quiz ?? []) {
    gagner(q.eleve_id, q.date, 'quiz', 1, 'Partie de quiz')
    if (q.justes > 0) gagner(q.eleve_id, q.date, 'quiz', Math.min(5, q.justes), `Quiz : ${q.justes} bonne${q.justes > 1 ? 's' : ''} réponse${q.justes > 1 ? 's' : ''}`)
    if ((q.rapides ?? 0) > 0) gagner(q.eleve_id, q.date, 'quiz', Math.min(3, q.rapides!), `Quiz : ${q.rapides} réponse${q.rapides! > 1 ? 's' : ''} rapide${q.rapides! > 1 ? 's' : ''}`)
    if (q.rang <= 3 && q.justes > 0) gagner(q.eleve_id, q.date, 'quiz', 2, `Quiz : podium (${q.rang}${q.rang === 1 ? 'er' : 'e'})`)
  }

  // Le plafond par jour, puis les totaux.
  const out = new Map<string, PointsEleve>()
  for (const [eleve, g] of gains) {
    const familles = Object.fromEntries(ORDRE.map(f => [f, 0])) as Record<Famille, number>
    const comptes: Gain[] = []
    let plafonne = 0
    const parJour = new Map<string, number>()
    for (const x of [...g].sort((a, b) => a.date.localeCompare(b.date) || ORDRE.indexOf(a.famille) - ORDRE.indexOf(b.famille))) {
      const deja = parJour.get(x.date) ?? 0
      const pts = Math.max(0, Math.min(x.points, PLAFOND_JOUR - deja))
      plafonne += x.points - pts
      if (!pts) continue
      parJour.set(x.date, deja + pts)
      familles[x.famille] += pts
      comptes.push({ ...x, points: pts })
    }
    out.set(eleve, { eleve_id: eleve, total: comptes.reduce((s, x) => s + x.points, 0), familles, gains: comptes.reverse(), plafonne })
  }
  return out
}

/**
 * Une mention par élève, dans le domaine où il se distingue le plus : ses points de la
 * famille rapportés à la moyenne du groupe. Chacun a la sienne, quel que soit son total.
 */
export function mentions(points: PointsEleve[]): Map<string, Famille | null> {
  const moyenne = Object.fromEntries(ORDRE.map(f => {
    const l = points.map(p => p.familles[f])
    return [f, l.reduce((s, x) => s + x, 0) / Math.max(1, l.length)]
  })) as Record<Famille, number>
  return new Map(points.map(p => {
    let meilleure: Famille | null = null, score = 0
    for (const f of ORDRE) {
      const s = moyenne[f] > 0 ? p.familles[f] / moyenne[f] : 0
      if (s > score) { score = s; meilleure = f }
    }
    return [p.eleve_id, meilleure]
  }))
}
