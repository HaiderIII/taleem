import { Suspense, lazy, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Button, Champ, Choix, Erreur, Input, Select, Textarea } from './ui'
import MacStatut from './MacStatut'
import { api } from '../lib/api'
import { useDonnees } from '../lib/useDonnees'
import { useSansSeance } from '../lib/sansSeance'
import { nomEleve, type EleveListe, type Fiche } from '../lib/types'
import ListeFiches from './ListeFiches'
import { aujourdhui } from '../lib/dates'
import { DUREES_FICHE, MATIERES, TYPES_FICHE, TYPES_FORMULAIRE, dureeLisible, estJourDeSeance, type Matiere, type TypeFiche } from '../../shared/scolaire'
import { idVideo } from '../../shared/video'
import type { ChoixFait } from './ChoixEpisode'

// La bibliothèque de vidéos se charge seulement quand on demande une fiche Découverte.
const ChoixEpisode = lazy(() => import('./ChoixEpisode'))

const TYPES = TYPES_FORMULAIRE.map(id => ({ id, label: TYPES_FICHE[id].label }))
const DUREES = [{ id: 'libre', label: 'Peu importe' }, ...DUREES_FICHE.map(m => ({ id: String(m), label: dureeLisible(m) }))]

/** Demander une fiche à Claude : le Mac la fabrique (LaTeX → PDF) et la dépose sur le site. */
export default function FormDemande({ eleveId, classeEleve, matieres, onEnvoyee, typeInitial = 'exercices' }: {
  eleveId?: string; classeEleve?: string; matieres?: Matiere[]; onEnvoyee?: () => void; typeInitial?: TypeFiche
}) {
  const { donnees: eleves } = useDonnees<EleveListe[]>(eleveId ? null : '/eleves')
  const [eleve, setEleve] = useState(eleveId ?? '')
  const [type, setType] = useState<TypeFiche>(typeInitial)
  const [matiere, setMatiere] = useState<Matiere | ''>(matieres?.[0] ?? '')
  const [notion, setNotion] = useState('')
  const [consignes, setConsignes] = useState('')
  const [video, setVideo] = useState('')
  const [depuis, setDepuis] = useState<'bibliotheque' | 'lien'>('bibliotheque')
  const [episode, setEpisode] = useState<ChoixFait | null>(null)
  const [sur, setSur] = useState(false)
  // null : pas touché, la valeur par défaut s'applique (voir plus bas).
  const [urgent, setUrgent] = useState<boolean | null>(null)
  const [duree, setDuree] = useState('libre')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [ok, setOk] = useState(false)

  // Matière par défaut : la première de l'élève choisi.
  const choisi = eleves?.find(e => e.id === eleve)
  useEffect(() => { if (choisi && !matiere && choisi.matieres[0]) setMatiere(choisi.matieres[0]) }, [choisi, matiere])

  // Les fiches déjà prêtes pour lui (réserve) : à imprimer tout de suite, sans attendre.
  const qui = eleveId ?? eleve
  const reserve = useDonnees<Fiche[]>(qui ? `/fiches?eleve=${qui}&statut=reserve` : null)
  // Découverte : les épisodes que cet élève a déjà eus, pour proposer la suite.
  const siennes = useDonnees<Fiche[]>(qui && type === 'decouverte' ? `/fiches?eleve=${qui}` : null)
  const dejaFaits = useMemo(() => new Set((siennes.donnees ?? []).flatMap(f => f.episode ?? [])), [siennes.donnees])
  const classe = classeEleve ?? choisi?.classe
  const parEpisode = type === 'decouverte' && depuis === 'bibliotheque'
  const choisirEpisode = (c: ChoixFait | null) => { setEpisode(c); setSur(false) }
  // Avec une durée demandée, seulement celles qui tiennent à peu près ce temps (± 1/3).
  // Une fiche de cours n'a pas de durée : c'est l'élève qui la garde pour réviser.
  const cours = type === 'cours'
  const decouverte = type === 'decouverte'
  // Le jour de séance, l'élève est là : la fiche est pour tout de suite. Une fiche de cours, elle, part à la maison.
  const { sans } = useSansSeance()
  const seance = estJourDeSeance(aujourdhui()) && !sans.includes(aujourdhui())
  const pourTouteSuite = urgent ?? (seance && !cours)
  const minutes = duree === 'libre' || cours ? null : Number(duree)
  const pretes = (reserve.donnees ?? []).filter(f =>
    (type === 'melange' || cours || decouverte ? f.type === type : f.type !== 'melange' && f.type !== 'cours' && f.type !== 'decouverte' && (!matiere || f.matiere === matiere)) &&
    (!cours || !matiere || f.matiere === matiere) &&
    (!minutes || (!!f.duree_min && Math.abs(f.duree_min - minutes) <= minutes / 3)))

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null); setOk(false)
    try {
      await api.post('/demandes', type === 'melange'
        ? { eleve_id: eleve, type, matiere: 'plusieurs', notion: '', consignes, urgent: pourTouteSuite, duree_min: minutes }
        : parEpisode
        ? { eleve_id: eleve, type, matiere: 'plusieurs', notion: episode?.domaine ?? '', video_url: episode?.video, episode: episode?.cle, avis: episode?.avis, confirme: sur, consignes, urgent: pourTouteSuite, duree_min: minutes }
        : decouverte
        ? { eleve_id: eleve, type, matiere: 'plusieurs', notion, video_url: video, consignes, urgent: pourTouteSuite, duree_min: minutes }
        : { eleve_id: eleve, type, matiere, notion, consignes, urgent: pourTouteSuite, duree_min: minutes })
      setNotion(''); setConsignes(''); setVideo(''); choisirEpisode(null); setUrgent(null); setDuree('libre'); setOk(true)
      onEnvoyee?.()
    } catch (err) {
      setErreur((err as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-5">
      <MacStatut />
      {!eleveId && (
        <Champ label="Pour qui">
          <Select value={eleve} onChange={e => { setEleve(e.target.value); setMatiere(''); choisirEpisode(null) }} required>
            <option value="">Choisir un élève</option>
            {eleves?.filter(e => e.actif).map(e => <option key={e.id} value={e.id}>{nomEleve(e)} ({e.classe})</option>)}
          </Select>
        </Champ>
      )}
      <div>
        <span className="mb-1.5 block text-label font-semibold">Quoi</span>
        <Choix label="Type de fiche" options={TYPES} value={type} onChange={v => v && setType(v)} />
        <p className="mt-1.5 text-micro text-muted">{TYPES_FICHE[type].aide}</p>
      </div>
      {decouverte && <Choix label="D’où vient la vidéo" options={[{ id: 'bibliotheque', label: 'Choisir dans la bibliothèque' }, { id: 'lien', label: 'Coller un lien' }]} value={depuis} onChange={v => v && setDepuis(v)} />}
      {parEpisode && (
        <Suspense fallback={<p className="text-body-sm text-muted">Chargement des vidéos…</p>}>
          <ChoixEpisode key={qui} prenom={choisi?.prenom} classe={classe} dejaFaits={dejaFaits} valeur={episode?.cle ?? null} onChange={choisirEpisode} />
        </Suspense>
      )}
      {parEpisode && episode?.avis && (
        <label className="flex min-h-[44px] items-start gap-3 rounded-lg bg-now/20 px-4 py-3">
          <input type="checkbox" checked={sur} onChange={e => setSur(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
          <span className="text-body text-ink"><span className="font-semibold">Peut-être trop compliqué{classe && ` pour la classe de ${classe}`}.</span> {episode.avis} Je suis sûr de mon choix.</span>
        </label>
      )}
      {decouverte && !parEpisode && <div className="grid gap-5 sm:grid-cols-2">
        <Champ label="Lien de la vidéo" aide={video.trim() && !idVideo(video) ? <span className="font-semibold text-ink">Ce n’est pas le lien d’une vidéo YouTube.</span> : 'Sur YouTube : Partager, puis Copier le lien. La vidéo doit avoir des sous-titres. Si elle est trop compliquée pour l’élève, Claude te le dit avant de faire la fiche.'}>
          <Input value={video} onChange={e => setVideo(e.target.value)} inputMode="url" autoComplete="off" placeholder="https://youtu.be/…" maxLength={300} required />
        </Champ>
        <Champ label="Domaine à faire découvrir" aide="Laisse vide pour que Claude le tire de la vidéo.">
          <Input value={notion} onChange={e => setNotion(e.target.value)} placeholder="Ex. physique : l’astrophysique" maxLength={200} />
        </Champ>
      </div>}
      {type !== 'melange' && !decouverte && <div className="grid gap-5 sm:grid-cols-2">
        <Champ label="Matière">
          <Select value={matiere} onChange={e => setMatiere(e.target.value as Matiere)} required>
            <option value="">Choisir</option>
            {(Object.keys(MATIERES) as Matiere[]).map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}
          </Select>
        </Champ>
        {cours
          ? <Champ label="Chapitre" aide="Laisse vide pour le chapitre que sa classe voit en ce moment.">
              <Input value={notion} onChange={e => setNotion(e.target.value)} placeholder="Ex. les fractions, le passé composé" maxLength={200} />
            </Champ>
          : <Champ label="Notion" aide="Laisse vide pour que Claude choisisse d’après le suivi.">
              <Input value={notion} onChange={e => setNotion(e.target.value)} placeholder="Ex. fractions, accord du participe passé" maxLength={200} />
            </Champ>}
      </div>}
      {!cours && <div>
        <span className="mb-1.5 block text-label font-semibold">Combien de temps l’occuper</span>
        <Choix label="Durée de la fiche" options={DUREES} value={duree} onChange={v => v && setDuree(v)} className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2" />
        <p className="mt-1.5 text-micro text-muted">{minutes
          ? `Claude dose la fiche pour ${dureeLisible(minutes)} de travail à son rythme${decouverte ? ', vidéo comprise' : ''}, avec un bonus si la fiche est finie avant.`
          : decouverte ? 'Sinon, 5 à 10 minutes de vidéo, puis 15 à 20 minutes d’exercices.'
          : 'Sinon, une fiche normale : 20 à 30 minutes, 10 à 20 pour un jeu.'}</p>
      </div>}
      {/* Les fiches de cours prêtes sont déjà rangées par chapitre dans l'onglet Cours. */}
      {pretes.length > 0 && !cours && (
        <section className="rounded-xl border-2 border-success/40 bg-success/5 px-4 pt-3" aria-label="Fiches déjà prêtes">
          <p className="text-body font-semibold text-ink">Déjà prête{pretes.length > 1 ? 's' : ''} pour {choisi ? choisi.prenom : 'cet élève'} : rien à attendre</p>
          <p className="text-body-sm text-muted">Claude les a préparées d’avance d’après son suivi. Sinon, demande une nouvelle fiche plus bas.</p>
          <ListeFiches fiches={pretes.slice(0, 3)} onChange={() => void reserve.recharger()} vide="" />
        </section>
      )}
      <Champ label="Précisions" aide={cours ? 'Ce que la classe a déjà vu du chapitre, ce qui pose problème…' : decouverte ? 'Un passage à garder ou à éviter, ce qui l’intéresse…' : 'Ce que tu as vu aujourd’hui, ce qui l’intéresse…'}>
        <Textarea value={consignes} onChange={e => setConsignes(e.target.value)} maxLength={2000}
          placeholder={decouverte ? 'Ex. seulement les 10 premières minutes. Aime les jeux vidéo.' : 'Ex. devoirs finis, adore le foot. Confond encore numérateur et dénominateur.'} />
      </Champ>
      <label className="flex min-h-[44px] items-start gap-3">
        <input type="checkbox" checked={pourTouteSuite} onChange={e => setUrgent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
        <span className="text-body">Pour tout de suite (passe avant les fiches d’avance){seance && !cours && <span className="block text-micro text-muted">Coché d’office le jour de séance.</span>}</span>
      </label>
      {erreur && <Erreur>{erreur}</Erreur>}
      {ok && <p className="text-body-sm font-semibold text-success" role="status">Demande envoyée. Tu peux suivre où elle en est juste en dessous ; elle arrivera ensuite dans « À imprimer ».</p>}
      <Button variant="primary" type="submit" disabled={envoi || !(eleveId || eleve) || (parEpisode ? !episode || (!!episode.avis && !sur) : decouverte ? !idVideo(video) : type !== 'melange' && !matiere)}>{envoi ? 'Envoi…' : 'Demander la fiche'}</Button>
    </form>
  )
}
