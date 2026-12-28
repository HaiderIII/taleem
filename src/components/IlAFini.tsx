import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from './ui'
import Progression from './Progression'
import { api } from '../lib/api'
import type { Dossier } from '../lib/types'

/**
 * « Devoirs finis » : un mini-jeu de la réserve (il révise son année) s'ouvre pour
 * l'imprimer, ou une ancienne fiche mélange ; s'il n'y a rien, un mini-jeu est demandé
 * en urgence au Mac.
 */
export default function IlAFini({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const [etat, setEtat] = useState<'' | 'envoi' | string>('')
  // Un mini-jeu pas encore sorti, sinon un déjà ouvert mais pas fait, sinon une ancienne fiche mélange.
  const enReserve = d.fiches.filter(f => f.statut === 'reserve')
  const prete = enReserve.find(f => f.type === 'jeu')
    ?? d.fiches.find(f => f.type === 'jeu' && f.statut === 'imprimee')
    ?? enReserve.find(f => f.type === 'melange')
  const enCours = d.demandes.find(x => (x.type === 'jeu' || x.type === 'melange') && (x.statut === 'en_attente' || x.statut === 'en_cours'))

  if (prete) {
    return (
      <a href={`/api/fiches/${prete.id}/enonce`} target="_blank" rel="noreferrer"
        onClick={() => prete.statut === 'reserve' && void api.patch(`/fiches/${prete.id}`, { statut: 'imprimee' }).then(recharger)}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-now px-3 text-center leading-tight text-body-sm font-semibold text-sur-now no-underline transition-transform duration-court hover:-translate-y-px">
        <Sparkles size={16} aria-hidden className="shrink-0" /> Devoirs finis
      </a>
    )
  }
  if (enCours) return <div className="col-span-2 w-full sm:w-64"><p className="mb-1 text-micro font-semibold text-muted">{enCours.type === 'jeu' ? 'Mini-jeu' : 'Fiche mélange'}</p><Progression d={enCours} compact /></div>
  return (
    <span className="flex flex-col items-stretch gap-1 sm:items-end">
      <Button className="!whitespace-normal px-3 text-center leading-tight" disabled={etat === 'envoi'} onClick={async () => {
        setEtat('envoi')
        try {
          await api.post('/demandes', { eleve_id: d.eleve.id, type: 'jeu', matiere: 'plusieurs', urgent: true, consignes: 'Devoirs finis : un mini-jeu qui révise son année.' })
          setEtat(''); recharger()
        } catch (e) { setEtat((e as Error).message) }
      }}>
        <Sparkles size={16} aria-hidden className="shrink-0" /> {etat === 'envoi' ? 'Demande…' : 'Devoirs finis'}
      </Button>
      {etat && etat !== 'envoi' && <span className="text-micro text-attention">{etat}</span>}
    </span>
  )
}
