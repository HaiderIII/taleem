import { cx } from './ui'

/** Les réponses d'une question : une lettre (A, B, C, D) et une couleur douce chacune. */
export const LETTRES = ['A', 'B', 'C', 'D']
const TEINTES = ['border-accent bg-accent/10', 'border-jeu bg-jeu/10', 'border-orange bg-orange/10', 'border-vert bg-vert/10']
const PASTILLES = ['bg-accent', 'bg-jeu', 'bg-orange', 'bg-vert']

/**
 * Les réponses en grands boutons (élève) ou en cases (écran). En correction, la bonne est
 * entourée en vert et les autres s'effacent.
 */
export default function QuizReponses({ choix, onChoisir, bonne, choisie, grand = false, desactive = false }: {
  choix: string[]; onChoisir?: (i: number) => void; bonne?: number; choisie?: number | null; grand?: boolean; desactive?: boolean
}) {
  return (
    <ul className={cx('grid gap-3', grand ? 'sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
      {choix.map((t, i) => {
        const corrige = bonne !== undefined
        const contenu = (
          <>
            <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-title font-bold text-white', PASTILLES[i])} aria-hidden>{LETTRES[i]}</span>
            <span className={cx('text-left font-semibold text-ink', grand ? 'text-title' : 'text-body')}>{t}</span>
            {corrige && i === bonne && <span className="ml-auto text-title text-success" aria-label="bonne réponse">✓</span>}
          </>
        )
        const classes = cx('flex w-full items-center gap-3 rounded-xl border-2 p-4 transition-all duration-court',
          TEINTES[i], grand && 'min-h-[88px]',
          corrige && i === bonne && '!border-success !bg-success/15 ring-2 ring-success',
          corrige && i !== bonne && 'opacity-40',
          choisie === i && !corrige && 'ring-4 ring-ink/30')
        return (
          <li key={i}>
            {onChoisir
              ? <button type="button" disabled={desactive} onClick={() => onChoisir(i)} className={cx(classes, 'min-h-[72px] active:scale-[.98] disabled:cursor-default')}>{contenu}</button>
              : <div className={classes}>{contenu}</div>}
          </li>
        )
      })}
    </ul>
  )
}
