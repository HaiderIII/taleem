import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { choisirPiste, minutage, preparerVideo, titrePropre, transcrire } from './video.mjs'

const piste = (url: string) => [{ ext: 'vtt', url: 'non' }, { ext: 'json3', url }]
const sousTitres = { events: [{ tStartMs: 0, segs: [{ utf8: '[musique] ' }, { utf8: 'Bonjour' }] }, { tStartMs: 8000, segs: [{ utf8: 'à tous' }] }, { tStartMs: 9000, segs: [{ utf8: '\n' }] }, { tStartMs: 130000, segs: [{ utf8: 'La suite '.repeat(50) }] }] }

describe('la vidéo d’une fiche Découverte', () => {
  it('minutages', () => expect([0, 130, 3725].map(minutage)).toEqual(['0:00', '2:10', '1:02:05']))
  it('titre brouillé : les signes empilés partent, les vrais accents restent', () => {
    expect(titrePropre('Visite b\u0335\u0328a\u0336n\u0334ale du musée de l\'oubli.')).toBe('Visite banale du musée de l\'oubli.')
  })
  it('préfère le français écrit, puis automatique, jamais une traduction', () => {
    expect(choisirPiste({ language: 'fr', subtitles: { live_chat: piste('x'), en: piste('en'), 'fr-FR': piste('fr') }, automatic_captions: { 'fr-orig': piste('auto') } })).toEqual({ url: 'fr', langue: 'fr-FR', auto: false })
    expect(choisirPiste({ language: 'fr', subtitles: { en: piste('en') }, automatic_captions: { 'fr-orig': piste('auto') } })).toEqual({ url: 'auto', langue: 'fr', auto: true })
    expect(choisirPiste({ language: 'en', automatic_captions: { fr: piste('traduit'), 'en-orig': piste('en') } })).toEqual({ url: 'en', langue: 'en', auto: true })
    expect(choisirPiste({ language: 'fr', subtitles: {}, automatic_captions: {} })).toBeNull()
  })
  it('regroupe les sous-titres avec leur minutage', () => {
    const l = transcrire(sousTitres).split('\n')
    expect(l[0]).toBe('[0:00] Bonjour à tous'); expect(l[1]).toMatch(/^\[2:10\] La suite/); expect(l).toHaveLength(2)
  })
  it('écrit video.txt, et dit clairement ce qui ne va pas', async () => {
    const d = mkdtempSync(join(tmpdir(), 'video-')), url = 'https://www.youtube.com/watch?v=eMn43As24Bo'
    const info = { title: 'Le Jeu de la Vie', channel: 'EGO', duration: 2041, language: 'fr', subtitles: { fr: piste('fr') } }
    const charger = async () => new Response(JSON.stringify(sousTitres))
    await preparerVideo(url, d, { lire: async () => info, charger })
    expect(readFileSync(join(d, 'video.txt'), 'utf8')).toContain('« Le Jeu de la Vie », chaîne EGO, 34:01')
    await expect(preparerVideo(url, d, { lire: async () => ({ ...info, subtitles: {} }), charger })).rejects.toThrow('pas de sous-titres')
    await expect(preparerVideo(url, d, { lire: async () => ({ ...info, age_limit: 18 }), charger })).rejects.toThrow('adultes')
    await expect(preparerVideo(url, d, { lire: async () => { throw new Error('Private video') }, charger })).rejects.toThrow('pas pu être lue')
    await expect(preparerVideo(url, d, { lire: async () => info, charger: async () => new Response('', { status: 429 }) })).rejects.toMatchObject({ freine: true })
  })
})
