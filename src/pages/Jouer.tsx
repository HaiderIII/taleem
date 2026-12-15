import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Erreur, Input } from '../components/ui'
import QuizReponses from '../components/QuizReponses'
import { ClasseChip } from '../components/Teintes'
import { nomEleve } from '../lib/types'

/** Ce que renvoie /api/jeu/<code> pour un élève. */
interface EtatJeu {
  statut: 'attente' | 'question' | 'correction' | 'fin'; rang: number; total: number; duree_s: number; debut_q: string | null
  moi: { prenom: string; initiale: string } | null
  eleves?: { id: string; prenom: string; initiale: string; classe: string }[]
  score?: number; place?: number | null; joueurs?: number
  question?: { matiere: string; classe: string; enonce: string; choix: string[]; bonne?: number; explication?: string }
  reponse?: { choix: number; juste?: boolean; points?: number; ms?: number } | null
  podium?: { prenom: string; initiale: string; points: number; rang: number }[]
}

async function jeu<T>(chemin: string, corps?: unknown): Promise<T> {
  const r = await fetch(`/api/jeu/${chemin}`, corps ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) } : {})
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'Le site ne répond pas.')
  return j as T
}

/**
 * Le quiz côté élève, sur son téléphone, sans compte : il arrive par le QR code de l'écran
 * (/jouer/<code>), choisit son prénom dans la liste de son créneau, puis répond.
 */
export default function Jouer() {
  const { code: codeAdresse } = useParams()
  const naviguer = useNavigate()
  const [saisie, setSaisie] = useState('')
  const code = codeAdresse ?? ''
  const cle = `taleem.jeu.${code}`
  const [jeton, setJeton] = useState(() => { try { return localStorage.getItem(cle) ?? '' } catch { return '' } })
  const [e, setE] = useState<EtatJeu | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  const charger = useCallback(async () => {
    if (!code) return
    try { setE(await jeu<EtatJeu>(`${code}?jeton=${encodeURIComponent(jeton)}`)); setErreur(null) }
    catch (x) { setErreur((x as Error).message) }
  }, [code, jeton])
  useEffect(() => { void charger(); const t = setInterval(charger, 1500); return () => clearInterval(t) }, [charger])

  if (!code) {
    return (
      <Cadre>
        <form className="space-y-4" onSubmit={ev => { ev.preventDefault(); if (/^\d{5}$/.test(saisie.trim())) naviguer(`/jouer/${saisie.trim()}`) }}>
          <h1 className="text-display font-semibold text-ink">Quiz</h1>
          <label className="block"><span className="mb-1.5 block text-label font-semibold">Le code de la partie (5 chiffres)</span>
            <Input value={saisie} onChange={x => setSaisie(x.target.value)} inputMode="numeric" maxLength={5} className="min-h-[56px] text-center font-mono text-display tracking-[.3em]" /></label>
          <Button variant="primary" type="submit" className="w-full">Entrer</Button>
        </form>
      </Cadre>
    )
  }
  if (!e) return <Cadre>{erreur ? <Erreur>{erreur}</Erreur> : <p className="text-body text-muted">Connexion à la partie…</p>}</Cadre>

  if (!e.moi) {
    if (e.statut === 'fin') return <Cadre><p className="text-title text-ink">Cette partie est finie.</p></Cadre>
    return (
      <Cadre>
        <h1 className="mb-1 text-title font-semibold text-ink">Qui es-tu ?</h1>
        <p className="mb-4 text-body-sm text-muted">Appuie sur ton prénom.</p>
        {erreur && <Erreur>{erreur}</Erreur>}
        <ul className="grid gap-2">
          {(e.eleves ?? []).map(x => (
            <li key={x.id}>
              <button type="button" disabled={envoi} onClick={async () => {
                setEnvoi(true)
                try { const r = await jeu<{ jeton: string }>(`${code}/rejoindre`, { eleve_id: x.id }); try { localStorage.setItem(cle, r.jeton) } catch { /* privé */ } setJeton(r.jeton) }
                catch (y) { setErreur((y as Error).message) } finally { setEnvoi(false) }
              }} className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border-2 border-line/15 bg-card px-4 text-left active:scale-[.98]">
                <span className="text-body font-semibold text-ink">{nomEleve(x)}</span><ClasseChip classe={x.classe} />
              </button>
            </li>
          ))}
        </ul>
      </Cadre>
    )
  }

  const q = e.question
  return (
    <Cadre haut={<p className="flex justify-between text-body-sm text-muted"><span className="font-semibold text-ink">{nomEleve(e.moi)}</span><span>{e.score ?? 0} points{e.place ? ` · ${e.place === 1 ? '1er' : `${e.place}e`} sur ${e.joueurs}` : ''}</span></p>}>
      {e.statut === 'attente' && <Attente texte="Tu es dans la partie ! Le quiz commence bientôt." />}
      {e.statut === 'question' && q && (
        <>
          <p className="mb-2 text-body-sm text-muted">Question {e.rang + 1} sur {e.total} · {q.matiere}</p>
          <h1 className="mb-5 text-title font-semibold text-ink">{q.enonce}</h1>
          {e.reponse
            ? <Attente texte="Réponse envoyée ! Attends la correction." />
            : <QuizReponses grand choix={q.choix} desactive={envoi} onChoisir={async i => {
                setEnvoi(true)
                try { await jeu(`${code}/repondre`, { jeton, choix: i }); await charger() } catch (y) { setErreur((y as Error).message) } finally { setEnvoi(false) }
              }} />}
          {erreur && <Erreur>{erreur}</Erreur>}
        </>
      )}
      {e.statut === 'correction' && q && (
        <div className="text-center">
          <p className={`mb-2 text-display font-bold ${e.reponse?.juste ? 'text-success' : 'text-attention'}`}>{e.reponse?.juste ? `Bravo ! +${e.reponse.points}` : e.reponse ? 'Raté' : 'Pas de réponse'}</p>
          {e.reponse?.juste && e.reponse.ms !== undefined && <p className="text-body text-ink">En {(e.reponse.ms / 1000).toFixed(1).replace('.', ',')} s{e.reponse.ms < 5000 ? ' : réponse rapide, bonus dans les points !' : ''}</p>}
          {!e.reponse?.juste && q.bonne !== undefined && <p className="text-body text-ink">La bonne réponse : <b>{q.choix[q.bonne]}</b></p>}
          {q.explication && <p className="mt-3 text-body-sm text-muted">{q.explication}</p>}
        </div>
      )}
      {e.statut === 'fin' && (
        <div className="text-center">
          <p className="text-display font-bold text-ink">{e.place === 1 ? '1er !' : `${e.place}e`}</p>
          <p className="mb-5 text-body text-muted">{e.score} points</p>
          <ol className="space-y-1 text-body">{(e.podium ?? []).map(p => <li key={p.prenom + p.initiale}>{p.rang}. {nomEleve(p)} · {p.points}</li>)}</ol>
        </div>
      )}
    </Cadre>
  )
}

function Cadre({ children, haut }: { children: React.ReactNode; haut?: React.ReactNode }) {
  return <main className="mx-auto min-h-screen max-w-md px-5 py-6">{haut && <div className="mb-6">{haut}</div>}{children}</main>
}
function Attente({ texte }: { texte: string }) {
  return <div className="py-10 text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-accent/20 border-t-accent" aria-hidden /><p className="text-title text-ink">{texte}</p></div>
}
