import { describe, expect, it } from 'vitest'
import { blocs, morceaux } from './texte'

describe('blocs', () => {
  it('reconnaît les titres en gras, les listes et les paragraphes', () => {
    const t = `*Au 13 décembre, d'après une copie.*

**En classe en ce moment**
- Maths : fractions.
- Anglais : rien encore.

**À travailler en priorité :**
1. Les fractions égales.
2. Comparer deux fractions,
   au même dénominateur.
Il bloque surtout sur le bas.`
    expect(blocs(t)).toEqual([
      { type: 'para', texte: "*Au 13 décembre, d'après une copie.*" },
      { type: 'titre', texte: 'En classe en ce moment' },
      { type: 'liste', ordonnee: false, items: ['Maths : fractions.', 'Anglais : rien encore.'] },
      { type: 'titre', texte: 'À travailler en priorité' },
      { type: 'liste', ordonnee: true, items: ['Les fractions égales.', 'Comparer deux fractions, au même dénominateur.'] },
      { type: 'para', texte: 'Il bloque surtout sur le bas.' },
    ])
  })

  it('garde un texte simple tel quel', () => {
    expect(blocs('Une ligne.\nUne autre.')).toEqual([{ type: 'para', texte: 'Une ligne.\nUne autre.' }])
    expect(blocs('## Résumé\n---\nBien.')).toEqual([{ type: 'titre', texte: 'Résumé' }, { type: 'para', texte: 'Bien.' }])
  })
})

describe('morceaux', () => {
  it('sépare le gras et l’italique', () => {
    expect(morceaux('**Résumé** : 1 copie lue, *9/20*.')).toEqual([
      { texte: 'Résumé', gras: true }, { texte: ' : 1 copie lue, ' }, { texte: '9/20', italique: true }, { texte: '.' },
    ])
  })
  it('laisse les étoiles d’un calcul et les mots_composés', () => {
    expect(morceaux('3 * 4 = 12 et nom_de_fichier')).toEqual([{ texte: '3 * 4 = 12 et nom_de_fichier' }])
  })
})
