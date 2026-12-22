import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, Dumbbell, Expand, Globe2, MoonStar, Volume2, VolumeX } from 'lucide-react'
import { Button, Erreur, cx } from '../components/ui'
import QuizReponses from '../components/QuizReponses'
import AvatarJeu from '../components/AvatarJeu'
import Confettis from '../components/Confettis'
import { changerSon, deverrouiller, sonActif, sons } from '../lib/sons'
import { ClasseChip, MatiereChip } from '../components/Teintes'
import { api } from '../lib/api'
import { suivreFin } from '../lib/chrono'
import { CRENEAUX, estCreneau, estMatiere } from '../../shared/scolaire'
import { THEMES, estTheme } from '../../shared/quiz'

interface Score { jeton: string; eleve_ids: string[]; noms: string; classes: string[]; avatar: string | null; points: number; justes: number; rang: number }
interface Partie {
  id: string; code: string; creneau: string | null; statut: 'attente' | 'question' | 'correction' | 'fin'; rang: number; total: number
  debut_q: string | null; duree_s: number; nombre: number; reponses: number; scores: Score[]; reste_ms: number
  question: { matiere: string; classe: string; theme: string; image_url: string | null; image_credit: string; enonce: string; choix: string[]; bonne: number; explication: string; source: string } | null
}
const ICONE_THEME = { cours: BookOpen, culture: Globe2, sport: Dumbbell, islam: MoonStar }
const PODIUM = ['bg-[#1F6FEB] text-white', 'bg-[#E0263C] text-white', 'bg-[#F7B500] text-[#1F1A00]']

/**
 * Le tableau de la partie, en plein écran (sans le menu du site) : tout tient dans la
 * hauteur de l'écran, même un vidéoprojecteur en 1280 × 720. Le QR code pour rejoindre,
 * puis chaque question (bandeau, minuteur, photo, tuiles), la correction et le podium.
 */
export default function QuizEcran() {
  const { id = '' } = useParams()
  const [p, setP] = useState<Partie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [qr, setQr] = useState('')
  const [maintenant, setMaintenant] = useState(Date.now())
  const avance = useRef('')

  // Le chrono vient du serveur (reste_ms) : on le décompte depuis la réception, pas avec l'heure du téléphone.
  const chrono = useRef(suivreFin())
  const charger = useCallback(async () => {
    const envoye = Date.now()
    try { const x = await api.get<Partie>(`/quiz/sessions/${id}`); chrono.current.noter(`${x.statut}:${x.rang}`, x.reste_ms, envoye, Date.now()); setP(x) } catch (e) { setErreur((e as Error).message) }
  }, [id])
  useEffect(() => { void charger(); const t = setInterval(charger, 1200); return () => clearInterval(t) }, [charger])
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 250); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!p?.code) return
    void import('qrcode').then(m => m.default.toString(`${location.origin}/jouer/${p.code}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })).then(setQr)
  }, [p?.code])

  // Avancer depuis l'état vu par cet écran : un double appui ou un deuxième écran ne sautent
  // plus la correction, le serveur ignore l'avance déjà faite.
  const [envoi, setEnvoi] = useState(false)
  const suivant = useCallback(async () => {
    if (!p) return
    setEnvoi(true)
    try { setErreur(null); await api.post(`/quiz/sessions/${id}/suivant`, { statut: p.statut, rang: p.rang }); await charger() }
    catch (e) { setErreur((e as Error).message) } finally { setEnvoi(false) }
  }, [id, charger, p])

  const reste = p && p.statut === 'question' ? chrono.current.reste(maintenant) : 0
  const seconde = Math.ceil(reste), urgent = p?.statut === 'question' && seconde <= 10

  // Les sons : tic des 10 dernières secondes, buzzer à zéro, la réponse qui apparaît.
  const [son, setSon] = useState(sonActif)
  const dernier = useRef({ seconde: -1, etape: '' })
  useEffect(() => {
    if (!p) return
    const etape = `${p.statut}:${p.rang}`, avant = dernier.current
    if (p.statut === 'question' && seconde !== avant.seconde && avant.etape === etape) {
      if (seconde <= 10 && seconde > 0) sons.tic(seconde)
      if (seconde === 0) sons.buzzer()
    }
    if (p.statut === 'correction' && avant.etape !== etape && avant.etape.startsWith('question')) sons.revelation()
    dernier.current = { seconde, etape }
  }, [p, seconde])

  // Le podium se découvre : roulement, 3e, 2e, puis le 1er avec la fanfare.
  const [revele, setRevele] = useState(0)
  const fin = p?.statut === 'fin'
  useEffect(() => {
    if (!fin) { setRevele(0); return }
    sons.roulement(1.6)
    const t = [1800, 3400, 5200].map((ms, i) => setTimeout(() => { setRevele(i + 1); i === 2 ? sons.fanfare() : sons.marche() }, ms))
    return () => t.forEach(clearTimeout)
  }, [fin])
  useEffect(() => {
    if (!p || p.statut !== 'question') return
    if ((reste <= 0 || (p.scores.length > 0 && p.reponses >= p.scores.length)) && avance.current !== `${p.rang}`) { avance.current = `${p.rang}`; void suivant() }
  }, [p, reste, suivant])

  const pleinEcran = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.() }

  if (!p) return <div className="p-8">{erreur ? <Erreur>{erreur}</Erreur> : <p className="text-muted">Chargement…</p>}</div>
  const q = p.question
  const theme = q && estTheme(q.theme) ? q.theme : 'cours'
  const Icone = ICONE_THEME[theme]

  return (
    <main onPointerDown={deverrouiller} className={cx('fond-jeu flex h-[100dvh] flex-col px-[3vw] py-[2vh]', p.statut === 'attente' ? 'overflow-y-auto md:overflow-hidden' : 'overflow-hidden')}>
      <div className="mb-[1.5vh] flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-body-sm">
        <Link to="/quiz/direct" className="inline-flex min-h-[44px] items-center font-semibold text-accent">← Quiz en direct</Link>
        <span className="text-muted">Quiz{p.creneau && estCreneau(p.creneau) ? ` · ${CRENEAUX[p.creneau].label}` : ''} · code <b className="font-mono text-ink">{p.code}</b></span>
        <span className="ml-auto" />
        {p.statut !== 'fin' && <button type="button" className="inline-flex min-h-[44px] items-center text-muted hover:text-ink" onClick={() => { if (confirm('Finir la partie maintenant ?')) void api.post(`/quiz/sessions/${id}/finir`).then(charger) }}>Finir la partie</button>}
        <button type="button" onClick={() => { deverrouiller(); setSon(!son); changerSon(!son) }} aria-pressed={son}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-muted hover:text-ink">{son ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />} Son</button>
        <button type="button" onClick={pleinEcran} className="hidden min-h-[44px] items-center gap-1.5 font-semibold text-accent md:inline-flex"><Expand size={16} aria-hidden /> Plein écran</button>
      </div>
      {erreur && <Erreur>{erreur}</Erreur>}

      {p.statut === 'attente' && (
        <div className="grid gap-6 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,auto)_1fr] md:items-center md:gap-[4vw]">
          {/* Sur un téléphone en hauteur, tout s'empile et défile ; sur grand écran, côte à côte. */}
          <div className="flex flex-col items-center justify-center md:h-full md:min-h-0">
            <div className="aspect-square w-[min(58vh,72vw)] rounded-2xl border border-line/15 bg-white p-[1.5vh] md:max-h-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR code pour rejoindre" />
            <p className="mt-[1.5vh] break-all text-center text-body text-muted">Scanne, ou va sur <b className="text-ink">{location.host}/jouer</b></p>
            <p className="font-mono text-[6vh] font-bold leading-none tracking-[.25em] text-ink">{p.code}</p>
          </div>
          <div className="md:min-h-0 md:self-stretch md:overflow-y-auto md:py-[2vh]">
            <h1 className="mb-[2vh] text-[4vh] font-semibold text-ink">{p.scores.length} téléphone{p.scores.length > 1 ? 's' : ''}</h1>
            <ul className="mb-[3vh] flex flex-wrap gap-2">
              {p.scores.map(s => <li key={s.jeton} className="flex items-center gap-2 rounded-full bg-sunken py-1 pl-1 pr-3 text-body font-semibold text-ink"><AvatarJeu avatar={s.avatar} taille={40} />{s.noms} {[...new Set(s.classes)].map(c => <ClasseChip key={c} classe={c} />)}</li>)}
            </ul>
            <Button variant="primary" disabled={!p.scores.length || envoi} onClick={() => { deverrouiller(); void suivant() }}>Commencer</Button>
            <p className="mt-2 text-body-sm text-muted">{p.nombre} questions au niveau moyen des joueurs.{' '}
              <Link to={`/quiz/${id}/questions`} target="_blank" rel="noreferrer" className="font-semibold text-accent">Voir et changer les questions</Link> (sur ton téléphone, pas sur l’écran projeté).</p>
          </div>
        </div>
      )}

      {(p.statut === 'question' || p.statut === 'correction') && q && (
        <>
          <div key={p.rang} className="jeu-pop mb-[1.5vh] shrink-0 rounded-xl bg-card px-[2vw] py-[1.5vh] text-center shadow-sm ring-1 ring-line/10">
            <p className="text-[1.8vh] text-muted">Question {p.rang + 1} sur {p.total}</p>
            <h1 className="text-[clamp(1.1rem,2.6vh,1.4rem)] font-semibold leading-tight text-ink md:text-[clamp(1.25rem,4.2vh,3rem)]">{q.enonce}</h1>
          </div>
          <div className="mb-[1.5vh] grid min-h-0 flex-1 grid-cols-2 grid-rows-[auto_minmax(0,1fr)] items-center gap-2 md:grid-cols-[minmax(0,12vh)_1fr_minmax(0,12vh)] md:grid-rows-1 md:gap-[2vw]">
            <div className={cx('flex aspect-square h-14 items-center justify-center justify-self-start rounded-full font-bold text-white transition-colors md:h-auto md:w-full md:justify-self-auto',
              p.statut !== 'question' ? 'bg-success text-2xl md:text-[5vh]' : urgent ? 'jeu-lueur bg-[#C8102E] text-3xl md:text-[7vh]' : 'bg-white/15 text-2xl ring-4 ring-white/40 md:text-[5vh]')} aria-label="secondes restantes">
              {p.statut === 'question' ? <span key={urgent ? seconde : 'calme'} className={urgent ? 'jeu-battement' : undefined}>{seconde}</span> : '✓'}
            </div>
            <div className="col-span-2 row-start-2 flex h-full min-h-0 flex-col items-center justify-center md:col-span-1 md:col-start-2 md:row-start-1">
              {p.statut === 'correction' && q.explication ? (
                <div className="max-w-3xl rounded-xl bg-success/10 px-[2vw] py-[2vh] text-center">
                  <p className="text-[2.6vh] text-ink">{q.explication}</p>
                  {q.source && <p className="mt-1 text-[1.6vh] text-muted">Source : {q.source}</p>}
                </div>
              ) : q.image_url ? (
                <figure className="flex h-full min-h-0 flex-col items-center">
                  <img src={q.image_url} alt="" className="min-h-0 flex-1 rounded-xl object-contain" />
                  {q.image_credit && <figcaption className="mt-1 max-w-full shrink-0 truncate text-[1.4vh] text-muted">Photo : {q.image_credit}</figcaption>}
                </figure>
              ) : (
                <div className="flex h-full max-h-[30vh] w-full max-w-xl flex-col items-center justify-center gap-2 rounded-xl bg-sunken">
                  <Icone aria-hidden className="h-[10vh] w-[10vh] text-accent" strokeWidth={1.5} />
                  <span className="flex items-center gap-2 text-body font-semibold text-ink">{THEMES[theme]}{theme === 'cours' && estMatiere(q.matiere) && <MatiereChip matiere={q.matiere} />}</span>
                  <span className="text-body-sm text-muted">niveau {q.classe}</span>
                </div>
              )}
            </div>
            <div className="col-start-2 row-start-1 justify-self-end text-center md:col-start-3 md:justify-self-auto">
              {p.statut === 'question'
                ? <p className="flex items-baseline gap-1.5 md:block"><span className="text-2xl font-bold leading-none text-ink md:block md:text-[5vh]">{p.reponses}</span><span className="text-body-sm text-muted md:text-[1.8vh]">réponse{p.reponses > 1 ? 's' : ''}</span></p>
                : <Button variant="primary" disabled={envoi} onClick={() => void suivant()}>{p.rang + 1 >= p.total ? 'Podium' : 'Suivante'}</Button>}
            </div>
          </div>
          <div className="shrink-0"><QuizReponses key={p.rang} anime ecran choix={q.choix} bonne={p.statut === 'correction' ? q.bonne : undefined} /></div>
          {p.statut === 'correction' && <p className="jeu-entre mt-[1.5vh] shrink-0 text-center text-[2vh] text-muted">Chacun voit ses points sur son téléphone. Le classement reste secret jusqu’au podium.</p>}
        </>
      )}

      {p.statut === 'fin' && (
        <div className="flex min-h-0 flex-1 flex-col">
          {revele >= 3 && <Confettis />}
          <h1 className="jeu-pop mb-[2vh] shrink-0 text-center text-[5vh] font-semibold text-ink">{revele ? 'Le podium' : 'Et le podium est…'}</h1>
          <div className="mx-auto mb-[3vh] grid w-full max-w-4xl shrink-0 grid-cols-3 items-end gap-[2vw] text-center">
            {[1, 0, 2].map(i => p.scores[i] && (
              <div key={i} className={revele >= 3 - i ? undefined : 'invisible'}>
                <div className={cx('flex justify-center', revele >= 3 - i && 'jeu-pop')}><AvatarJeu avatar={p.scores[i].avatar} taille={i === 0 ? 96 : 72} /></div>
                <p className="mt-1 text-[2.4vh] font-semibold text-ink">{p.scores[i].noms}</p>
                <p className="text-[1.9vh] text-muted">{p.scores[i].points} points</p>
                <div className={cx('mt-2 flex items-start justify-center rounded-t-xl pt-2 text-[5vh] font-bold', revele >= 3 - i && 'jeu-barre', PODIUM[i], i === 0 ? 'h-[22vh]' : i === 1 ? 'h-[16vh]' : 'h-[11vh]')}>{p.scores[i].rang}</div>
              </div>
            ))}
          </div>
          <ol className={cx('mx-auto min-h-0 w-full max-w-3xl flex-1 divide-y divide-line/10 overflow-y-auto', revele >= 3 ? 'jeu-entre' : 'invisible')}>
            {p.scores.slice(3).map(s => (
              <li key={s.jeton} className="flex items-center gap-3 py-1.5">
                <span className="w-7 text-right font-semibold tabular-nums text-muted">{s.rang}</span>
                <AvatarJeu avatar={s.avatar} taille={28} />
                <span className="flex-1 text-body font-semibold text-ink">{s.noms}</span>
                <span className="text-body-sm text-muted">{s.justes} juste{s.justes > 1 ? 's' : ''}</span>
                <span className="w-16 text-right font-semibold tabular-nums text-ink">{s.points}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </main>
  )
}
