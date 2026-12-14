import { describe, expect, it } from 'vitest'
import { ecrireCreneaux, lireCreneaux, parCreneauEtClasse, parCycleEtClasse } from './scolaire'

describe('parCycleEtClasse (groupes à plier de la liste des élèves)', () => {
  it('range par cycle puis par classe, dans l’ordre de l’école', () => {
    const g = parCycleEtClasse([
      { prenom: 'Sarah', classe: 'Tle' }, { prenom: 'Anas', classe: '6e' }, { prenom: 'Saja', classe: '3e' },
      { prenom: 'Adam', classe: '2de' }, { prenom: 'Ilies', classe: '4e' }, { prenom: 'Ahmed', classe: '4e' },
    ])
    expect(g.map(c => c.nom)).toEqual(['Collège', 'Lycée'])
    expect(g[0].classes.map(c => c.classe)).toEqual(['6e', '4e', '3e'])
    expect(g[0].classes[1].eleves.map(e => e.prenom)).toEqual(['Ahmed', 'Ilies'])
    expect(g[0].total).toBe(4)
    expect(g[1].classes.map(c => c.classe)).toEqual(['2de', 'Tle'])
  })
})

describe('parCreneauEtClasse (les listes de la séance)', () => {
  it('range par créneau dans l’ordre de la journée, sans créneau à la fin', () => {
    const g = parCreneauEtClasse([
      { prenom: 'Sarah', classe: 'Tle', creneau: 'g3' }, { prenom: 'Anas', classe: '6e', creneau: 'g2' },
      { prenom: 'Imad', classe: '2de', creneau: 'g1' }, { prenom: 'Zoé', classe: '4e', creneau: null }, { prenom: 'Adam', classe: '6e', creneau: 'g2' },
    ])
    expect(g.map(c => c.id)).toEqual(['g1', 'g2', 'g3', 'aucun'])
    expect(g[1].nom).toBe('Créneau 13 h – 15 h')
    expect(g[1].classes[0].eleves.map(e => e.prenom)).toEqual(['Adam', 'Anas'])
  })
})

describe('plusieurs créneaux', () => {
  it('lit et écrit la liste, dans l’ordre de la journée', () => {
    expect(lireCreneaux('g3,g1')).toEqual(['g1', 'g3'])
    expect(ecrireCreneaux(['g3', 'x', 'g1'])).toBe('g1,g3')
    expect(ecrireCreneaux([])).toBeNull()
  })
  it('un élève de deux créneaux est dans les deux groupes', () => {
    const g = parCreneauEtClasse([{ prenom: 'Imad', classe: '2de', creneau: 'g1,g2' }])
    expect(g.map(c => c.id)).toEqual(['g1', 'g2'])
  })
})
