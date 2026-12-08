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

  it('liste ses fiches de cours par chapitre, même anciennes, sauf les archivées', () => {
    const vieille = (i: number) => ({ cree_le: `2026-0${1 + (i % 9)}-01T10:00:00Z`, type: 'exercices', matiere: 'maths', titre: `Ex ${i}`, sources: null })
    const texte = dejaFait({ fiches: [
      ...Array.from({ length: 12 }, (_, i) => vieille(i)),
      { id: 'c1', cree_le: '2026-10-01T10:00:00Z', type: 'cours', matiere: 'maths', notion: 'Les fractions', titre: 'Les fractions égales', statut: 'faite' },
      { id: 'c2', cree_le: '2026-09-01T10:00:00Z', type: 'cours', matiere: 'francais', notion: '', titre: 'Le passé composé', statut: 'archivee' },
    ] })
    expect(texte).toContain('Ses fiches de cours')
    expect(texte).toContain('maths · Les fractions (fiche c1)')
    expect(texte).not.toContain('passé composé')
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

import { derniereSeance, prochaineSeance, seanceVoisine, estJourDeSeance } from '../shared/scolaire'

describe('séances du dimanche', () => {
  it('le lundi 7 décembre 2026 : dernière le 6, prochaine le 13', () => {
    expect(derniereSeance('2026-12-07')).toBe('2026-12-06')
    expect(prochaineSeance('2026-12-07')).toBe('2026-12-13')
  })
  it('un dimanche, c’est la séance du jour', () => {
    expect(estJourDeSeance('2026-12-13')).toBe(true)
    expect(derniereSeance('2026-12-13')).toBe('2026-12-13')
    expect(prochaineSeance('2026-12-13')).toBe('2026-12-13')
  })
  it('les flèches vont d’un dimanche à l’autre', () => {
    expect(seanceVoisine('2026-12-06', -1)).toBe('2026-11-29')
    expect(seanceVoisine('2026-12-06', 1)).toBe('2026-12-13')
    expect(seanceVoisine('2026-12-09', -1)).toBe('2026-12-06')
  })
})
