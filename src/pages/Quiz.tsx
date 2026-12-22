import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Gamepad2, History, Library, SquarePlus, Trophy } from 'lucide-react'
import { Block, Button, Chargement, Erreur, Page, PageHeader, Row, Vide, cx, useTabParam } from '../components/ui'
import TuileJeu, { type Tuile } from '../components/TuileJeu'
import { ClasseChip } from '../components/Teintes'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve } from '../lib/types'
import { CLASSES, CRENEAUX, MATIERES, estMatiere, lireCreneaux, type Creneau } from '../../shared/scolaire'
import { LONGUEURS, LONGUEUR_DEFAUT, THEMES, repartition, type Theme } from '../../shared/quiz'

interface Total { eleve_id: string; prenom: string; initiale: string; classe: string; creneau: string | null; parties: number; points: number; justes: number; rang: number }
interface ReponseQuiz {
  banque: { theme: string; classe: string; matiere: string; n: number; neuves: number }[]
  sessions: { id: string; code: string; creneau: string | null; statut: string; cree_le: string; par: string; joueurs: number }[]
  totaux: Total[]; a_preparer: string[]
}
const GERER: Tuile[] = [
  { to: '/quiz/banque/nouvelle', titre: 'Ajouter une question', detail: 'Écrire la tienne', icone: SquarePlus, teinte: 'quiz' },
  { to: '/quiz/banque', titre: 'Toutes les questions', detail: 'Relire, retirer', icone: Library, teinte: 'quiz' },
  { to: '/quiz/direct?tab=classement', titre: 'Classement', detail: 'Les points de chacun', icone: Trophy, teinte: 'quiz' },
  { to: '/quiz/direct?tab=parties', titre: 'Parties', detail: 'Reprendre ou revoir', icone: History, teinte: 'quiz' },
]
const TITRES = {
  jouer: ['Quiz en direct', 'Les élèves jouent sur leur téléphone en scannant le QR code. Les bonnes réponses rapides rapportent des points.'],
  classement: ['Classement du quiz', 'Les points de chacun, toutes parties additionnées.'],
  parties: ['Parties du quiz', 'Reprendre une partie en cours, ou revoir le classement d’une partie finie.'],
} as const
const ONGLETS = ['jouer', 'classement', 'parties'] as const
type Choix = Creneau | 'tous'
const nomCreneau = (c: string | null) => c && c in CRENEAUX ? CRENEAUX[c as Creneau].label : 'Tous les créneaux'

/** Le quiz en direct : lancer une partie, puis les tuiles pour le gérer. Classement et parties : `?tab=`. */
export default function Quiz() {
  const [onglet] = useTabParam<typeof ONGLETS[number]>('jouer', ONGLETS)
  const { donnees: d, erreur, recharger } = useDonnees<ReponseQuiz>('/quiz')
  const [creneau, setCreneau] = useState<Choix>('g1')
  const [envoi, setEnvoi] = useState(false)
  const [nombre, setNombre] = useState<number>(LONGUEUR_DEFAUT)
  const [message, setMessage] = useState<string | null>(null)
  const naviguer = useNavigate()
  const puce = (actif: boolean) => cx('min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold transition-colors duration-court', actif ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 bg-card text-muted')
  const Creneaux = ({ avecTous = true }: { avecTous?: boolean }) => (
    <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Créneau">
      {([...Object.keys(CRENEAUX), ...(avecTous ? ['tous'] : [])] as Choix[]).map(c => (
        <button key={c} type="button" aria-pressed={creneau === c} className={puce(creneau === c)} onClick={() => setCreneau(c)}>{c === 'tous' ? 'Tous' : CRENEAUX[c].label}</button>
      ))}
    </div>
  )

  return (
    <Page>
      <div className="mb-4"><Link to={onglet === 'jouer' ? '/quiz' : '/quiz/direct'} className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">{onglet === 'jouer' ? '← Jeux' : '← Quiz en direct'}</Link></div>
      <PageHeader section="quiz" title={TITRES[onglet][0]} subtitle={TITRES[onglet][1]} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {!d ? <Chargement /> : onglet === 'jouer' ? (
        <>
          <Block title="Lancer une partie">
            <Creneaux />
            <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Nombre de questions">
              {LONGUEURS.map(n => (
                <button key={n} type="button" aria-pressed={nombre === n} className={puce(nombre === n)} onClick={() => setNombre(n)}>
                  {n} questions <span className="font-normal">· {Math.round(n * 35 / 60)} min</span>
                </button>
              ))}
            </div>
            <Button variant="primary" disabled={envoi} onClick={async () => {
              setEnvoi(true)
              try { const r = await api.post<{ id: string }>('/quiz/sessions', { creneau: creneau === 'tous' ? null : creneau, nombre }); naviguer(`/quiz/${r.id}`) }
              catch (e) { setMessage((e as Error).message); setEnvoi(false) }
            }}><Gamepad2 size={18} aria-hidden /> Lancer le quiz</Button>
            <p className="mt-2 text-body-sm text-muted">Un QR code s’affiche : les élèves le scannent et choisissent leur prénom (deux par téléphone si besoin). Questions de 20 secondes : {repartition(nombre).cours} de cours, {repartition(nombre).culture} de culture générale ou de sport, {repartition(nombre).islam} de culture de l’islam.</p>
          </Block>
          <h2 className="mb-3 text-title font-semibold text-ink">Gérer le quiz</h2>
          <ul className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {GERER.map(g => <li key={g.to}><TuileJeu {...g} /></li>)}
          </ul>
          <Block title="Les questions prêtes" aside={`${d.banque.reduce((s, b) => s + b.n, 0)} questions`}>
            {d.banque.length ? (Object.keys(THEMES) as Theme[]).map(t => {
              const l = d.banque.filter(b => (b.theme || 'cours') === t)
              if (!l.length) return null
              // Par classe (les matières additionnées), dans l'ordre de l'école.
              const parClasse = (x: typeof l) => [...x.reduce((m, b) => m.set(b.classe, (m.get(b.classe) ?? 0) + b.n), new Map<string, number>())]
                .sort((a, b) => CLASSES.indexOf(a[0] as never) - CLASSES.indexOf(b[0] as never))
              const pastilles = (x: typeof l) => <ul className="flex flex-wrap gap-2">{parClasse(x).map(([c, n]) => <li key={c} className="rounded-full bg-sunken px-3 py-1 text-body-sm text-ink">{c} <b>{n}</b></li>)}</ul>
              const matieres = t === 'cours' ? [...new Set(l.map(b => b.matiere))].sort((a, b) => (estMatiere(a) ? MATIERES[a] : a).localeCompare(estMatiere(b) ? MATIERES[b] : b, 'fr')) : []
              return (
                <div key={t} className="mb-4">
                  <p className="mb-1.5 text-label font-semibold text-ink">{THEMES[t]} <span className="font-normal text-muted">({l.reduce((s, b) => s + b.n, 0)})</span></p>
                  {t !== 'cours' ? pastilles(l) : (
                    <div className="space-y-2 border-l-2 border-line/15 pl-3">
                      {matieres.map(m => {
                        const lm = l.filter(b => b.matiere === m)
                        return (
                          <div key={m}>
                            <p className="mb-1 text-body-sm font-semibold text-ink">{estMatiere(m) ? MATIERES[m] : m} <span className="font-normal text-muted">({lm.reduce((s, b) => s + b.n, 0)})</span></p>
                            {pastilles(lm)}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }) : <p className="mb-4 text-body text-muted">Aucune question pour l’instant.</p>}
            <p className="mb-3 text-body-sm text-muted">Le Mac fait écrire par Claude une quarantaine de questions pour l’âge des élèves du créneau : cours, culture générale, sport et culture de l’islam. Un seul passage, qui compte sur l’abonnement : à demander quand il en manque.</p>
            <Button disabled={envoi || d.a_preparer.includes(creneau)} onClick={async () => {
              await api.post('/quiz/preparer', { creneau }); setMessage(`Demandé au Mac pour ${nomCreneau(creneau === 'tous' ? null : creneau)}.`); void recharger()
            }}>{d.a_preparer.includes(creneau) ? 'Déjà demandé, le Mac s’en occupe' : `Préparer des questions (${creneau === 'tous' ? 'tous' : CRENEAUX[creneau].label})`}</Button>
            {message && <p className="mt-2 text-body-sm text-success" aria-live="polite">{message}</p>}
          </Block>
        </>
      ) : onglet === 'classement' ? (
        <>
          <Creneaux />
          {(() => {
            const l = d.totaux.filter(t => creneau === 'tous' || lireCreneaux(t.creneau).includes(creneau))
            const rangs = l.map(t => l.findIndex(x => x.points === t.points) + 1)
            return !l.length ? <Vide>Pas encore de partie jouée.</Vide> : (
              <ol className="divide-y divide-line/10">
                {l.map((t, i) => (
                  <li key={t.eleve_id}>
                    <Row to={`/eleves/${t.eleve_id}`} label={nomEleve(t)} icon={<span className="w-7 text-right font-semibold tabular-nums text-muted">{rangs[i]}</span>}
                      detail={<span className="flex items-center gap-2"><ClasseChip classe={t.classe} /> {t.parties} partie{t.parties > 1 ? 's' : ''} · {t.justes} bonnes réponses</span>}
                      value={<span className="font-semibold tabular-nums text-ink">{t.points}</span>} />
                  </li>
                ))}
              </ol>
            )
          })()}
        </>
      ) : (
        !d.sessions.length ? <Vide>Aucune partie pour l’instant.</Vide> : (
          <ul className="divide-y divide-line/10">
            {d.sessions.map(s => (
              <li key={s.id}><Row to={`/quiz/${s.id}`} label={`${dateCourte(s.cree_le.slice(0, 10))} · ${nomCreneau(s.creneau)}`}
                detail={`${s.joueurs} joueur${s.joueurs > 1 ? 's' : ''} · lancée par ${s.par}`} value={s.statut === 'fin' ? 'Classement' : 'En cours'} /></li>
            ))}
          </ul>
        )
      )}
    </Page>
  )
}
