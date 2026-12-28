import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cx } from './ui'

/** Une couleur par jeu ; tout ce qui touche au quiz garde l'aubergine du quiz. */
const TEINTES = {
  quiz:  { fond: 'bg-jeu', texte: 'text-jeu' },
  sens:  { fond: 'bg-accent', texte: 'text-accent' },
  fiche: { fond: 'bg-success', texte: 'text-success' },
} as const

export interface Tuile { to: string; titre: string; detail: string; icone: LucideIcon; teinte: keyof typeof TEINTES }

/** Une grande tuile colorée : l'icône dans un rond blanc, le nom, une ligne. */
export default function TuileJeu({ to, titre, detail, icone: Icone, teinte }: Tuile) {
  const t = TEINTES[teinte]
  return (
    <Link to={to} className={cx('flex h-full min-h-[168px] flex-col items-center justify-center gap-1 rounded-2xl p-4 text-center text-sur-plein transition-transform duration-court hover:-translate-y-0.5 active:scale-[.98] motion-reduce:transform-none', t.fond)}>
      <span className={cx('mb-2 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-bg', t.texte)}><Icone size={30} strokeWidth={1.9} aria-hidden /></span>
      <span className="text-body font-semibold leading-tight">{titre}</span>
      <span className="text-micro">{detail}</span>
    </Link>
  )
}
