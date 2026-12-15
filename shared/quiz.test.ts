import { describe, expect, it } from 'vitest'
import { choisirQuestions, classer, niveauMoyen, pointsReponse, repartition } from './quiz'

describe('quiz en direct', () => {
  it('donne 500 points à une bonne réponse, plus jusqu’à 500 selon sa vitesse', () => {
    expect(pointsReponse(true, 0)).toBe(1000)
    expect(pointsReponse(true, 10000)).toBe(750)
    expect(pointsReponse(true, 20000)).toBe(500)
    expect(pointsReponse(false, 100)).toBe(0)
  })
  it('vise le niveau moyen des joueurs', () => {
    expect(niveauMoyen(['6e', '4e', '2de'])).toBe(7)  // 4e
  })
  it('fait 5 de cours, 5 de l’islam, 5 de culture ou sport, bien mélangées', () => {
    const banque = [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, classe: '4e', matiere: 'plusieurs', theme: 'islam', jouee: 0 })),
      ...Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, classe: '4e', matiere: ['maths', 'francais', 'histoire'][i % 3], theme: 'cours', jouee: 0 })),
      ...Array.from({ length: 8 }, (_, i) => ({ id: `g${i}`, classe: '5e', matiere: 'plusieurs', theme: i % 2 ? 'sport' : 'culture', jouee: 0 })),
    ]
    for (let essai = 0; essai < 20; essai++) {
      const l = choisirQuestions(banque, ['4e', '4e', '5e'])
      expect(l).toHaveLength(15)
      expect(new Set(l).size).toBe(15)
      for (const g of ['i', 'c', 'g']) expect(l.filter(id => id[0] === g)).toHaveLength(5)
      // Jamais deux du même groupe d'affilée.
      for (let k = 1; k < l.length; k++) expect(l[k][0]).not.toBe(l[k - 1][0])
    }
  })
  it('complète avec les autres groupes quand il manque des questions, sauf l’islam', () => {
    const banque = [
      ...Array.from({ length: 3 }, (_, i) => ({ id: `i${i}`, classe: '4e', matiere: 'plusieurs', theme: 'islam', jouee: 0 })),
      ...Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, classe: '4e', matiere: 'maths', theme: 'cours', jouee: 0 })),
    ]
    const l = choisirQuestions(banque, ['4e'])
    expect(l.filter(id => id[0] === 'i')).toHaveLength(3)
    expect(l.filter(id => id[0] === 'c')).toHaveLength(10)
  })
  it('préfère le niveau juste en dessous à celui au-dessus', () => {
    const banque = [{ id: 'haut', classe: '3e', matiere: 'maths', jouee: 0 }, { id: 'bas', classe: '5e', matiere: 'maths', jouee: 0 }]
    expect(choisirQuestions(banque, ['4e'], { cours: 1, islam: 0, culture: 0 })).toEqual(['bas'])
  })
  it('classe avec des ex aequo', () => {
    expect(classer([{ points: 5 }, { points: 9 }, { points: 5 }]).map(x => x.rang)).toEqual([1, 2, 2])
  })
  it('plafonne l’islam à 4 et partage le reste entre cours et culture', () => {
    expect(repartition(15)).toEqual({ cours: 6, culture: 5, islam: 4 })
    expect(repartition(20)).toEqual({ cours: 8, culture: 8, islam: 4 })
    expect(repartition(30)).toEqual({ cours: 13, culture: 13, islam: 4 })
  })
})

import { avatarHasard, ecrireAvatar, lireAvatar } from './avatars'
describe('avatars du quiz', () => {
  it('lit et refuse', () => {
    expect(lireAvatar('lion+couronne')).toEqual({ animal: 'lion', tete: 'couronne', yeux: null, cou: null })
    expect(lireAvatar('cochon')).toBeNull()
    expect(lireAvatar('lion+toString')).toEqual({ animal: 'lion', tete: null, yeux: null, cou: null })
  })
  it('une chose par place, dans l’ordre tête, yeux, cou', () => {
    const a = lireAvatar('chat+noeud+lunettes+couronne+bonnet+inconnu')!
    expect(a).toEqual({ animal: 'chat', tete: 'couronne', yeux: 'lunettes', cou: 'noeud' })
    expect(ecrireAvatar(a)).toBe('chat+couronne+lunettes+noeud')
    for (let i = 0; i < 50; i++) { const v = avatarHasard(); expect(ecrireAvatar(lireAvatar(v)!)).toBe(v) }
  })
  it('évite les animaux déjà pris', () => {
    const pris = ['lion', 'chat+couronne']
    for (let i = 0; i < 50; i++) expect(['lion', 'chat']).not.toContain(avatarHasard(pris).split('+')[0])
  })
})

describe('notions à revoir', () => {
  it('fait revenir une notion ratée, sous une autre question', () => {
    const banque = [
      { id: 'a', classe: '4e', matiere: 'maths', notion: 'Puissances', theme: 'cours', jouee: 0 },
      { id: 'b', classe: '4e', matiere: 'maths', notion: 'Fractions', theme: 'cours', jouee: 5 },
    ]
    for (let i = 0; i < 10; i++) expect(choisirQuestions(banque, ['4e'], { cours: 1, islam: 0, culture: 0 }, Math.random, ['fractions'])).toEqual(['b'])
  })
})
