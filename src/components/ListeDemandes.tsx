import { Link } from 'react-router-dom'
import { Button, Chip, Vide } from './ui'
import Progression, { aConfirmer } from './Progression'
import { api } from '../lib/api'
import { quand } from '../lib/dates'
import { nomEleve, type Demande } from '../lib/types'
import { MATIERES, TYPES_FICHE, dureeLisible } from '../../shared/scolaire'

/** Les fiches demandées : où en est chacune (barre de progression), annuler, réessayer. */
export default function ListeDemandes({ demandes, avecEleve = false, onChange }: { demandes: Demande[]; avecEleve?: boolean; onChange: () => void }) {
  if (!demandes.length) return <Vide>Aucune demande en cours.</Vide>
  return (
    <ul className="divide-y divide-line/10">
      {demandes.map(d => (
        <li key={d.id} className="space-y-3 py-4">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-body font-semibold">
              {!!d.urgent && d.statut === 'en_attente' && <Chip tone="attention">Urgent</Chip>}
              <span>
                {avecEleve && `${nomEleve(d)} · `}{TYPES_FICHE[d.type].label}
                {d.type !== 'melange' && d.type !== 'decouverte' && `, ${MATIERES[d.matiere]}`}{d.notion && ` : ${d.notion}`}
              </span>
              {!!d.duree_min && <Chip tone="neutre">{dureeLisible(d.duree_min)}</Chip>}
            </p>
            <p className="mt-0.5 text-micro text-muted">Demandée {quand(d.cree_le)}{d.par && ` par ${d.par}`}</p>
          </div>
          <Progression d={d} onChange={onChange} />
          <div className="flex flex-wrap gap-2">
            {d.lecon_id && <Link to={`/lecons/${d.lecon_id}`} className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">Voir la leçon</Link>}
            {d.video_url && <a href={d.video_url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">Voir la vidéo</a>}
            {(d.statut === 'en_attente' || d.statut === 'erreur') && <Button variant="ghost" onClick={() => void api.post(`/demandes/${d.id}/annuler`).then(onChange)}>{aConfirmer(d) ? 'Non, annuler' : 'Annuler'}</Button>}
          </div>
        </li>
      ))}
    </ul>
  )
}
