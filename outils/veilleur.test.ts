import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { etapeDe } from './veilleur.mjs'
import { ETAPES } from '../shared/scolaire'

describe('etapeDe (barre de progression)', () => {
  it('reconnaît chaque étape d’après l’outil utilisé par Claude', () => {
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs contexte abc > x.json' })).toBe('dossier')
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs lecon abc travail/d' })).toBe('dossier')
    expect(etapeDe('Read', { file_path: 'travail/d/lecon_1.jpg' })).toBe('lecon')
    expect(etapeDe('Read', { file_path: 'travail/d/reponses_ab_cd.jpg' })).toBe('copie')
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs analyse c1 a.txt --fiche f' })).toBe('copie')
    expect(etapeDe('Write', { file_path: 'travail/d/enonce.tex' })).toBe('ecriture')
    expect(etapeDe('Bash', { command: 'cd travail/d && tectonic -X compile enonce.tex' })).toBe('pdf')
    expect(etapeDe('Read', { file_path: 'travail/d/enonce.pdf' })).toBe('relecture')
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs publier --eleve x' })).toBe('depot')
  })

  it('ignore le reste', () => {
    expect(etapeDe('Glob', { pattern: '*' })).toBeNull()
    expect(etapeDe('Read', { file_path: 'latex/taleem.cls' })).toBeNull()
    expect(etapeDe('Bash', { command: 'ls travail' })).toBeNull()
  })

  it('ne renvoie que des étapes connues du site', () => {
    for (const e of ['dossier', 'lecon', 'sources', 'copie', 'ecriture', 'pdf', 'relecture', 'depot']) expect(e in ETAPES).toBe(true)
  })
})

// @ts-expect-error module JavaScript sans types
import { finDeQuota } from './veilleur.mjs'

describe('finDeQuota', () => {
  const midi = new Date(2026, 11, 7, 14, 1)
  it('lit l’heure de reprise (avec 2 minutes de marge)', () => {
    const t = new Date(finDeQuota('You\'ve hit your 5-hour limit · resets 5:10pm (Europe/Paris)', midi))
    expect([t.getDate(), t.getHours(), t.getMinutes()]).toEqual([7, 17, 12])
  })
  it('passe au lendemain si l’heure est déjà passée', () => {
    const t = new Date(finDeQuota('hit your limit · resets 9am', midi))
    expect([t.getDate(), t.getHours()]).toEqual([8, 9])
  })
  it('ignore une sortie sans quota', () => {
    expect(finDeQuota('Erreur de compilation', midi)).toBeNull()
  })
})

describe('etapeDe : la bibliothèque', () => {
  it('reconnaît la recherche d’exercices', () => {
    expect(etapeDe('Bash', { command: 'node outils/ressources.mjs chercher "fractions" --classe 5e' })).toBe('sources')
    expect(etapeDe('Read', { file_path: '/Users/x/taleem/ressources/pdf/maths/buffon-1re.pdf' })).toBe('sources')
    expect(etapeDe('Read', { file_path: 'travail/d/biblio/buffon-1re_p12.png' })).toBe('sources')
    expect(etapeDe('Read', { file_path: 'travail/d/bibliotheque.txt' })).toBe('sources')
    expect(etapeDe('Read', { file_path: 'travail/d/enonce.pdf' })).toBe('relecture')
  })
})
