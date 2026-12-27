import { useState } from 'react'
import { Check, Play, TriangleAlert } from 'lucide-react'
import { Champ, Chip, Select, cx } from './ui'
import { CLASSES } from '../../shared/scolaire'
import { cleEpisode, lienVideo, minutage, type Episode, type VideoIndexee } from '../../shared/video'
import indexees from '../../shared/videos.json'

const VIDEOS = indexees as VideoIndexee[]
const CHAINES = [...new Set(VIDEOS.map(v => v.chaine))].sort((a, b) => a.localeCompare(b))
const rang = (classe: string) => CLASSES.indexOf(classe as never)

/** « dès le CM1 », « dès la 6e », « dès la terminale ». */
const des = (c: string) => `dès ${/^C[PEM]/.test(c) ? 'le' : 'la'} ${c === 'Tle' ? 'terminale' : c}`

export interface ChoixFait { video: string; cle: string; domaine: string; avis: string | null }

/** L'épisode demande-t-il une classe au-dessus de celle de l'élève ? */
const tropTot = (e: Episode, classe?: string) => !!classe && rang(e.classe) > rang(classe)

/**
 * La bibliothèque de vidéos : on choisit une vidéo, puis un épisode (une question, une idée).
 * Les épisodes que l'élève a déjà eus sont cochés, le suivant à son niveau est proposé.
 */
export default function ChoixEpisode({ prenom, classe, dejaFaits, valeur, onChange }: {
  prenom?: string; classe?: string; dejaFaits: Set<string>; valeur: string | null; onChange: (c: ChoixFait | null) => void
}) {
  // La vidéo déjà commencée avec cet élève d'abord.
  const commencee = VIDEOS.find(v => { const n = v.episodes.filter(e => dejaFaits.has(cleEpisode(v.id, e.n))).length; return n > 0 && n < v.episodes.length })
  const [choisie, setChoisie] = useState<string | null>(null)
  const video = VIDEOS.find(v => v.id === (choisie ?? commencee?.id))
  const suite = video?.episodes.find(e => !dejaFaits.has(cleEpisode(video.id, e.n)) && !tropTot(e, classe))

  return (
    <div className="space-y-4">
      <Champ label="Quelle vidéo" aide={video?.sujet ?? `${VIDEOS.length} vidéos, découpées en ${VIDEOS.reduce((s, v) => s + v.episodes.length, 0)} épisodes : un épisode, une fiche.`}>
        <Select value={video?.id ?? ''} onChange={e => { setChoisie(e.target.value); onChange(null) }}>
          <option value="">Choisir une vidéo</option>
          {CHAINES.map(c => (
            <optgroup key={c} label={c}>
              {VIDEOS.filter(v => v.chaine === c).sort((a, b) => a.titre.localeCompare(b.titre)).map(v => {
                const n = v.episodes.filter(e => dejaFaits.has(cleEpisode(v.id, e.n))).length
                return <option key={v.id} value={v.id}>{v.titre} ({n ? `${n} sur ${v.episodes.length}` : `${v.episodes.length} épisode${v.episodes.length > 1 ? 's' : ''}`})</option>
              })}
            </optgroup>
          ))}
        </Select>
      </Champ>
      {video && (
        <ul className="space-y-2" role="radiogroup" aria-label="Quel épisode">
          {video.episodes.map(e => {
            const cle = cleEpisode(video.id, e.n), oui = valeur === cle, dur = tropTot(e, classe)
            return (
              <li key={e.n} className={cx('rounded-xl border-2 bg-card', oui ? 'border-accent' : 'border-line/15')}>
                <button type="button" role="radio" aria-checked={oui} className="block w-full px-4 pb-2 pt-3 text-left"
                  onClick={() => onChange(oui ? null : { video: lienVideo(video.id), cle, domaine: e.domaine, avis: dur ? `Cet épisode se comprend plutôt ${des(e.classe)}.` : null })}>
                  <span className="mb-1.5 flex flex-wrap items-center gap-2">
                    {dejaFaits.has(cle) && <Chip tone="succes"><Check size={14} aria-hidden className="mr-1 inline" />Déjà eu</Chip>}
                    {e === suite && <Chip tone="now">{dejaFaits.size && video.id === commencee?.id ? 'La suite' : 'Pour commencer'}</Chip>}
                    <Chip tone="neutre">{e.domaine}</Chip>
                    <Chip tone={dur ? 'attention' : 'neutre'}>{des(e.classe)}</Chip>
                  </span>
                  <span className="block text-body font-semibold text-ink">{e.n}. {e.question}</span>
                  <span className="mt-0.5 block text-body-sm text-muted">{oui ? e.voir : e.titre}</span>
                  {e.attention && <span className="mt-1.5 flex items-start gap-1.5 text-body-sm text-ink"><TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />{e.attention}</span>}
                </button>
                <a href={`${lienVideo(video.id)}&t=${e.de}s`} target="_blank" rel="noreferrer" className="mx-4 mb-1 inline-flex min-h-[44px] items-center gap-1.5 text-body-sm font-semibold text-accent">
                  <Play size={15} aria-hidden /> Voir le passage, {minutage(e.de)} à {minutage(e.a)}
                </a>
              </li>
            )
          })}
        </ul>
      )}
      {video && prenom && !suite && <p className="text-body-sm text-muted">{prenom} a déjà eu tous les épisodes de son niveau dans cette vidéo.</p>}
    </div>
  )
}
