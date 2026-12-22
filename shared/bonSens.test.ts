import { describe, expect, it } from 'vitest'
import { carte, choisirMots, classeVisee, niveauLangue, type MotBonSens } from './bonSens'

const mot = (id: string, matiere: MotBonSens['matiere'], classe: string): MotBonSens => ({ id, mot: id, matiere, classe, bonne: `vrai ${id}`, fausse1: 'f1', fausse2: 'f2', exemple: '' })
const banque = [
  ...Array.from({ length: 10 }, (_, i) => mot(`en5-${i}`, 'anglais', '5e')),
  ...Array.from({ length: 10 }, (_, i) => mot(`es5-${i}`, 'espagnol', '5e')),
  ...Array.from({ length: 10 }, (_, i) => mot(`en6-${i}`, 'anglais', '6e')),
  ...Array.from({ length: 10 }, (_, i) => mot(`en3-${i}`, 'anglais', '3e')),
]
const lina = { id: 'lina', classe: '5e', niveau: 'classe', matieres: ['anglais', 'espagnol', 'maths'] }

describe('le bon sens', () => {
  it('même graine, même planche', () => {
    expect(choisirMots(lina, banque, new Set(), 8, '2026-12-21')).toEqual(choisirMots(lina, banque, new Set(), 8, '2026-12-21'))
  })
  it('sa classe ou celle d’avant, jamais plus haut, et les langues alternent', () => {
    const l = choisirMots(lina, banque, new Set(), 8, 'g')
    expect(l.every(m => ['5e', '6e'].includes(m.classe))).toBe(true)
    expect(l.filter(m => m.matiere === 'espagnol').length).toBe(4)
  })
  it('évite les mots déjà joués tant qu’il en reste', () => {
    const deja = new Set(banque.filter(m => m.id.startsWith('es5')).map(m => m.id))
    expect(choisirMots(lina, banque, deja, 8, 'g').some(m => deja.has(m.id))).toBe(false)
  })
  it('jamais une langue pas cochée, même s’il manque des mots ; sans langue, l’anglais', () => {
    expect(choisirMots({ ...lina, matieres: ['maths'] }, banque, new Set(), 16, 'g').every(m => m.matiere === 'anglais')).toBe(true)
    const l = choisirMots({ ...lina, matieres: ['espagnol'] }, banque, new Set(), 16, 'g')
    expect(l).toHaveLength(10)
    expect(l.every(m => m.matiere === 'espagnol')).toBe(true)
  })
  it('en difficulté : la classe d’avant', () => {
    expect(classeVisee({ ...lina, niveau: 'difficulte' }, 'anglais')).toBe('6e')
  })
  it('à l’aise : son année et celle d’après, sans dépasser la terminale', () => {
    expect(classeVisee({ ...lina, niveau: 'avance' }, 'anglais')).toBe('4e')
    expect(classeVisee({ ...lina, classe: 'Tle', niveau: 'avance' }, 'anglais')).toBe('Tle')
  })
  it('les notions de chaque langue passent avant le niveau général, à partir de deux', () => {
    const n = (matiere: string, ...etats: string[]) => etats.map(etat => ({ matiere, etat }))
    const e = { ...lina, niveau: 'avance', notions: [...n('anglais', 'difficile', 'difficile', 'acquis'), ...n('espagnol', 'difficile', 'non_vu'), ...n('maths', 'difficile', 'difficile')] }
    expect(niveauLangue(e, 'anglais')).toBe('difficulte')
    expect(niveauLangue(e, 'espagnol')).toBe('avance')
    expect(niveauLangue({ ...lina, notions: n('anglais', 'acquis', 'acquis', 'en_cours') }, 'anglais')).toBe('avance')
    expect(niveauLangue({ ...lina, notions: n('anglais', 'acquis', 'difficile') }, 'anglais')).toBe('classe')
  })
  it('en difficulté l’année où la langue commence : les mots de cette année', () => {
    const l = choisirMots({ ...lina, niveau: 'difficulte', matieres: ['espagnol'] }, banque, new Set(), 8, 'g')
    expect(l).toHaveLength(8)
  })
  it('la bonne définition est à la place annoncée', () => {
    const c = carte(banque[0], 'g')
    expect(c.choix[c.bonne]).toBe('vrai en5-0')
    expect([...c.choix].sort()).toEqual(['f1', 'f2', 'vrai en5-0'])
  })
})
