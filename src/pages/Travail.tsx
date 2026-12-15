import { useCallback, useEffect, useMemo, useState } from 'react'
import Enregistre from '../components/Enregistre'
import { nomTravail } from './Travaux'
import { ClasseChip, MatiereChip } from '../components/Teintes'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { Block, Button, Champ, Chargement, Chip, Erreur, Input, Page, PageHeader, Select, Textarea, Vide, TexteLong } from '../components/ui'
import { AjoutPhotos, Vignettes } from '../components/Photos'
import { api } from '../lib/api'
import { dateLongue } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe, type Travail as T } from '../lib/types'
import { ORIGINES } from '../../shared/scolaire'

/** Un travail : l'énoncé, puis la copie de chaque élève qui l'a fait. */
export default function Travail() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const naviguer = useNavigate()
  const { donnees: t, erreur, recharger } = useDonnees<T>(`/travaux/${id}`)
  const { donnees: eleves } = useDonnees<EleveListe[]>('/eleves')
  const [titre, setTitre] = useState('')
  const [bravo, setBravo] = useState(false)
  const finBravo = useCallback(() => setBravo(false), [])
  useEffect(() => { setTitre(t?.titre ?? '') }, [t?.titre])

  const parEleve = useMemo(() => {
    const m = new Map<string, NonNullable<T['copies']>>()
    t?.copies?.forEach(c => m.set(c.eleve_id, [...(m.get(c.eleve_id) ?? []), c]))
    return [...m.entries()]
  }, [t])

  if (erreur) return <Page><PageHeader section="travaux" /><Erreur>{erreur}</Erreur></Page>
  if (!t) return <Page><PageHeader section="travaux" /><Chargement /></Page>

  return (
    <Page>
      {bravo && <Enregistre texte="Enregistré" onFin={finBravo} />}
      <PageHeader section="travaux" title={nomTravail(t)}
        subtitle={<span className="flex flex-wrap items-center gap-2">
          <Chip tone={t.origine === 'controle' ? 'attention' : 'neutre'}>{ORIGINES[t.origine]}</Chip>
          <MatiereChip matiere={t.matiere} />
          <span className="first-letter:uppercase">{dateLongue(t.date)}</span>
          {t.par && <span className="text-micro">déposé par {t.par}</span>}
        </span>} />

      <Block title="Titre">
        <form className="flex flex-wrap items-end gap-2" onSubmit={async e => {
          e.preventDefault()
          if (titre.trim() === t.titre) return setBravo(true)
          await api.patch(`/travaux/${t.id}`, { titre: titre.trim() }); recharger(); setBravo(true)
        }}>
          <div className="min-w-0 flex-1"><Input value={titre} onChange={e => setTitre(e.target.value)} placeholder="Ex. exercices 3 et 6 p. 24, les fractions" maxLength={200} aria-label="Titre du travail" /></div>
          <Button variant="primary" type="submit">Enregistrer</Button>
        </form>
      </Block>

      <Block title="L’énoncé" aside={t.enonces.length ? `${t.enonces.length} photo${t.enonces.length > 1 ? 's' : ''}` : undefined}>
        <p className="mb-3 text-body-sm text-muted">La consigne ou la page du livre, une seule fois pour tous les élèves.</p>
        {t.enonces.length > 0 && (
          <ul className="mb-4 flex flex-wrap gap-3">
            {t.enonces.map(e => (
              <li key={e} className="space-y-1">
                <Vignettes urls={[{ url: `/api/enonces/${e}/image`, alt: 'Énoncé' }]} />
                <button type="button" className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-attention" onClick={() => { if (confirm('Retirer cette photo ?')) void api.delete(`/enonces/${e}`).then(recharger) }}>Retirer</button>
              </li>
            ))}
          </ul>
        )}
        <AjoutPhotos variant="secondary" libelle="Photographier l’énoncé" onFini={recharger} envoyer={photo => {
          const fd = new FormData(); fd.set('photo', photo)
          return api.form(`/travaux/${t.id}/enonces`, fd)
        }} />
      </Block>

      <Block title="Les copies des élèves">
        {parEleve.length === 0 ? <Vide>Pas encore de copie. Ajoute ci-dessous celle de chaque élève qui a fait ce travail.</Vide> : (
          <ul className="space-y-6">
            {parEleve.map(([eleveId, copies]) => (
              <li key={eleveId} className="apparait">
                <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link to={`/eleves/${eleveId}?tab=copies`} className="inline-flex min-h-[44px] items-center text-body font-semibold text-ink no-underline hover:text-accent">{nomEleve(copies[0])}</Link>
                  <ClasseChip classe={copies[0].classe} />
                  {copies.find(c => c.note_ecole)?.note_ecole && <Chip tone="now">Note : {copies.find(c => c.note_ecole)!.note_ecole}</Chip>}
                </p>
                {copies.find(c => c.commentaire)?.commentaire && <p className="mb-2 text-body-sm">{copies.find(c => c.commentaire)!.commentaire}</p>}
                <ul className="flex flex-wrap gap-3">
                  {copies.map(c => <CopieVignette key={c.id} c={c} eleves={eleves ?? []} recharger={recharger} />)}
                </ul>
                {copies.filter(c => c.analyse).map(c => (
                  <TexteLong key={c.id} className="mt-3">{c.analyse!}</TexteLong>
                ))}
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block title="Ajouter la copie d’un élève">
        <AjoutCopie travail={t} eleves={eleves ?? []} eleveDefaut={params.get('eleve')} recharger={recharger} />
      </Block>

      <Block title="Supprimer ce travail">
        <p className="mb-3 text-body-sm text-muted">L’énoncé et toutes les copies de ce travail seront effacés.</p>
        <Button variant="danger" onClick={() => { if (confirm('Supprimer ce travail et toutes ses photos ?')) void api.delete(`/travaux/${t.id}`).then(() => naviguer('/travaux')) }}>
          <Trash2 size={16} aria-hidden /> Supprimer
        </Button>
      </Block>
    </Page>
  )
}

function CopieVignette({ c, eleves, recharger }: { c: NonNullable<T['copies']>[number]; eleves: EleveListe[]; recharger: () => void }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <li className="space-y-1">
      <Vignettes urls={[{ url: `/api/copies/${c.id}/image`, alt: `Copie de ${c.prenom}` }]} />
      <button type="button" className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent" onClick={() => setOuvert(o => !o)}>{ouvert ? 'Fermer' : 'Modifier'}</button>
      {ouvert && (
        <div className="w-56 space-y-2 rounded-lg border border-line/15 p-2">
          <Select aria-label="C’est la copie de" value={c.eleve_id} onChange={e => void api.patch(`/copies/${c.id}`, { eleve_id: e.target.value }).then(recharger)}>
            {eleves.map(e => <option key={e.id} value={e.id}>{nomEleve(e)}</option>)}
          </Select>
          <Button variant="danger" className="w-full" onClick={() => { if (confirm('Supprimer cette photo ?')) void api.delete(`/copies/${c.id}`).then(recharger) }}>
            <Trash2 size={16} aria-hidden /> Supprimer
          </Button>
        </div>
      )}
    </li>
  )
}

function AjoutCopie({ travail, eleves, eleveDefaut, recharger }: { travail: T; eleves: EleveListe[]; eleveDefaut: string | null; recharger: () => void }) {
  const [eleve, setEleve] = useState(eleveDefaut ?? '')
  const [note, setNote] = useState('')
  const [commentaire, setCommentaire] = useState('')
  const [fait, setFait] = useState<string | null>(null)
  const choisi = eleves.find(e => e.id === eleve)
  return (
    <div className="space-y-5">
      <Champ label="C’est la copie de">
        <Select value={eleve} onChange={e => { setEleve(e.target.value); setFait(null) }}>
          <option value="">Choisir un élève</option>
          {eleves.filter(e => e.actif).map(e => <option key={e.id} value={e.id}>{nomEleve(e)} ({e.classe})</option>)}
        </Select>
      </Champ>
      <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
        <Champ label="Note" aide={travail.origine === 'controle' ? 'La note du contrôle.' : 'S’il y en a une.'}>
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder="Ex. 12/20, A, B+" maxLength={30} />
        </Champ>
        <Champ label="Ce que tu as remarqué" aide="Facultatif : fait seul ou aidé, temps passé, où ça a bloqué.">
          <Textarea rows={2} value={commentaire} onChange={e => setCommentaire(e.target.value)} maxLength={1000} />
        </Champ>
      </div>
      <AjoutPhotos desactive={!eleve} libelle={choisi ? `Photographier la copie de ${choisi.prenom}` : 'Choisis d’abord un élève'} envoyer={photo => {
        if (!eleve) return Promise.reject(new Error('choisis l’élève.'))
        const fd = new FormData()
        fd.set('eleve_id', eleve); fd.set('travail_id', travail.id); fd.set('photo', photo)
        if (note) fd.set('note_ecole', note)
        if (commentaire) fd.set('commentaire', commentaire)
        return api.form('/copies', fd)
      }} onFini={() => { if (choisi) setFait(choisi.prenom); setNote(''); setCommentaire(''); recharger() }} />
      {fait && <p role="status" className="text-body-sm font-semibold text-success">Copie de {fait} ajoutée. Tu peux choisir un autre élève qui a fait le même travail.</p>}
    </div>
  )
}
