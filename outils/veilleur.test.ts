import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { etapeDe } from './veilleur.mjs'
import { ETAPES } from '../shared/scolaire'

describe('etapeDe (barre de progression)', () => {
  it('reconnaît chaque étape d’après l’outil utilisé par Claude', () => {
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs contexte abc > x.json' })).toBe('dossier')
    expect(etapeDe('Bash', { command: 'node outils/taleem.mjs lecon abc travail/d' })).toBe('dossier')
    expect(etapeDe('Read', { file_path: 'travail/d/lecon_1.jpg' })).toBe('lecon')
    expect(etapeDe('Read', { file_path: 'travail/d/video.txt' })).toBe('video')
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
    for (const e of ['dossier', 'video', 'lecon', 'sources', 'copie', 'ecriture', 'pdf', 'relecture', 'depot']) expect(e in ETAPES).toBe(true)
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

// @ts-expect-error module JavaScript sans types
import { aLancer } from './veilleur.mjs'
import { attenteMinutes } from '../shared/scolaire'

describe('plusieurs fiches en même temps', () => {
  const d = (id: string, eleve: string) => ({ id, eleve_id: eleve })
  it('prend les demandes dans l’ordre, jusqu’au nombre de places', () => {
    expect(aLancer([d('1', 'a'), d('2', 'b'), d('3', 'c'), d('4', 'd')], [], 3).map((x: { id: string }) => x.id)).toEqual(['1', '2', '3'])
  })
  it('jamais deux fiches du même élève à la fois', () => {
    expect(aLancer([d('1', 'a'), d('2', 'a'), d('3', 'b')], [], 3).map((x: { id: string }) => x.id)).toEqual(['1', '3'])
    expect(aLancer([d('2', 'a'), d('3', 'b')], ['demande:1', 'eleve:a'], 2).map((x: { id: string }) => x.id)).toEqual(['3'])
  })
  it('ne relance pas une demande déjà partie', () => {
    expect(aLancer([d('1', 'a')], ['demande:1', 'eleve:a'], 3)).toEqual([])
  })
  it('estime l’attente par vagues de 3', () => {
    expect(attenteMinutes(0, 120)).toBe(2)
    expect(attenteMinutes(2, 120)).toBe(2)
    expect(attenteMinutes(3, 120)).toBe(4)
    expect(attenteMinutes(7, 120)).toBe(6)
  })
})

// @ts-expect-error module JavaScript sans types
import { changerPrenom, cleChapitre, jumelle } from './veilleur.mjs'

describe('reprendre une fiche de cours d’un autre élève', () => {
  const d = { id: 'd1', eleve_id: 'e1', prenom: 'Yanis', type: 'cours', matiere: 'maths', notion: 'Les fractions', classe: '5e', filiere: null, niveau: 'classe', fiches_aerees: 0, lecon_id: null }
  const f = { id: 'f1', eleve_id: 'e2', matiere: 'maths', notion: 'fractions', titre: 'Les fractions', classe: '5e', filiere: null, niveau: 'avance', fiches_aerees: 0 }

  it('compare les chapitres sans article, accent ni majuscule', () => {
    expect(cleChapitre('Les Fractions')).toBe(cleChapitre('fractions'))
    expect(cleChapitre('L’Équation')).toBe('equation')
    expect(cleChapitre('Lecture')).toBe('lecture')
  })

  it('reprend la fiche d’un élève de même classe, même chapitre, même besoin', () => {
    expect(jumelle(d, [f])?.id).toBe('f1')
  })

  it('refait la fiche quand quelque chose diffère', () => {
    expect(jumelle(d, [{ ...f, classe: '4e' }])).toBeNull()
    expect(jumelle(d, [{ ...f, filiere: 'STMG' }])).toBeNull()
    expect(jumelle(d, [{ ...f, niveau: 'difficulte' }])).toBeNull()
    expect(jumelle(d, [{ ...f, fiches_aerees: 1 }])).toBeNull()
    expect(jumelle(d, [{ ...f, notion: 'Nombres relatifs' }])).toBeNull()
    expect(jumelle(d, [{ ...f, eleve_id: 'e1' }])).toBeNull()
    expect(jumelle({ ...d, lecon_id: 'l1' }, [f])).toBeNull() // sa propre leçon : les mots de son professeur
    expect(jumelle({ ...d, notion: '' }, [f])).toBeNull()
  })

  it('met son prénom dans l’en-tête', () => {
    expect(changerPrenom('\\fiche{Lina}{5e}{Fractions}{Maths}', 'Yanis')).toBe('\\fiche{Yanis}{5e}{Fractions}{Maths}')
  })
})

import { estLaSeance } from './veilleur.mjs'

describe('estLaSeance', () => {
  const seance = ['0', '13:30', '17:30']
  it('vrai le dimanche pendant la séance', () => {
    expect(estLaSeance(new Date(2026, 11, 13, 14, 0), seance)).toBe(true)
    expect(estLaSeance(new Date(2026, 11, 13, 13, 30), seance)).toBe(true)
  })
  it('faux avant, après, et les autres jours', () => {
    expect(estLaSeance(new Date(2026, 11, 13, 13, 29), seance)).toBe(false)
    expect(estLaSeance(new Date(2026, 11, 13, 17, 30), seance)).toBe(false)
    expect(estLaSeance(new Date(2026, 11, 14, 14, 0), seance)).toBe(false)
  })
})

// @ts-expect-error module JavaScript sans types
import { mesuresDe } from './veilleur.mjs'

describe('mesuresDe (statistiques)', () => {
  it('lit tours, jetons et coût dans l’événement final de claude -p', () => {
    expect(mesuresDe({
      type: 'result', num_turns: 14, total_cost_usd: 0.42,
      usage: { input_tokens: 30, cache_creation_input_tokens: 8000, cache_read_input_tokens: 120000, output_tokens: 6500 },
    })).toEqual({ tours: 14, jetons_entree: 8030, jetons_sortie: 6500, jetons_cache: 120000, cout_usd: 0.42 })
  })
  it('laisse vide ce qui manque', () => {
    expect(mesuresDe({})).toEqual({ tours: null, jetons_entree: null, jetons_sortie: null, jetons_cache: null, cout_usd: null })
  })
})

// @ts-expect-error module JavaScript sans types
import { aCompleter } from './veilleur.mjs'

describe('aCompleter (mini-jeux d’avance)', () => {
  it('ne compte que les mini-jeux, et sert d’abord celui qui en a le moins', () => {
    const reserve = [
      { eleve_id: 'a', n: 2, types: ['exercices', 'melange'] },
      { eleve_id: 'b', n: 1, types: ['jeu'] },
      { eleve_id: 'c', n: 2, types: ['jeu', 'jeu'] },
    ]
    expect(aCompleter(reserve, 2)?.eleve_id).toBe('a')
    expect(aCompleter([reserve[2]], 2)).toBeNull()
  })
})

// @ts-expect-error module JavaScript sans types
import { economieJusqua } from './veilleur.mjs'
describe('economieJusqua (quota de la semaine)', () => {
  const fin = 1797271200, maintenant = 1797000000000
  const info = (u: number, plus = {}) => ({ unifiedWindows: { seven_day: { utilization: u, resetsAt: fin, status: 'allowed' } }, ...plus })
  it('met le fond en pause jusqu’à la remise à zéro au-delà du seuil', () => {
    expect(economieJusqua(info(0.9), 0.85, maintenant)).toBe(fin * 1000)
    expect(economieJusqua(info(0.5), 0.85, maintenant)).toBe(0)
  })
  it('aussi dès l’utilisation supplémentaire, et plus après la remise à zéro', () => {
    expect(economieJusqua(info(0.5, { isUsingOverage: true }), 0.85, maintenant)).toBe(fin * 1000)
    expect(economieJusqua(info(1), 0.85, fin * 1000 + 1)).toBe(0)
    expect(economieJusqua(undefined)).toBe(0)
  })
})

// @ts-expect-error module JavaScript sans types
import { formeImposee, formesDeJeux } from './veilleur.mjs'
describe('formeImposee (mini-jeux variés)', () => {
  it('lit une vingtaine de formes dans latex/jeux.md', () => {
    const f = formesDeJeux()
    expect(f.length).toBeGreaterThanOrEqual(20)
    expect(f).toContain('Mots croisés')
    expect(f).toContain('Sudoku des calculs')
  })
  it('écarte les formes des derniers mini-jeux de l’élève', () => {
    const ctx = { fiches: [{ type: 'jeu', sources: JSON.stringify([{ format: 'jeu: Code secret' }]) }] }
    for (let i = 0; i < 30; i++) expect(formeImposee(ctx, ['Code secret', 'Mots croisés'])).toBe('Mots croisés')
  })
})
