import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Erreur, Page } from '../components/ui'
import QuizReponses from '../components/QuizReponses'
import { ClasseChip } from '../components/Teintes'
import { api } from '../lib/api'
import { nomEleve } from '../lib/types'
import { CRENEAUX, estCreneau } from '../../shared/scolaire'

interface Score { eleve_id: string; prenom: string; initiale: string; classe: string; points: number; justes: number; rang: number }
interface Partie {
  id: string; code: string; creneau: string | null; statut: 'attente' | 'question' | 'correction' | 'fin'; rang: number; total: number
  debut_q: string | null; duree_s: number; reponses: number; scores: Score[]
  question: { matiere: string; classe: string; enonce: string; choix: string[]; bonne: number; explication: string; source: string } | null
}

/**
 * L'écran de la partie, sur le téléphone du bénévole ou projeté : le QR code pour rejoindre,
 * puis chaque question avec son compte à rebours, la correction, et le podium. La question
 * passe à la correction toute seule quand le temps est fini ou que tout le monde a répondu.
 */
export default function QuizEcran() {
  const { id = '' } = useParams()
  const [p, setP] = useState<Partie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [qr, setQr] = useState('')
  const [maintenant, setMaintenant] = useState(Date.now())
  const avance = useRef('')
  const lien = `${location.origin}/jouer/${p?.code ?? ''}`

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
  // Fin du temps ou tout le monde a répondu : la correction, une seule fois par question.
  useEffect(() => {
    if (!p || p.statut !== 'question') return
    const cle = `${p.rang}`
    if ((reste <= 0 || (p.scores.length > 0 && p.reponses >= p.scores.length)) && avance.current !== cle) { avance.current = cle; void suivant() }
  }, [p, reste, suivant])

  if (!p) return <Page>{erreur ? <Erreur>{erreur}</Erreur> : <p className="text-muted">Chargement…</p>}</Page>
  const titre = `Quiz${p.creneau && estCreneau(p.creneau) ? ` · ${CRENEAUX[p.creneau].label}` : ''}`

  return (
    <Page>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/quiz" className="text-body-sm font-semibold text-accent">← Quiz</Link>
        <span className="text-body-sm text-muted">{titre}</span>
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
            <h1 className="mb-3 text-title font-semibold text-ink">{p.scores.length} joueur{p.scores.length > 1 ? 's' : ''}</h1>
            <ul className="mb-6 flex flex-wrap gap-2">
              {p.scores.map(s => <li key={s.eleve_id} className="apparait vu flex items-center gap-2 rounded-full bg-sunken px-3 py-1.5 text-body font-semibold text-ink">{nomEleve(s)} <ClasseChip classe={s.classe} /></li>)}
            </ul>
            <Button variant="primary" disabled={!p.scores.length} onClick={() => void suivant()} className="w-full sm:w-auto">Commencer</Button>
            <p className="mt-2 text-body-sm text-muted">Les questions sont choisies selon les classes des joueurs.</p>
          </div>
        </div>
      )}

      {(p.statut === 'question' || p.statut === 'correction') && p.question && (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-muted">
            <span>Question {p.rang + 1} sur {p.total} · {p.question.matiere} · niveau {p.question.classe}</span>
            {p.statut === 'question' && <span className="font-mono text-title font-bold text-ink">{Math.ceil(reste)} s · {p.reponses}/{p.scores.length}</span>}
          </div>
          {p.statut === 'question' && <div className="mb-4 h-2 overflow-hidden rounded-full bg-sunken"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(reste / p.duree_s) * 100}%` }} /></div>}
          <h1 className="mb-6 text-display font-semibold text-ink">{p.question.enonce}</h1>
          <QuizReponses grand choix={p.question.choix} bonne={p.statut === 'correction' ? p.question.bonne : undefined} />
          {p.statut === 'question' && <div className="mt-6"><Button onClick={() => void suivant()}>Arrêter la question</Button></div>}
          {p.statut === 'correction' && (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                {p.question.explication && <p className="text-body text-ink">{p.question.explication}</p>}
                {p.question.source && <p className="mt-1 text-micro text-muted">Source : {p.question.source}</p>}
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
          <div className="mx-auto mb-8 grid max-w-xl grid-cols-3 items-end gap-3 text-center">
            {[1, 0, 2].map(i => p.scores[i] && (
              <div key={i}>
                <p className="text-body font-semibold text-ink">{nomEleve(p.scores[i])}</p>
                <p className="text-body-sm text-muted">{p.scores[i].points} pts</p>
                <div className={`mt-2 flex items-start justify-center rounded-t-xl pt-2 text-display font-bold text-white ${i === 0 ? 'h-32 bg-accent' : i === 1 ? 'h-24 bg-jeu' : 'h-16 bg-orange'}`}>{p.scores[i].rang}</div>
              </div>
            ))}
          </div>
          <Classement scores={p.scores} />
        </>
      )}
      {p.statut !== 'fin' && <div className="mt-10"><Button variant="ghost" onClick={() => { if (confirm('Finir la partie maintenant ?')) void api.post(`/quiz/sessions/${id}/finir`).then(charger) }}>Finir la partie</Button></div>}
      <p className="sr-only">{lien}</p>
    </Page>
  )
}

function Classement({ scores }: { scores: Score[] }) {
  return (
    <ol className="divide-y divide-line/10">
      {scores.map(s => (
        <li key={s.eleve_id} className="flex items-center gap-3 py-2">
          <span className="w-7 text-right font-semibold tabular-nums text-muted">{s.rang}</span>
          <span className="flex-1 text-body font-semibold text-ink">{nomEleve(s)}</span>
          <span className="text-body-sm text-muted">{s.justes} juste{s.justes > 1 ? 's' : ''}</span>
          <span className="w-16 text-right font-semibold tabular-nums text-ink">{s.points}</span>
        </li>
      ))}
    </ol>
  )
}
