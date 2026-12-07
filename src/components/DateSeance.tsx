import { ChevronLeft, ChevronRight } from 'lucide-react'
import { aujourdhui, dateLongue, decaler } from '../lib/dates'
import { Button } from './ui'

/** Le jour de la séance : aujourd'hui par défaut, flèches pour revenir sur une séance passée. */
export default function DateSeance({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const auj = aujourdhui()
  return (
    <div className="mb-6 flex items-center gap-2">
      <Button variant="ghost" onClick={() => onChange(decaler(date, -1))} aria-label="Jour précédent" className="px-2.5"><ChevronLeft size={20} /></Button>
      <p className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center sm:flex-row sm:justify-center sm:gap-2">
        <span className="text-title font-semibold first-letter:uppercase">{dateLongue(date)}</span>
        {date === auj && <span className="rounded-sm bg-now px-1.5 py-0.5 text-micro font-semibold text-ink">aujourd’hui</span>}
      </p>
      <Button variant="ghost" onClick={() => onChange(decaler(date, 1))} disabled={date >= auj} aria-label="Jour suivant" className="px-2.5"><ChevronRight size={20} /></Button>
      {date !== auj && <Button onClick={() => onChange(auj)}>Aujourd’hui</Button>}
    </div>
  )
}
