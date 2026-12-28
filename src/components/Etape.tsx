import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cx } from './ui'

/**
 * Une étape numérotée d'un parcours (leçon → contrôle → réponses → mémo) : un rond avec
 * le numéro, vert coché quand c'est fait, bleu pour l'étape à faire maintenant.
 */
export function Etape({ n, titre, etat, aide, children }: {
  n: number; titre: ReactNode; etat: 'fait' | 'actuel' | 'avenir'; aide?: ReactNode; children?: ReactNode
}) {
  return (
    <section className="apparait group relative flex gap-4 pb-8 last:pb-2">
      <span aria-hidden className="absolute bottom-0 left-[1.0625rem] top-10 w-px bg-line/15 group-last:hidden" />
      <span className={cx(
        'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-body-sm font-bold',
        etat === 'fait' ? 'bg-success text-sur-plein' : etat === 'actuel' ? 'bg-accent text-on-accent' : 'border border-line/25 bg-card text-muted',
      )}>
        {etat === 'fait' ? <Check size={18} strokeWidth={2.6} /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <h2 className={cx('text-title font-semibold', etat === 'avenir' ? 'text-muted' : 'text-ink')}>{titre}</h2>
        {aide && <p className="mt-1 text-body-sm text-muted">{aide}</p>}
        {children && <div className="mt-4 space-y-4">{children}</div>}
      </div>
    </section>
  )
}

/** Le fil d'un parcours en une ligne, en haut de page : où on en est, d'un coup d'œil. */
export function FilEtapes({ etapes, actuelle }: { etapes: string[]; actuelle: number }) {
  return (
    <ol className="mb-8 flex gap-1.5" aria-label="Étapes">
      {etapes.map((e, i) => (
        <li key={e} className="min-w-0 flex-1" aria-current={i === actuelle ? 'step' : undefined}>
          <span className={cx('block h-1.5 rounded-full', i < actuelle ? 'bg-success' : i === actuelle ? 'bg-accent' : 'bg-sunken')} />
          <span className={cx('mt-1.5 block truncate text-micro', i === actuelle ? 'font-semibold text-ink' : 'text-muted')}>{e}</span>
        </li>
      ))}
    </ol>
  )
}
