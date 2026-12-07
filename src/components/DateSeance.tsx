import { ChevronLeft, ChevronRight } from 'lucide-react'
import { aujourdhui, dateLongue } from '../lib/dates'
import { derniereSeance, seanceVoisine } from '../../shared/scolaire'
import { Button } from './ui'

/**
 * Le jour de la séance : le dimanche (aujourd'hui si on est dimanche, sinon le dernier).
 * Les flèches vont d'un dimanche à l'autre, pour revenir sur une séance passée.
 */
export default function DateSeance({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const auj = aujourdhui()
  const derniere = derniereSeance(auj)
  const suivante = seanceVoisine(date, 1)
  return (
    <div className="mb-6 flex items-center gap-2">
      <Button variant="ghost" onClick={() => onChange(seanceVoisine(date, -1))} aria-label="Séance précédente" className="px-2.5"><ChevronLeft size={20} /></Button>
      <p className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center sm:flex-row sm:justify-center sm:gap-2">
        <span className="text-title font-semibold first-letter:uppercase">{dateLongue(date)}</span>
        {date === auj
          ? <span className="rounded-sm bg-now px-1.5 py-0.5 text-micro font-semibold text-ink">aujourd’hui</span>
          : date === derniere && <span className="rounded-sm bg-sunken px-1.5 py-0.5 text-micro font-semibold text-muted">dernière séance</span>}
      </p>
      <Button variant="ghost" onClick={() => onChange(suivante)} disabled={suivante > auj} aria-label="Séance suivante" className="px-2.5"><ChevronRight size={20} /></Button>
      {date !== derniere && <Button onClick={() => onChange(derniere)}>Dernière séance</Button>}
    </div>
  )
}
