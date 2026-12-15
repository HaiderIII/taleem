import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, Dumbbell, Globe2, MoonStar } from 'lucide-react'
import { Button, Erreur, Page } from '../components/ui'
import QuizReponses from '../components/QuizReponses'
import AvatarJeu from '../components/AvatarJeu'
import { ClasseChip, MatiereChip } from '../components/Teintes'
import { api } from '../lib/api'
import { CRENEAUX, estCreneau, estMatiere } from '../../shared/scolaire'
import { THEMES, estTheme } from '../../shared/quiz'

interface Score { jeton: string; eleve_ids: string[]; noms: string; classes: string[]; avatar: string | null; points: number; justes: number; rang: number }
interface Partie {
  id: string; code: string; creneau: string | null; statut: 'attente' | 'question' | 'correction' | 'fin'; rang: number; total: number
  debut_q: string | null; duree_s: number; nombre: number; reponses: number; scores: Score[]
  question: { matiere: string; classe: string; theme: string; image_url: string | null; image_credit: string; enonce: string; choix: string[]; bonne: number; explication: string; source: string } | null
}
const ICONE_THEME = { cours: BookOpen, culture: Globe2, sport: Dumbbell, islam: MoonStar }

/**
 * L'écran de la partie, projeté ou sur le téléphone du bénévole : le QR code pour rejoindre,
 * puis chaque question (bandeau, minuteur, vignette du thème, tuiles de réponse), la
 * correction et le podium. La correction vient toute seule quand le temps est fini ou que
 * tous les téléphones ont répondu.
 */
export default function QuizEcran() {
  const { id = '' } = useParams()
  const [p, setP] = useState<Partie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [qr, setQr] = useState('')
  const [maintenant, setMaintenant] = useState(Date.now())
  const avance = useRef('')

  const charger = useCallback(async () => {
    try { setP(await api.get<Partie>(`/quiz/sessions/${id}`)) } catch (e) { setErreur((e as Error).message) }
  }, [id])
  useEffect(() => { void charger(); const t = setInterval(charger, 1200); return () => clearInterval(t) }, [charger])
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 250); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!p?.code) return
    void import('qrcode').then(m => m.default.toString(`${location.origin}/jouer/${p.code}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })).then(setQr)
  }, [p?.code])

  const suivant = useCallback(async () => {
    try { setErreur(null); await api.post(`/quiz/sessions/${id}/suivant`); await charger() } catch (e) { setErreur((e as Error).message) }
  }, [id, charger])

  const reste = p?.debut_q ? Math.max(0, p.duree_s - (maintenant - Date.parse(p.debut_q)) / 1000) : 0
  useEffect(() => {
    if (!p || p.statut !== 'question') return
    if ((reste <= 0 || (p.scores.length > 0 && p.reponses >= p.scores.length)) && avance.current !== `${p.rang}`) { avance.current = `${p.rang}`; void suivant() }
  }, [p, reste, suivant])

  if (!p) return <Page>{erreur ? <Erreur>{erreur}</Erreur> : <p className="text-muted">Chargement…</p>}</Page>
  const q = p.question
  const theme = q && estTheme(q.theme) ? q.theme : 'cours'
  const Icone = ICONE_THEME[theme]

  return (
    <Page>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/quiz" className="text-body-sm font-semibold text-accent">← Jeux</Link>
        <span className="text-body-sm text-muted">Quiz{p.creneau && estCreneau(p.creneau) ? ` · ${CRENEAUX[p.creneau].label}` : ''}</span>
      </div>
      {erreur && <Erreur>{erreur}</Erreur>}

      {p.statut === 'attente' && (
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,22rem)_1fr]">
          <div className="text-center">
            <div className="mx-auto w-full max-w-[20rem] rounded-2xl border border-line/15 bg-white p-3" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR code pour rejoindre" />
            <p className="mt-3 text-body text-muted">Scanne, ou va sur <b className="text-ink">{location.host}/jouer</b></p>
            <p className="font-mono text-display font-bold tracking-[.25em] text-ink">{p.code}</p>
          </div>
          <div>
            <h1 className="mb-3 text-title font-semibold text-ink">{p.scores.length} téléphone{p.scores.length > 1 ? 's' : ''}</h1>
            <ul className="mb-6 flex flex-wrap gap-2">
              {p.scores.map(s => <li key={s.jeton} className="flex items-center gap-2 rounded-full bg-sunken py-1 pl-1 pr-3 text-body font-semibold text-ink"><AvatarJeu avatar={s.avatar} taille={40} />{s.noms} {[...new Set(s.classes)].map(c => <ClasseChip key={c} classe={c} />)}</li>)}
            </ul>
            <Button variant="primary" disabled={!p.scores.length} onClick={() => void suivant()} className="w-full sm:w-auto">Commencer</Button>
            <p className="mt-2 text-body-sm text-muted">{p.nombre} questions au niveau moyen des joueurs, en cours, culture générale et culture de l’islam, mélangées.</p>
            <p className="mt-4 text-body-sm text-muted">Voir et changer les questions avant de lancer (sur ton téléphone, pas sur l’écran projeté) :</p>
            <Link to={`/quiz/${id}/questions`} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center font-semibold text-accent">Les questions de la partie</Link>
          </div>
        </div>
      )}

      {(p.statut === 'question' || p.statut === 'correction') && q && (
        <>
          <div className="mb-4 rounded-xl bg-card px-5 py-4 text-center shadow-sm ring-1 ring-line/10">
            <p className="mb-1 text-body-sm text-muted">Question {p.rang + 1} sur {p.total}</p>
            <h1 className="text-display font-semibold leading-tight text-ink">{q.enonce}</h1>
          </div>
          <div className="mb-5 grid grid-cols-[5rem_1fr_5rem] items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1F6FEB] text-display font-bold text-white" aria-label="secondes restantes">
              {p.statut === 'question' ? Math.ceil(reste) : '✓'}
            </div>
            {q.image_url ? (
              <figure className="mx-auto w-full max-w-xl">
                <img src={q.image_url} alt="" className="aspect-[16/9] w-full rounded-xl bg-sunken object-cover" />
                <figcaption className="mt-1 flex justify-between gap-2 text-micro text-muted">
                  <span className="flex items-center gap-1.5">{THEMES[theme]}{theme === 'cours' && estMatiere(q.matiere) && <MatiereChip matiere={q.matiere} />} · niveau {q.classe}</span>
                  {q.image_credit && <span className="truncate">Photo : {q.image_credit}</span>}
                </figcaption>
              </figure>
            ) : (
              <div className="mx-auto flex aspect-[16/9] w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl bg-sunken">
                <Icone aria-hidden className="h-16 w-16 text-accent" strokeWidth={1.5} />
                <span className="flex items-center gap-2 text-body font-semibold text-ink">{THEMES[theme]}{theme === 'cours' && estMatiere(q.matiere) && <MatiereChip matiere={q.matiere} />}</span>
                <span className="text-body-sm text-muted">niveau {q.classe}</span>
              </div>
            )}
            <div className="text-center"><p className="text-display font-bold text-ink">{p.reponses}</p><p className="text-body-sm text-muted">réponse{p.reponses > 1 ? 's' : ''}</p></div>
          </div>
          <QuizReponses grand choix={q.choix} bonne={p.statut === 'correction' ? q.bonne : undefined} />
          {p.statut === 'question' && <div className="mt-6"><Button onClick={() => void suivant()}>Arrêter la question</Button></div>}
          {p.statut === 'correction' && (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                {q.explication && <p className="text-body text-ink">{q.explication}</p>}
                {q.source && <p className="mt-1 text-micro text-muted">Source : {q.source}</p>}
                <Button variant="primary" className="mt-4" onClick={() => void suivant()}>{p.rang + 1 >= p.total ? 'Voir le podium' : 'Question suivante'}</Button>
              </div>
              <Classement scores={p.scores.slice(0, 5)} />
            </div>
          )}
        </>
      )}

      {p.statut === 'fin' && (
        <>
          <h1 className="mb-6 text-center text-display font-semibold text-ink">Le podium</h1>
          <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 items-end gap-3 text-center">
            {[1, 0, 2].map(i => p.scores[i] && (
              <div key={i}>
                <AvatarJeu avatar={p.scores[i].avatar} taille={i === 0 ? 88 : 64} className="mx-auto mb-1" />
                <p className="text-body font-semibold text-ink">{p.scores[i].noms}</p>
                <p className="text-body-sm text-muted">{p.scores[i].points} points</p>
                <div className={`mt-2 flex items-start justify-center rounded-t-xl pt-2 text-display font-bold text-white ${i === 0 ? 'h-32 bg-accent' : i === 1 ? 'h-24 bg-jeu' : 'h-16 bg-orange'}`}>{p.scores[i].rang}</div>
              </div>
            ))}
          </div>
          <Classement scores={p.scores} />
        </>
      )}
      {p.statut !== 'fin' && <div className="mt-10"><Button variant="ghost" onClick={() => { if (confirm('Finir la partie maintenant ?')) void api.post(`/quiz/sessions/${id}/finir`).then(charger) }}>Finir la partie</Button></div>}
    </Page>
  )
}

function Classement({ scores }: { scores: Score[] }) {
  return (
    <ol className="divide-y divide-line/10">
      {scores.map(s => (
        <li key={s.jeton} className="flex items-center gap-3 py-2">
          <span className="w-7 text-right font-semibold tabular-nums text-muted">{s.rang}</span>
          <AvatarJeu avatar={s.avatar} taille={32} />
          <span className="flex-1 text-body font-semibold text-ink">{s.noms}</span>
          <span className="text-body-sm text-muted">{s.justes} juste{s.justes > 1 ? 's' : ''}</span>
          <span className="w-16 text-right font-semibold tabular-nums text-ink">{s.points}</span>
        </li>
      ))}
    </ol>
  )
}
