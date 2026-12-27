import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { coder, preparer } from './coder.mjs'

describe('coder un message secret', () => {
  it('prépare le texte', () => { expect(preparer('Où es-tu, œuf ?')).toBe('OU ES TU OEUF'); expect(() => preparer('à 9 h')).toThrow('en lettres') })
  it('chaque méthode donne le bon code', () => {
    expect(coder('decalage', [3], 'XYZ a').mots).toEqual([['A', 'B', 'C'], ['D']])
    expect(coder('fonction', [3, 2], 'ABZ').mots).toEqual([['5', '8', '80']])
    expect(coder('fonction', [-2, 5], 'AB').mots).toEqual([['3', '1']])
    expect(coder('binaire', [], 'AZ').mots).toEqual([['00001', '11010']])
    expect(coder('grille', [], 'AJZ')).toMatchObject({ clair: 'AIZ', mots: [['11', '24', '55']] })
    expect(coder('premiers', [], 'ABZ').mots).toEqual([['2', '3', '101']])
  })
  it('donne la ligne LaTeX, et refuse une clé qui ne code rien', () => {
    expect(coder('fonction', [2, 1], 'OK VU').latex).toBe('\\decoder{31,23,/,45,43}')
    expect(() => coder('decalage', [26], 'A')).toThrow(); expect(() => coder('fonction', [0, 4], 'A')).toThrow(); expect(() => coder('constructor', [], 'A')).toThrow('inconnue')
  })
})
