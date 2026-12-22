import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCheck } from 'lucide-react'
import { Block, Button, Chargement, Choix, Erreur, Page, PageHeader, Pastille, Repli, Select, Tabs, Textarea, Vide, TON_COULEUR, useTabParam } from '../components/ui'
import DateSeance from '../components/DateSeance'
import { Avatar, ClasseChip } from '../components/Teintes'
import NotePassation from '../components/NotePassation'
import { api } from '../lib/api'
import { aujourdhui, dateLongue, decaler } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { useSansSeance } from '../lib/sansSeance'
import { nomEleve, type LigneSeance } from '../lib/types'
import { COULEURS, type Couleur, derniereSeance, parCreneauEtClasse } from '../../shared/scolaire'
import { QUALITES, type Qualite } from '../../shared/points'

const ROND: Record<Couleur, string> = { vert: 'bg-vert', orange: 'bg-orange', rouge: 'bg-rouge' }
const OPTIONS = (Object.keys(COULEURS) as Couleur[]).map(id => ({
  id, label: <><span aria-hidden className={`inline-block h-3 w-3 shrink-0 rounded-full ring-2 ring-white/70 ${ROND[id]}`} />{COULEURS[id].label}</>,
}))
const ONGLETS = ['seance', 'notes'] as const

export default function Comportement() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('seance', ONGLETS)
  return (
    <Page>
      <PageHeader section="comportement" subtitle="Une couleur par élève et par séance, et une note pour le bénévole qui prendra le relais la prochaine fois." />
      <Tabs tabs={[{ id: 'seance', label: 'Séance' }, { id: 'notes', label: 'Toutes les notes' }]} value={onglet} onChange={setOnglet} />
      {onglet === 'seance' ? <Seance /> : <Notes />}
    </Page>
  )
}

function Seance() {
  const { sans } = useSansSeance()
  const [choisie, setDate] = useState<string | null>(null)
  const date = choisie ?? derniereSeance(aujourdhui(), sans)
  const { donnees, erreur, setDonnees } = useDonnees<LigneSeance[]>(`/seance?date=${date}&notes=1`)
  const presents = donnees?.filter(e => e.presence === 'present' || e.presence === 'retard') ?? []
  const liste = presents.length ? presents : donnees ?? []
  const sansCouleur = liste.filter(e => !e.couleur)
  const [echec, setEchec] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  // Le cas courant : presque tout le monde en vert. Un geste, puis on change les exceptions.
  async function tousEnVert(parmi: LigneSeance[]) {
    const cibles = parmi.filter(e => !e.couleur)
    const ids = new Set(cibles.map(e => e.id))
    setEnCours(true); setEchec(null)
    setDonnees(l => l?.map(x => ids.has(x.id) ? { ...x, couleur: 'vert' } : x) ?? null)
    try {
      for (const e of cibles) await api.put('/comportements', { eleve_id: e.id, date, couleur: 'vert', note: e.note ?? '' })
    } catch (err) { setEchec((err as Error).message) } finally { setEnCours(false) }
  }

  return (
    <>
      <DateSeance date={date} onChange={setDate} />
      <ul className="mb-6 space-y-1 text-body-sm text-muted" aria-label="Ce que veut dire chaque couleur">
        {(Object.keys(COULEURS) as Couleur[]).map(c => (
          <li key={c} className="flex items-start gap-2"><span aria-hidden className={`mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${ROND[c]}`} />
            <span><span className="font-semibold text-ink">{COULEURS[c].label}</span> : {COULEURS[c].sens.toLowerCase()}</span></li>
        ))}
      </ul>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : donnees.length === 0 ? <Vide>Aucun élève pour l’instant.</Vide> : (
        <>
          {!presents.length && <p className="mb-4 text-body-sm text-muted">L’appel n’est pas fait : tous les élèves sont affichés. <Link to="/presences" className="inline-flex min-h-[44px] items-center font-semibold text-accent">Faire l’appel</Link></p>}
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-body-sm text-muted" aria-live="polite">{liste.length - sansCouleur.length} sur {liste.length} avec leur couleur</p>
          </div>
          {echec && <Erreur>Pas enregistré : {echec}</Erreur>}
          {parCreneauEtClasse(liste).map(g => {
            const reste = g.eleves.filter(e => !e.couleur).length
            return (
              <Repli key={g.id} id={`comportement.creneau.${g.id}`} titre={g.nom} compte={`${g.total - reste}/${g.total}`}>
                {reste > 0 && (
                  <Button variant="primary" onClick={() => void tousEnVert(g.eleves)} disabled={enCours} className="my-3 w-full sm:w-auto">
                    <CheckCheck size={18} aria-hidden /> {reste === g.total ? 'Tous en vert' : `Les ${reste} autres en vert`}
                  </Button>
                )}
                {g.eleves.map(e => (
                  <FicheEleve key={`${e.id}-${date}`} e={e} date={date}
                    majLocale={(c, n) => setDonnees(l => l?.map(x => x.id === e.id ? { ...x, couleur: c, note: n } : x) ?? null)} />
                ))}
              </Repli>
            )
          })}
        </>
      )}
    </>
  )
}

function FicheEleve({ e, date, majLocale }: { e: LigneSeance; date: string; majLocale: (c: Couleur | null, n: string) => void }) {
  // La note se garde dans le téléphone pendant la frappe et part 2 s après la dernière lettre
  // (audit TAL-16) : fermer l'onglet ou verrouiller le téléphone ne la perd plus.
  const brouillon = `taleem.note.${e.id}.${date}`
  const [note, setNote] = useState(() => { try { return localStorage.getItem(brouillon) ?? e.note ?? '' } catch { return e.note ?? '' } })
  const [qualites, setQualites] = useState<string[]>(e.qualites ?? [])
  const [etat, setEtat] = useState<'' | 'envoi' | 'ok' | string>('')
  const vue = useRef(e.note ?? '')   // la note telle qu'on l'a trouvée : si elle a changé entre-temps, on prévient
  const [conflit, setConflit] = useState<{ note: string; par: string } | null>(null)

  async function enregistrer(couleur: Couleur | null, texte: string, q = qualites, forcer = false) {
    majLocale(couleur, texte)
    setEtat('envoi')
    try {
      await api.put('/comportements', { eleve_id: e.id, date, couleur, note: texte, qualites: q, ...(forcer ? {} : { note_vue: vue.current }) })
      vue.current = texte; setConflit(null); setEtat('ok')
      try { localStorage.removeItem(brouillon) } catch { /* rien */ }
    } catch (err) {
      const x = err as Error & { donnees?: { conflit?: { note: string; par: string } } }
      if (x.donnees?.conflit) { setConflit(x.donnees.conflit); setEtat('') } else setEtat(x.message)
    }
  }
  useEffect(() => {
    if (note === vue.current) return
    try { localStorage.setItem(brouillon, note) } catch { /* rien */ }
    const t = setTimeout(() => void enregistrer(e.couleur, note), 2000)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note])

  return (
    <Block title={<Link to={`/eleves/${e.id}`} className="inline-flex items-center gap-3 text-ink no-underline hover:text-accent"><Avatar prenom={e.prenom} classe={e.classe} />{nomEleve(e)} <ClasseChip classe={e.classe} filiere={e.filiere} /></Link>}
      aside={etat === 'envoi' ? 'Enregistrement…' : etat === 'ok' ? 'Enregistré' : ''}>
      <div className="space-y-4">
        {e.precedente && <NotePassation n={e.precedente} />}
        <Choix label={`Comportement de ${e.prenom}`} options={OPTIONS} value={e.couleur} tons={TON_COULEUR}
          onChange={c => void enregistrer(c, note)} className="grid grid-cols-3 sm:flex" />
        <div>
          <span className="mb-1.5 block text-label font-semibold">Ce qui mérite d’être relevé <span className="font-normal text-muted">(points, facultatif)</span></span>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {(Object.keys(QUALITES) as Qualite[]).map(q => {
              const oui = qualites.includes(q)
              return (
                <button key={q} type="button" aria-pressed={oui} title={QUALITES[q].aide}
                  onClick={() => { const l = oui ? qualites.filter(x => x !== q) : [...qualites, q]; setQualites(l); void enregistrer(e.couleur, note, l) }}
                  className={`min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold transition-colors duration-court ${oui ? 'border-success bg-success/10 text-success' : 'border-line/20 bg-card text-muted'}`}>
                  {oui ? '✓ ' : ''}{QUALITES[q].label}
                </button>
              )
            })}
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-label font-semibold">Pour le prochain bénévole</span>
          <Textarea rows={2} value={note} onChange={ev => setNote(ev.target.value)} onBlur={() => note !== vue.current && void enregistrer(e.couleur, note)}
            placeholder="Ce qui a été fait, où ça bloque, ce qui a marché, ce qui reste à finir…" maxLength={2000} />
        </label>
        {conflit && (
          <div className="rounded-lg bg-attention/10 p-3 text-body-sm" role="alert">
            <p className="font-semibold text-attention">{conflit.par} a écrit une autre note entre-temps :</p>
            <p className="my-1 whitespace-pre-line text-ink">{conflit.note || '(vide)'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={() => { vue.current = conflit.note; setNote(conflit.note); setConflit(null); try { localStorage.removeItem(brouillon) } catch { /* rien */ } }}>Garder la sienne</Button>
              <Button onClick={() => { const n = `${conflit.note}\n${note}`.trim(); vue.current = conflit.note; setNote(n); void enregistrer(e.couleur, n, qualites, true) }}>Mettre les deux</Button>
              <Button variant="ghost" onClick={() => void enregistrer(e.couleur, note, qualites, true)}>Garder la mienne</Button>
            </div>
          </div>
        )}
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
