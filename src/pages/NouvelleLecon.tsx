import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Clock, Zap } from 'lucide-react'
import { Button, Champ, Chargement, Choix, Erreur, Input, Page, PageHeader, cx } from '../components/ui'
import { Etape } from '../components/Etape'
import { PhotosLocales } from '../components/Photos'
import MacStatut from '../components/MacStatut'
import { ClasseChip } from '../components/Teintes'
import { api } from '../lib/api'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type Dossier } from '../lib/types'
import { MATIERES, type Matiere } from '../../shared/scolaire'

/**
 * Contrôler une leçon, en trois gestes sur le téléphone : la photo de la leçon, la
 * matière, et pour quand. Claude prépare une interrogation sur cette leçon.
 */
export default function NouvelleLecon() {
  const { id = '' } = useParams()
  const naviguer = useNavigate()
  const { donnees: d, erreur: erreurDossier } = useDonnees<Dossier>(`/eleves/${id}`)
  const [photos, setPhotos] = useState<File[]>([])
  const [matiere, setMatiere] = useState<Matiere | null>(null)
  const [titre, setTitre] = useState('')
  const [maintenant, setMaintenant] = useState(true)
  const [envoi, setEnvoi] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [toutes, setToutes] = useState(false)

  if (erreurDossier) return <Page><PageHeader section="eleves" /><Erreur>{erreurDossier}</Erreur></Page>
  if (!d) return <Page><PageHeader section="eleves" /><Chargement /></Page>
  const e = d.eleve
  // Ses matières d'abord, puis les autres.
  const ordre = [...e.matieres, ...(Object.keys(MATIERES) as Matiere[]).filter(m => !e.matieres.includes(m) && m !== 'plusieurs')]
  const manque = !photos.length ? 'Il manque la photo de la leçon.' : !matiere ? 'Choisis la matière.' : null

  async function envoyer() {
    setErreur(null)
    try {
      setEnvoi('Création de la leçon…')
      const { id: lecon } = await api.post<{ id: string }>('/lecons', { eleve_id: e.id, matiere, titre })
      for (const [i, p] of photos.entries()) {
        setEnvoi(photos.length > 1 ? `Envoi de la photo ${i + 1} sur ${photos.length}…` : 'Envoi de la photo…')
        const f = new FormData()
        f.set('photo', p)
        await api.form(`/lecons/${lecon}/photos`, f)
      }
      setEnvoi('Demande du contrôle…')
      await api.post(`/lecons/${lecon}/demande`, { type: 'controle', urgent: maintenant })
      naviguer(`/lecons/${lecon}`, { replace: true })
    } catch (err) {
      setErreur((err as Error).message)
      setEnvoi(null)
    }
  }

  return (
    <Page>
      <PageHeader section="eleves" title="Contrôler une leçon"
        subtitle={<>Pour <Link to={`/eleves/${e.id}`} className="font-semibold text-accent">{nomEleve(e)}</Link> <ClasseChip classe={e.classe} filiere={e.filiere} />. Claude lit la leçon et prépare une petite interrogation à imprimer, avec le corrigé pour toi.</>} />

      <Etape n={1} titre="Prends la leçon en photo" etat={photos.length ? 'fait' : 'actuel'}
        aide="Toute la leçon à apprendre, une page par photo, à plat et bien lisible.">
        <PhotosLocales photos={photos} onChange={setPhotos} libelle="Prendre la photo" encore="Ajouter une page" />
      </Etape>

      <Etape n={2} titre="C’est en quelle matière ?" etat={matiere ? 'fait' : photos.length ? 'actuel' : 'avenir'}>
        {/* Ses matières d'abord ; les autres sur demande, pour ne pas faire défiler 15 boutons. */}
        <Choix label="Matière" options={(toutes || !e.matieres.length ? ordre : ordre.filter(m => e.matieres.includes(m) || m === matiere)).map(m => ({ id: m, label: MATIERES[m] }))} value={matiere} onChange={setMatiere} />
        {!toutes && e.matieres.length > 0 && (
          <button type="button" onClick={() => setToutes(true)} className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">Une autre matière</button>
        )}
        <Champ label="Le titre de la leçon (facultatif)">
          <Input value={titre} onChange={ev => setTitre(ev.target.value)} maxLength={200} placeholder="Ex. Le passé composé, les fractions" />
        </Champ>
      </Etape>

      <Etape n={3} titre="Le contrôle, c’est quand ?" etat={manque ? 'avenir' : 'actuel'}>
        <div role="radiogroup" aria-label="Quand" className="grid gap-3 sm:grid-cols-2">
          <Carte actif={maintenant} onClick={() => setMaintenant(true)} icone={<Zap size={20} aria-hidden />}
            titre="Maintenant" texte="L’élève est là : le contrôle passe en tête de file et arrive en 2 minutes environ." />
          <Carte actif={!maintenant} onClick={() => setMaintenant(false)} icone={<Clock size={20} aria-hidden />}
            titre="À la prochaine séance" texte="Le contrôle sera prêt à imprimer la prochaine fois." />
        </div>
        <MacStatut compact />
      </Etape>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-3 z-20 mt-2 space-y-2 rounded-xl border border-line/15 bg-card/95 p-3 shadow-sm backdrop-blur-sm">
        {erreur && <Erreur>{erreur}</Erreur>}
        <Button variant="primary" className="w-full" disabled={!!manque || !!envoi} onClick={() => void envoyer()}>
          {envoi ?? 'Préparer le contrôle'}
        </Button>
        {manque && !envoi && <p className="text-center text-micro text-muted">{manque}</p>}
      </div>
    </Page>
  )
}

function Carte({ actif, onClick, icone, titre, texte }: { actif: boolean; onClick: () => void; icone: React.ReactNode; titre: string; texte: string }) {
  return (
    <button type="button" role="radio" aria-checked={actif} onClick={onClick}
      className={cx(
        'flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors duration-court ease-doux',
        actif ? 'border-accent bg-accent/5' : 'border-line/15 bg-card hover:border-line/40',
      )}>
      <span className={cx('mt-0.5 shrink-0', actif ? 'text-accent' : 'text-muted')}>{icone}</span>
      <span>
        <span className="block text-body font-semibold text-ink">{titre}</span>
        <span className="mt-0.5 block text-body-sm text-muted">{texte}</span>
      </span>
    </button>
  )
}
