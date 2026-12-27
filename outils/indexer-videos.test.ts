import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { CLASSES as CLASSES_OUTIL, MATIERES as MATIERES_OUTIL, lireVideos, secondes, verifier } from './indexer-videos.mjs'
import { CLASSES, MATIERES } from '../shared/scolaire'
import type { VideoIndexee } from '../shared/video'

describe('la bibliothèque de vidéos', () => {
  it('connaît les classes et les matières du site', () => {
    expect(CLASSES_OUTIL).toEqual([...CLASSES]); for (const m of MATIERES_OUTIL) expect(m in MATIERES).toBe(true)
  })
  it('lit les minutages', () => expect(['2:10', '1:02:05', 'deux'].map(secondes)).toEqual([130, 3725, null]))
  it('refuse un épisode impossible', () => {
    const e = { titre: 't', question: 'q ?', idee: 'i', voir: 'v', domaine: 'd', matiere: 'maths', classe: '6e', attention: '', de: '1:00', a: '4:00' }
    expect(verifier({ episodes: [e] }, 600)).toEqual([])
    expect(verifier({ episodes: [{ ...e, a: '14:00' }] }, 600)).not.toEqual([])
    expect(verifier({ episodes: [{ ...e, classe: 'sixième' }] }, 600)).not.toEqual([])
    expect(verifier({ episodes: [] }, 600)).toEqual(['aucun épisode'])
  })
  it('toutes les vidéos rangées sont utilisables', () => {
    const v = lireVideos() as VideoIndexee[]
    expect(new Set(v.map(x => x.id)).size).toBe(v.length)
    for (const x of v) x.episodes.forEach((e, i) => { expect(e.n).toBe(i + 1); expect(e.a).toBeGreaterThan(e.de); expect(e.a).toBeLessThanOrEqual(x.duree_s + 5); expect(CLASSES).toContain(e.classe) })
  })
})
