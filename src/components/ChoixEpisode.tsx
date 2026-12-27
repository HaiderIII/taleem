import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Play, TriangleAlert } from 'lucide-react'
import { Champ, Chip, Erreur, Input, Select, cx } from './ui'
import { useDonnees } from '../lib/useDonnees'
import { CLASSES, MATIERES, dureeLisible, type Matiere } from '../../shared/scolaire'
import { cleEpisode, lienVideo, minutage, rangClasse, type Episode, type RechercheVideos, type VideoIndexee, type VideoResumee } from '../../shared/video'

/** « dès le CM1 », « dès la 6e », « dès la terminale ». */
const des = (c: string) => `dès ${/^C[PEM]/.test(c) ? 'le' : 'la'} ${c === 'Tle' ? 'terminale' : c}`
const MATIERES_VIDEO: Matiere[] = ['maths', 'physique', 'svt', 'techno', 'histoire', 'ses', 'philo', 'francais', 'plusieurs']

export interface ChoixFait { video: string; cle: string; domaine: string; avis: string | null }

/** L'épisode demande-t-il une classe au-dessus de celle de l'élève ? */
const tropTot = (e: Episode, classe?: string) => !!classe && rangClasse(e.classe) > rangClasse(classe)

/**
 * La bibliothèque de vidéos : on cherche une vidéo (mot, chaîne, matière, niveau) ou on reprend
 * celle déjà commencée avec l'élève, puis on choisit un épisode (une question, une idée).
 */
export default function ChoixEpisode({ prenom, classe, dejaFaits, valeur, onChange }: {
  prenom?: string; classe?: string; dejaFaits: Set<string>; valeur: string | null; onChange: (c: ChoixFait | null) => void
}) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  const ouvrir = (id: string | null) => { setOuverte(id); onChange(null) }
  return ouverte
    ? <Episodes id={ouverte} prenom={prenom} classe={classe} dejaFaits={dejaFaits} valeur={valeur} onChange={onChange} onRetour={() => ouvrir(null)} />
    : <Recherche classe={classe} prenom={prenom} dejaFaits={dejaFaits} onOuvrir={ouvrir} />
}

function Recherche({ prenom, classe, dejaFaits, onOuvrir }: { prenom?: string; classe?: string; dejaFaits: Set<string>; onOuvrir: (id: string) => void }) {
  const [q, setQ] = useState('')
  const [mots, setMots] = useState('')
  const [chaine, setChaine] = useState('')
  const [matiere, setMatiere] = useState('')
  const [niveau, setNiveau] = useState(true)
  const [tout, setTout] = useState(false)
  // On cherche quand le bénévole s'arrête d'écrire, pas à chaque lettre.
  useEffect(() => { const t = setTimeout(() => setMots(q.trim()), 300); return () => clearTimeout(t) }, [q])

  const params = new URLSearchParams()
  if (mots) params.set('q', mots)
  if (chaine) params.set('chaine', chaine)
  if (matiere) params.set('matiere', matiere)
  if (niveau && classe) params.set('rang', String(rangClasse(classe)))
  const { donnees, erreur } = useDonnees<RechercheVideos>(`/videos?${params}`)

  // Ses vidéos commencées : combien d'épisodes déjà eus dans chacune.
  const eus = useMemo(() => { const m = new Map<string, number>(); for (const k of dejaFaits) { const id = k.split(':')[0]; m.set(id, (m.get(id) ?? 0) + 1) } return m }, [dejaFaits])
  const ids = [...eus.keys()].slice(0, 10).join(',')
  const siennes = useDonnees<RechercheVideos>(ids ? `/videos?ids=${ids}` : null)
  const commencees = ids ? (siennes.donnees?.videos ?? []).filter(v => (eus.get(v.id) ?? 0) < v.nb) : []

  const carte = (v: VideoResumee) => (
    <li key={v.id}>
      <button type="button" onClick={() => onOuvrir(v.id)} className="block w-full rounded-xl border-2 border-line/15 bg-card px-4 py-3 text-left transition-colors duration-court hover:border-line/50">
        <span className="block text-body font-semibold text-ink [overflow-wrap:anywhere]">{v.titre}</span>
        <span className="mt-0.5 block text-body-sm text-muted">{v.chaine} · {dureeLisible(Math.max(1, Math.round(v.duree_s / 60)))} · {eus.get(v.id) ? `${eus.get(v.id)} sur ${v.nb} épisodes déjà eus` : `${v.nb} épisode${v.nb > 1 ? 's' : ''}`} · {des(CLASSES[v.rang_min])}</span>
        {v.sujet && <span className="mt-1 block text-body-sm text-ink">{v.sujet}</span>}
      </button>
    </li>
  )
  return (
    <div className="space-y-4">
      {commencees.length > 0 && (
        <section aria-label="Vidéos commencées">
          <p className="mb-2 text-label font-semibold text-ink">{prenom ? `Reprendre avec ${prenom}` : 'Reprendre'}</p>
          <ul className="space-y-2">{commencees.map(carte)}</ul>
        </section>
      )}
      <Champ label="Chercher une vidéo"><Input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Ex. trou noir, probabilités, fourmis" maxLength={100} /></Champ>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label="Chaîne">
          <Select value={chaine} onChange={e => setChaine(e.target.value)}>
            <option value="">Toutes</option>
            {donnees?.chaines.map(c => <option key={c.chaine} value={c.chaine}>{c.chaine} ({c.n})</option>)}
          </Select>
        </Champ>
        <Champ label="Matière">
          <Select value={matiere} onChange={e => setMatiere(e.target.value)}>
            <option value="">Toutes</option>
            {MATIERES_VIDEO.map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}
          </Select>
        </Champ>
      </div>
      {classe && (
        <label className="flex min-h-[44px] items-center gap-3">
          <input type="checkbox" checked={niveau} onChange={e => setNiveau(e.target.checked)} className="h-5 w-5 shrink-0" />
          <span className="text-body">Seulement celles qui ont un épisode à son niveau ({classe})</span>
        </label>
      )}
      {erreur && <Erreur>{erreur}</Erreur>}
      {donnees && (
        <>
          <p className="text-body-sm text-muted" role="status">{donnees.total === 0 ? 'Aucune vidéo : essaie un autre mot, ou enlève un filtre.' : `${donnees.total} vidéo${donnees.total > 1 ? 's' : ''}${donnees.total > donnees.videos.length ? ', les plus récentes d’abord' : ''}`}</p>
          <ul className="space-y-2">{donnees.videos.slice(0, tout ? undefined : 6).map(carte)}</ul>
          {!tout && donnees.videos.length > 6 && <button type="button" onClick={() => setTout(true)} className="min-h-[44px] text-body-sm font-semibold text-accent">Voir plus de vidéos</button>}
        </>
      )}
    </div>
  )
}

function Episodes({ id, prenom, classe, dejaFaits, valeur, onChange, onRetour }: {
  id: string; prenom?: string; classe?: string; dejaFaits: Set<string>; valeur: string | null; onChange: (c: ChoixFait | null) => void; onRetour: () => void
}) {
  const { donnees: video, erreur } = useDonnees<VideoIndexee>(`/videos/${id}`)
  const commencee = video?.episodes.some(e => dejaFaits.has(cleEpisode(id, e.n)))
  const suite = video?.episodes.find(e => !dejaFaits.has(cleEpisode(id, e.n)) && !tropTot(e, classe))
  return (
    <div className="space-y-3">
      <button type="button" onClick={onRetour} className="inline-flex min-h-[44px] items-center gap-1.5 text-body-sm font-semibold text-accent"><ArrowLeft size={16} aria-hidden /> Autres vidéos</button>
      {erreur && <Erreur>{erreur}</Erreur>}
      {video && (
        <>
          <div>
            <p className="text-title font-semibold text-ink [overflow-wrap:anywhere]">{video.titre}</p>
            <p className="text-body-sm text-muted">{video.chaine}. {video.sujet}</p>
          </div>
          <ul className="space-y-2" role="radiogroup" aria-label="Quel épisode">
            {video.episodes.map(e => {
              const cle = cleEpisode(id, e.n), oui = valeur === cle, dur = tropTot(e, classe)
              return (
                <li key={e.n} className={cx('rounded-xl border-2 bg-card', oui ? 'border-accent' : 'border-line/15')}>
                  <button type="button" role="radio" aria-checked={oui} className="block w-full px-4 pb-2 pt-3 text-left"
                    onClick={() => onChange(oui ? null : { video: lienVideo(id), cle, domaine: e.domaine, avis: dur ? `Cet épisode se comprend plutôt ${des(e.classe)}.` : null })}>
                    <span className="mb-1.5 flex flex-wrap items-center gap-2">
                      {dejaFaits.has(cle) && <Chip tone="succes"><Check size={14} aria-hidden className="mr-1 inline" />Déjà eu</Chip>}
                      {e === suite && <Chip tone="now">{commencee ? 'La suite' : 'Pour commencer'}</Chip>}
                      <span className="rounded-md bg-sunken px-2 py-0.5 text-body-sm font-semibold text-muted">{e.domaine}</span>
                      <Chip tone={dur ? 'attention' : 'neutre'}>{des(e.classe)}</Chip>
                    </span>
                    <span className="block text-body font-semibold text-ink">{e.n}. {e.question}</span>
                    <span className="mt-0.5 block text-body-sm text-muted">{oui ? e.voir : e.titre}</span>
                    {e.attention && <span className="mt-1.5 flex items-start gap-1.5 text-body-sm text-ink"><TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />{e.attention}</span>}
                  </button>
                  <a href={`${lienVideo(id)}&t=${e.de}s`} target="_blank" rel="noreferrer" className="mx-4 mb-1 inline-flex min-h-[44px] items-center gap-1.5 text-body-sm font-semibold text-accent">
                    <Play size={15} aria-hidden /> Voir le passage, {minutage(e.de)} à {minutage(e.a)}
                  </a>
                </li>
              )
            })}
          </ul>
          {prenom && !suite && <p className="text-body-sm text-muted">{video.episodes.some(e => !tropTot(e, classe)) ? `${prenom} a déjà eu tous les épisodes de son niveau dans cette vidéo.` : `Aucun épisode de cette vidéo n’est du niveau de ${prenom}.`}</p>}
        </>
      )}
    </div>
  )
}
