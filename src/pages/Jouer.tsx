import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Erreur, Input } from '../components/ui'
import QuizReponses from '../components/QuizReponses'
import AvatarJeu, { ChoixAvatar } from '../components/AvatarJeu'
import { ClasseChip } from '../components/Teintes'
import { nomEleve } from '../lib/types'
import Confettis from '../components/Confettis'
import { deverrouiller, sons } from '../lib/sons'
import { suivreFin } from '../lib/chrono'

/** Ce que renvoie /api/jeu/<code> pour un élève. */
interface EtatJeu {
  statut: 'attente' | 'question' | 'correction' | 'fin'; rang: number; total: number; duree_s: number; debut_q: string | null; reste_ms?: number
  moi: { noms: string; avatar: string | null } | null
  eleves?: { id: string; prenom: string; initiale: string; classe: string }[]
  score?: number; place?: number | null; joueurs?: number
  question?: { matiere: string; classe: string; theme?: string; image_url?: string | null; enonce: string; choix: string[]; bonne?: number; explication?: string }
  reponse?: { choix: number; juste?: boolean; points?: number; ms?: number; bonus?: boolean } | null
  podium?: { noms: string; avatar: string | null; points: number; rang: number }[]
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
  const [choisis, setChoisis] = useState<string[]>([])
  const [changer, setChanger] = useState(false)

  const chrono = useRef(suivreFin())
  const charger = useCallback(async () => {
    if (!code) return
    const envoye = Date.now()
    try {
      const x = await jeu<EtatJeu>(`${code}?jeton=${encodeURIComponent(jeton)}`)
      chrono.current.noter(`${x.statut}:${x.rang}`, x.reste_ms ?? 0, envoye, Date.now()); setE(x); setErreur(null)
    }
    catch (x) { setErreur((x as Error).message) }
  }, [code, jeton])
  useEffect(() => { void charger(); const t = setInterval(charger, 2000); return () => clearInterval(t) }, [charger])

  // Le temps qui reste (donné par le serveur, voir lib/chrono), pour la barre du décompte.
  const [maintenant, setMaintenant] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 200); return () => clearInterval(t) }, [])
  const reste = e?.statut === 'question' ? chrono.current.reste(maintenant) : 0

  // Un son et une vibration à la correction (une fois par question).
  const corrigee = useRef('')
  useEffect(() => {
    if (e?.statut !== 'correction' || corrigee.current === `${e.rang}`) return
    corrigee.current = `${e.rang}`
    if (e.reponse?.juste) { sons.bonne(); navigator.vibrate?.(80) } else { sons.mauvaise(); navigator.vibrate?.([60, 60, 60]) }
  }, [e])

  // À la fin, le téléphone attend que l'écran ait dévoilé le podium.
  const [devoile, setDevoile] = useState(false)
  useEffect(() => {
    if (e?.statut !== 'fin') { setDevoile(false); return }
    const t = setTimeout(() => setDevoile(true), 5600)
    return () => clearTimeout(t)
  }, [e?.statut])

  if (!code) {
    return (
      <Cadre>
        <form className="space-y-4" onSubmit={ev => { ev.preventDefault(); const c = saisie.trim().toUpperCase(); if (/^[A-Z0-9]{5,8}$/.test(c)) naviguer(`/jouer/${c}`) }}>
          <h1 className="text-display font-semibold text-ink">Quiz</h1>
          <label className="block"><span className="mb-1.5 block text-label font-semibold">Le code de la partie (6 lettres ou chiffres)</span>
            <Input value={saisie} onChange={x => setSaisie(x.target.value)} autoCapitalize="characters" autoComplete="off" maxLength={8} className="min-h-[56px] text-center font-mono text-display uppercase tracking-[.3em]" /></label>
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
        <p className="mb-4 text-body-sm text-muted">Appuie sur ton prénom. Vous êtes deux sur ce téléphone ? Choisissez les deux.</p>
        {erreur && <Erreur>{erreur}</Erreur>}
        <ul className="mb-24 grid gap-2">
          {(e.eleves ?? []).map(x => {
            const oui = choisis.includes(x.id)
            return (
              <li key={x.id}>
                <button type="button" aria-pressed={oui} onClick={() => setChoisis(l => oui ? l.filter(y => y !== x.id) : l.length >= 2 ? [l[1], x.id] : [...l, x.id])}
                  className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border-2 px-4 text-left active:scale-[.98] ${oui ? 'border-accent bg-accent/10' : 'border-line/15 bg-card'}`}>
                  <span className="text-body font-semibold text-ink">{oui ? '✓ ' : ''}{nomEleve(x)}</span><ClasseChip classe={x.classe} />
                </button>
              </li>
            )
          })}
        </ul>
        {choisis.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 border-t border-line/10 bg-card p-4">
            <Button variant="primary" className="mx-auto flex w-full max-w-md" disabled={envoi} onClick={async () => {
              setEnvoi(true)
              try { const r = await jeu<{ jeton: string }>(`${code}/rejoindre`, { eleve_ids: choisis }); try { localStorage.setItem(cle, r.jeton) } catch { /* privé */ } setJeton(r.jeton) }
              catch (y) { setErreur((y as Error).message) } finally { setEnvoi(false) }
            }}>{choisis.length === 2 ? 'C’est nous, on joue à deux' : 'C’est moi'}</Button>
          </div>
        )}
      </Cadre>
    )
  }

  const q = e.question
  return (
    <Cadre haut={<p className="flex items-center justify-between gap-3 text-body-sm text-muted"><button type="button" onClick={() => setChanger(true)} disabled={e.statut !== 'attente'} className="flex items-center gap-2 text-left" aria-label="Changer mon image"><AvatarJeu avatar={e.moi.avatar} taille={40} /><span className="font-semibold text-ink">{e.moi.noms}</span></button><span>{e.score ?? 0} points{e.place ? ` · ${e.place === 1 ? '1er' : `${e.place}e`} sur ${e.joueurs}` : ''}</span></p>}>
      {e.statut === 'attente' && (changer ? (
        <ChoixAvatar avatar={e.moi.avatar} envoi={envoi} onChoisir={async a => {
          setEnvoi(true)
          try { await jeu(`${code}/avatar`, { jeton, avatar: a }); await charger(); setChanger(false) } catch (y) { setErreur((y as Error).message) } finally { setEnvoi(false) }
        }} />
      ) : (
        <div className="text-center">
          <div className="mb-3 flex justify-center"><AvatarJeu avatar={e.moi.avatar} taille={120} /></div>
          <Button onClick={() => setChanger(true)}>Changer mon image</Button>
          <Attente texte="C’est bon, vous êtes dans la partie ! Le quiz commence bientôt." />
        </div>
      ))}
      {e.statut === 'question' && q && (
        <>
          <p className="mb-2 text-body-sm text-muted">Question {e.rang + 1} sur {e.total}{q.theme && q.theme !== 'cours' ? '' : ` · ${q.matiere}`}</p>
          <div className="mb-3 h-2.5 overflow-hidden rounded-full bg-white/15" role="timer" aria-label={`${Math.ceil(reste)} secondes`}>
            <div className={`h-full rounded-full transition-[width] duration-200 ease-linear ${reste <= 10 ? 'jeu-lueur bg-[#FF5A6E]' : 'bg-white'}`} style={{ width: `${Math.min(100, (reste / (e.duree_s || 20)) * 100)}%` }} />
          </div>
          {reste <= 10 && reste > 0 && !e.reponse && <p key={`s${Math.ceil(reste)}`} className="jeu-battement mb-1 text-display font-bold text-[#FF8A98]">{Math.ceil(reste)}</p>}
          <h1 key={`q${e.rang}`} className="jeu-pop mb-4 text-title font-semibold text-ink">{q.enonce}</h1>
          {q.image_url && <img src={q.image_url} alt="" className="mb-4 aspect-[16/9] w-full rounded-xl bg-sunken object-cover" />}
          {e.reponse
            ? <Attente texte="Réponse envoyée ! Attends la correction." />
            : <QuizReponses key={`r${e.rang}`} anime grand choix={q.choix} desactive={envoi} onChoisir={async i => {
                deverrouiller(); setEnvoi(true)
                try { await jeu(`${code}/repondre`, { jeton, choix: i }); await charger() } catch (y) { setErreur((y as Error).message) } finally { setEnvoi(false) }
              }} />}
          {erreur && <Erreur>{erreur}</Erreur>}
        </>
      )}
      {e.statut === 'correction' && q && (
        <div key={e.rang} className="text-center">
          {e.reponse?.juste && <Confettis n={30} />}
          <p className={`mb-2 text-display font-bold ${e.reponse?.juste ? 'jeu-pop text-[#5BE38A]' : 'jeu-secoue text-[#FF8A98]'}`}>{e.reponse?.juste ? `Bravo ! +${e.reponse.points}` : e.reponse ? 'Raté' : 'Pas de réponse'}</p>
          {e.reponse?.bonus && <p className="mb-1 text-body font-semibold text-success">Bonus : une question d’une classe au-dessus, +250 !</p>}
          {e.reponse?.juste && e.reponse.ms !== undefined && <p className="text-body text-ink">En {(e.reponse.ms / 1000).toFixed(1).replace('.', ',')} s{e.reponse.ms < 5000 ? ' : réponse rapide, bonus dans les points !' : ''}</p>}
          {!e.reponse?.juste && q.bonne !== undefined && <p className="text-body text-ink">La bonne réponse : <b>{q.choix[q.bonne]}</b></p>}
          {q.explication && <p className="mt-3 text-body-sm text-muted">{q.explication}</p>}
          <p className="jeu-entre mt-6 rounded-xl bg-white/10 px-4 py-3 text-title font-semibold">Ton score : {e.score} points</p>
          <p className="mt-2 text-body-sm text-muted">Le classement reste secret jusqu’au podium.</p>
        </div>
      )}
      {e.statut === 'fin' && !devoile && <Attente texte="Regarde l’écran : le podium arrive…" />}
      {e.statut === 'fin' && devoile && (
        <div className="jeu-pop text-center">
          {e.place !== null && e.place !== undefined && e.place <= 3 && <Confettis />}
          <p className="text-display font-bold text-ink">{e.place === 1 ? '1er !' : `${e.place}e`}</p>
          <p className="mb-5 text-body text-muted">{e.score} points</p>
          <ol className="space-y-1 text-body">{(e.podium ?? []).map(p => <li key={p.noms} className="flex items-center justify-center gap-2">{p.rang}. <AvatarJeu avatar={p.avatar} taille={28} /> {p.noms} · {p.points}</li>)}</ol>
        </div>
      )}
    </Cadre>
  )
}

function Cadre({ children, haut }: { children: React.ReactNode; haut?: React.ReactNode }) {
  return (
    <div className="fond-jeu min-h-screen">
      <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6" onPointerDown={deverrouiller}>
        {haut && <div className="mb-6">{haut}</div>}
        <div className="flex-1">{children}</div>
      </main>
    </div>
  )
}
function Attente({ texte }: { texte: string }) {
  return <div className="py-10 text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-white" aria-hidden /><p className="text-title text-ink">{texte}</p></div>
}
