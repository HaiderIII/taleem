/**
 * Les statistiques de Taleem : combien de fiches, en combien de temps, ce que Claude a
 * consommé. Le Worker lit les lignes (sans PDF ni élève en dehors du prénom) et cette
 * fonction pure fait les comptes, pour le site (page Stats) et pour `taleem.mjs stats`.
 */
import { ETAPES, aujourdhui, prochaineSeance, type Etape } from './scolaire'

export interface FicheStat {
  type: string; matiere: string; statut: string; cree_le: string; imprimee_le: string | null
  demande_id: string | null; eleve_id: string; prenom: string; initiale: string
}
export interface DemandeStat {
  type: string; statut: string; cree_le: string; prise_le: string | null; faite_le: string | null
}
export interface ExecutionStat {
  genre: string; type: string | null; matiere: string | null; modele: string | null
  ok: number; quota: number; debut: string; duree_s: number
  enonce_s: number | null; corrige_s: number | null; etapes: string | null; tours: number | null
  jetons_entree: number | null; jetons_sortie: number | null; jetons_cache: number | null; cout_usd: number | null
}

/** Ce que fait le veilleur, dans l'ordre où on l'affiche. */
export const GENRES = {
  demande: 'Fiches demandées',
  reserve: 'Fiches d’avance (réserve)',
  reprise: 'Cours repris sans Claude',
  copies:  'Lecture des copies',
  index:   'Rangement de la bibliothèque',
  quiz:    'Questions du quiz',
} as const
export type Genre = keyof typeof GENRES
export const estGenre = (g: unknown): g is Genre => typeof g === 'string' && g in GENRES

/** Périodes proposées (jours ; 0 : depuis le début). */
export const PERIODES = { 7: '7 jours', 30: '30 jours', 90: '3 mois', 0: 'Depuis le début' } as const
export type Periode = keyof typeof PERIODES
export const lirePeriode = (v: unknown): Periode => {
  const n = Number(v)
  return (n in PERIODES ? n : 30) as Periode
}
/** Le début de la période (ISO), null pour « depuis le début ». */
export const debutPeriode = (jours: Periode, maintenant = Date.now()) =>
  jours ? new Date(maintenant - jours * 864e5).toISOString() : null

/** Combien de séances montre le graphique des fiches par semaine. */
export const SEMAINES = 12

/** La médiane, arrondie à l'unité (null sans données). Les valeurs nulles ou négatives sont ignorées. */
export function mediane(v: (number | null | undefined)[]): number | null {
  const t = v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0).sort((a, b) => a - b)
  if (!t.length) return null
  const m = t.length >> 1
  return Math.round(t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2)
}

/** Secondes entre deux dates ISO (null si l'une manque ou si l'ordre est faux). */
export const ecart = (a: string | null | undefined, b: string | null | undefined): number | null => {
  if (!a || !b) return null
  const s = (Date.parse(b) - Date.parse(a)) / 1000
  return Number.isFinite(s) && s >= 0 ? Math.round(s) : null
}

/** La séance (dimanche) pour laquelle une fiche a été faite : celle du jour, ou la suivante. */
export const seanceDe = (iso: string) => prochaineSeance(aujourdhui(new Date(iso)))

const compter = <T,>(l: T[], cle: (x: T) => string) => {
  const m = new Map<string, number>()
  for (const x of l) m.set(cle(x), (m.get(cle(x)) ?? 0) + 1)
  return [...m].map(([cle, n]) => ({ cle, n })).sort((a, b) => b.n - a.n || a.cle.localeCompare(b.cle))
}
const somme = (v: (number | null | undefined)[]) => v.reduce<number>((s, x) => s + (typeof x === 'number' && Number.isFinite(x) ? x : 0), 0)

export interface Stats {
  periode: Periode
  depuis: string | null
  /** La première mesure détaillée (temps des étapes, consommation) : avant, seules les demandes ont un temps. */
  mesures_depuis: string | null
  fiches: {
    total: number                 // dans la période
    depuis_toujours: number
    demandees: number             // venues d'une demande d'un bénévole
    reserve: number               // préparées d'avance par le Mac
    imprimees: number             // imprimées ou faites
    par_type: { cle: string; n: number }[]
    par_matiere: { cle: string; n: number }[]
  }
  /** Les SEMAINES dernières séances, la plus ancienne d'abord (fiches faites dans la semaine qui y mène). */
  semaines: { seance: string; n: number; demandees: number }[]
  demandes: { total: number; faites: number; echecs: number; annulees: number; en_attente: number }
  temps: {
    attente_s: number | null      // demande → le Mac la prend
    enonce_s: number | null       // le Mac la prend → énoncé sur le site
    corrige_s: number | null      // début → corrigé sur le site
    total_s: number | null        // demande → énoncé, ce que vit le bénévole
    par_type: { cle: string; n: number; enonce_s: number | null; duree_s: number | null }[]
    etapes: { etape: Etape; s: number }[]  // quand chaque étape commence (médiane, depuis le début)
  }
  claude: {
    par_genre: { cle: Genre | string; n: number; echecs: number; duree_s: number | null; total_s: number; tours: number | null; jetons_sortie: number; cout_usd: number }[]
    par_modele: { cle: string; n: number; cout_usd: number }[]
    quota: number                 // passages arrêtés par la limite d'utilisation
    total_s: number
    cout_usd: number
  }
  eleves: { eleve_id: string; prenom: string; initiale: string; n: number }[]
}

export function calculerStats({
  fiches, demandes, executions, periode, depuisToujours, mesuresDepuis, maintenant = new Date(),
}: {
  fiches: FicheStat[]; demandes: DemandeStat[]; executions: ExecutionStat[]
  periode: Periode; depuisToujours: number; mesuresDepuis: string | null; maintenant?: Date
}): Stats {
  const depuis = debutPeriode(periode, maintenant.getTime())
  const dans = (iso: string | null) => !!iso && (!depuis || iso >= depuis)
  const f = fiches.filter(x => dans(x.cree_le))
  const d = demandes.filter(x => dans(x.cree_le))
  const ex = executions.filter(x => dans(x.debut))

  // Les séances du graphique, de la plus ancienne à la prochaine (ou celle du jour).
  const seances: string[] = []
  let s = prochaineSeance(aujourdhui(maintenant))
  for (let i = 0; i < SEMAINES; i++) {
    seances.unshift(s)
    const x = new Date(`${s}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - 7); s = x.toISOString().slice(0, 10)
  }
  const parSeance = new Map(seances.map(x => [x, { seance: x, n: 0, demandees: 0 }]))
  for (const x of fiches) {
    const w = parSeance.get(seanceDe(x.cree_le))
    if (w) { w.n++; if (x.demande_id) w.demandees++ }
  }

  const faites = d.filter(x => x.statut === 'faite')
  // Les fiches qui sortent des demandes et de la réserve : leurs passages réussis.
  const fabrications = ex.filter(x => x.ok && (x.genre === 'demande' || x.genre === 'reserve'))
  const etapes = (Object.keys(ETAPES) as Etape[]).map(etape => ({
    etape,
    s: mediane(fabrications.map(x => { try { return (JSON.parse(x.etapes ?? '{}') as Record<string, number>)[etape] } catch { return null } })),
  })).filter((x): x is { etape: Etape; s: number } => x.s !== null)

  const genres = new Map<string, ExecutionStat[]>()
  for (const x of ex) genres.set(x.genre, [...(genres.get(x.genre) ?? []), x])
  const ordre = Object.keys(GENRES)
  const parGenre = [...genres].map(([cle, l]) => ({
    cle, n: l.length, echecs: l.filter(x => !x.ok).length,
    duree_s: mediane(l.filter(x => x.ok).map(x => x.duree_s)), total_s: somme(l.map(x => x.duree_s)),
    tours: mediane(l.map(x => x.tours)), jetons_sortie: somme(l.map(x => x.jetons_sortie)), cout_usd: somme(l.map(x => x.cout_usd)),
  })).sort((a, b) => (ordre.indexOf(a.cle) + 1 || 99) - (ordre.indexOf(b.cle) + 1 || 99))

  const modeles = new Map<string, { n: number; cout_usd: number }>()
  for (const x of ex) {
    if (x.genre === 'reprise') continue
    const m = modeles.get(x.modele || 'défaut') ?? { n: 0, cout_usd: 0 }
    m.n++; m.cout_usd += x.cout_usd ?? 0
    modeles.set(x.modele || 'défaut', m)
  }

  const types = new Map<string, ExecutionStat[]>()
  for (const x of fabrications) if (x.type) types.set(x.type, [...(types.get(x.type) ?? []), x])

  const eleves = new Map<string, { eleve_id: string; prenom: string; initiale: string; n: number }>()
  for (const x of f) {
    const e = eleves.get(x.eleve_id) ?? { eleve_id: x.eleve_id, prenom: x.prenom, initiale: x.initiale, n: 0 }
    e.n++; eleves.set(x.eleve_id, e)
  }

  return {
    periode, depuis, mesures_depuis: mesuresDepuis,
    fiches: {
      total: f.length, depuis_toujours: depuisToujours,
      demandees: f.filter(x => x.demande_id).length, reserve: f.filter(x => !x.demande_id).length,
      imprimees: f.filter(x => x.imprimee_le || x.statut === 'imprimee' || x.statut === 'faite').length,
      par_type: compter(f, x => x.type), par_matiere: compter(f, x => x.matiere),
    },
    semaines: [...parSeance.values()],
    demandes: {
      total: d.length, faites: faites.length, echecs: d.filter(x => x.statut === 'erreur').length,
      annulees: d.filter(x => x.statut === 'annulee').length,
      en_attente: d.filter(x => x.statut === 'en_attente' || x.statut === 'en_cours').length,
    },
    temps: {
      attente_s: mediane(faites.map(x => ecart(x.cree_le, x.prise_le))),
      enonce_s: mediane(faites.map(x => ecart(x.prise_le, x.faite_le))),
      corrige_s: mediane(fabrications.map(x => x.corrige_s)),
      total_s: mediane(faites.map(x => ecart(x.cree_le, x.faite_le))),
      par_type: [...types].map(([cle, l]) => ({ cle, n: l.length, enonce_s: mediane(l.map(x => x.enonce_s)), duree_s: mediane(l.map(x => x.duree_s)) }))
        .sort((a, b) => b.n - a.n),
      etapes,
    },
    claude: {
      par_genre: parGenre,
      par_modele: [...modeles].map(([cle, m]) => ({ cle, ...m })).sort((a, b) => b.n - a.n),
      quota: ex.filter(x => x.quota).length,
      total_s: somme(ex.map(x => x.duree_s)),
      cout_usd: somme(ex.map(x => x.cout_usd)),
    },
    eleves: [...eleves.values()].sort((a, b) => b.n - a.n || a.prenom.localeCompare(b.prenom)),
  }
}

/** « 45 s », « 3 min 20 », « 2 h 05 » */
export function dureeCourte(s: number | null | undefined): string {
  if (s == null) return 'pas mesuré'
  if (s < 60) return `${Math.round(s)} s`
  if (s < 3600) { const m = Math.floor(s / 60), r = Math.round(s % 60); return r ? `${m} min ${String(r).padStart(2, '0')}` : `${m} min` }
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60)
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}
