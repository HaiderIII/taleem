import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { dejaFait } from './taleem.mjs'

describe('dejaFait (pas de redite entre les fiches)', () => {
  it('dit quand il n’y a rien à éviter', () => {
    expect(dejaFait({ fiches: [] })).toMatch(/rien à éviter/)
  })

  it('liste les formats, les contextes et les exercices déjà pris', () => {
    const texte = dejaFait({ fiches: [
      { cree_le: '2026-12-01T10:00:00Z', type: 'exercices', matiere: 'maths', titre: 'Fractions',
        sources: JSON.stringify([{ id: 'buffon-2de', pages: '10', exercices: 'ex. 3', format: 'QCM', contexte: 'recette' }]) },
      { cree_le: '2026-11-20T10:00:00Z', type: 'jeu', matiere: 'maths', titre: 'Labyrinthe', sources: null },
    ] })
    expect(texte).toContain('formats : QCM')
    expect(texte).toContain('contextes : recette')
    expect(texte).toContain('buffon-2de p. 10 (ex. 3)')
    expect(texte).toContain('Labyrinthe')
  })
})

import { dureeLisible, lireDuree } from '../shared/scolaire'

describe('durée demandée', () => {
  it('accepte de 5 à 120 minutes, en entier', () => {
    expect(lireDuree(45)).toBe(45)
    expect(lireDuree('30')).toBe(30)
    expect(lireDuree(2)).toBeNull()
    expect(lireDuree(500)).toBeNull()
    expect(lireDuree(12.5)).toBeNull()
    expect(lireDuree(null)).toBeNull()
  })
  it('s’affiche lisiblement', () => {
    expect(dureeLisible(45)).toBe('45 min')
    expect(dureeLisible(60)).toBe('1 h')
    expect(dureeLisible(90)).toBe('1 h 30')
  })
})
