import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCheck, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react'
import { Block, Button, Champ, Chargement, Choix, Erreur, Input, Page, PageHeader, Repli, Select, Tabs, Vide, cx, useTabParam } from '../components/ui'
import DateSeance from '../components/DateSeance'
import { Avatar, ClasseChip } from '../components/Teintes'
import { api } from '../lib/api'
import { aujourdhui, dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe, type LigneSeance } from '../lib/types'
import { CLASSES, FILIERES, PRESENCES, cycle, parCreneauEtClasse, type Filiere, type Presence, derniereSeance } from '../../shared/scolaire'

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

const OPTIONS = (Object.keys(PRESENCES) as Presence[]).map(id => ({ id, label: PRESENCES[id] }))
const TONS: Partial<Record<Presence, string>> = {
  present: 'border-success bg-success text-white',
  retard:  'border-orange bg-orange text-white',
  absent:  'border-attention bg-attention text-white',
  excuse:  'border-ink bg-ink text-white',
}
const ONGLETS = ['appel', 'historique'] as const

export default function Presences() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('appel', ONGLETS)
  return (
    <Page>
      <PageHeader section="presences" subtitle="L’appel de la séance, et l’assiduité de chaque élève sur le mois." />
      <Tabs tabs={[{ id: 'appel', label: 'Appel' }, { id: 'historique', label: 'Historique' }]} value={onglet} onChange={setOnglet} />
      {onglet === 'appel' ? <Appel /> : <Historique />}
    </Page>
  )
}

function Appel() {
  const [date, setDate] = useState(() => derniereSeance())
  const { donnees, erreur, setDonnees, recharger } = useDonnees<LigneSeance[]>(`/seance?date=${date}`)
  const [echec, setEchec] = useState<string | null>(null)

  // Les pointages partent par une file gardée dans le téléphone (audit TAL-02) : un seul envoi
  // pour tout ce qui attend, et ce qui n'est pas parti (réseau coupé) repart tout seul au retour
  // du réseau. L'écran dit combien attendent : il ne fait plus croire que l'appel est enregistré.
  const cle = `taleem.appel.${date}`
  const lire = useCallback((): Record<string, Presence | null> => { try { return JSON.parse(localStorage.getItem(cle) ?? '{}') } catch { return {} } }, [cle])
  const [enAttente, setEnAttente] = useState<Record<string, Presence | null>>(lire)
  useEffect(() => setEnAttente(lire()), [lire])
  const envoi = useRef(false)
  const envoyer = useCallback(async () => {
    const file = lire()
    if (envoi.current || !Object.keys(file).length) return
    envoi.current = true
    try {
      await api.put('/presences/lot', { date, presences: Object.entries(file).map(([eleve_id, statut]) => ({ eleve_id, statut })) })
      // Ce qui a été pointé pendant l'envoi reste dans la file pour le prochain.
      const apres = lire()
      for (const [id, st] of Object.entries(file)) if (apres[id] === st) delete apres[id]
      localStorage.setItem(cle, JSON.stringify(apres)); setEnAttente(apres); setEchec(null)
    } catch (e) {
      setEchec((e as Error).message)
    } finally { envoi.current = false }
  }, [cle, date, lire])
  useEffect(() => {
    void envoyer()
    const t = setInterval(() => void envoyer(), 15000)
    window.addEventListener('online', envoyer)
    return () => { clearInterval(t); window.removeEventListener('online', envoyer) }
  }, [envoyer])
  // Les pointages pas encore partis restent à l'écran après un rechargement.
  useEffect(() => {
    const file = lire()
    if (donnees && Object.keys(file).some(id => donnees.find(e => e.id === id && e.presence !== file[id]))) {
      setDonnees(l => l?.map(e => e.id in file ? { ...e, presence: file[e.id] } : e) ?? null)
    }
  }, [donnees, lire, setDonnees])

  function mettreEnFile(changements: Record<string, Presence | null>) {
    const file = { ...lire(), ...changements }
    try { localStorage.setItem(cle, JSON.stringify(file)) } catch { /* navigation privée : envoi direct */ }
    setEnAttente(file)
    setDonnees(l => l?.map(e => e.id in changements ? { ...e, presence: changements[e.id] } : e) ?? null)
    void envoyer()
  }
  const pointer = (id: string, statut: Presence | null) => mettreEnFile({ [id]: statut })

  // Le cas courant : tout le monde est là. Un geste, puis on corrige les exceptions.
  const tous = false
  function tousPresents(parmi?: string[]) {
    const aPointer = donnees?.filter(e => !e.presence && (!parmi || parmi.includes(e.id))) ?? []
    mettreEnFile(Object.fromEntries(aPointer.map(e => [e.id, 'present' as Presence])))
  }
  const nonEnregistres = Object.keys(enAttente).length

  const compte = useMemo(() => {
    const c = { present: 0, retard: 0, absent: 0, excuse: 0, rien: 0 }
    donnees?.forEach(e => { c[e.presence ?? 'rien']++ })
    return c
  }, [donnees])

  return (
    <>
      <DateSeance date={date} onChange={setDate} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {nonEnregistres > 0 && (
        <p className="mb-4 rounded-lg bg-attention/10 px-4 py-3 text-body-sm font-semibold text-attention" role="status">
          {nonEnregistres} pointage{nonEnregistres > 1 ? 's' : ''} pas encore enregistré{nonEnregistres > 1 ? 's' : ''}{echec ? ` (${echec})` : ''} : ils partiront tout seuls au retour du réseau. Garde la page ouverte.
        </p>
      )}
      {!donnees ? <Chargement /> : donnees.length === 0 ? (
        <Vide>Aucun élève pour l’instant. <Link to="/eleves" className="font-semibold text-accent">Ajouter les élèves</Link></Vide>
      ) : (
        <Block aside={`${pluriel(compte.present + compte.retard, 'présent')} · ${pluriel(compte.absent + compte.excuse, 'absent')} · ${compte.rien} à pointer`}>
          {parCreneauEtClasse(donnees).map(c => {
            const reste = c.eleves.filter(e => !e.presence).length
            return (
          <Repli key={c.id} id={`appel.creneau.${c.id}`} titre={c.nom} compte={`${c.total - reste}/${c.total}`}>
          {reste > 0 && (
            <Button variant="primary" onClick={() => void tousPresents(c.eleves.map(e => e.id))} disabled={tous} className="my-3 w-full sm:w-auto">
              <CheckCheck size={18} aria-hidden /> {reste === c.total ? 'Tous présents' : `Les ${reste} autres sont là`}
            </Button>
          )}
          {c.classes.map(({ classe, eleves }) => (
          <Repli key={classe} id={`appel.${c.id}.${classe}`} niveau={2} titre={classe} compte={`${eleves.filter(e => e.presence).length}/${eleves.length}`}>
          <ul className="divide-y divide-line/10">
            {eleves.map(e => (
              <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                <Link to={`/eleves/${e.id}`} className="flex min-w-0 flex-1 items-center gap-3 no-underline">
                  <Avatar prenom={e.prenom} classe={e.classe} />
                  <span className="text-body font-semibold text-ink">{nomEleve(e)}</span>
                  <ClasseChip classe={e.classe} filiere={e.filiere} />
                  {e.id in enAttente && <span className="text-micro font-semibold text-attention">pas encore enregistré</span>}
                </Link>
                <Choix label={`Présence de ${e.prenom}`} options={OPTIONS} value={e.presence} onChange={v => void pointer(e.id, v)} tons={TONS} className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2" />
              </li>
            ))}
          </ul>
          </Repli>
          ))}
          </Repli>
            )
          })}
          {compte.rien > 0 && <p className="mt-4 text-body-sm text-muted">Les élèves pas pointés sont notés absents automatiquement le lendemain matin.</p>}
          <NouvelEleve date={date} onAjoute={recharger} />
        </Block>
      )}
    </>
  )
}

/** Un nouveau venu pendant l'appel : prénom, initiale, classe, et il est pointé présent. Le reste se complète sur sa page. */
function NouvelEleve({ date, onAjoute }: { date: string; onAjoute: () => Promise<unknown> | void }) {
  const [ouvert, setOuvert] = useState(false)
  const [d, setD] = useState({ prenom: '', initiale: '', classe: '', filiere: 'generale' })
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [fait, setFait] = useState<{ id: string; prenom: string } | null>(null)
  const lycee = !!d.classe && cycle(d.classe) === 'lycee'

  async function ajouter(e: React.FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null)
    try {
      const { id } = await api.post<{ id: string }>('/eleves', { prenom: d.prenom, initiale: d.initiale, classe: d.classe, filiere: lycee ? d.filiere : null })
      await api.put('/presences', { eleve_id: id, date, statut: 'present' })
      setFait({ id, prenom: d.prenom.trim() })
      setD({ prenom: '', initiale: '', classe: '', filiere: 'generale' }); setOuvert(false)
      await onAjoute()
    } catch (err) { setErreur((err as Error).message) } finally { setEnvoi(false) }
  }

  return (
    <div className="mt-4 border-t border-line/10 pt-4">
      {fait && !ouvert && (
        <p className="mb-3 text-body-sm text-ink" role="status">
          {fait.prenom} est dans l’appel, présence notée. <Link to={`/eleves/${fait.id}`} className="font-semibold text-accent">Ses matières et son niveau</Link> se complètent plus tard.
        </p>
      )}
      {!ouvert ? (
        <Button type="button" variant="secondary" onClick={() => { setOuvert(true); setFait(null) }}><UserPlus size={18} aria-hidden /> Nouvel élève</Button>
      ) : (
        <form onSubmit={ajouter} className="space-y-4">
          <p className="text-body font-semibold text-ink">Nouvel élève, présent aujourd’hui</p>
          <div className="grid grid-cols-[1fr_5rem] gap-3 sm:grid-cols-[1fr_6rem_9rem]">
            <Champ label="Prénom"><Input value={d.prenom} onChange={e => setD({ ...d, prenom: e.target.value })} required maxLength={30} autoFocus /></Champ>
            <Champ label="Initiale"><Input value={d.initiale} onChange={e => setD({ ...d, initiale: e.target.value })} maxLength={2} /></Champ>
            <div className="col-span-2 sm:col-span-1">
              <Champ label="Classe">
                <Select value={d.classe} onChange={e => setD({ ...d, classe: e.target.value })} required>
                  <option value="">Choisir</option>
                  {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Champ>
            </div>
          </div>
          {lycee && (
            <Champ label="Voie">
              <Select value={d.filiere} onChange={e => setD({ ...d, filiere: e.target.value })}>
                {(Object.keys(FILIERES) as Filiere[]).map(f => <option key={f} value={f}>{FILIERES[f].label}</option>)}
              </Select>
            </Champ>
          )}
          {erreur && <Erreur>{erreur}</Erreur>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" disabled={envoi}>{envoi ? 'Ajout…' : 'Ajouter et pointer présent'}</Button>
            <Button type="button" variant="ghost" onClick={() => setOuvert(false)}>Annuler</Button>
          </div>
        </form>
      )}
    </div>
  )
}

const LETTRE: Record<Presence, { l: string; c: string }> = {
  present: { l: 'P', c: 'bg-success/15 text-success' },
  retard:  { l: 'R', c: 'bg-orange/15 text-orange' },
  absent:  { l: 'A', c: 'bg-attention/15 text-attention' },
  excuse:  { l: 'E', c: 'bg-sunken text-muted' },
}

function Historique() {
  const [mois, setMois] = useState(() => aujourdhui().slice(0, 7))
  const debut = `${mois}-01`, fin = `${mois}-31`
  const { donnees: lignes, erreur } = useDonnees<{ eleve_id: string; date: string; statut: Presence }[]>(`/presences?debut=${debut}&fin=${fin}`)
  const { donnees: eleves } = useDonnees<EleveListe[]>('/eleves')

  const decalerMois = (n: number) => {
    const [a, m] = mois.split('-').map(Number)
    const d = new Date(a, m - 1 + n, 1)
    setMois(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const dates = useMemo(() => [...new Set(lignes?.map(l => l.date))].sort(), [lignes])
  const table = useMemo(() => {
    const t = new Map<string, Presence>()
    lignes?.forEach(l => t.set(`${l.eleve_id}|${l.date}`, l.statut))
    return t
  }, [lignes])
  const libelle = new Date(`${mois}-15`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <Button variant="ghost" onClick={() => decalerMois(-1)} aria-label="Mois précédent" className="px-2.5"><ChevronLeft size={20} /></Button>
        <p className="flex-1 text-center text-title font-semibold first-letter:uppercase">{libelle}</p>
        <Button variant="ghost" onClick={() => decalerMois(1)} disabled={mois >= aujourdhui().slice(0, 7)} aria-label="Mois suivant" className="px-2.5"><ChevronRight size={20} /></Button>
      </div>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!lignes || !eleves ? <Chargement /> : dates.length === 0 ? <Vide>Pas d’appel enregistré ce mois-ci.</Vide> : (
        <div className="-mx-marge overflow-x-auto px-marge">
          <table className="w-full border-collapse text-body-sm">
            <thead>
              <tr>
                <th className="sticky left-0 bg-bg py-2 pr-4 text-left font-semibold">Élève</th>
                {dates.map(d => <th key={d} className="px-1 py-2 text-center font-semibold text-muted whitespace-nowrap">{dateCourte(d)}</th>)}
                <th className="px-2 py-2 text-right font-semibold">Venues</th>
              </tr>
            </thead>
            <tbody>
              {eleves.filter(e => e.actif || dates.some(d => table.has(`${e.id}|${d}`))).map(e => {
                const venues = dates.filter(d => ['present', 'retard'].includes(table.get(`${e.id}|${d}`) ?? '')).length
                return (
                  <tr key={e.id} className="border-t border-line/10">
                    <td className="sticky left-0 bg-bg py-2 pr-4 font-medium whitespace-nowrap">
                      <Link to={`/eleves/${e.id}`} className="text-ink no-underline hover:text-accent">{nomEleve(e)}</Link>
                    </td>
                    {dates.map(d => {
                      const s = table.get(`${e.id}|${d}`)
                      return (
                        <td key={d} className="px-1 py-1.5 text-center">
                          {s ? <span title={PRESENCES[s]} className={cx('inline-flex h-7 w-7 items-center justify-center rounded font-semibold', LETTRE[s].c)}>{LETTRE[s].l}</span> : <span className="text-subtle">·</span>}
                        </td>
                      )
                    })}
                    <td className="px-2 py-2 text-right font-semibold">{venues}/{dates.length}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-4 text-micro text-muted">P présent · R retard · A absent · E excusé</p>
        </div>
      )}
    </>
  )
}
