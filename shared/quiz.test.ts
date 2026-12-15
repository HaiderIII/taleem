import { describe, expect, it } from 'vitest'
import { choisirQuestions, classer, niveauMoyen, pointsReponse } from './quiz'

describe('quiz en direct', () => {
  it('donne de 100 à 50 points à une bonne réponse selon sa vitesse', () => {
    expect(pointsReponse(true, 0)).toBe(100)
    expect(pointsReponse(true, 10000)).toBe(75)
    expect(pointsReponse(true, 20000)).toBe(50)
    expect(pointsReponse(false, 100)).toBe(0)
  })
  it('vise le niveau moyen des joueurs', () => {
    expect(niveauMoyen(['6e', '4e', '2de'])).toBe(7)  // 4e
  })
  it('met 5 questions de l’islam, une sur trois, et surtout du cours dans les autres', () => {
    const banque = [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, classe: '4e', matiere: 'plusieurs', theme: 'islam', jouee: 0 })),
      ...Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, classe: '4e', matiere: i % 2 ? 'maths' : 'francais', theme: 'cours', jouee: 0 })),
      ...Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, classe: '5e', matiere: 'plusieurs', theme: i % 2 ? 'sport' : 'culture', jouee: 0 })),
    ]
    const l = choisirQuestions(banque, ['4e', '4e', '5e'])
    expect(l).toHaveLength(15)
    expect(new Set(l).size).toBe(15)
    expect(l.filter(id => id.startsWith('i'))).toHaveLength(5)
    expect(l[2].startsWith('i')).toBe(true)
    expect(l.filter(id => id.startsWith('s')).length).toBeGreaterThanOrEqual(3)
  })
  it('préfère le niveau juste en dessous à celui au-dessus', () => {
    const banque = [{ id: 'haut', classe: '3e', matiere: 'maths', jouee: 0 }, { id: 'bas', classe: '5e', matiere: 'maths', jouee: 0 }]
    expect(choisirQuestions(banque, ['4e'], 0, 1)).toEqual(['bas'])
  })
  it('classe avec des ex aequo', () => {
    expect(classer([{ points: 5 }, { points: 9 }, { points: 5 }]).map(x => x.rang)).toEqual([1, 2, 2])
  })
})
