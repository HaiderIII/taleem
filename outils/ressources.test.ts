import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { lireCatalogue, normaliser } from './ressources.mjs'
import { CLASSES, FILIERES, MATIERES } from '../shared/scolaire'

describe('bibliothèque', () => {
  const { ressources } = lireCatalogue() as { ressources: Record<string, unknown>[] }
  it('chaque ressource est bien décrite', () => {
    const ids = new Set<string>()
    for (const r of ressources) {
      expect(String(r.id)).toMatch(/^[a-z0-9-]+$/)
      expect(ids.has(String(r.id))).toBe(false)
      ids.add(String(r.id))
      expect(r.matiere as string in MATIERES).toBe(true)
      for (const c of r.classes as string[]) expect(CLASSES).toContain(c)
      for (const f of (r.filieres as string[] | undefined) ?? []) expect(f in FILIERES).toBe(true)
      expect(['soutien', 'classe', 'approfondi']).toContain(r.public)
      expect(String(r.url)).toMatch(/^https:\/\//)
      if (!['inclus', 'non'].includes(String(r.corrige))) expect(ids.has(String(r.corrige)) || ressources.some(x => x.id === r.corrige)).toBe(true)
    }
  })
  it('normalise accents et pluriels de la même façon', () => {
    expect(normaliser('Équations')).toBe('equations')
    expect(normaliser('cœur')).toBe('coeur')
  })
})
