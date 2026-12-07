import { describe, expect, it } from 'vitest'
import { creerJeton, lireCookie, lireJeton, nettoyerPrenom, DUREE_S } from './session'
import { aujourdhui, cycle } from './scolaire'

describe('session', () => {
  it('relit le prénom signé', async () => {
    const j = await creerJeton('Aïcha', 's')
    expect(await lireJeton(j, 's')).toBe('Aïcha')
  })
  it('refuse une autre clé, une signature changée ou un jeton expiré', async () => {
    const j = await creerJeton('Sami', 's', 0)
    expect(await lireJeton(j, 'autre', 0)).toBeNull()
    expect(await lireJeton(j.slice(0, -2) + 'xx', 's', 0)).toBeNull()
    expect(await lireJeton(j, 's', (DUREE_S + 10) * 1000)).toBeNull()
  })
  it('nettoie les prénoms', () => {
    expect(nettoyerPrenom('  jean  pierre ')).toBe('jean pierre')
    expect(nettoyerPrenom('<script>')).toBeNull()
    expect(nettoyerPrenom('')).toBeNull()
  })
  it('lit le cookie', () => {
    expect(lireCookie('a=1; taleem_session=x.y.z')).toBe('x.y.z')
  })
})

describe('scolaire', () => {
  it('date à Paris', () => {
    expect(aujourdhui(new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-08')
  })
  it('cycles', () => {
    expect(cycle('CM2')).toBe('primaire')
    expect(cycle('3e')).toBe('college')
    expect(cycle('Tle')).toBe('lycee')
  })
})
