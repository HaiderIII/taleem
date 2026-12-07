import { Button, Chip, Vide } from './ui'
import { api } from '../lib/api'
import { quand } from '../lib/dates'
import { nomEleve, type Demande } from '../lib/types'
import { MATIERES, STATUTS_DEMANDE, TYPES_FICHE } from '../../shared/scolaire'

const TON = { en_attente: 'now', en_cours: 'accent', faite: 'succes', erreur: 'attention', annulee: 'neutre' } as const

export default function ListeDemandes({ demandes, avecEleve = false, onChange }: { demandes: Demande[]; avecEleve?: boolean; onChange: () => void }) {
  if (!demandes.length) return <Vide>Aucune demande en cours.</Vide>
  return (
    <ul className="divide-y divide-line/10">
      {demandes.map(d => (
        <li key={d.id} className="py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={TON[d.statut]}>{STATUTS_DEMANDE[d.statut]}</Chip>
            {!!d.urgent && d.statut === 'en_attente' && <Chip tone="attention">Urgent</Chip>}
            <span className="text-body font-semibold">
              {avecEleve && `${nomEleve(d)} · `}{TYPES_FICHE[d.type].label}{d.type !== 'melange' && `, ${MATIERES[d.matiere]}`}{d.notion && ` : ${d.notion}`}
            </span>
          </div>
          <p className="mt-0.5 text-micro text-muted">Demandée {quand(d.cree_le)}{d.par && ` par ${d.par}`}</p>
          {d.erreur && <p className="mt-1 text-body-sm text-attention">{d.erreur}</p>}
          {(d.statut === 'en_attente' || d.statut === 'erreur') && (
            <div className="mt-2 flex gap-2">
              {d.statut === 'erreur' && <Button onClick={() => void api.post(`/demandes/${d.id}/relancer`).then(onChange)}>Relancer</Button>}
              <Button variant="ghost" onClick={() => void api.post(`/demandes/${d.id}/annuler`).then(onChange)}>Annuler</Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
