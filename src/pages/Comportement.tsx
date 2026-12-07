import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Block, Chargement, Choix, Erreur, Page, PageHeader, Pastille, Select, Tabs, Textarea, Vide, TON_COULEUR, useTabParam } from '../components/ui'
import DateSeance from '../components/DateSeance'
import { Avatar, ClasseChip } from '../components/Teintes'
import NotePassation from '../components/NotePassation'
import { api } from '../lib/api'
import { aujourdhui, dateLongue, decaler } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type LigneSeance } from '../lib/types'
import { COULEURS, type Couleur } from '../../shared/scolaire'

const OPTIONS = (Object.keys(COULEURS) as Couleur[]).map(id => ({ id, label: COULEURS[id].label }))
const ONGLETS = ['seance', 'notes'] as const

export default function Comportement() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('seance', ONGLETS)
  return (
    <Page>
      <PageHeader section="comportement" subtitle="Une couleur par élève et par séance, et une note pour le bénévole qui le suivra la prochaine fois." />
      <Tabs tabs={[{ id: 'seance', label: 'Séance' }, { id: 'notes', label: 'Toutes les notes' }]} value={onglet} onChange={setOnglet} />
      {onglet === 'seance' ? <Seance /> : <Notes />}
    </Page>
  )
}

function Seance() {
  const [date, setDate] = useState(aujourdhui)
  const { donnees, erreur, setDonnees } = useDonnees<LigneSeance[]>(`/seance?date=${date}`)
  const presents = donnees?.filter(e => e.presence === 'present' || e.presence === 'retard') ?? []
  const liste = presents.length ? presents : donnees ?? []

  return (
    <>
      <DateSeance date={date} onChange={setDate} />
      <p className="mb-6 text-body-sm text-muted">
        {COULEURS.vert.label} : {COULEURS.vert.sens.toLowerCase()}. {COULEURS.orange.label} : {COULEURS.orange.sens.toLowerCase()}. {COULEURS.rouge.label} : {COULEURS.rouge.sens.toLowerCase()}.
      </p>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : donnees.length === 0 ? <Vide>Aucun élève pour l’instant.</Vide> : (
        <>
          {!presents.length && <p className="mb-4 text-body-sm text-muted">L’appel n’est pas fait : tous les élèves sont affichés. <Link to="/presences" className="font-semibold text-accent">Faire l’appel</Link></p>}
          {liste.map(e => (
            <FicheEleve key={`${e.id}-${date}`} e={e} date={date}
              majLocale={(c, n) => setDonnees(l => l?.map(x => x.id === e.id ? { ...x, couleur: c, note: n } : x) ?? null)} />
          ))}
        </>
      )}
    </>
  )
}

function FicheEleve({ e, date, majLocale }: { e: LigneSeance; date: string; majLocale: (c: Couleur | null, n: string) => void }) {
  const [note, setNote] = useState(e.note ?? '')
  const [etat, setEtat] = useState<'' | 'envoi' | 'ok' | string>('')

  async function enregistrer(couleur: Couleur | null, texte: string) {
    majLocale(couleur, texte)
    setEtat('envoi')
    try {
      await api.put('/comportements', { eleve_id: e.id, date, couleur, note: texte })
      setEtat('ok')
    } catch (err) {
      setEtat((err as Error).message)
    }
  }

  return (
    <Block title={<Link to={`/eleves/${e.id}`} className="inline-flex items-center gap-3 text-ink no-underline hover:text-accent"><Avatar prenom={e.prenom} classe={e.classe} />{nomEleve(e)} <ClasseChip classe={e.classe} /></Link>}
      aside={etat === 'envoi' ? 'Enregistrement…' : etat === 'ok' ? 'Enregistré' : ''}>
      <div className="space-y-4">
        {e.precedente && <NotePassation n={e.precedente} />}
        <Choix label={`Comportement de ${e.prenom}`} options={OPTIONS} value={e.couleur} tons={TON_COULEUR}
          onChange={c => void enregistrer(c, note)} />
        <label className="block">
          <span className="mb-1.5 block text-label font-semibold">Pour le prochain bénévole</span>
          <Textarea value={note} onChange={ev => setNote(ev.target.value)} onBlur={() => note !== (e.note ?? '') && void enregistrer(e.couleur, note)}
            placeholder="Ce qu’il a fait, où il bloque, ce qui a marché, ce qu’il reste à finir…" maxLength={2000} />
        </label>
        {etat && etat !== 'envoi' && etat !== 'ok' && <Erreur>Pas enregistré : {etat}</Erreur>}
      </div>
    </Block>
  )
}

interface LigneNote { eleve_id: string; prenom: string; initiale: string; classe: string; date: string; couleur: Couleur | null; note: string; par: string }

function Notes() {
  const depuis = useMemo(() => decaler(aujourdhui(), -90), [])
  const { donnees, erreur } = useDonnees<LigneNote[]>(`/comportements?depuis=${depuis}`)
  const [eleve, setEleve] = useState('')
  const eleves = useMemo(() => [...new Map(donnees?.map(n => [n.eleve_id, n])).values()].sort((a, b) => a.prenom.localeCompare(b.prenom)), [donnees])
  const filtrees = donnees?.filter(n => !eleve || n.eleve_id === eleve) ?? []
  const parDate = useMemo(() => {
    const m = new Map<string, LigneNote[]>()
    filtrees.forEach(n => m.set(n.date, [...(m.get(n.date) ?? []), n]))
    return [...m.entries()]
  }, [filtrees])

  return (
    <>
      <div className="mb-6 max-w-xs">
        <Select value={eleve} onChange={e => setEleve(e.target.value)} aria-label="Filtrer par élève">
          <option value="">Tous les élèves</option>
          {eleves.map(n => <option key={n.eleve_id} value={n.eleve_id}>{nomEleve(n)}</option>)}
        </Select>
      </div>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : parDate.length === 0 ? <Vide>Aucune note sur les trois derniers mois.</Vide> : parDate.map(([date, notes]) => (
        <Block key={date} title={<span className="first-letter:uppercase">{dateLongue(date)}</span>}>
          <ul className="space-y-4">
            {notes.map(n => (
              <li key={n.eleve_id}>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link to={`/eleves/${n.eleve_id}`} className="font-semibold text-ink no-underline hover:text-accent">{nomEleve(n)}</Link>
                  <Pastille couleur={n.couleur} />
                  {n.par && <span className="text-micro text-muted">par {n.par}</span>}
                </p>
                {n.note && <p className="texte mt-1 whitespace-pre-line text-body text-ink">{n.note}</p>}
              </li>
            ))}
          </ul>
        </Block>
      ))}
    </>
  )
}
