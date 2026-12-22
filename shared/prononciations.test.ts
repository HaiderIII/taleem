import { describe, expect, it } from 'vitest'
import { PRONONCIATIONS } from './prononciations'

describe('les prononciations', () => {
  it('chacune a une syllabe forte, une seule, en majuscules', () => {
    for (const [langue, mots] of Object.entries(PRONONCIATIONS)) for (const [mot, dit] of Object.entries(mots)) {
      const fortes = dit.split(/[ -]/).filter(s => s === s.toUpperCase() && s !== s.toLowerCase())
      // « darse cuenta de » : une expression peut avoir deux mots accentués.
      expect(fortes.length, `${langue} : ${mot} → ${dit}`).toBeGreaterThanOrEqual(1)
      expect(fortes.length, `${langue} : ${mot} → ${dit}`).toBeLessThanOrEqual(mot.includes(' ') ? 2 : 1)
    }
  })
})
