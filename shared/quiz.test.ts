import { describe, expect, it } from 'vitest'
import { choisirQuestions, classer, pointsReponse } from './quiz'

describe('quiz en direct', () => {
  it('donne plus de points à une bonne réponse rapide', () => {
    expect(pointsReponse(true, 0)).toBe(1000)
    expect(pointsReponse(true, 20000)).toBe(500)
    expect(pointsReponse(false, 100)).toBe(0)
  })
  it('tire des questions pour chaque classe présente, à tour de rôle, sans doublon', () => {
    const banque = ['6e', '6e', '6e', '4e', '4e', '4e', '2de', '2de'].map((classe, i) =>
      ({ id: `q${i}`, classe, matiere: i % 2 ? 'maths' : 'francais', jouee: 0 }))
    const l = choisirQuestions(banque, ['4e', '6e', '6e'], 6)
    expect(new Set(l).size).toBe(6)
    const classe = (id: string) => banque.find(q => q.id === id)!.classe
    expect(l.slice(0, 2).map(classe)).toEqual(['6e', '4e'])
    expect(l.every(id => classe(id) !== '2de')).toBe(true)
  })
  it('prend la classe la plus proche quand la sienne manque, et les moins posées d’abord', () => {
    const banque = [{ id: 'a', classe: '5e', matiere: 'maths', jouee: 3 }, { id: 'b', classe: '5e', matiere: 'maths', jouee: 0 }, { id: 'c', classe: 'Tle', matiere: 'maths', jouee: 0 }]
    expect(choisirQuestions(banque, ['4e'], 1)).toEqual(['b'])
  })
  it('classe avec des ex aequo', () => {
    expect(classer([{ points: 5 }, { points: 9 }, { points: 5 }]).map(x => x.rang)).toEqual([1, 2, 2])
  })
})
