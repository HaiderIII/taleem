import { describe, expect, it } from 'vitest'
import { taille } from './EclipseSwitch'
import { geometrie } from './moteur'

describe('interrupteur éclipse', () => {
  it('a la même taille avant et après le chargement du moteur', () => { for (const l of [84, 96, 150]) expect(taille(l)).toEqual(geometrie(l)) })
})
