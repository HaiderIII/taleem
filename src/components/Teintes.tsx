import type { CSSProperties } from 'react'
import { MATIERES, classeComplete, type Matiere } from '../../shared/scolaire'
import { cx } from './ui'

/*
 * Teintes douces et semi-transparentes pour reconnaître d'un coup d'œil la classe d'un
 * élève et la matière d'une fiche. Une famille de couleurs par cycle : chaudes au
 * primaire, vertes et bleues au collège, violettes au lycée. Le texte reste foncé
 * (contraste AA sur fond blanc) : la couleur aide, le mot dit.
 */

const TEINTE_CLASSE: Record<string, number> = {
  CP: 350, CE1: 18, CE2: 36, CM1: 52, CM2: 88,
  '6e': 150, '5e': 172, '4e': 192, '3e': 212,
  '2de': 245, '1re': 270, Tle: 300,
}

const TEINTE_MATIERE: Record<Matiere, number | null> = {
  maths: 220, francais: 352, anglais: 268, espagnol: 12, allemand: 285, physique: 188, svt: 128, histoire: 32,
  ses: 165, gestion: 175, techno: 200, sante: 330, philo: 255,
  methode: null, plusieurs: 48, autre: null,
}

/** Fond teinté transparent, bord léger, texte foncé de la même couleur. */
export function teinte(h: number | null | undefined, force = 1): CSSProperties {
  if (h == null) return { backgroundColor: 'rgb(var(--sunken))', color: 'rgb(var(--muted))' }
  return {
    backgroundColor: `hsl(${h} 80% 55% / ${0.13 * force})`,
    borderColor: `hsl(${h} 60% 45% / ${0.28 * force})`,
    color: `hsl(${h} 60% var(--teinte-texte))`,
  }
}

export const teinteClasse = (classe: string | undefined) => TEINTE_CLASSE[classe ?? ''] ?? null

const PASTILLE = 'inline-flex items-center whitespace-nowrap rounded-md border border-transparent px-2 py-0.5 text-micro font-semibold'

/** La classe d'un élève, dans sa couleur (avec sa filière au lycée : « 1re STMG »). */
export function ClasseChip({ classe, filiere, className }: { classe: string | undefined; filiere?: string | null; className?: string }) {
  if (!classe) return null
  return <span className={cx(PASTILLE, className)} style={teinte(teinteClasse(classe))}>{classeComplete(classe, filiere)}</span>
}

/** Une matière, dans sa couleur. */
export function MatiereChip({ matiere, className }: { matiere: Matiere | '' | string; className?: string }) {
  if (!matiere || !(matiere in MATIERES)) return null
  return <span className={cx(PASTILLE, className)} style={teinte(TEINTE_MATIERE[matiere as Matiere])}>{MATIERES[matiere as Matiere]}</span>
}

/** Un rond avec l'initiale du prénom, teinté par la classe : on repère vite un élève. */
export function Avatar({ prenom, classe, taille = 'md' }: { prenom: string; classe: string | undefined; taille?: 'md' | 'lg' }) {
  return (
    <span aria-hidden style={teinte(teinteClasse(classe), 1.4)}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border font-semibold',
        taille === 'lg' ? 'h-12 w-12 text-title' : 'h-10 w-10 text-body')}>
      {prenom.trim().charAt(0).toUpperCase()}
    </span>
  )
}

/** Un léger lavis de couleur de classe, pour le fond d'une ligne ou d'une carte. */
export const lavisClasse = (classe: string | undefined): CSSProperties => {
  const h = teinteClasse(classe)
  return h == null ? {} : { backgroundColor: `hsl(${h} 80% 55% / 0.05)` }
}
