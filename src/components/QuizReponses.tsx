import { Leaf, Moon, Star, Sun, type LucideIcon } from 'lucide-react'
import { cx } from './ui'

/**
 * Chaque réponse a sa couleur Taleem et sa forme (étoile, lune, soleil, feuille) : un élève
 * qui distingue mal les couleurs la retrouve à la forme, à l'écran comme sur son téléphone.
 */
export const FORMES: { nom: string; icone: LucideIcon; fond: string; texte: string }[] = [
  { nom: 'étoile', icone: Star, fond: 'bg-[#E0263C]', texte: 'text-white' },
  { nom: 'lune', icone: Moon, fond: 'bg-[#1F6FEB]', texte: 'text-white' },
  { nom: 'soleil', icone: Sun, fond: 'bg-[#F7B500]', texte: 'text-[#1F1A00]' },
  { nom: 'feuille', icone: Leaf, fond: 'bg-[#16A34A]', texte: 'text-white' },
]

/** Les réponses en grandes tuiles pleines (2 × 2). En correction, la bonne reste, les autres s'effacent. */
export default function QuizReponses({ choix, onChoisir, bonne, choisie, grand = false, ecran = false, desactive = false, anime = false }: {
  choix: string[]; onChoisir?: (i: number) => void; bonne?: number; choisie?: number | null; grand?: boolean; ecran?: boolean; desactive?: boolean
  /** Les tuiles arrivent l'une après l'autre ; la bonne rebondit à la correction. */
  anime?: boolean
}) {
  const corrige = bonne !== undefined
  return (
    <ul className={cx('grid gap-3', ecran ? 'grid-cols-2 gap-[1.5vh]' : 'grid-cols-1 sm:grid-cols-2')}>
      {choix.map((t, i) => {
        const F = FORMES[i]
        const contenu = (
          <>
            <F.icone aria-hidden className={cx('shrink-0 fill-current', F.texte, ecran ? 'h-6 w-6 md:h-[5vh] md:w-[5vh]' : grand ? 'h-10 w-10' : 'h-8 w-8')} strokeWidth={1.5} />
            <span className={cx('flex-1 text-left font-semibold', F.texte, ecran ? 'text-[1.05rem] leading-tight md:text-[clamp(1rem,3vh,2.25rem)]' : grand ? 'text-title' : 'text-body')}>{t}</span>
            {corrige && i === bonne && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-title font-bold text-success" aria-label="bonne réponse">✓</span>}
            <span className="sr-only">({F.nom})</span>
          </>
        )
        const classes = cx('flex w-full items-center gap-4 rounded-xl p-4 shadow-sm transition-all duration-court', F.fond,
          ecran ? 'min-h-[64px] py-2 md:h-[11vh] md:min-h-[56px] md:py-0' : grand ? 'min-h-[96px]' : 'min-h-[76px]',
          corrige && i !== bonne && 'opacity-25',
          corrige && i === bonne && 'ring-4 ring-success ring-offset-2',
          anime && corrige && i === bonne && 'jeu-pop',
          choisie === i && 'ring-4 ring-ink/40 ring-offset-2')
        return (
          <li key={i} className={anime && !corrige ? 'jeu-entre' : undefined} style={anime && !corrige ? { animationDelay: `${i * 90}ms` } : undefined}>
            {onChoisir
              ? <button type="button" disabled={desactive} onClick={() => onChoisir(i)} className={cx(classes, 'active:scale-[.97] disabled:cursor-default')}>{contenu}</button>
              : <div className={classes}>{contenu}</div>}
          </li>
        )
      })}
    </ul>
  )
}
