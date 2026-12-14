import { describe, expect, it } from 'vitest'
import { ALPHABET_CODE, codeDuQr, lireCode, lireQr } from './code'
// @ts-expect-error module JavaScript sans types
import { ALPHABET_CODE as ALPHABET_MAC, nouveauCode } from '../outils/codefiche.mjs'

describe('code des fiches', () => {
  it('lit un code tapé, avec ou sans espaces ni tirets', () => {
    expect(lireCode('7k3pa')).toBe('7K3PA')
    expect(lireCode(' 7K3-PA ')).toBe('7K3PA')
  })
  it('refuse ce qui ne peut pas être un code', () => {
    expect(lireCode('7K3P')).toBeNull()
    expect(lireCode('7K3PO')).toBeNull()  // pas de O dans l'alphabet
    expect(lireCode('')).toBeNull()
  })
  it('lit le code d’un QR code de fiche', () => {
    expect(codeDuQr('https://taleem.example.dev/f/7K3PA')).toBe('7K3PA')
    expect(codeDuQr('7K3PA')).toBe('7K3PA')
    expect(codeDuQr('https://ailleurs.fr/page')).toBeNull()
  })
  it('n’a pas de caractères qui se confondent', () => {
    for (const c of 'O0I1LB8S5G6Z2') expect(ALPHABET_CODE).not.toContain(c)
  })
  it('le Mac tire ses codes dans le même alphabet que le site', () => {
    expect(ALPHABET_MAC).toBe(ALPHABET_CODE)
    for (let i = 0; i < 200; i++) expect(lireCode(nouveauCode())).not.toBeNull()
  })
  it('lit la feuille de chaque QR code', () => {
    expect(lireQr('https://taleem.example.dev/f/7K3PA')).toEqual({ code: '7K3PA', feuille: 1 })
    expect(lireQr('TALEEM:7K3PA:3')).toEqual({ code: '7K3PA', feuille: 3 })
    expect(lireQr('TALEEM:7K3PO:3')).toBeNull()
  })
})
