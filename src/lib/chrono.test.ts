import { describe, expect, it } from 'vitest'
import { suivreFin } from './chrono'

describe('chrono du quiz', () => {
  it('une réponse en retard ne fait pas remonter le temps', () => {
    const f = suivreFin()
    f.noter('question:0', 20_000, 0, 200)            // fin à 20 100
    expect(f.reste(1100)).toBe(19)
    f.noter('question:0', 18_500, 1400, 2600)        // trajet lent : fin estimée à 20 500, ignorée
    expect(f.reste(2100)).toBe(18)
    f.noter('question:0', 17_000, 3000, 3100)        // plus précis : fin à 20 050
    expect(f.reste(3050)).toBe(17)
  })
  it('une nouvelle question repart du serveur', () => {
    const f = suivreFin()
    f.noter('question:0', 1000, 0, 0)
    f.noter('question:1', 20_000, 5000, 5000)
    expect(f.reste(5000)).toBe(20)
  })
})
