import { describe, expect, it } from 'vitest'
import { parCycleEtClasse } from './scolaire'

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
