import { describe, expect, it } from 'vitest'
import { pdfBonSens } from './pdfBonSens'

describe('PDF du bon sens', () => {
  it('se fabrique, accents et caractères spéciaux compris', async () => {
    const k = (i: number) => ({ id: `m${i}`, mot: i % 2 ? 'la señora' : 'l’œuvre', matiere: 'espagnol' as const, classe: '4e', choix: ['« vrai » – définition très longue qui doit passer à la ligne sans déborder de la carte', 'Straße', 'faux'] as [string, string, string], bonne: 0, exemple: 'Ex. ¿Dónde está?' })
    const b = await pdfBonSens([{ eleve: { prenom: 'Lina', initiale: 'B', classe: '4e' }, cartes: Array.from({ length: 12 }, (_, i) => k(i)) }], '2026-12-21')
    expect(b.size).toBeGreaterThan(2000)
    expect(new TextDecoder().decode(new Uint8Array(await b.arrayBuffer()).slice(0, 5))).toBe('%PDF-')
  })
})
