import { dateCourte } from '../lib/dates'
import { Pastille } from './ui'
import type { Couleur } from '../../shared/scolaire'

/** La note laissée à la séance précédente : surlignée, pour qu'on la lise en arrivant. */
export default function NotePassation({ n }: { n: { date: string; couleur: Couleur | null; note: string; par: string } }) {
  return (
    <div className="rounded-lg border-l-4 border-now bg-now/15 px-4 py-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-now-ink">
        <span className="font-semibold">Dernière séance, {dateCourte(n.date)}{n.par && `, ${n.par}`}</span>
        <Pastille couleur={n.couleur} />
      </p>
      {n.note && <p className="mt-1 whitespace-pre-line text-body text-ink">{n.note}</p>}
    </div>
  )
}
