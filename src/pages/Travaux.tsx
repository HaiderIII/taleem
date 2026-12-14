import { useMemo, useState, type FormEvent } from 'react'
import { MatiereChip } from '../components/Teintes'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, ScanLine } from 'lucide-react'
import EnvoiFiches from '../components/EnvoiFiches'
import { Block, Button, Champ, Chargement, Chip, Choix, Erreur, Input, Page, PageHeader, Select, Vide } from '../components/ui'
import { Vignettes } from '../components/Photos'
import { api } from '../lib/api'
import { aujourdhui, dateLongue } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe, type Travail } from '../lib/types'
import { MATIERES, ORIGINES, type Matiere, type Origine } from '../../shared/scolaire'

const OPTIONS_ORIGINE = (['cours', 'devoirs', 'controle', 'fiche', 'autre'] as Origine[]).map(id => ({ id, label: ORIGINES[id] }))

export default function Travaux() {
  const [params] = useSearchParams()
  const [ajout, setAjout] = useState(params.has('nouveau'))
  const { donnees, erreur, recharger } = useDonnees<Travail[]>('/travaux')
  const [fiches, setFiches] = useState(false)

  const parDate = useMemo(() => {
    const m = new Map<string, Travail[]>()
    donnees?.forEach(t => m.set(t.date, [...(m.get(t.date) ?? []), t]))
    return [...m.entries()]
  }, [donnees])

  return (
    <Page>
      <PageHeader section="travaux"
        subtitle="Les photos de ce que les élèves ont fait : en classe, en devoirs, en contrôle. L’énoncé une fois, puis la copie de chaque élève. Claude les lit pour connaître leur niveau et ce qu’ils voient en classe."
        actions={!ajout && !fiches && <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setAjout(true)}><Plus size={18} aria-hidden /> Déposer un travail</Button>
          <Button onClick={() => setFiches(true)}><ScanLine size={18} aria-hidden /> Ranger des fiches faites</Button>
        </div>} />
      {fiches && <Block title="Ranger des fiches faites" aside={<button type="button" className="min-h-[44px] font-semibold text-accent" onClick={() => setFiches(false)}>Fermer</button>}>
        <EnvoiFiches onFini={() => void recharger()} /></Block>}
      {ajout && <Block title="Nouveau travail"><NouveauTravail eleveId={params.get('eleve')} onAnnuler={() => setAjout(false)} /></Block>}
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : parDate.length === 0 ? (!ajout && <Vide>Aucun travail déposé pour l’instant.</Vide>) : parDate.map(([date, travaux]) => (
        <Block key={date} title={<span className="first-letter:uppercase">{dateLongue(date)}</span>}>
          <ul className="space-y-5">
            {travaux.map(t => <LigneTravail key={t.id} t={t} />)}
          </ul>
        </Block>
      ))}
    </Page>
  )
}

function LigneTravail({ t }: { t: Travail }) {
  const copies = t.copies ?? []
  const eleves = [...new Map(copies.map(c => [c.eleve_id, c])).values()]
  const lues = copies.filter(c => c.analyse).length
  return (
    <li className="apparait">
      <Link to={`/travaux/${t.id}`} className="group -mx-3 block rounded-lg px-3 py-2 no-underline transition-colors duration-court hover:bg-sunken">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={t.origine === 'controle' ? 'attention' : t.origine === 'fiche' ? 'accent' : 'neutre'}>{ORIGINES[t.origine]}</Chip>
          <MatiereChip matiere={t.matiere} />
          <span className="text-body font-semibold text-ink group-hover:text-accent">{t.titre || 'Sans titre'}</span>
        </div>
        <p className="mt-1 text-body-sm text-muted">
          {eleves.length ? eleves.map(nomEleve).join(', ') : 'Aucune copie d’élève pour l’instant'}
          {copies.length > 0 && ` · ${lues === copies.length ? 'lu par Claude' : `${copies.length - lues} photo${copies.length - lues > 1 ? 's' : ''} à lire`}`}
        </p>
      </Link>
      {t.enonces.length > 0 && <div className="mt-2"><Vignettes petit urls={t.enonces.slice(0, 6).map(id => ({ url: `/api/enonces/${id}/image`, alt: 'Énoncé' }))} /></div>}
    </li>
  )
}

/** Le début du dépôt : d'où vient le travail, la matière, la date, un titre. La suite se fait sur la page du travail. */
export function NouveauTravail({ eleveId, onAnnuler }: { eleveId?: string | null; onAnnuler?: () => void }) {
  const naviguer = useNavigate()
  const { donnees: eleves } = useDonnees<EleveListe[]>('/eleves')
  const eleve = eleves?.find(e => e.id === eleveId)
  const [origine, setOrigine] = useState<Origine>('cours')
  const [matiere, setMatiere] = useState<Matiere | ''>('')
  const [date, setDate] = useState(aujourdhui)
  const [titre, setTitre] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null)
    try {
      const { id } = await api.post<{ id: string }>('/travaux', { origine, matiere, date, titre })
      naviguer(`/travaux/${id}${eleveId ? `?eleve=${eleveId}` : ''}`)
    } catch (err) {
      setErreur((err as Error).message); setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-5">
      {eleve && <p className="text-body-sm text-muted">Pour {nomEleve(eleve)} (tu pourras ajouter d’autres élèves qui ont fait le même travail).</p>}
      <div>
        <span className="mb-1.5 block text-label font-semibold">D’où vient ce travail</span>
        <Choix label="Origine" options={OPTIONS_ORIGINE} value={origine} onChange={v => v && setOrigine(v)} />
      </div>
      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
        <Champ label="Matière">
          <Select value={matiere} onChange={e => setMatiere(e.target.value as Matiere)} required>
            <option value="">Choisir</option>
            {(Object.keys(MATIERES) as Matiere[]).map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}
          </Select>
        </Champ>
        <Champ label="Date"><Input type="date" value={date} max={aujourdhui()} onChange={e => setDate(e.target.value)} required /></Champ>
      </div>
      <Champ label="De quoi s’agit-il" aide="Ce qui aidera à le retrouver : exercices, page, chapitre.">
        <Input value={titre} onChange={e => setTitre(e.target.value)} placeholder="Ex. exercices 12 à 15 p. 84, les fractions" maxLength={200} />
      </Champ>
      {erreur && <Erreur>{erreur}</Erreur>}
      <div className="flex gap-2">
        <Button variant="primary" type="submit" disabled={envoi || !matiere}>{envoi ? 'Création…' : 'Continuer : les photos'}</Button>
        {onAnnuler && <Button type="button" variant="ghost" onClick={onAnnuler}>Annuler</Button>}
      </div>
    </form>
  )
}
