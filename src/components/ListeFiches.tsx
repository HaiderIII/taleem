import { FileText, Printer, Check, Archive, BookOpen, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Chip, Vide } from './ui'
import { ClasseChip, MatiereChip } from './Teintes'
import { api } from '../lib/api'
import { quand } from '../lib/dates'
import { nomEleve, sourcesDe, type Fiche } from '../lib/types'
import { STATUTS_FICHE, TYPES_FICHE, dureeLisible, type StatutFiche } from '../../shared/scolaire'

/** Les fiches PDF : ouvrir l'énoncé pour l'imprimer, le corrigé pour le bénévole, et les marquer. */
export default function ListeFiches({ fiches, avecEleve = false, onChange, vide, nouvelles }: {
  fiches: Fiche[]; avecEleve?: boolean; onChange: () => void; vide: string
  /** Les fiches à étiqueter « Nouvelle ». */
  nouvelles?: Set<string>
}) {
  async function marquer(id: string, statut: StatutFiche) {
    await api.patch(`/fiches/${id}`, { statut })
    onChange()
  }
  if (!fiches.length) return <Vide>{vide}</Vide>
  return (
    <ul className="divide-y divide-line/10">
      {fiches.map(f => (
        <li key={f.id} className="apparait py-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={f.type === 'jeu' ? 'jeu' : f.type === 'melange' || f.type === 'decouverte' ? 'now' : f.type === 'memo' ? 'succes' : f.type === 'controle' || f.type === 'cours' ? 'attention' : 'accent'}>{TYPES_FICHE[f.type].label}</Chip>
            <MatiereChip matiere={f.matiere} />
            {f.type === 'decouverte' && f.notion && <span className="rounded-md bg-sunken px-2 py-0.5 text-body-sm font-semibold text-muted">{f.notion}</span>}
            {!!f.duree_min && <Chip tone="neutre">{dureeLisible(f.duree_min)}</Chip>}
            {f.type === 'cours' && f.statut !== 'faite' && f.statut !== 'archivee' && <Chip tone="neutre">À donner à l’élève</Chip>}
            {f.statut !== 'reserve' && <Chip tone={f.statut === 'faite' ? 'succes' : 'neutre'}>{f.type === 'cours' && f.statut === 'faite' ? 'Donnée' : STATUTS_FICHE[f.statut]}</Chip>}
            {nouvelles?.has(f.id) && <Chip tone="now">Nouvelle</Chip>}
            <span className="text-micro text-muted">{quand(f.cree_le)}{f.code && <> · <span className="font-mono">code {f.code}</span></>}</span>
          </div>
          <p className="mt-1.5 text-body font-semibold text-ink">
            {avecEleve && f.eleve_id && <><Link to={`/eleves/${f.eleve_id}`} className="text-accent no-underline">{nomEleve(f)}</Link><ClasseChip classe={f.classe} filiere={f.filiere} className="mx-1.5 align-middle" /><span className="text-muted">· </span></>}
            {f.titre}
          </p>
          {f.resume && <p className="mt-0.5 text-body-sm text-muted">{f.resume}</p>}
          <Sources f={f} />
          {f.lecon_id && <Link to={`/lecons/${f.lecon_id}`} className="mt-1 inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">Voir la leçon et ses réponses</Link>}
          {f.imprimee_le && <p className="mt-0.5 text-micro text-muted">Imprimée {quand(f.imprimee_le)}{f.imprimee_par && ` par ${f.imprimee_par}`}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`/api/fiches/${f.id}/enonce`} target="_blank" rel="noreferrer"
              onClick={() => f.statut === 'reserve' && void marquer(f.id, 'imprimee')}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-body-sm font-semibold text-on-accent no-underline transition-colors duration-court hover:bg-accent/90">
              <Printer size={16} aria-hidden /> Imprimer
            </a>
            {f.video_url && (
              <a href={f.video_url} target="_blank" rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-line/20 px-4 text-body-sm font-semibold text-ink no-underline transition-colors duration-court hover:border-line/50">
                <Play size={16} aria-hidden /> Voir la vidéo
              </a>
            )}
            {!f.a_corrige && f.type !== 'cours' && Date.now() - Date.parse(f.cree_le) < 20 * 60e3 && (
              <span className="inline-flex min-h-[44px] items-center gap-2 px-2 text-body-sm text-muted motion-safe:animate-pulse">
                <FileText size={16} aria-hidden /> Corrigé en préparation…
              </span>
            )}
            {!!f.a_corrige && (
              <a href={`/api/fiches/${f.id}/corrige`} target="_blank" rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-line/20 px-4 text-body-sm font-semibold text-ink no-underline transition-colors duration-court hover:border-line/50">
                <FileText size={16} aria-hidden /> Corrigé
              </a>
            )}
            {f.statut === 'imprimee' && <Button onClick={() => void marquer(f.id, 'faite')}><Check size={16} aria-hidden /> {f.type === 'cours' ? 'Donnée' : 'Faite'}</Button>}
            {f.statut !== 'archivee' && <Button variant="ghost" onClick={() => void marquer(f.id, 'archivee')}><Archive size={16} aria-hidden /> Archiver</Button>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** D'où viennent les exercices : repliable, pour ne pas charger la liste. */
function Sources({ f }: { f: Fiche }) {
  const sources = sourcesDe(f)
  if (!sources.length) return null
  return (
    <details className="group mt-1.5">
      <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-body-sm font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <BookOpen size={15} aria-hidden />
        {f.type === 'cours' ? 'D’où vient le contenu' : 'D’où viennent les exercices'} ({sources.length} source{sources.length > 1 ? 's' : ''})
      </summary>
      <ul className="mt-1 space-y-1.5 border-l-2 border-line/15 pl-3">
        {sources.map((s, i) => (
          <li key={i} className="text-body-sm">
            {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-accent">{s.titre}</a> : <span className="font-medium text-ink">{s.titre}</span>}
            {(s.pages || s.exercices) && <span className="text-muted">{s.pages && ` · ${s.id === 'video' ? '' : 'p. '}${s.pages}`}{s.exercices && ` · ${s.exercices}`}</span>}
          </li>
        ))}
      </ul>
    </details>
  )
}
