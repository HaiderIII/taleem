import { describe, expect, it } from 'vitest'
import { PLAFOND_JOUR, calculerPoints, mentions, noteSur1, rentree, type DonneesPoints } from './points'

const vide = (): DonneesPoints => ({ eleves: [{ id: 'a' }, { id: 'b' }], presences: [], comportements: [], fiches: [], copies: [], notions: [] })
const DEPUIS = '2026-09-01'
const points = (d: DonneesPoints, id = 'a') => calculerPoints(d, DEPUIS, []).get(id)!

describe('points de récompense', () => {
  it('part du 1er septembre', () => {
    expect(rentree(new Date('2026-12-12T10:00:00'))).toBe('2026-09-01')
    expect(rentree(new Date('2027-02-01T10:00:00'))).toBe('2026-09-01')
  })

  it('assiduité : présent 2, retard 1, excusé ne coûte rien ni ne casse la série', () => {
    const d = vide()
    const dates = ['2026-09-06', '2026-09-13', '2026-09-20', '2026-09-27', '2026-10-04']
    const statuts = ['present', 'excuse', 'retard', 'present', 'absent']
    d.presences = dates.map((date, i) => ({ eleve_id: 'a', date, statut: statuts[i] }))
    const p = points(d)
    // 2 + 0 + 1 + 2, et la série de trois présences (l'excusé ne la casse pas) : +3
    expect(p.familles.assiduite).toBe(8)
    expect(p.gains.some(g => g.quoi === '3 dimanches de suite')).toBe(true)
  })

  it('une absence casse la série, et rien avant la rentrée ne compte', () => {
    const d = vide()
    d.presences = [
      { eleve_id: 'a', date: '2026-06-28', statut: 'present' },
      { eleve_id: 'a', date: '2026-09-06', statut: 'present' },
      { eleve_id: 'a', date: '2026-09-13', statut: 'absent' },
      { eleve_id: 'a', date: '2026-09-20', statut: 'present' },
      { eleve_id: 'a', date: '2026-09-27', statut: 'present' },
    ]
    expect(points(d).familles.assiduite).toBe(6)
  })

  it('comportement : vert 2, orange 1, rouge 0, et 1 de plus quand ça va mieux', () => {
    const d = vide()
    d.comportements = [
      { eleve_id: 'a', date: '2026-09-06', couleur: 'rouge' },
      { eleve_id: 'a', date: '2026-09-13', couleur: 'orange' },
      { eleve_id: 'a', date: '2026-09-20', couleur: 'vert', qualites: '["entraide","perseverance","inconnue"]' },
    ]
    const p = points(d)
    expect(p.familles.comportement).toBe(0 + 2 + 3)
    expect(p.familles.attitude).toBe(4)
  })

  it('travail : fiches faites, mini-jeu, contrôle de leçon, devoirs apportés une fois par travail', () => {
    const d = vide()
    d.fiches = [
      { id: 'f1', eleve_id: 'a', type: 'exercices', statut: 'faite', faite_le: '2026-10-04T15:00:00Z', cree_le: '2026-10-01' },
      { id: 'f2', eleve_id: 'a', type: 'jeu', statut: 'faite', imprimee_le: '2026-10-04T16:00:00Z', cree_le: '2026-10-01' },
      { id: 'f3', eleve_id: 'a', type: 'exercices', statut: 'reserve', cree_le: '2026-10-01' },
      { id: 'f4', eleve_id: 'a', type: 'controle', statut: 'imprimee', lecon_id: 'l1', cree_le: '2026-10-11' },
      { id: 'f5', eleve_id: 'a', type: 'cours', statut: 'faite', cree_le: '2026-10-11' },
    ]
    d.copies = [
      { id: 'c1', eleve_id: 'a', date: '2026-10-11', matiere: 'maths', travail_id: 't1', origine: 'devoirs' },
      { id: 'c2', eleve_id: 'a', date: '2026-10-11', matiere: 'maths', travail_id: 't1', origine: 'devoirs' },
      { id: 'c3', eleve_id: 'a', date: '2026-10-18', matiere: 'francais', fiche_id: 'f4' },
    ]
    expect(points(d).familles.travail).toBe(2 + 1 + 2 + 1)
  })

  it('qualité : d’après la lecture des copies, une fois par rendu', () => {
    const d = vide()
    d.copies = [
      { id: 'c1', eleve_id: 'a', date: '2026-10-11', matiere: 'maths', travail_id: 't1', qualite: JSON.stringify({ complet: true, reussite: 'en_progres' }) },
      { id: 'c2', eleve_id: 'a', date: '2026-10-11', matiere: 'maths', travail_id: 't1', qualite: { soigne: true, reussite: 'bien', corrige: true } },
    ]
    expect(points(d).familles.qualite).toBe(1 + 1 + 2 + 2)
  })

  it('progrès : notions, contrôle refait mieux, note de l’école en hausse', () => {
    const d = vide()
    d.notions = [
      { eleve_id: 'a', matiere: 'maths', notion: 'Fractions', avant: 'difficile', apres: 'en_cours', date: '2026-10-01' },
      { eleve_id: 'a', matiere: 'maths', notion: 'Fractions', avant: 'en_cours', apres: 'acquis', date: '2026-11-01' },
      { eleve_id: 'a', matiere: 'maths', notion: 'Puissances', avant: null, apres: 'en_cours', date: '2026-11-01' },
      { eleve_id: 'a', matiere: 'maths', notion: 'Tables', avant: null, apres: 'acquis', date: '2026-11-01' },
    ]
    d.fiches = [
      { id: 'k1', eleve_id: 'a', type: 'controle', statut: 'imprimee', lecon_id: 'l1', cree_le: '2026-10-04' },
      { id: 'k2', eleve_id: 'a', type: 'controle', statut: 'imprimee', lecon_id: 'l1', cree_le: '2026-10-11' },
    ]
    d.copies = [
      { id: 'r1', eleve_id: 'a', date: '2026-10-05', matiere: 'histoire', fiche_id: 'k1', qualite: { note10: 4 } },
      { id: 'r2', eleve_id: 'a', date: '2026-10-12', matiere: 'histoire', fiche_id: 'k2', qualite: { note10: 7 } },
      { id: 'e1', eleve_id: 'a', date: '2026-10-20', matiere: 'maths', travail_id: 'x1', note_ecole: '8/20' },
      { id: 'e2', eleve_id: 'a', date: '2026-11-20', matiere: 'maths', travail_id: 'x2', note_ecole: '6,5 / 10' },
      { id: 'e3', eleve_id: 'a', date: '2026-11-27', matiere: 'maths', travail_id: 'x3', note_ecole: 'A' },
    ]
    expect(points(d).familles.progres).toBe(2 + 3 + 3 + 3)
  })

  it('on ne dépasse jamais le plafond d’une journée', () => {
    const d = vide()
    d.presences = [{ eleve_id: 'a', date: '2026-10-04', statut: 'present' }]
    d.comportements = [{ eleve_id: 'a', date: '2026-10-04', couleur: 'vert', qualites: ['perseverance', 'entraide', 'autonomie', 'curiosite'] }]
    d.fiches = ['x', 'y', 'z'].map(id => ({ id, eleve_id: 'a', type: 'exercices', statut: 'faite', faite_le: '2026-10-04', cree_le: '2026-10-01' }))
    const p = points(d)
    expect(p.total).toBe(PLAFOND_JOUR)
    expect(p.plafonne).toBe(2 + 2 + 6 + 6 - PLAFOND_JOUR)
  })

  it('lit les notes de l’école', () => {
    expect(noteSur1('12/20')).toBe(0.6)
    expect(noteSur1('7,5 / 10')).toBe(0.75)
    expect(noteSur1('TB')).toBeNull()
    expect(noteSur1('25/20')).toBeNull()
  })

  it('donne à chacun la mention du domaine où il se distingue, pas seulement au meilleur total', () => {
    const d = vide()
    d.presences = ['2026-09-06', '2026-09-13', '2026-09-20'].flatMap(date => [
      { eleve_id: 'a', date, statut: 'present' }, { eleve_id: 'b', date, statut: 'present' }])
    d.comportements = [{ eleve_id: 'b', date: '2026-09-06', couleur: 'vert', qualites: ['entraide'] }]
    d.notions = [{ eleve_id: 'a', matiere: 'maths', notion: 'Fractions', avant: 'difficile', apres: 'acquis', date: '2026-09-20' }]
    const p = calculerPoints(d, DEPUIS, [])
    const m = mentions([...p.values()])
    expect(m.get('a')).toBe('progres')
    expect(['comportement', 'attitude']).toContain(m.get('b'))
    expect(mentions([{ ...p.get('a')!, total: 0, familles: { assiduite: 0, comportement: 0, travail: 0, qualite: 0, progres: 0, quiz: 0, attitude: 0 } }]).get('a')).toBeNull()
  })

  it('une journée hors points (la séance d’essai) ne compte pas, ni dans les séries', () => {
    const d = vide()
    d.presences = ['2026-11-29', '2026-12-06', '2026-12-13'].map(date => ({ eleve_id: 'a', date, statut: 'present' }))
    d.comportements = [{ eleve_id: 'a', date: '2026-12-06', couleur: 'vert', qualites: ['entraide'] }]
    d.fiches = [{ id: 'f', eleve_id: 'a', type: 'exercices', statut: 'faite', faite_le: '2026-12-06T15:00:00Z', cree_le: '2026-12-01' }]
    const p = calculerPoints(d, DEPUIS).get('a')!
    expect(p.gains.some(g => g.date === '2026-12-06')).toBe(false)
    expect(p.total).toBe(4)  // deux présences, pas de série de trois
  })
  it('quiz : 2 points par partie, et le podium 3, 2, 1', () => {
    const d = vide()
    d.quiz = [
      { eleve_id: 'a', date: '2026-12-13T15:00:00Z', rang: 1, justes: 8 },
      { eleve_id: 'a', date: '2026-12-20T15:00:00Z', rang: 3, justes: 2 },
      { eleve_id: 'b', date: '2026-12-13T15:00:00Z', rang: 2, justes: 0 },
    ]
    expect(points(d).familles.quiz).toBe(2 + 3 + 2 + 1)
    expect(points(d, 'b').familles.quiz).toBe(2)   // pas de podium sans bonne réponse
  })
})
