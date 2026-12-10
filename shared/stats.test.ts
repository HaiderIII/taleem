import { describe, expect, it } from 'vitest'
import { calculerStats, dureeCourte, ecart, mediane, seanceDe, type DemandeStat, type ExecutionStat, type FicheStat } from './stats'

const maintenant = new Date('2026-12-09T12:00:00Z') // un mercredi
const fiche = (cree_le: string, plus: Partial<FicheStat> = {}): FicheStat => ({
  type: 'exercices', matiere: 'maths', statut: 'reserve', cree_le, imprimee_le: null,
  demande_id: null, eleve_id: 'e1', prenom: 'Lina', initiale: 'B', ...plus,
})
const execution = (plus: Partial<ExecutionStat>): ExecutionStat => ({
  genre: 'demande', type: 'exercices', matiere: 'maths', modele: 'sonnet', ok: 1, quota: 0,
  debut: '2026-12-06T10:00:00Z', duree_s: 200, enonce_s: 120, corrige_s: 180, etapes: null, tours: 20,
  jetons_entree: 1000, jetons_sortie: 5000, jetons_cache: 90000, cout_usd: 0.5, ...plus,
})

describe('outils', () => {
  it('médiane : ignore les valeurs vides ou nulles', () => {
    expect(mediane([])).toBeNull()
    expect(mediane([3, null, 1, 0, 2])).toBe(2)
    expect(mediane([1, 2, 3, 10])).toBe(3) // (2 + 3) / 2 arrondi
  })
  it('écart entre deux dates, jamais négatif', () => {
    expect(ecart('2026-12-06T10:00:00Z', '2026-12-06T10:02:30Z')).toBe(150)
    expect(ecart('2026-12-06T10:02:30Z', '2026-12-06T10:00:00Z')).toBeNull()
    expect(ecart(null, '2026-12-06T10:00:00Z')).toBeNull()
  })
  it('une fiche compte pour la séance du dimanche qui suit (heure de Paris)', () => {
    expect(seanceDe('2026-12-02T15:00:00Z')).toBe('2026-12-06') // mercredi → dimanche
    expect(seanceDe('2026-12-06T09:00:00Z')).toBe('2026-12-06') // le dimanche même
    expect(seanceDe('2026-12-06T23:30:00Z')).toBe('2026-12-13') // lundi 0 h 30 à Paris
  })
  it('durées lisibles', () => {
    expect(dureeCourte(45)).toBe('45 s')
    expect(dureeCourte(200)).toBe('3 min 20')
    expect(dureeCourte(7500)).toBe('2 h 05')
    expect(dureeCourte(null)).toBe('pas mesuré')
  })
})

describe('calculerStats', () => {
  const fiches = [
    fiche('2026-12-06T10:02:00Z', { demande_id: 'd1', statut: 'imprimee', imprimee_le: '2026-12-06T10:05:00Z' }),
    fiche('2026-12-05T20:00:00Z', { type: 'jeu', matiere: 'francais' }),
    fiche('2026-12-08T20:00:00Z', { eleve_id: 'e2', prenom: 'Sami', initiale: 'K' }),
    fiche('2026-09-01T20:00:00Z'), // hors période de 30 jours
  ]
  const demandes: DemandeStat[] = [
    { type: 'exercices', statut: 'faite', cree_le: '2026-12-06T10:00:00Z', prise_le: '2026-12-06T10:00:30Z', faite_le: '2026-12-06T10:02:00Z' },
    { type: 'quiz', statut: 'erreur', cree_le: '2026-12-06T11:00:00Z', prise_le: '2026-12-06T11:00:10Z', faite_le: null },
  ]
  const executions = [
    execution({ etapes: JSON.stringify({ dossier: 5, ecriture: 40, pdf: 90 }) }),
    execution({ genre: 'reserve', type: 'jeu', enonce_s: 300, duree_s: 400, etapes: JSON.stringify({ ecriture: 60 }) }),
    execution({ genre: 'demande', type: 'quiz', ok: 0, enonce_s: null, corrige_s: null, duree_s: 900 }),
    execution({ genre: 'copies', type: null, modele: 'opus', enonce_s: null, corrige_s: null, duree_s: 100, cout_usd: 1 }),
    execution({ genre: 'reprise', modele: null, duree_s: 8, tours: null, cout_usd: null, jetons_sortie: null }),
  ]
  const st = calculerStats({ fiches, demandes, executions, periode: 30, depuisToujours: 42, mesuresDepuis: '2026-12-01T00:00:00Z', maintenant })

  it('compte les fiches de la période', () => {
    expect(st.fiches.total).toBe(3)
    expect(st.fiches.depuis_toujours).toBe(42)
    expect([st.fiches.demandees, st.fiches.reserve, st.fiches.imprimees]).toEqual([1, 2, 1])
    expect(st.fiches.par_type).toEqual([{ cle: 'exercices', n: 2 }, { cle: 'jeu', n: 1 }])
    expect(st.eleves.map(e => [e.prenom, e.n])).toEqual([['Lina', 2], ['Sami', 1]])
  })

  it('range les fiches par séance, la plus ancienne d’abord', () => {
    expect(st.semaines).toHaveLength(12)
    expect(st.semaines.at(-1)).toEqual({ seance: '2026-12-13', n: 1, demandees: 0 })
    expect(st.semaines.at(-2)).toEqual({ seance: '2026-12-06', n: 2, demandees: 1 })
  })

  it('mesure les temps des demandes et des passages réussis', () => {
    expect(st.demandes).toEqual({ total: 2, faites: 1, echecs: 1, annulees: 0, en_attente: 0 })
    expect(st.temps.attente_s).toBe(30)
    expect(st.temps.enonce_s).toBe(90)
    expect(st.temps.total_s).toBe(120)
    expect(st.temps.corrige_s).toBe(180)
    expect(st.temps.par_type.map(x => [x.cle, x.enonce_s])).toEqual([['exercices', 120], ['jeu', 300]])
    // Les étapes dans l'ordre de la fabrication ; la médiane de l'écriture : (40 + 60) / 2.
    expect(st.temps.etapes).toEqual([{ etape: 'dossier', s: 5 }, { etape: 'ecriture', s: 50 }, { etape: 'pdf', s: 90 }])
  })

  it('résume ce que Claude a fait, par genre et par modèle', () => {
    expect(st.claude.par_genre.map(g => [g.cle, g.n, g.echecs])).toEqual([['demande', 2, 1], ['reserve', 1, 0], ['reprise', 1, 0], ['copies', 1, 0]])
    expect(st.claude.par_genre[0].duree_s).toBe(200) // l'échec ne compte pas dans la médiane
    expect(st.claude.par_modele).toEqual([{ cle: 'sonnet', n: 3, cout_usd: 1.5 }, { cle: 'opus', n: 1, cout_usd: 1 }])
    expect(st.claude.cout_usd).toBe(2.5)
    expect(st.claude.total_s).toBe(200 + 400 + 900 + 100 + 8)
  })

  it('depuis le début : tout compte', () => {
    const tout = calculerStats({ fiches, demandes, executions, periode: 0, depuisToujours: 4, mesuresDepuis: null, maintenant })
    expect(tout.depuis).toBeNull()
    expect(tout.fiches.total).toBe(4)
  })
})
