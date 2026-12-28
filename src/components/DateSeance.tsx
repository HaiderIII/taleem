import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { aujourdhui, dateLongue } from '../lib/dates'
import { useSansSeance } from '../lib/sansSeance'
import { derniereSeance, seanceVoisine } from '../../shared/scolaire'
import { Button } from './ui'

/**
 * Le jour de la séance : le dimanche (aujourd'hui si on est dimanche, sinon le dernier).
 * Les flèches vont d'une séance à l'autre et sautent les dimanches sans soutien.
 */
export default function DateSeance({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const auj = aujourdhui()
  const { sans } = useSansSeance()
  const derniere = derniereSeance(auj, sans)
  const suivante = seanceVoisine(date, 1, sans)
  return (
    <>
    {sans.includes(auj) && <p className="mb-3 rounded-lg bg-now/20 px-4 py-3 text-body-sm text-ink">Pas de soutien aujourd’hui : tu vois une séance passée. Si la séance a bien lieu, change-le sur l’<Link to="/" className="font-semibold text-accent">accueil</Link>.</p>}
    <div className="mb-6 flex items-center gap-2">
      <Button variant="ghost" onClick={() => onChange(seanceVoisine(date, -1, sans))} aria-label="Séance précédente" className="px-2.5"><ChevronLeft size={20} /></Button>
      <p className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center sm:flex-row sm:justify-center sm:gap-2">
        <span className="text-title font-semibold first-letter:uppercase">{dateLongue(date)}</span>
        {date === auj
          ? <span className="rounded-sm bg-now px-1.5 py-0.5 text-micro font-semibold text-sur-now">aujourd’hui</span>
          : date === derniere && <span className="rounded-sm bg-sunken px-1.5 py-0.5 text-micro font-semibold text-muted">dernière séance</span>}
      </p>
      <Button variant="ghost" onClick={() => onChange(suivante)} disabled={suivante > auj} aria-label="Séance suivante" className="px-2.5"><ChevronRight size={20} /></Button>
      {date !== derniere && <Button onClick={() => onChange(derniere)}>Dernière séance</Button>}
    </div>
    </>
  )
}
