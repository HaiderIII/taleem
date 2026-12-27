import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { dejaFait, faitCetteAnnee, rentree, sourcesDe } from './taleem.mjs'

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

describe('faitCetteAnnee (ce que le mini-jeu de fin de séance révise)', () => {
  const dec = new Date('2026-12-12T10:00:00')

  it('part du 1er septembre de l’année scolaire', () => {
    expect(rentree(dec)).toBe('2026-09-01')
    expect(rentree(new Date('2027-03-01T10:00:00'))).toBe('2026-09-01')
    expect(rentree(new Date('2027-08-20T10:00:00'))).toBe('2027-09-01')
  })

  it('sans rien, renvoie au programme de sa classe', () => {
    const t = faitCetteAnnee({}, dec)
    expect(t).toContain('Rien encore.')
    expect(t).toMatch(/0 chapitre seulement : complète avec le programme/)
  })

  it('regroupe par chapitre ce qu’il a fait depuis la rentrée, sans la réserve ni l’an dernier', () => {
    const t = faitCetteAnnee({
      travaux: [
        { matiere: 'maths', titre: 'Fractions', date: '2026-10-05', origine: 'cours' },
        { matiere: 'maths', titre: 'Théorème de Thalès', date: '2026-05-10', origine: 'controle' },
      ],
      lecons: [{ matiere: 'francais', titre: 'Passé composé', date: '2026-11-15' }],
      fiches: [
        { type: 'exercices', matiere: 'maths', notion: 'fractions', titre: 'Fractions', statut: 'faite', cree_le: '2026-10-12T10:00:00Z' },
        { type: 'jeu', matiere: 'histoire', notion: 'Révolution', titre: 'Jeu', statut: 'reserve', cree_le: '2026-12-01T10:00:00Z' },
        { type: 'melange', matiere: 'plusieurs', notion: '', titre: 'Mélange', statut: 'faite', cree_le: '2026-12-01T10:00:00Z' },
      ],
      notions: [{ matiere: 'maths', notion: 'Fractions', etat: 'difficile', maj_le: '2026-10-20T10:00:00Z' }],
    }, dec)
    expect(t).toContain('- Fractions : en classe 2026-10-05, fiche exercices 2026-10-12 · difficile')
    expect(t).toContain('- Passé composé : leçon 2026-11-15')
    expect(t).not.toContain('Thalès')
    expect(t).not.toContain('Révolution')
    expect(t).toMatch(/2 chapitres seulement/)
  })

  it('dit quelles matières manquent pour un jeu de plusieurs matières', () => {
    const t = faitCetteAnnee({ eleve: { matieres: ['maths', 'francais', 'histoire', 'methode'] },
      travaux: [{ matiere: 'maths', titre: 'Fractions', date: '2026-10-05', origine: 'cours' }] }, dec)
    expect(t).toMatch(/Matières travaillées cette année : maths\. Le mini-jeu en mélange au moins 3/)
    expect(t).toContain('(ses matières : francais, histoire)')
  })

  it('dit quand il y a assez pour réviser l’année', () => {
    const travaux = ['Fractions', 'Puissances', 'Pythagore', 'Proportionnalité'].map(titre => ({ matiere: 'maths', titre, date: '2026-11-01', origine: 'cours' }))
    expect(faitCetteAnnee({ travaux }, dec)).toMatch(/4 chapitres : assez pour un mini-jeu/)
  })
})

describe('sourcesDe : les langues', () => {
  it('accepte les exercices de langue écrits par Claude, et refuse toujours une source inconnue', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path')
    const f = join(mkdtempSync(join(tmpdir(), 'sources-')), 'sources.json')
    writeFileSync(f, JSON.stringify([{ id: 'programme-langues', pages: '3', exercices: 'ex. 1', format: 'QCM', contexte: 'en ville' }]))
    const [s] = sourcesDe(f)
    expect(s).toMatchObject({ id: 'programme-langues', pages: '', exercices: 'ex. 1', format: 'QCM' })
    expect(s.titre).toContain('écrits par Claude'); expect(s.url).toContain('eduscol.education.gouv.fr')
    writeFileSync(f, JSON.stringify([{ id: 'inventee' }]))
    expect(() => sourcesDe(f)).toThrow('bibliothèque')
  })
})
