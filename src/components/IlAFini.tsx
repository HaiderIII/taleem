import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from './ui'
import Progression from './Progression'
import { api } from '../lib/api'
import type { Dossier } from '../lib/types'

/**
 * « Il a fini ses devoirs » : la fiche mélange de la réserve s'ouvre pour l'imprimer ;
 * s'il n'y en a pas, elle est demandée en urgence au Mac.
 */
export default function IlAFini({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const [etat, setEtat] = useState<'' | 'envoi' | string>('')
  const prete = d.fiches.find(f => f.type === 'melange' && f.statut === 'reserve')
  const enCours = d.demandes.find(x => x.type === 'melange' && (x.statut === 'en_attente' || x.statut === 'en_cours'))

  if (prete) {
    return (
      <a href={`/api/fiches/${prete.id}/enonce`} target="_blank" rel="noreferrer"
        onClick={() => void api.patch(`/fiches/${prete.id}`, { statut: 'imprimee' }).then(recharger)}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-now px-3 text-center leading-tight text-body-sm font-semibold text-ink no-underline transition-transform duration-court hover:-translate-y-px">
        <Sparkles size={16} aria-hidden className="shrink-0" /> Il a fini ses devoirs
      </a>
    )
  }
  if (enCours) return <div className="col-span-2 w-full sm:w-64"><p className="mb-1 text-micro font-semibold text-muted">Fiche mélange</p><Progression d={enCours} compact /></div>
  return (
    <span className="flex flex-col items-stretch gap-1 sm:items-end">
      <Button className="!whitespace-normal px-3 text-center leading-tight" disabled={etat === 'envoi'} onClick={async () => {
        setEtat('envoi')
        try {
          await api.post('/demandes', { eleve_id: d.eleve.id, type: 'melange', matiere: 'plusieurs', urgent: true, consignes: 'Il a fini ses devoirs.' })
          setEtat(''); recharger()
        } catch (e) { setEtat((e as Error).message) }
      }}>
        <Sparkles size={16} aria-hidden className="shrink-0" /> {etat === 'envoi' ? 'Demande…' : 'Il a fini ses devoirs'}
      </Button>
      {etat && etat !== 'envoi' && <span className="text-micro text-attention">{etat}</span>}
    </span>
  )
}
