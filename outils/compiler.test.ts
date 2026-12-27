import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error module JavaScript sans types
import { compterDessins, conseilFormat, mesurerPages, rappelDessins } from './compiler.mjs'

const modele = (n: string) => readFileSync(`latex/exemples/${n}.tex`, 'utf8')

describe('les dessins d’une fiche', () => {
  it('compte les dessins différents et les schémas', () => {
    const d = compterDessins('\\documentclass[college]{x} \\scene{\\pic[scale=.9] at (0,0) {perso=pense}; \\pic {velo};}{…} \\vignette{\\pic {velo};}{…} \\disque{1}{2} \\disque{1}{3} % \\pic {robot};')
    expect(d).toEqual({ total: 3, schemas: 2, attendu: 6 })
  })
  it('prévient quand il en manque, pas pour un corrigé', () => {
    expect(rappelDessins('\\documentclass[college]{x} \\pic {velo};')).toContain('6 attendus')
    expect(rappelDessins('\\documentclass[lycee,maths]{x}')).toContain('4 attendus')
    expect(rappelDessins('\\documentclass[college,corrige]{x}')).toBe('')
  })
  it('les fiches modèles montrent l’exemple', () => {
    for (const n of ['exercices-5e', 'exercices-francais-6e', 'exercices-paysage-4e', 'jeu-cm1', 'cours-5e', 'cours-histoire-4e']) expect(rappelDessins(modele(n)), n).toContain('bien')
  })
})

describe('le format d’une fiche', () => {
  const page = (l: number, h: number, noires: number[]) => {
    const b = Buffer.alloc(l * h * 3, 255); for (const y of noires) b.fill(0, y * l * 3, (y + 1) * l * 3)
    return Buffer.concat([Buffer.from(`P6\n${l} ${h}\n255\n`), b])
  }
  it('mesure le sens, le vide et l’encre de chaque page', () => {
    expect(mesurerPages(Buffer.concat([page(20, 10, [0, 9]), page(10, 20, [0, 5, 19])]))).toEqual([{ paysage: true, vide: 80, encre: 20 }, { paysage: false, vide: 65, encre: 15 }])
  })
  it('conseille : une page de moins, pas de paysage sur deux pages, moins d’encre', () => {
    const p = (plus = {}) => ({ paysage: false, vide: 10, encre: 4, ...plus })
    expect(conseilFormat([p(), p()])).toContain('Rien à revoir')
    expect(conseilFormat([p(), p({ vide: 60 })])).toContain('colonnes')
    expect(conseilFormat([p({ paysage: true }), p({ paysage: true })])).toContain('à l’envers')
    expect(conseilFormat([p(), p(), p()])).toContain('2 feuilles')
    expect(conseilFormat([p({ encre: 14 })])).toContain('encre')
  })
  it('demande un choix écrit, et propose le paysage pour des réponses courtes', () => {
    const p = { paysage: false, vide: 10, encre: 4 }, courtes = '\\trou '.repeat(12)
    expect(conseilFormat([p], '\\documentclass[college]{x}')).toContain('dis pourquoi')
    expect(conseilFormat([p], '% Format : portrait, il rédige un paragraphe\n')).toContain('Rien à revoir')
    expect(conseilFormat([p, p], `% Format : portrait, deux pages de calculs\n${courtes}`)).toContain('12 réponses courtes')
    expect(conseilFormat([p, p], `% Format : portrait, il rédige beaucoup ici\n${courtes}\\lignes{8}`)).toContain('Rien à revoir')
  })
  it('les fiches modèles disent leur format', () => {
    for (const n of ['exercices-5e', 'exercices-francais-6e', 'exercices-paysage-4e', 'jeu-cm1', 'cours-5e', 'cours-histoire-4e']) expect(modele(n), n).toMatch(/^% Format : (portrait|paysage), .{10,}/)
  })
})
