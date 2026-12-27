/**
 * Taleem sur Cloudflare : ce Worker sert l'API sous /api, le reste (dist/) est servi
 * tel quel. Deux sortes d'accès :
 *   - les bénévoles, avec le code commun et leur prénom (cookie signé) ;
 *   - le Mac (veilleur, outils/taleem.mjs), avec le jeton TALEEM_AGENT_TOKEN, qui seul
 *     peut publier des fiches et tenir le profil et les notions des élèves.
 */
import { Hono, type Context } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { secureHeaders } from 'hono/secure-headers'
import {
  COOKIE, DUREE_S, RENOUVELER_S, creerJeton, egal, lireJeton, nettoyerPrenom, resteJeton,
} from '../shared/session'
import {
  CLASSES, COULEURS, ETAPES, ETATS_NOTION, ORIGINES, PRESENCES, STATUTS_FICHE, TYPES_FICHE,
  PDF_MAX_OCTETS, PHOTO_MAX_OCTETS, POULS_MAX_MS, NIVEAUX_ELEVE, DUREE_MIN, DUREE_MAX, aujourdhui, cycle, dateSaisie, derniereSeance, ecrireCreneaux, estCreneau, lireCreneaux, estDate, estImage, estFiliere, estMatiere, estJourDeSeance, joursEntre, lireDuree,
} from '../shared/scolaire'
import { idVideo, lienVideo, lireEpisode, lireVideoIndexee, pourChercher, rangClasse } from '../shared/video'
import { lireCode } from '../shared/code'
import { avatarHasard, ecrireAvatar, lireAvatar } from '../shared/avatars'
import { routeDuMac } from './mac'
import { MATIERES_BON_SENS, carte, choisirMots, estMatiereBonSens, type MotBonSens } from '../shared/bonSens'
import { DECISIONS, GENRES_REMARQUE, PERTINENCES } from '../shared/remarques'
import { THEMES, type Theme, BONUS_NIVEAU, auDessus, DUREE_QUESTION_S, LONGUEURS, LONGUEUR_DEFAUT, choisirQuestions, classer, codePartie, estTheme, lireCodePartie, pointsReponse, repartition } from '../shared/quiz'
import { calculerPoints, estQualite, mentions, rentree, type DonneesPoints, type QualiteCopie } from '../shared/points'
import {
  calculerStats, debutPeriode, estGenre, lirePeriode, mediane, SEMAINES,
  type DemandeStat, type ExecutionStat, type FicheStat,
} from '../shared/stats'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  TALEEM_CODE?: string
  TALEEM_SECRET?: string
  TALEEM_AGENT_TOKEN?: string
  /** Pause après un mauvais code (800 ms ; 0 dans les essais). */
  PAUSE_ERREUR_MS?: number
  /** Qui décide des remarques (Faiz par défaut). */
  TALEEM_DECIDEUR?: string
}

type Vars = { qui: string; agent: boolean }
type C = Context<{ Bindings: Env; Variables: Vars }>

const app = new Hono<{ Bindings: Env; Variables: Vars }>().basePath('/api')
// En-têtes de sécurité sur toute l'API (audit TAL-10) : pas d'affichage dans un cadre, pas de
// devinette du type des fichiers servis (photos, PDF).
app.use('*', secureHeaders({ xFrameOptions: 'DENY', referrerPolicy: 'strict-origin-when-cross-origin', crossOriginResourcePolicy: 'same-origin', crossOriginOpenerPolicy: 'same-origin' }))

const maintenant = () => new Date().toISOString()
const nouvelId = () => crypto.randomUUID()
const refus = (c: C, status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 503, error: string) => c.json({ error }, status)

/** D1 rend un BLOB en tableau de nombres ou en ArrayBuffer selon les versions. */
function octets(v: unknown): Uint8Array {
  if (v instanceof ArrayBuffer) return new Uint8Array(v)
  if (Array.isArray(v)) return new Uint8Array(v)
  if (v instanceof Uint8Array) return v
  return new Uint8Array()
}

const texte = (v: unknown, max = 4000): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')

async function corpsJson(c: C): Promise<Record<string, unknown>> {
  try {
    const b = await c.req.json()
    return b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : {}
  } catch { return {} }
}

// ── Session ──────────────────────────────────────────────────────────────────

/**
 * Freiner les essais en série (connexion, codes de quiz) : au-delà de `max` dans la fenêtre,
 * true. Compteur dans D1, par clé (« connexion:<ip> »).
 */
async function freiner(db: D1Database, cle: string, max: number, fenetreS: number, compter = true) {
  const t = Math.floor(Date.now() / 1000)
  if (!compter) {
    const r = await db.prepare('SELECT n, debut FROM freins WHERE cle = ?').bind(cle).first<{ n: number; debut: number }>()
    return !!r && r.debut > t - fenetreS && r.n >= max
  }
  const r = await db.prepare(`INSERT INTO freins (cle, n, debut) VALUES (?1, 1, ?2)
    ON CONFLICT(cle) DO UPDATE SET n = CASE WHEN debut < ?2 - ?3 THEN 1 ELSE n + 1 END,
      debut = CASE WHEN debut < ?2 - ?3 THEN ?2 ELSE debut END RETURNING n`).bind(cle, t, fenetreS).first<{ n: number }>()
  return (r?.n ?? 0) > max
}
const ipDe = (c: Context) => c.req.header('cf-connecting-ip') ?? 'inconnue'
/** La clé de signature des sessions : le secret ET le code (changer le code déconnecte tout le monde). */
const cleSession = (env: Env) => `${env.TALEEM_SECRET}:${env.TALEEM_CODE}`

app.post('/session', async c => {
  const { TALEEM_CODE, TALEEM_SECRET } = c.env
  if (!TALEEM_CODE || !TALEEM_SECRET) return refus(c, 503, 'Le site n’est pas encore configuré.')
  const b = await corpsJson(c)
  const prenom = nettoyerPrenom(b.prenom)
  if (!prenom) return refus(c, 400, 'Écris ton prénom.')
  // Deux freins : 8 erreurs par prénom et par adresse (un bénévole qui se trompe ne bloque
  // pas tout le wifi de l'association), 30 par adresse quel que soit le prénom.
  const ip = ipDe(c), clePrenom = `connexion:${ip}:${prenom.toLowerCase()}`, cleIp = `connexion:${ip}`
  if (await freiner(c.env.DB, clePrenom, 8, 600, false) || await freiner(c.env.DB, cleIp, 30, 600, false))
    return refus(c, 429, 'Trop d’essais : réessaie dans 10 minutes.')
  if (!egal(texte(b.code, 200), TALEEM_CODE)) {
    await freiner(c.env.DB, clePrenom, 8, 600)
    await freiner(c.env.DB, cleIp, 30, 600)
    await new Promise(r => setTimeout(r, c.env.PAUSE_ERREUR_MS ?? 800)) // freine aussi les essais en série
    return refus(c, 401, 'Ce code n’est pas le bon.')
  }
  setCookie(c, COOKIE, await creerJeton(prenom, cleSession(c.env)), {
    httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: DUREE_S,
  })
  return c.json({ prenom })
})

/** Empreinte d'un cookie de session : ce qui est gardé d'une session fermée. */
async function empreinte(cookie: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cookie))
  return [...new Uint8Array(h)].map(o => o.toString(16).padStart(2, '0')).join('')
}

// Se déconnecter ferme la session aussi côté serveur : le même cookie, rejoué, est refusé.
app.delete('/session', async c => {
  const cookie = getCookie(c, COOKIE)
  if (cookie) {
    await c.env.DB.prepare('INSERT OR IGNORE INTO sessions_fermees (empreinte, jusqua) VALUES (?, ?)')
      .bind(await empreinte(cookie), Math.floor(Date.now() / 1000) + Math.max(0, resteJeton(cookie))).run()
  }
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

// ── Quiz en direct : le côté élève, sans connexion (le code de la partie suffit) ──

/** La partie d'un code : la plus récente de moins de 3 heures. */
async function partieDuCode(db: D1Database, saisi: string) {
  const code = lireCodePartie(saisi)
  if (!code) return null
  return db.prepare(`SELECT * FROM quiz_sessions WHERE code = ? AND cree_le > ? ORDER BY cree_le DESC LIMIT 1`)
    .bind(code, new Date(Date.now() - 3 * 3600e3).toISOString()).first<PartieLigne>()
}
interface PartieLigne { id: string; code: string; creneau: string | null; statut: string; questions: string; rang: number; debut_q: string | null; duree_s: number; nombre: number; classement: string | null; cree_le: string; par: string }
const LIKE_CRENEAU = `(',' || COALESCE(e.creneau, '') || ',') LIKE ?`

app.get('/jeu/:code', async c => {
  const db = c.env.DB, p = await partieDuCode(db, c.req.param('code'))
  if (!p) {
    // Un code faux : on freine qui en essaie beaucoup (les prénoms des élèves ne se devinent pas).
    if (await freiner(db, `jeu:${ipDe(c)}`, 20, 600)) return refus(c, 429, 'Trop d’essais : réessaie dans 10 minutes.')
    return refus(c, 404, 'Pas de partie avec ce code. Vérifie le code.')
  }
  const jeton = c.req.query('jeton') ?? ''
  const scores = jeton ? await classementPartie(db, p) : []
  const mien = scores.find(x => x.jeton === jeton)
  const moi = mien ? { eleve_id: mien.eleve_ids[0], noms: mien.noms, avatar: mien.avatar } : null
  const ids = JSON.parse(p.questions) as string[]
  const reste_ms = p.statut === 'question' && p.debut_q ? Math.max(0, Date.parse(p.debut_q) + p.duree_s * 1000 - Date.now()) : 0
  const base = { statut: p.statut, rang: p.rang, total: ids.length, duree_s: p.duree_s, debut_q: p.debut_q, reste_ms, moi: moi ? { noms: moi.noms, avatar: moi.avatar } : null }
  if (!moi) {
    // La liste des prénoms seulement tant que la partie attend ses joueurs.
    if (p.statut !== 'attente') return c.json(base)
    // Choisir son prénom : les élèves du créneau (tous si la partie n'a pas de créneau).
    const { results } = await db.prepare(`SELECT e.id, e.prenom, e.initiale, e.classe FROM eleves e WHERE e.actif = 1
      ${p.creneau ? `AND ${LIKE_CRENEAU}` : ''} AND e.id NOT IN (SELECT eleve_id FROM quiz_joueurs WHERE session_id = ?)
      ORDER BY e.prenom COLLATE NOCASE`).bind(...(p.creneau ? [`%,${p.creneau},%`] : []), p.id).all()
    return c.json({ ...base, eleves: results })
  }
  // Chacun voit son score, jamais celui des autres ni sa place : tout se découvre au podium.
  const out: Record<string, unknown> = { ...base, score: mien?.points ?? 0, place: p.statut === 'fin' ? mien?.rang ?? null : null, joueurs: scores.length }
  const qid = ids[p.rang]
  if (qid && (p.statut === 'question' || p.statut === 'correction')) {
    const q = await db.prepare('SELECT id, matiere, classe, theme, image_url, enonce, choix, bonne, explication FROM quiz_questions WHERE id = ?').bind(qid)
      .first<{ id: string; matiere: string; classe: string; theme: string; image_url: string | null; enonce: string; choix: string; bonne: number; explication: string }>()
    const rep = await db.prepare('SELECT choix, juste, points, ms FROM quiz_reponses WHERE session_id = ? AND question_id = ? AND eleve_id = ?')
      .bind(p.id, qid, moi.eleve_id).first<{ choix: number; juste: number; points: number; ms: number }>()
    if (q) out.question = { matiere: q.matiere, classe: q.classe, theme: q.theme, image_url: q.image_url, enonce: q.enonce, choix: JSON.parse(q.choix),
      ...(p.statut === 'correction' ? { bonne: q.bonne, explication: q.explication } : {}) }
    out.reponse = rep ? { choix: rep.choix, ...(p.statut === 'correction' ? { juste: !!rep.juste, points: rep.points, ms: rep.ms, bonus: !!rep.juste && !!q && !!mien && auDessus(q.classe, mien.classes[0]) } : {}) } : null
  }
  if (p.statut === 'fin') out.podium = scores.slice(0, 3).map(x => ({ noms: x.noms, avatar: x.avatar, points: x.points, rang: x.rang }))
  return c.json(out)
})

/** Une photo de question ajoutée par un bénévole (publique : les téléphones des élèves l'affichent). */
app.get('/jeu/photos/:id', async c => {
  const r = await c.env.DB.prepare('SELECT mime, image FROM quiz_photos WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; image: ArrayBuffer }>()
  if (!r) return refus(c, 404, 'Photo introuvable.')
  return new Response(r.image, { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } })
})

app.post('/jeu/:code/rejoindre', async c => {
  const db = c.env.DB, p = await partieDuCode(db, c.req.param('code'))
  if (!p) return refus(c, 404, 'Cette partie est finie.')
  if (p.statut !== 'attente') return refus(c, 409, 'La partie a déjà commencé : on ne peut plus la rejoindre.')
  const b = await corpsJson(c)
  // Un élève, ou deux qui partagent le même téléphone.
  const ids = [...new Set((Array.isArray(b.eleve_ids) ? b.eleve_ids : [b.eleve_id]).filter((x): x is string => typeof x === 'string'))]
  if (!ids.length || ids.length > 2) return refus(c, 400, 'Choisis ton prénom (deux au plus sur un téléphone).')
  for (const id of ids) {
    const e = await db.prepare(`SELECT e.id FROM eleves e WHERE e.id = ? AND e.actif = 1 ${p.creneau ? `AND ${LIKE_CRENEAU}` : ''}`)
      .bind(id, ...(p.creneau ? [`%,${p.creneau},%`] : [])).first()
    if (!e) return refus(c, 400, 'Choisis ton prénom dans la liste.')
    if (await db.prepare('SELECT 1 FROM quiz_joueurs WHERE session_id = ? AND eleve_id = ?').bind(p.id, id).first()) {
      return refus(c, 409, 'Ce prénom est déjà dans la partie. Si c’est toi, demande au bénévole.')
    }
  }
  const jeton = crypto.randomUUID(), quand = maintenant()
  // Une image de profil au hasard, d'un animal pas encore pris dans la partie.
  const { results: pris } = await db.prepare('SELECT DISTINCT avatar FROM quiz_joueurs WHERE session_id = ? AND avatar IS NOT NULL').bind(p.id).all<{ avatar: string }>()
  const avatar = avatarHasard(pris.map(x => x.avatar))
  await db.batch(ids.map(id => db.prepare('INSERT INTO quiz_joueurs (session_id, eleve_id, jeton, avatar, cree_le) VALUES (?, ?, ?, ?, ?)').bind(p.id, id, jeton, avatar, quand)))
  return c.json({ jeton })
})

/** Changer son image de profil (animal et accessoire). */
app.post('/jeu/:code/avatar', async c => {
  const db = c.env.DB, p = await partieDuCode(db, c.req.param('code'))
  if (!p) return refus(c, 404, 'Partie introuvable.')
  const b = await corpsJson(c)
  const a = lireAvatar(b.avatar)
  if (!a) return refus(c, 400, 'Image inconnue.')
  const r = await db.prepare('UPDATE quiz_joueurs SET avatar = ? WHERE jeton = ? AND session_id = ?').bind(ecrireAvatar(a), String(b.jeton ?? ''), p.id).run()
  return r.meta.changes ? c.json({ ok: true }) : refus(c, 403, 'Rejoins d’abord la partie.')
})

app.post('/jeu/:code/repondre', async c => {
  const db = c.env.DB, p = await partieDuCode(db, c.req.param('code'))
  if (!p || p.statut !== 'question' || !p.debut_q) return refus(c, 409, 'Trop tard pour cette question.')
  const b = await corpsJson(c)
  const { results: membres } = await db.prepare('SELECT j.eleve_id, e.classe FROM quiz_joueurs j JOIN eleves e ON e.id = j.eleve_id WHERE j.jeton = ? AND j.session_id = ?').bind(String(b.jeton ?? ''), p.id).all<{ eleve_id: string; classe: string }>()
  if (!membres.length) return refus(c, 403, 'Rejoins d’abord la partie.')
  const qid = (JSON.parse(p.questions) as string[])[p.rang]
  const q = await db.prepare('SELECT bonne, choix, classe FROM quiz_questions WHERE id = ?').bind(qid).first<{ bonne: number; choix: string; classe: string }>()
  const choix = Number(b.choix)
  if (!q || !Number.isInteger(choix) || choix < 0 || choix >= JSON.parse(q.choix).length) return refus(c, 400, 'Réponse inconnue.')
  const ms = Date.now() - Date.parse(p.debut_q)
  if (ms > p.duree_s * 1000 + 1500) return refus(c, 409, 'Temps écoulé.')
  const juste = choix === q.bonne
  await db.batch(membres.map(m => db.prepare(`INSERT OR IGNORE INTO quiz_reponses (session_id, question_id, eleve_id, choix, juste, ms, points) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    // Une bonne réponse à une question d'une classe au-dessus de la sienne : un bonus.
    .bind(p.id, qid, m.eleve_id, choix, juste ? 1 : 0, ms, pointsReponse(juste, ms, p.duree_s) + (juste && auDessus(q.classe, m.classe) ? BONUS_NIVEAU : 0))))
  return c.json({ ok: true })
})

/**
 * Les scores d'une partie par joueur (un téléphone : un élève, ou deux qui jouent ensemble),
 * classés (ex aequo au même rang). Les deux élèves d'un téléphone ont les mêmes réponses.
 */
async function scoresPartie(db: D1Database, sessionId: string) {
  const [membres, reps] = await db.batch([
    db.prepare(`SELECT j.jeton, j.eleve_id, j.avatar, e.prenom, e.initiale, e.classe FROM quiz_joueurs j JOIN eleves e ON e.id = j.eleve_id
      WHERE j.session_id = ? ORDER BY j.cree_le, e.prenom`).bind(sessionId),
    db.prepare('SELECT eleve_id, SUM(points) AS points, SUM(juste) AS justes FROM quiz_reponses WHERE session_id = ? GROUP BY eleve_id').bind(sessionId),
  ])
  const parEleve = new Map((reps.results as { eleve_id: string; points: number; justes: number }[]).map(x => [x.eleve_id, x]))
  const equipes = new Map<string, { jeton: string; eleve_ids: string[]; noms: string; classes: string[]; avatar: string | null; points: number; justes: number }>()
  for (const m of membres.results as { jeton: string; eleve_id: string; avatar: string | null; prenom: string; initiale: string; classe: string }[]) {
    const nom = `${m.prenom}${m.initiale ? ` ${m.initiale}.` : ''}`
    const e = equipes.get(m.jeton)
    if (e) { e.eleve_ids.push(m.eleve_id); e.noms += ` & ${nom}`; e.classes.push(m.classe) }
    else {
      const r = parEleve.get(m.eleve_id)
      equipes.set(m.jeton, { jeton: m.jeton, eleve_ids: [m.eleve_id], noms: nom, classes: [m.classe], avatar: m.avatar, points: r?.points ?? 0, justes: r?.justes ?? 0 })
    }
  }
  return classer([...equipes.values()])
}

/** Le classement d'une partie : gardé dans la partie dès qu'elle a commencé (pas recalculé à chaque appel). */
async function classementPartie(db: D1Database, p: PartieLigne) {
  if (p.statut !== 'attente' && p.classement) return JSON.parse(p.classement) as Awaited<ReturnType<typeof scoresPartie>>
  return scoresPartie(db, p.id)
}
/** Recalcule et garde le classement (à la correction de chaque question et à la fin). */
async function garderClassement(db: D1Database, id: string) {
  await db.prepare('UPDATE quiz_sessions SET classement = ? WHERE id = ?').bind(JSON.stringify(await scoresPartie(db, id)), id).run()
}

// Tout le reste demande une session ou le jeton du Mac.
app.use('*', async (c, next) => {
  const auth = c.req.header('authorization')
  const jeton = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (jeton && c.env.TALEEM_AGENT_TOKEN && egal(jeton, c.env.TALEEM_AGENT_TOKEN)) {
    // Le jeton du Mac n'ouvre que ce dont ses outils ont besoin (audit TAL-12).
    if (!routeDuMac(c.req.method, c.req.path)) return refus(c, 403, 'Route fermée au jeton du Mac.')
    c.set('qui', 'Claude'); c.set('agent', true)
    return next()
  }
  const cookie = getCookie(c, COOKIE)
  const prenom = c.env.TALEEM_SECRET ? await lireJeton(cookie, cleSession(c.env)) : null
  if (!prenom || !cookie) return refus(c, 401, 'Connecte-toi.')
  if (await c.env.DB.prepare('SELECT 1 FROM sessions_fermees WHERE empreinte = ?').bind(await empreinte(cookie)).first())
    return refus(c, 401, 'Connecte-toi.')
  // Renouvelé à l'usage : un bénévole qui vient chaque semaine reste connecté.
  if (cookie && resteJeton(cookie) < RENOUVELER_S) {
    setCookie(c, COOKIE, await creerJeton(prenom, cleSession(c.env)), {
      httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: DUREE_S,
    })
  }
  c.set('qui', prenom); c.set('agent', false)
  return next()
})

app.use('/agent/*', async (c, next) => (c.get('agent') ? next() : refus(c, 403, 'Réservé au Mac.')))

app.get('/session', c => c.json({ prenom: c.get('qui') }))

// ── État du Mac ──────────────────────────────────────────────────────────────

async function lireEtat<T>(db: D1Database, cle: string): Promise<T | null> {
  const r = await db.prepare('SELECT valeur FROM etat WHERE cle = ?').bind(cle).first<{ valeur: string }>()
  if (!r) return null
  try { return JSON.parse(r.valeur) as T } catch { return null }
}

async function ecrireEtat(db: D1Database, cle: string, valeur: unknown) {
  await db.prepare('INSERT INTO etat (cle, valeur) VALUES (?1, ?2) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur')
    .bind(cle, JSON.stringify(valeur)).run()
}

app.get('/etat', async c => {
  const pouls = await lireEtat<{ vu_le: string; travail?: string; pause?: string | null; economie?: string | null; fond?: number }>(c.env.DB, 'pouls')
  const enLigne = !!pouls && Date.now() - Date.parse(pouls.vu_le) < POULS_MAX_MS
  // Quota Claude atteint : le Mac est allumé mais ne fabrique plus jusqu'à `pause`.
  const pause = enLigne && pouls?.pause && Date.parse(pouls.pause) > Date.now() ? pouls.pause : null
  const [file, durees] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT COUNT(*) FILTER (WHERE statut = 'en_attente') AS n, COUNT(*) FILTER (WHERE statut = 'en_cours') AS c
      FROM demandes WHERE statut IN ('en_attente', 'en_cours')`),
    // Le temps réel des dernières fiches (prise → prête), pour annoncer une attente honnête.
    c.env.DB.prepare(`SELECT (julianday(faite_le) - julianday(prise_le)) * 86400 AS s FROM demandes
      WHERE statut = 'faite' AND prise_le IS NOT NULL AND faite_le IS NOT NULL AND faite_le > prise_le
      ORDER BY faite_le DESC LIMIT 12`),
  ])
  return c.json({
    mac: { en_ligne: enLigne, vu_le: pouls?.vu_le ?? null, travail: enLigne && !pause ? pouls?.travail ?? null : null, pause,
      economie: enLigne && pouls?.economie && Date.parse(pouls.economie) > Date.now() ? pouls.economie : null },
    file: (file.results[0] as { n: number } | undefined)?.n ?? 0,
    en_cours: (file.results[0] as { c: number } | undefined)?.c ?? 0,
    // Copies ou réserve en cours : une place de moins pour les demandes.
    fond: enLigne && !pause ? pouls?.fond ?? 0 : 0,
    duree_s: mediane((durees.results as { s: number }[]).map(r => r.s)),
  })
})

// ── Élèves ───────────────────────────────────────────────────────────────────

interface EleveLigne {
  id: string; prenom: string; initiale: string; classe: string; matieres: string
  infos: string; profil: string; actif: number; cree_le: string
  filiere: string | null; niveau: string; fiches_aerees: number; creneau: string | null
}
const eleveJson = (e: EleveLigne) => ({ ...e, matieres: JSON.parse(e.matieres || '[]') as string[], actif: !!e.actif, fiches_aerees: !!e.fiches_aerees })

function lireEleve(b: Record<string, unknown>, partiel: boolean) {
  const out: Record<string, unknown> = {}
  if (!partiel || 'prenom' in b) {
    const p = nettoyerPrenom(b.prenom)
    if (!p) return { erreur: 'Le prénom est obligatoire (lettres seulement).' }
    out.prenom = p
  }
  if ('initiale' in b) out.initiale = texte(b.initiale, 2).toUpperCase().replace(/[^\p{L}]/gu, '')
  if (!partiel || 'classe' in b) {
    if (!CLASSES.includes(b.classe as never)) return { erreur: 'Choisis une classe.' }
    out.classe = b.classe
  }
  if ('matieres' in b) {
    const m = Array.isArray(b.matieres) ? b.matieres.filter(estMatiere) : []
    out.matieres = JSON.stringify([...new Set(m)])
  }
  if ('infos' in b) out.infos = texte(b.infos, 4000)
  if ('actif' in b) out.actif = b.actif ? 1 : 0
  // La filière n'a de sens qu'au lycée ; « générale » ou rien : pas de filière.
  if ('filiere' in b) out.filiere = estFiliere(b.filiere) && b.filiere !== 'generale' ? b.filiere : null
  if (out.classe && cycle(String(out.classe)) !== 'lycee') out.filiere = null
  if ('niveau' in b) {
    if (!(typeof b.niveau === 'string' && b.niveau in NIVEAUX_ELEVE)) return { erreur: 'Niveau inconnu.' }
    out.niveau = b.niveau
  }
  if ('fiches_aerees' in b) out.fiches_aerees = b.fiches_aerees ? 1 : 0
  if ('creneaux' in b) out.creneau = ecrireCreneaux(b.creneaux)
  else if ('creneau' in b) out.creneau = ecrireCreneaux(b.creneau)
  return { valeurs: out }
}

app.get('/eleves', async c => {
  const { results } = await c.env.DB.prepare(`
    SELECT e.*,
      (SELECT COUNT(*) FROM fiches f WHERE f.eleve_id = e.id AND f.statut = 'reserve') AS reserve,
      (SELECT MAX(date) FROM presences p WHERE p.eleve_id = e.id AND p.statut IN ('present', 'retard')) AS derniere_venue
    FROM eleves e ORDER BY e.actif DESC, e.prenom COLLATE NOCASE`).all<EleveLigne & { reserve: number; derniere_venue: string | null }>()
  return c.json(results.map(e => ({ ...eleveJson(e), reserve: e.reserve, derniere_venue: e.derniere_venue })))
})

app.post('/eleves', async c => {
  const r = lireEleve(await corpsJson(c), false)
  if ('erreur' in r) return refus(c, 400, r.erreur!)
  const v = r.valeurs
  const id = nouvelId()
  await c.env.DB.prepare(
    'INSERT INTO eleves (id, prenom, initiale, classe, matieres, infos, filiere, niveau, fiches_aerees, creneau, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(id, v.prenom, v.initiale ?? '', v.classe, v.matieres ?? '[]', v.infos ?? '', v.filiere ?? null, v.niveau ?? 'classe', v.fiches_aerees ?? 0, v.creneau ?? null, maintenant()).run()
  return c.json({ id }, 201)
})

app.patch('/eleves/:id', async c => {
  const r = lireEleve(await corpsJson(c), true)
  if ('erreur' in r) return refus(c, 400, r.erreur!)
  const champs = Object.keys(r.valeurs)
  if (!champs.length) return c.json({ ok: true })
  const res = await c.env.DB.prepare(`UPDATE eleves SET ${champs.map(k => `${k} = ?`).join(', ')} WHERE id = ?`)
    .bind(...Object.values(r.valeurs), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Élève introuvable.')
})

/** Effacement complet (droit à l'oubli) : l'élève et tout ce qui le concerne. */
app.delete('/eleves/:id', async c => {
  const id = c.req.param('id')
  const { results: travaux } = await c.env.DB.prepare('SELECT DISTINCT travail_id AS t FROM copies WHERE eleve_id = ? AND travail_id IS NOT NULL')
    .bind(id).all<{ t: string }>()
  await c.env.DB.batch(
    [c.env.DB.prepare('DELETE FROM lecon_photos WHERE lecon_id IN (SELECT id FROM lecons WHERE eleve_id = ?)').bind(id),
      // Les statistiques gardent le temps et le type, plus rien qui mène à l'élève.
      c.env.DB.prepare(`UPDATE executions SET fiche_id = NULL, demande_id = NULL
        WHERE fiche_id IN (SELECT id FROM fiches WHERE eleve_id = ?1) OR demande_id IN (SELECT id FROM demandes WHERE eleve_id = ?1)`).bind(id),
    ].concat(
    ['presences', 'comportements', 'notions', 'notions_historique', 'copies', 'fiches', 'demandes', 'lecons']
      .map(t => c.env.DB.prepare(`DELETE FROM ${t} WHERE eleve_id = ?`).bind(id)))
      .concat(c.env.DB.prepare('DELETE FROM eleves WHERE id = ?').bind(id)),
  )
  // Un travail dont il ne reste plus aucune copie (l'élève était seul à l'avoir fait) part aussi.
  for (const { t } of travaux) {
    const reste = await c.env.DB.prepare('SELECT 1 FROM copies WHERE travail_id = ? LIMIT 1').bind(t).first()
    if (!reste) await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM enonces WHERE travail_id = ?').bind(t),
      c.env.DB.prepare('DELETE FROM travaux WHERE id = ?').bind(t),
    ])
  }
  return c.json({ ok: true })
})

/** Les identifiants des photos d'une leçon, dans l'ordre (JSON). */
const PHOTOS_LECON_JSON = `(SELECT json_group_array(id) FROM (SELECT id FROM lecon_photos WHERE lecon_id = l.id ORDER BY cree_le))`
const avecPhotos = (l: Record<string, unknown>) => ({ ...l, photos: JSON.parse(String(l.photos ?? '[]')) as string[] })

/** Les identifiants des photos d'énoncé d'un travail, dans l'ordre d'envoi (JSON). */
const ENONCES_JSON = `(SELECT json_group_array(id) FROM (SELECT id FROM enonces WHERE travail_id = t.id ORDER BY cree_le))`
const avecEnonces = (t: Record<string, unknown>) => ({ ...t, enonces: JSON.parse(String(t.enonces ?? '[]')) as string[] })

/**
 * Les colonnes d'une demande pour le site, avec sa place dans la file (`avant` : combien
 * passent avant elle, celle que le Mac fabrique comprise) pour la barre de progression.
 */
const DEMANDE_COLS = `d.id, d.eleve_id, d.type, d.matiere, d.notion, d.consignes, d.urgent, d.duree_min, d.par, d.statut, d.erreur,
  d.fiche_id, d.lecon_id, d.video_url, d.episode, d.avis, d.confirme, d.etape, d.progres, d.cree_le, d.prise_le, d.faite_le,
  CASE WHEN d.statut = 'en_attente' THEN
    (SELECT COUNT(*) FROM demandes x WHERE x.statut = 'en_cours'
       OR (x.statut = 'en_attente' AND (x.urgent > d.urgent OR (x.urgent = d.urgent AND x.cree_le < d.cree_le))))
  END AS avant`
const FICHE_COLS = `f.id, f.code, f.eleve_id, f.type, f.matiere, f.notion, f.titre, f.resume, f.statut, f.demande_id, f.lecon_id, f.video_url, f.episode, f.sources, f.duree_min,
  f.cree_le, f.imprimee_le, f.imprimee_par, f.corrige IS NOT NULL AS a_corrige`

async function dossier(db: D1Database, id: string) {
  const e = await db.prepare('SELECT * FROM eleves WHERE id = ?').bind(id).first<EleveLigne>()
  if (!e) return null
  const [notions, comportements, presences, copies, fiches, demandes, travaux, lecons] = await db.batch([
    db.prepare('SELECT matiere, notion, etat, commentaire, maj_le FROM notions WHERE eleve_id = ? ORDER BY matiere, notion').bind(id),
    db.prepare('SELECT date, couleur, note, par FROM comportements WHERE eleve_id = ? ORDER BY date DESC LIMIT 40').bind(id),
    db.prepare('SELECT date, statut FROM presences WHERE eleve_id = ? ORDER BY date DESC LIMIT 80').bind(id),
    db.prepare('SELECT id, date, matiere, legende, fiche_id, travail_id, page, note_ecole, commentaire, par, taille, analyse, analysee_le, cree_le FROM copies WHERE eleve_id = ? ORDER BY cree_le DESC LIMIT 80').bind(id),
    // Les 60 dernières fiches, et toutes ses fiches de cours (son classeur, chapitre par chapitre).
    db.prepare(`SELECT ${FICHE_COLS} FROM fiches f WHERE f.eleve_id = ?1 AND (f.type = 'cours'
      OR f.id IN (SELECT id FROM fiches WHERE eleve_id = ?1 ORDER BY cree_le DESC LIMIT 60)) ORDER BY f.cree_le DESC`).bind(id),
    db.prepare(`SELECT ${DEMANDE_COLS} FROM demandes d WHERE d.eleve_id = ? ORDER BY d.cree_le DESC LIMIT 20`).bind(id),
    db.prepare(`SELECT t.*, ${ENONCES_JSON} AS enonces FROM travaux t
      WHERE t.id IN (SELECT travail_id FROM copies WHERE eleve_id = ?) ORDER BY t.date DESC, t.cree_le DESC LIMIT 40`).bind(id),
    db.prepare(`SELECT l.*, ${PHOTOS_LECON_JSON} AS photos FROM lecons l WHERE l.eleve_id = ? ORDER BY l.date DESC, l.cree_le DESC LIMIT 40`).bind(id),
  ])
  // Le quiz : seulement les questions de sa classe (le suivi), et les bonnes réponses au-dessus (bonus).
  const { results: quiz } = await db.prepare(`SELECT q.theme, q.matiere, q.notion, q.classe, q.enonce, q.choix, q.bonne, r.juste, r.ms, s.cree_le AS date
    FROM quiz_reponses r JOIN quiz_questions q ON q.id = r.question_id JOIN quiz_sessions s ON s.id = r.session_id
    WHERE r.eleve_id = ? ORDER BY s.cree_le DESC LIMIT 400`).bind(id)
    .all<{ theme: string; matiere: string; notion: string; classe: string; enonce: string; choix: string; bonne: number; juste: number; ms: number; date: string }>()
  const aSonNiveau = quiz.filter(x => x.classe === e.classe)
  return {
    eleve: eleveJson(e),
    notions: notions.results, comportements: comportements.results, presences: presences.results,
    copies: copies.results, fiches: fiches.results, demandes: demandes.results,
    travaux: (travaux.results as Record<string, unknown>[]).map(avecEnonces),
    lecons: (lecons.results as Record<string, unknown>[]).map(avecPhotos),
    quiz: {
      reponses: aSonNiveau.length, justes: aSonNiveau.filter(x => x.juste).length,
      au_dessus_justes: quiz.filter(x => x.juste && auDessus(x.classe, e.classe)).length,
      par_theme: Object.entries(aSonNiveau.reduce((m, x) => {
        const k = x.theme === 'cours' ? `cours:${x.matiere}` : x.theme
        const v = m[k] ?? { n: 0, justes: 0 }; v.n++; if (x.juste) v.justes++; m[k] = v; return m
      }, {} as Record<string, { n: number; justes: number }>)).map(([cle, v]) => ({ cle, ...v })),
      ratees: aSonNiveau.filter(x => !x.juste).slice(0, 20).map(x => ({ date: x.date.slice(0, 10), theme: x.theme, matiere: x.matiere,
        notion: x.notion, enonce: x.enonce, reponse: (JSON.parse(x.choix) as string[])[x.bonne] })),
    },
  }
}

app.get('/eleves/:id', async c => {
  const d = await dossier(c.env.DB, c.req.param('id'))
  return d ? c.json(d) : refus(c, 404, 'Élève introuvable.')
})

// ── Séance : l'appel, le comportement et la passation ───────────────────────

app.get('/seance', async c => {
  const date = c.req.query('date')
  if (!estDate(date)) return refus(c, 400, 'Date invalide.')
  const { results } = await c.env.DB.prepare(`
    SELECT e.id, e.prenom, e.initiale, e.classe, e.filiere, e.creneau, e.matieres,
      p.statut AS presence, k.couleur, k.note, k.qualites, k.par AS note_par,
      (SELECT json_object('date', date, 'couleur', couleur, 'note', note, 'par', par)
         FROM comportements WHERE eleve_id = e.id AND date < ?1 ORDER BY date DESC LIMIT 1) AS precedente,
      (SELECT COUNT(*) FROM fiches f WHERE f.eleve_id = e.id AND f.statut = 'reserve') AS reserve
    FROM eleves e
    LEFT JOIN presences p ON p.eleve_id = e.id AND p.date = ?1
    LEFT JOIN comportements k ON k.eleve_id = e.id AND k.date = ?1
    WHERE e.actif = 1
    ORDER BY e.prenom COLLATE NOCASE`).bind(date).all<Record<string, unknown> & { matieres: string; precedente: string | null }>()
  // Les notes de comportement peuvent être sensibles : seulement pour l'onglet Comportement
  // (?notes=1) et la fiche de l'élève. Ailleurs, juste le fait qu'il y a quelque chose à lire.
  const avecNotes = c.req.query('notes') === '1'
  return c.json(results.map(r => {
    const prec = r.precedente ? JSON.parse(r.precedente) as { date: string; couleur: string | null; note: string; par: string } : null
    const base = { ...r, matieres: JSON.parse(r.matieres || '[]'), qualites: JSON.parse(String(r.qualites ?? '[]')), note_a_lire: !!prec && (!!prec.note || prec.couleur === 'rouge') }
    return avecNotes ? { ...base, precedente: prec } : { ...base, note: null, precedente: prec && { ...prec, note: '' } }
  }))
})

// Les dimanches sans soutien : une ligne d'`etat` par date (deux bénévoles en même temps ne s'écrasent pas).
const CLE_SANS_SEANCE = 'sans_seance:'
app.get('/sans-seance', async c => {
  const { results } = await c.env.DB.prepare('SELECT cle FROM etat WHERE cle >= ?1 AND cle < ?2 ORDER BY cle')
    .bind(CLE_SANS_SEANCE, 'sans_seance;').all<{ cle: string }>()
  return c.json(results.map(r => r.cle.slice(CLE_SANS_SEANCE.length)))
})
app.put('/sans-seance', async c => {
  const b = await corpsJson(c)
  if (!estDate(b.date) || typeof b.sans !== 'boolean') return refus(c, 400, 'Date invalide ou demande incomplète.')
  if (!estJourDeSeance(b.date) || Math.abs(joursEntre(aujourdhui(), b.date)) > 400) return refus(c, 400, 'Choisis un dimanche.')
  if (!b.sans) await c.env.DB.prepare('DELETE FROM etat WHERE cle = ?').bind(CLE_SANS_SEANCE + b.date).run()
  else {
    if (await c.env.DB.prepare('SELECT 1 FROM presences WHERE date = ? LIMIT 1').bind(b.date).first()) return refus(c, 409, 'L’appel de ce dimanche est déjà commencé : il y a eu soutien.')
    await ecrireEtat(c.env.DB, CLE_SANS_SEANCE + b.date, { par: c.get('qui'), le: maintenant() })
  }
  return c.json({ ok: true })
})

app.put('/presences', async c => {
  const b = await corpsJson(c)
  if (!dateSaisie(b.date) || typeof b.eleve_id !== 'string') return refus(c, 400, 'Date invalide ou demande incomplète.')
  if (!(await eleveExiste(c.env.DB, b.eleve_id))) return refus(c, 404, 'Élève introuvable.')
  if (b.statut === null) {
    await c.env.DB.prepare('DELETE FROM presences WHERE eleve_id = ? AND date = ?').bind(b.eleve_id, b.date).run()
    return c.json({ ok: true })
  }
  if (!(typeof b.statut === 'string' && b.statut in PRESENCES)) return refus(c, 400, 'Statut inconnu.')
  await c.env.DB.prepare(`INSERT INTO presences (eleve_id, date, statut, par, maj_le) VALUES (?1, ?2, ?3, ?4, ?5)
    ON CONFLICT(eleve_id, date) DO UPDATE SET statut = excluded.statut, par = excluded.par, maj_le = excluded.maj_le`)
    .bind(b.eleve_id, b.date, b.statut, c.get('qui'), maintenant()).run()
  return c.json({ ok: true })
})

/**
 * L'appel en un seul envoi (audit TAL-02) : tous les pointages d'une séance d'un coup, dans
 * une seule transaction. Le téléphone garde ceux qui ne sont pas partis et les renvoie.
 */
app.put('/presences/lot', async c => {
  const b = await corpsJson(c)
  if (!dateSaisie(b.date) || !Array.isArray(b.presences) || b.presences.length > 200) return refus(c, 400, 'Date invalide ou demande incomplète.')
  const l = (b.presences as Record<string, unknown>[]).filter(x => typeof x.eleve_id === 'string' && (x.statut === null || (typeof x.statut === 'string' && x.statut in PRESENCES)))
  const ids = [...new Set(l.map(x => x.eleve_id as string))]
  if (!ids.length) return c.json({ ok: true, n: 0 })
  const { results } = await c.env.DB.prepare(`SELECT id FROM eleves WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all<{ id: string }>()
  const connus = new Set(results.map(x => x.id)), quand = maintenant(), qui = c.get('qui')
  await c.env.DB.batch(l.filter(x => connus.has(x.eleve_id as string)).map(x => x.statut === null
    ? c.env.DB.prepare('DELETE FROM presences WHERE eleve_id = ? AND date = ?').bind(x.eleve_id, b.date)
    : c.env.DB.prepare(`INSERT INTO presences (eleve_id, date, statut, par, maj_le) VALUES (?1, ?2, ?3, ?4, ?5)
        ON CONFLICT(eleve_id, date) DO UPDATE SET statut = excluded.statut, par = excluded.par, maj_le = excluded.maj_le`)
      .bind(x.eleve_id, b.date, x.statut, qui, quand)))
  return c.json({ ok: true, n: l.length, inconnus: ids.filter(x => !connus.has(x)) })
})

app.get('/presences', async c => {
  const debut = c.req.query('debut'), fin = c.req.query('fin')
  if (!estDate(debut) || !estDate(fin)) return refus(c, 400, 'Période invalide.')
  const { results } = await c.env.DB.prepare(
    'SELECT eleve_id, date, statut FROM presences WHERE date BETWEEN ? AND ? ORDER BY date',
  ).bind(debut, fin).all()
  return c.json(results)
})

app.put('/comportements', async c => {
  const b = await corpsJson(c)
  if (!dateSaisie(b.date) || typeof b.eleve_id !== 'string') return refus(c, 400, 'Date invalide ou demande incomplète.')
  if (!(await eleveExiste(c.env.DB, b.eleve_id))) return refus(c, 404, 'Élève introuvable.')
  const couleur = b.couleur === null || b.couleur === undefined ? null : b.couleur
  if (couleur !== null && !(typeof couleur === 'string' && couleur in COULEURS)) return refus(c, 400, 'Couleur inconnue.')
  const note = texte(b.note, 2000)
  // L'attitude (points de récompense) : gardée telle quelle si la demande n'en parle pas.
  const qualites = Array.isArray(b.qualites) ? JSON.stringify([...new Set(b.qualites.filter(estQualite))]) : null
  const avant = await c.env.DB.prepare('SELECT qualites, note, par, maj_le FROM comportements WHERE eleve_id = ? AND date = ?')
    .bind(b.eleve_id, b.date).first<{ qualites: string; note: string; par: string; maj_le: string }>()
  const garde = qualites ?? avant?.qualites ?? '[]'
  // La note a changé depuis que ce bénévole l'a ouverte (un autre l'a écrite) : on ne l'écrase pas
  // sans le dire (audit TAL-16). Le téléphone montre l'autre note et garde la sienne.
  if (typeof b.note_vue === 'string' && avant && avant.note !== b.note_vue && avant.note !== note && avant.par !== c.get('qui')) {
    return c.json({ error: `Note modifiée entre-temps par ${avant.par}.`, conflit: { note: avant.note, par: avant.par } }, 409)
  }
  if (couleur === null && !note && garde === '[]') {
    await c.env.DB.prepare('DELETE FROM comportements WHERE eleve_id = ? AND date = ?').bind(b.eleve_id, b.date).run()
    return c.json({ ok: true })
  }
  await c.env.DB.prepare(`INSERT INTO comportements (eleve_id, date, couleur, note, qualites, par, maj_le) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
    ON CONFLICT(eleve_id, date) DO UPDATE SET couleur = excluded.couleur, note = excluded.note, qualites = excluded.qualites,
      par = excluded.par, maj_le = excluded.maj_le`)
    .bind(b.eleve_id, b.date, couleur, note, garde, c.get('qui'), maintenant()).run()
  return c.json({ ok: true })
})

app.get('/comportements', async c => {
  const depuis = c.req.query('depuis')
  if (!estDate(depuis)) return refus(c, 400, 'Date invalide.')
  const { results } = await c.env.DB.prepare(`
    SELECT k.eleve_id, e.prenom, e.initiale, e.classe, k.date, k.couleur, k.note, k.par
    FROM comportements k JOIN eleves e ON e.id = k.eleve_id
    WHERE k.date >= ? ORDER BY k.date DESC, e.prenom COLLATE NOCASE`).bind(depuis).all()
  return c.json(results)
})

// ── Copies (photos) ──────────────────────────────────────────────────────────

const MIMES_PHOTO = ['image/jpeg', 'image/png', 'image/webp']
/** Une vraie image (premiers octets), pas un fichier déguisé en image. */
const vraieImage = async (f: File) => estImage(new Uint8Array(await f.slice(0, 12).arrayBuffer()))
const eleveExiste = async (db: D1Database, id: string) => !!(await db.prepare('SELECT 1 FROM eleves WHERE id = ?').bind(id).first())

app.post('/copies', async c => {
  const f = await c.req.formData().catch(() => null)
  const photo = f?.get('photo')
  const eleveId = f?.get('eleve_id')
  if (!f || typeof eleveId !== 'string' || !(photo instanceof File)) return refus(c, 400, 'Photo manquante.')
  if (!(await eleveExiste(c.env.DB, eleveId))) return refus(c, 404, 'Élève introuvable.')
  if (!MIMES_PHOTO.includes(photo.type) || !(await vraieImage(photo))) return refus(c, 400, 'Envoie une photo (JPEG, PNG ou WebP).')
  if (photo.size > PHOTO_MAX_OCTETS) return refus(c, 413, 'Photo trop lourde.')
  let date = f.get('date'), matiere = f.get('matiere'), ficheId = f.get('fiche_id')
  const travailId = texte(f.get('travail_id'), 100) || null
  // Une copie rattachée à un travail en reprend la date, la matière et la fiche.
  if (travailId) {
    const t = await c.env.DB.prepare('SELECT date, matiere, fiche_id FROM travaux WHERE id = ?').bind(travailId)
      .first<{ date: string; matiere: string; fiche_id: string | null }>()
    if (!t) return refus(c, 404, 'Travail introuvable.')
    date = t.date; matiere = t.matiere; ficheId = t.fiche_id
  }
  const id = nouvelId()
  await c.env.DB.prepare(`INSERT INTO copies (id, eleve_id, date, matiere, legende, fiche_id, travail_id, note_ecole, commentaire, par, mime, taille, data, cree_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, eleveId, dateSaisie(date) ? date : aujourdhui(),
    estMatiere(matiere) ? matiere : '', texte(f.get('legende'), 300),
    typeof ficheId === 'string' && ficheId ? ficheId : null, travailId,
    texte(f.get('note_ecole'), 30) || null, texte(f.get('commentaire'), 1000),
    c.get('qui'), photo.type, photo.size, await photo.arrayBuffer(), maintenant(),
  ).run()
  return c.json({ id }, 201)
})

/** Corriger une copie : la rendre à un autre élève (elle sera relue), sa note, un commentaire. */
app.patch('/copies/:id', async c => {
  const b = await corpsJson(c)
  const sets: string[] = [], vals: unknown[] = []
  if (typeof b.eleve_id === 'string') {
    const e = await c.env.DB.prepare('SELECT id FROM eleves WHERE id = ?').bind(b.eleve_id).first()
    if (!e) return refus(c, 404, 'Élève introuvable.')
    sets.push('eleve_id = ?', 'analyse = NULL', 'analysee_le = NULL'); vals.push(b.eleve_id)
  }
  if ('note_ecole' in b) { sets.push('note_ecole = ?'); vals.push(texte(b.note_ecole, 30) || null) }
  if ('commentaire' in b) { sets.push('commentaire = ?'); vals.push(texte(b.commentaire, 1000)) }
  if ('legende' in b) { sets.push('legende = ?'); vals.push(texte(b.legende, 300)) }
  if (!sets.length) return c.json({ ok: true })
  await c.env.DB.prepare(`UPDATE copies SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, c.req.param('id')).run()
  return c.json({ ok: true })
})

app.get('/copies/:id/image', async c => {
  const r = await c.env.DB.prepare('SELECT mime, data FROM copies WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; data: unknown }>()
  if (!r) return refus(c, 404, 'Photo introuvable.')
  return new Response(octets(r.data), { headers: { 'content-type': r.mime, 'cache-control': 'private, max-age=31536000, immutable' } })
})

app.delete('/copies/:id', async c => {
  const res = await c.env.DB.prepare('DELETE FROM copies WHERE id = ?').bind(c.req.param('id')).run()
  if (!res.meta.changes) return refus(c, 404, 'Déjà supprimé ou introuvable.')
  return c.json({ ok: true })
})

// ── Travaux : un énoncé commun, et les copies de chaque élève qui l'a fait ──

function lireTravail(b: Record<string, unknown>, partiel: boolean) {
  const out: Record<string, unknown> = {}
  if (!partiel || 'origine' in b) {
    if (!(typeof b.origine === 'string' && b.origine in ORIGINES)) return { erreur: 'Dis d’où vient ce travail.' }
    out.origine = b.origine
  }
  if (!partiel || 'date' in b) out.date = dateSaisie(b.date) ? b.date : aujourdhui()
  if ('matiere' in b) out.matiere = estMatiere(b.matiere) ? b.matiere : ''
  if ('titre' in b) out.titre = texte(b.titre, 200)
  if ('fiche_id' in b) out.fiche_id = typeof b.fiche_id === 'string' && b.fiche_id ? b.fiche_id : null
  return { valeurs: out }
}

const COPIES_DU_TRAVAIL = `(SELECT json_group_array(json_object('id', c.id, 'eleve_id', c.eleve_id, 'prenom', e.prenom,
  'initiale', e.initiale, 'classe', e.classe, 'note_ecole', c.note_ecole, 'commentaire', c.commentaire,
  'analyse', c.analyse, 'par', c.par, 'cree_le', c.cree_le))
  FROM copies c JOIN eleves e ON e.id = c.eleve_id WHERE c.travail_id = t.id)`
const avecCopies = (t: Record<string, unknown>) => ({ ...avecEnonces(t), copies: JSON.parse(String(t.copies ?? '[]')) })

app.post('/travaux', async c => {
  const r = lireTravail(await corpsJson(c), false)
  if ('erreur' in r) return refus(c, 400, r.erreur!)
  const v = r.valeurs, id = nouvelId()
  await c.env.DB.prepare('INSERT INTO travaux (id, date, matiere, origine, titre, fiche_id, par, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, v.date, v.matiere ?? '', v.origine, v.titre ?? '', v.fiche_id ?? null, c.get('qui'), maintenant()).run()
  return c.json({ id }, 201)
})

app.get('/travaux', async c => {
  const { results } = await c.env.DB.prepare(`SELECT t.*, ${ENONCES_JSON} AS enonces, ${COPIES_DU_TRAVAIL} AS copies
    FROM travaux t ORDER BY t.date DESC, t.cree_le DESC LIMIT 80`).all<Record<string, unknown>>()
  return c.json(results.map(avecCopies))
})

app.get('/travaux/:id', async c => {
  const t = await c.env.DB.prepare(`SELECT t.*, ${ENONCES_JSON} AS enonces, ${COPIES_DU_TRAVAIL} AS copies
    FROM travaux t WHERE t.id = ?`).bind(c.req.param('id')).first<Record<string, unknown>>()
  return t ? c.json(avecCopies(t)) : refus(c, 404, 'Travail introuvable.')
})

app.patch('/travaux/:id', async c => {
  const r = lireTravail(await corpsJson(c), true)
  if ('erreur' in r) return refus(c, 400, r.erreur!)
  const champs = Object.keys(r.valeurs)
  if (!champs.length) return c.json({ ok: true })
  await c.env.DB.prepare(`UPDATE travaux SET ${champs.map(k => `${k} = ?`).join(', ')} WHERE id = ?`)
    .bind(...Object.values(r.valeurs), c.req.param('id')).run()
  // Les copies suivent la date et la matière du travail.
  await c.env.DB.prepare('UPDATE copies SET date = (SELECT date FROM travaux WHERE id = ?1), matiere = (SELECT matiere FROM travaux WHERE id = ?1) WHERE travail_id = ?1')
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

app.delete('/travaux/:id', async c => {
  const id = c.req.param('id')
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM copies WHERE travail_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM enonces WHERE travail_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM travaux WHERE id = ?').bind(id),
  ])
  return c.json({ ok: true })
})

app.post('/travaux/:id/enonces', async c => {
  const f = await c.req.formData().catch(() => null)
  const photo = f?.get('photo')
  if (!(photo instanceof File)) return refus(c, 400, 'Photo manquante.')
  if (!MIMES_PHOTO.includes(photo.type) || !(await vraieImage(photo))) return refus(c, 400, 'Envoie une photo (JPEG, PNG ou WebP).')
  if (photo.size > PHOTO_MAX_OCTETS) return refus(c, 413, 'Photo trop lourde.')
  const t = await c.env.DB.prepare('SELECT id FROM travaux WHERE id = ?').bind(c.req.param('id')).first()
  if (!t) return refus(c, 404, 'Travail introuvable.')
  const id = nouvelId()
  await c.env.DB.prepare('INSERT INTO enonces (id, travail_id, mime, taille, data, cree_le) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, c.req.param('id'), photo.type, photo.size, await photo.arrayBuffer(), maintenant()).run()
  return c.json({ id }, 201)
})

app.get('/enonces/:id/image', async c => {
  const r = await c.env.DB.prepare('SELECT mime, data FROM enonces WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; data: unknown }>()
  if (!r) return refus(c, 404, 'Photo introuvable.')
  return new Response(octets(r.data), { headers: { 'content-type': r.mime, 'cache-control': 'private, max-age=31536000, immutable' } })
})

app.delete('/enonces/:id', async c => {
  const res = await c.env.DB.prepare('DELETE FROM enonces WHERE id = ?').bind(c.req.param('id')).run()
  if (!res.meta.changes) return refus(c, 404, 'Déjà supprimé ou introuvable.')
  return c.json({ ok: true })
})

// ── Fiches ───────────────────────────────────────────────────────────────────

app.get('/fiches', async c => {
  const statut = c.req.query('statut')
  const eleve = c.req.query('eleve')
  const conds: string[] = [], vals: string[] = []
  if (statut && statut in STATUTS_FICHE) { conds.push('f.statut = ?'); vals.push(statut) }
  if (eleve) { conds.push('f.eleve_id = ?'); vals.push(eleve) }
  const { results } = await c.env.DB.prepare(`
    SELECT f.id, f.eleve_id, e.prenom, e.initiale, e.classe, e.filiere, f.type, f.matiere, f.notion, f.titre, f.resume,
      f.statut, f.lecon_id, f.video_url, f.episode, f.sources, f.duree_min, f.cree_le, f.imprimee_le, f.imprimee_par, f.corrige IS NOT NULL AS a_corrige
    FROM fiches f JOIN eleves e ON e.id = f.eleve_id
    ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''}
    ORDER BY f.cree_le DESC LIMIT 200`).bind(...vals).all()
  return c.json(results)
})

app.get('/fiches/:id/:quoi{enonce|corrige|tex}', async c => {
  const quoi = c.req.param('quoi')
  const r = await c.env.DB.prepare(`SELECT titre, ${quoi} AS contenu FROM fiches WHERE id = ?`)
    .bind(c.req.param('id')).first<{ titre: string; contenu: unknown }>()
  if (!r || r.contenu == null) return refus(c, 404, 'Fichier introuvable.')
  if (quoi === 'tex') return c.text(String(r.contenu))
  const nom = `${r.titre}${quoi === 'corrige' ? ' (corrigé)' : ''}.pdf`.replace(/["\\/]/g, '-')
  return new Response(octets(r.contenu), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(nom)}`,
      'cache-control': 'private, max-age=86400',
    },
  })
})

app.patch('/fiches/:id', async c => {
  const b = await corpsJson(c)
  if (!(typeof b.statut === 'string' && b.statut in STATUTS_FICHE)) return refus(c, 400, 'Statut inconnu.')
  const imprimee = b.statut === 'imprimee'
  const res = await c.env.DB.prepare(`UPDATE fiches SET statut = ?1,
      imprimee_le = CASE WHEN ?2 THEN ?3 ELSE imprimee_le END,
      imprimee_par = CASE WHEN ?2 THEN ?4 ELSE imprimee_par END,
      faite_le = CASE WHEN ?1 = 'faite' THEN COALESCE(faite_le, ?3) ELSE faite_le END
    WHERE id = ?5`).bind(b.statut, imprimee ? 1 : 0, maintenant(), c.get('qui'), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Fiche introuvable.')
})

// ── Points de récompense (vus seulement par les bénévoles) ───────────────────

app.get('/points', async c => {
  // La date de départ choisie sur la page Points, sinon la rentrée.
  const choisie = await lireEtat<string>(c.env.DB, 'points_depuis')
  const depuis = estDate(choisie) ? choisie : rentree(new Date())
  const db = c.env.DB
  const [eleves, presences, comportements, fiches, copies, notions] = await db.batch([
    db.prepare('SELECT id, prenom, initiale, classe, filiere, creneau FROM eleves WHERE actif = 1'),
    db.prepare('SELECT eleve_id, date, statut FROM presences WHERE date >= ?').bind(depuis),
    db.prepare('SELECT eleve_id, date, couleur, qualites FROM comportements WHERE date >= ?').bind(depuis),
    db.prepare(`SELECT id, eleve_id, type, statut, lecon_id, faite_le, imprimee_le, cree_le FROM fiches
      WHERE type IN ('exercices', 'jeu', 'quiz', 'evaluation', 'melange', 'controle') AND statut <> 'reserve' AND cree_le >= ?`).bind(depuis),
    db.prepare(`SELECT k.id, k.eleve_id, k.date, k.matiere, k.fiche_id, k.travail_id, t.origine, k.note_ecole, k.qualite
      FROM copies k LEFT JOIN travaux t ON t.id = k.travail_id WHERE k.date >= ?`).bind(depuis),
    db.prepare('SELECT eleve_id, matiere, notion, avant, apres, date FROM notions_historique WHERE date >= ?').bind(depuis),
  ])
  // Le quiz : par partie, les points de ses réponses (100 à 50 par bonne réponse) et la place de son équipe.
  const { results: finies } = await db.prepare(`SELECT * FROM quiz_sessions WHERE statut = 'fin' AND cree_le >= ?`).bind(depuis).all<PartieLigne>()
  const quiz: { eleve_id: string; date: string; rang: number; justes: number }[] = []
  for (const f of finies) {
    for (const e of await classementPartie(db, f)) for (const id of e.eleve_ids) quiz.push({ eleve_id: id, date: f.cree_le, rang: e.rang, justes: e.justes })
  }
  const liste = eleves.results as { id: string; prenom: string; initiale: string; classe: string; filiere: string | null; creneau: string | null }[]
  const points = calculerPoints({
    eleves: liste, presences: presences.results, comportements: comportements.results, fiches: fiches.results,
    copies: copies.results, notions: notions.results, quiz,
  } as unknown as DonneesPoints, depuis)
  const m = mentions([...points.values()])
  const seul = c.req.query('eleve')
  return c.json({
    depuis, rentree: rentree(new Date()), choisie: estDate(choisie),
    eleves: liste.filter(e => !seul || e.id === seul).map(e => {
      const p = points.get(e.id)!
      // Le détail complet pour un élève, les derniers gains seulement pour la liste.
      return { ...e, ...p, gains: seul ? p.gains : p.gains.slice(0, 5), mention: m.get(e.id) ?? null }
    }),
  })
})

/** La date à partir de laquelle les points comptent ; null : la rentrée. */
app.put('/points/depuis', async c => {
  const b = await corpsJson(c)
  if (b.depuis === null) {
    await c.env.DB.prepare("DELETE FROM etat WHERE cle = 'points_depuis'").run()
    return c.json({ ok: true })
  }
  if (!estDate(b.depuis) || b.depuis > aujourdhui()) return refus(c, 400, 'Choisis une date qui n’est pas dans le futur.')
  await ecrireEtat(c.env.DB, 'points_depuis', b.depuis)
  return c.json({ ok: true })
})

// ── Photographier une fiche faite (son code ou son QR code) ─────────────────

/** La fiche d'un code imprimé : pour quel élève, quoi. */
app.get('/fiches/code/:code', async c => {
  const code = lireCode(c.req.param('code'))
  if (!code) return refus(c, 400, 'Ce code n’existe pas : 5 lettres ou chiffres, en bas à droite de la fiche.')
  const f = await c.env.DB.prepare(`SELECT f.id, f.code, f.type, f.matiere, f.titre, f.statut, f.eleve_id, e.prenom, e.initiale, e.classe, e.filiere,
      (SELECT COUNT(*) FROM copies k WHERE k.fiche_id = f.id) AS photos
    FROM fiches f JOIN eleves e ON e.id = f.eleve_id WHERE f.code = ?`).bind(code).first()
  return f ? c.json(f) : refus(c, 404, `Aucune fiche avec le code ${code}.`)
})

/**
 * La photo d'une page de la fiche faite : rangée comme une copie de l'élève (travail
 * « fiche Taleem », créé à la première page), et la fiche passe à « Faite », ce qui fait
 * préparer la suivante. Claude la lira avec l'énoncé et le corrigé de la fiche.
 */
app.post('/fiches/:id/copies', async c => {
  const id = c.req.param('id')
  const fiche = await c.env.DB.prepare('SELECT id, eleve_id, matiere, titre FROM fiches WHERE id = ?').bind(id)
    .first<{ id: string; eleve_id: string; matiere: string; titre: string }>()
  if (!fiche) return refus(c, 404, 'Fiche introuvable.')
  const f = await c.req.formData().catch(() => null)
  const photo = f?.get('photo')
  if (!(photo instanceof File)) return refus(c, 400, 'Photo manquante.')
  if (!MIMES_PHOTO.includes(photo.type) || !(await vraieImage(photo))) return refus(c, 400, 'Envoie une photo (JPEG, PNG ou WebP).')
  if (photo.size > PHOTO_MAX_OCTETS) return refus(c, 413, 'Photo trop lourde.')
  const date = aujourdhui(), quand = maintenant()
  let travail = (await c.env.DB.prepare(`SELECT id FROM travaux WHERE fiche_id = ? AND origine = 'fiche' ORDER BY cree_le DESC LIMIT 1`)
    .bind(id).first<{ id: string }>())?.id
  const stmts = []
  if (!travail) {
    travail = nouvelId()
    stmts.push(c.env.DB.prepare(`INSERT INTO travaux (id, date, matiere, origine, titre, fiche_id, par, cree_le) VALUES (?, ?, ?, 'fiche', ?, ?, ?, ?)`)
      .bind(travail, date, estMatiere(fiche.matiere) ? fiche.matiere : '', fiche.titre, id, c.get('qui'), quand))
  }
  const copie = nouvelId()
  // Le numéro de feuille lu dans le QR code : Claude lit les photos dans l'ordre des feuilles.
  const feuille = Number(f!.get('feuille'))
  const page = Number.isInteger(feuille) && feuille >= 1 && feuille <= 20 ? feuille : null
  stmts.push(
    c.env.DB.prepare(`INSERT INTO copies (id, eleve_id, date, matiere, legende, fiche_id, travail_id, page, commentaire, par, mime, taille, data, cree_le)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)`).bind(
      copie, fiche.eleve_id, date, estMatiere(fiche.matiere) ? fiche.matiere : '', `Fiche : ${fiche.titre}${page ? `, feuille ${page}` : ''}`.slice(0, 300), id, travail, page,
      c.get('qui'), photo.type, photo.size, await photo.arrayBuffer(), quand),
    c.env.DB.prepare(`UPDATE fiches SET statut = 'faite', faite_le = COALESCE(faite_le, ?) WHERE id = ? AND statut <> 'archivee'`).bind(quand, id),
  )
  await c.env.DB.batch(stmts)
  return c.json({ id: copie, travail_id: travail }, 201)
})

// ── Quiz en direct : le côté bénévole ────────────────────────────────────────

app.get('/quiz', async c => {
  const db = c.env.DB
  const [banque, sessions, totaux, flag] = await Promise.all([
    db.prepare(`SELECT theme, classe, matiere, COUNT(*) AS n, SUM(jouee = 0) AS neuves FROM quiz_questions GROUP BY theme, classe, matiere`).all(),
    db.prepare(`SELECT s.id, s.code, s.creneau, s.statut, s.cree_le, s.par, (SELECT COUNT(*) FROM quiz_joueurs j WHERE j.session_id = s.id) AS joueurs
      FROM quiz_sessions s ORDER BY s.cree_le DESC LIMIT 40`).all(),
    db.prepare(`SELECT e.id AS eleve_id, e.prenom, e.initiale, e.classe, e.creneau, COUNT(DISTINCT j.session_id) AS parties,
        COALESCE(r.points, 0) AS points, COALESCE(r.justes, 0) AS justes
      FROM quiz_joueurs j JOIN eleves e ON e.id = j.eleve_id
      LEFT JOIN (SELECT eleve_id, SUM(points) AS points, SUM(juste) AS justes FROM quiz_reponses GROUP BY eleve_id) r ON r.eleve_id = e.id
      GROUP BY e.id`).all(),
    lireEtat<string[]>(db, 'quiz_a_preparer'),
  ])
  return c.json({ banque: banque.results, sessions: sessions.results, totaux: classer(totaux.results as { points: number }[]), a_preparer: flag ?? [] })
})

/** Toute la banque de questions du quiz, pour la relire (page « La banque de questions »). */
app.get('/quiz/questions', async c => {
  const { results } = await c.env.DB.prepare(`SELECT id, theme, classe, matiere, enonce, choix, bonne, explication, source, image_url, image_credit, jouee, jouee_le, cree_le, par
    FROM quiz_questions ORDER BY cree_le DESC`).all<Record<string, unknown> & { choix: string }>()
  return c.json(results.map(q => ({ ...q, choix: JSON.parse(q.choix) })))
})

/**
 * Un bénévole ajoute une question : énoncé, 2 à 4 propositions, la bonne, un label (une
 * matière, ou « non scolaire » : culture, sport, culture de l'islam), le niveau, une photo
 * facultative. Son prénom et la date restent sur la question (traçage), jamais dans le jeu.
 */
app.post('/quiz/questions', async c => {
  const f = await c.req.formData().catch(() => null)
  if (!f) return refus(c, 400, 'Demande incomplète.')
  const lu = (k: string, max = 400) => texte(f.get(k), max)
  const choix = [0, 1, 2, 3].map(i => lu(`choix${i}`, 120)).filter(Boolean)
  const bonne = Number(f.get('bonne')), label = lu('label', 30), classe = lu('classe', 10)
  const theme = label in THEMES && label !== 'cours' ? label as Theme : 'cours'
  const matiere = theme === 'cours' ? label : 'plusieurs'
  if (!lu('enonce')) return refus(c, 400, 'Écris la question.')
  if (choix.length < 2) return refus(c, 400, 'Il faut au moins deux propositions.')
  if (new Set(choix.map(x => x.toLowerCase())).size !== choix.length) return refus(c, 400, 'Deux propositions sont identiques.')
  if (!Number.isInteger(bonne) || bonne < 0 || bonne >= choix.length) return refus(c, 400, 'Coche la bonne réponse.')
  if (!estMatiere(matiere)) return refus(c, 400, 'Choisis un label (matière, non scolaire…).')
  if (!CLASSES.includes(classe as never)) return refus(c, 400, 'Choisis le niveau.')
  const db = c.env.DB, id = nouvelId(), quand = maintenant()
  let image: string | null = null
  const photo = f.get('photo')
  if (photo instanceof File && photo.size) {
    if (!MIMES_PHOTO.includes(photo.type) || photo.size > PHOTO_MAX_OCTETS || !(await vraieImage(photo))) return refus(c, 400, 'La photo n’est pas une image valable (JPEG, PNG ou WebP).')
    const pid = nouvelId()
    await db.prepare('INSERT INTO quiz_photos (id, mime, image, cree_le) VALUES (?, ?, ?, ?)').bind(pid, photo.type, await photo.arrayBuffer(), quand).run()
    image = `/api/jeu/photos/${pid}`
  }
  await db.prepare(`INSERT INTO quiz_questions (id, classe, matiere, theme, image_url, image_credit, enonce, choix, bonne, explication, source, cree_le, par)
    VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, 'Ajoutée par un bénévole', ?, ?)`)
    .bind(id, classe, matiere, theme, image, lu('enonce'), JSON.stringify(choix), bonne, lu('explication'), quand, c.get('qui')).run()
  // Ajoutée depuis une partie pas encore commencée : elle y entre tout de suite, à la place
  // d'une question tirée du même groupe (cours, culture et sport, islam), sinon de la dernière.
  const partie = lu('partie', 40)
  if (partie) {
    const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(partie).first<PartieLigne>()
    if (!p || p.statut !== 'attente') return c.json({ id, dans_la_partie: false }, 201)
    const banque = await banqueQuiz(db)
    let ids = JSON.parse(p.questions) as string[]
    if (!ids.length) ids = choisirQuestions(banque.filter(q => q.id !== id), await classesPartie(db, p), repartition(p.nombre), Math.random, await notionsARevoir(db, p.id))
    const groupe = (t: string) => t === 'islam' ? 'islam' : t === 'culture' || t === 'sport' ? 'culture' : 'cours'
    if (ids.length < p.nombre) ids.push(id)
    else {
      const k = ids.map(x => banque.find(q => q.id === x)).findLastIndex(q => q && groupe(q.theme) === groupe(theme))
      ids[k >= 0 ? k : ids.length - 1] = id
    }
    await db.prepare('UPDATE quiz_sessions SET questions = ? WHERE id = ?').bind(JSON.stringify(ids), p.id).run()
    return c.json({ id, dans_la_partie: true }, 201)
  }
  return c.json({ id }, 201)
})

// ── Le bon sens : un mot, trois définitions ; planches tirées sans Claude (shared/bonSens.ts) ──

/** Combien de mots par langue et par classe : pour voir ce que la banque couvre. */
app.get('/bon-sens/banque', async c => {
  const { results } = await c.env.DB.prepare('SELECT matiere, classe, COUNT(*) AS n FROM bon_sens_mots GROUP BY matiere, classe').all<{ matiere: string }>()
  return c.json(results.filter(r => r.matiere in MATIERES_BON_SENS))
})

/**
 * La planche des élèves choisis par le bénévole : n cartes chacun, à son niveau. Même jour et
 * mêmes élèves : même planche (on peut la réimprimer). Les mots joués un autre jour sont évités.
 */
app.post('/bon-sens/planche', async c => {
  const b = await corpsJson(c)
  const ids = Array.isArray(b.eleve_ids) ? [...new Set(b.eleve_ids.filter((x): x is string => typeof x === 'string'))].slice(0, 30) : []
  const n = [8, 12, 16].includes(Number(b.n)) ? Number(b.n) : 8
  // Une langue choisie vaut pour tous ceux qui jouent ; sinon, chacun a les langues de son dossier.
  const langue = estMatiereBonSens(b.langue) ? b.langue : null
  if (b.langue && !langue) return refus(c, 400, 'Langue inconnue.')
  if (!ids.length) return refus(c, 400, 'Choisis au moins un élève.')
  const db = c.env.DB, jour = aujourdhui(), marques = ids.map(() => '?').join(',')
  const [eleves, banque, joues, notions] = await db.batch([
    db.prepare(`SELECT id, prenom, initiale, classe, niveau, matieres FROM eleves WHERE id IN (${marques}) AND actif = 1`).bind(...ids),
    db.prepare('SELECT id, mot, matiere, classe, bonne, fausse1, fausse2, exemple FROM bon_sens_mots'),
    db.prepare(`SELECT eleve_id, mot_id FROM bon_sens_joues WHERE eleve_id IN (${marques}) AND date < ?`).bind(...ids, jour),
    db.prepare(`SELECT eleve_id, matiere, etat FROM notions WHERE eleve_id IN (${marques})`).bind(...ids),
  ])
  const mots = banque.results as unknown as MotBonSens[]
  const deja = (id: string) => new Set((joues.results as { eleve_id: string; mot_id: string }[]).filter(j => j.eleve_id === id).map(j => j.mot_id))
  const paquets = (eleves.results as { id: string; prenom: string; initiale: string; classe: string; niveau: string; matieres: string }[]).map(e => {
    const el = { ...e, matieres: langue ? [langue] : JSON.parse(e.matieres || '[]') as string[], notions: (notions.results as { eleve_id: string; matiere: string; etat: string }[]).filter(x => x.eleve_id === e.id) }
    return { eleve: { id: e.id, prenom: e.prenom, initiale: e.initiale, classe: e.classe }, cartes: choisirMots(el, mots, deja(e.id), n, jour).map(m => carte(m, jour)) }
  })
  const notes = paquets.flatMap(p => p.cartes.map(k => db.prepare('INSERT OR IGNORE INTO bon_sens_joues (eleve_id, mot_id, date) VALUES (?, ?, ?)').bind(p.eleve.id, k.id, jour)))
  if (notes.length) await db.batch(notes)
  return c.json({ date: jour, paquets })
})

/** Le Mac remplit la banque : [{ mot, matiere, classe, bonne, fausse1, fausse2, exemple? }]. Les doublons sont ignorés. */
app.post('/agent/bon-sens/mots', async c => {
  const b = await corpsJson(c)
  if (!Array.isArray(b.mots)) return refus(c, 400, 'mots[] attendu.')
  const db = c.env.DB, quand = maintenant(), stmts = []
  for (const m of b.mots as Record<string, unknown>[]) {
    const champs = [texte(m.mot, 60), texte(m.bonne, 160), texte(m.fausse1, 160), texte(m.fausse2, 160)]
    if (champs.some(x => !x) || !estMatiereBonSens(m.matiere) || !CLASSES.includes(m.classe as never) || new Set(champs.slice(1).map(x => x.toLowerCase())).size < 3)
      return refus(c, 400, `Mot invalide : ${JSON.stringify(m).slice(0, 160)}`)
    stmts.push(db.prepare(`INSERT OR IGNORE INTO bon_sens_mots (id, mot, matiere, classe, bonne, fausse1, fausse2, exemple, par, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Claude', ?)`)
      .bind(nouvelId(), champs[0], m.matiere, m.classe, champs[1], champs[2], champs[3], texte(m.exemple, 200), quand))
  }
  const r = stmts.length ? await db.batch(stmts) : []
  return c.json({ ok: true, ajoutes: r.reduce((s, x) => s + (x.meta.changes ?? 0), 0), recus: stmts.length })
})

/** Effacer une question et, si un bénévole y avait mis une photo, cette photo (elle est publique). */
const effacerQuestion = (db: D1Database, id: string) => [
  db.prepare("DELETE FROM quiz_photos WHERE '/api/jeu/photos/' || id = (SELECT image_url FROM quiz_questions WHERE id = ?)").bind(id),
  db.prepare('DELETE FROM quiz_questions WHERE id = ?').bind(id),
]

/** Retirer une question de la banque (fausse, mal posée, gênante). */
app.delete('/quiz/questions/:id', async c => {
  const [, res] = await c.env.DB.batch(effacerQuestion(c.env.DB, c.req.param('id')))
  if (!res.meta.changes) return refus(c, 404, 'Déjà supprimé ou introuvable.')
  return c.json({ ok: true })
})

/** Demande au Mac des questions pour un créneau (un passage de Claude, jamais automatique). */
app.post('/quiz/preparer', async c => {
  const b = await corpsJson(c)
  const cr = estCreneau(b.creneau) ? b.creneau : 'tous'
  const l = (await lireEtat<string[]>(c.env.DB, 'quiz_a_preparer')) ?? []
  if (!l.includes(cr)) await ecrireEtat(c.env.DB, 'quiz_a_preparer', [...l, cr])
  return c.json({ ok: true })
})

app.post('/quiz/sessions', async c => {
  const b = await corpsJson(c)
  const id = nouvelId(), code = codePartie()
  const nombre = (LONGUEURS as readonly number[]).includes(Number(b.nombre)) ? Number(b.nombre) : LONGUEUR_DEFAUT
  await c.env.DB.prepare('INSERT INTO quiz_sessions (id, code, creneau, duree_s, nombre, par, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, code, estCreneau(b.creneau) ? b.creneau : null, DUREE_QUESTION_S, nombre, c.get('qui'), maintenant()).run()
  return c.json({ id, code }, 201)
})

app.get('/quiz/sessions/:id', async c => {
  const db = c.env.DB
  const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(c.req.param('id')).first<PartieLigne>()
  if (!p) return refus(c, 404, 'Partie introuvable.')
  const ids = JSON.parse(p.questions) as string[]
  const scores = await classementPartie(db, p)
  let question = null, reponses = 0
  if (ids[p.rang]) {
    question = await db.prepare('SELECT id, matiere, classe, theme, image_url, image_credit, enonce, choix, bonne, explication, source FROM quiz_questions WHERE id = ?').bind(ids[p.rang]).first()
    if (question) question = { ...question, choix: JSON.parse(String((question as { choix: string }).choix)) }
    reponses = (await db.prepare('SELECT COUNT(DISTINCT j.jeton) AS n FROM quiz_reponses r JOIN quiz_joueurs j ON j.session_id = r.session_id AND j.eleve_id = r.eleve_id WHERE r.session_id = ? AND r.question_id = ?').bind(p.id, ids[p.rang]).first<{ n: number }>())?.n ?? 0
  }
  // Le chrono vient du serveur : une horloge de téléphone en avance ne saute plus de question.
  const reste_ms = p.statut === 'question' && p.debut_q ? Math.max(0, Date.parse(p.debut_q) + p.duree_s * 1000 - Date.now()) : 0
  return c.json({ ...p, questions: undefined, classement: undefined, total: ids.length, question, reponses, scores, reste_ms })
})

async function banqueQuiz(db: D1Database) {
  return (await db.prepare('SELECT id, classe, matiere, theme, notion, jouee, jouee_le FROM quiz_questions')
    .all<{ id: string; classe: string; matiere: string; theme: string; notion: string; jouee: number; jouee_le: string | null }>()).results
}
/** Les notions que les joueurs ont ratées à leur niveau ces 60 derniers jours : elles reviennent, sous une autre question. */
async function notionsARevoir(db: D1Database, sessionId: string) {
  const { results } = await db.prepare(`SELECT DISTINCT q.notion FROM quiz_reponses r JOIN quiz_questions q ON q.id = r.question_id
    JOIN eleves e ON e.id = r.eleve_id JOIN quiz_sessions s ON s.id = r.session_id
    WHERE r.juste = 0 AND q.notion <> '' AND q.classe = e.classe AND s.cree_le > ?
      AND r.eleve_id IN (SELECT eleve_id FROM quiz_joueurs WHERE session_id = ?)`)
    .bind(new Date(Date.now() - 60 * 864e5).toISOString(), sessionId).all<{ notion: string }>()
  return results.map(x => x.notion)
}
/** Les classes de la partie : les joueurs déjà là, sinon les élèves du créneau. */
async function classesPartie(db: D1Database, p: PartieLigne) {
  const { results } = await db.prepare('SELECT e.classe FROM quiz_joueurs j JOIN eleves e ON e.id = j.eleve_id WHERE j.session_id = ?').bind(p.id).all<{ classe: string }>()
  if (results.length) return results.map(x => x.classe)
  const { results: du } = await db.prepare(`SELECT e.classe FROM eleves e WHERE e.actif = 1 ${p.creneau ? `AND ${LIKE_CRENEAU}` : ''}`)
    .bind(...(p.creneau ? [`%,${p.creneau},%`] : [])).all<{ classe: string }>()
  return du.map(x => x.classe)
}

/** Les questions d'une partie, avec leurs réponses : pour le bénévole, avant de lancer. */
app.get('/quiz/sessions/:id/questions', async c => {
  const db = c.env.DB
  const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(c.req.param('id')).first<PartieLigne>()
  if (!p) return refus(c, 404, 'Partie introuvable.')
  const ids = JSON.parse(p.questions) as string[]
  const { results } = ids.length ? await db.prepare(`SELECT id, theme, classe, matiere, enonce, choix, bonne, explication, image_url, image_credit, source
    FROM quiz_questions WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all<Record<string, unknown> & { id: string; choix: string }>() : { results: [] }
  const parId = new Map(results.map(q => [q.id, { ...q, choix: JSON.parse(q.choix) }]))
  return c.json({ statut: p.statut, code: p.code, creneau: p.creneau, questions: ids.map(id => parId.get(id)).filter(Boolean) })
})

/** Tirer (ou retirer) les questions avant de lancer, d'après les classes présentes. */
app.post('/quiz/sessions/:id/tirer', async c => {
  const db = c.env.DB
  const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(c.req.param('id')).first<PartieLigne>()
  if (!p || p.statut !== 'attente') return refus(c, 409, 'La partie a déjà commencé.')
  const ids = choisirQuestions(await banqueQuiz(db), await classesPartie(db, p), repartition(p.nombre), Math.random, await notionsARevoir(db, p.id))
  if (!ids.length) return refus(c, 409, 'Pas encore de questions : demande-les au Mac (« Préparer des questions »).')
  await db.prepare('UPDATE quiz_sessions SET questions = ? WHERE id = ?').bind(JSON.stringify(ids), p.id).run()
  return c.json({ ok: true })
})

/**
 * Remplacer une question de la partie par une autre du même thème, au même niveau ; avec
 * `retirer`, la question quitte aussi la banque (mauvaise, mal posée, gênante).
 */
app.post('/quiz/sessions/:id/remplacer', async c => {
  const db = c.env.DB, b = await corpsJson(c)
  const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(c.req.param('id')).first<PartieLigne>()
  if (!p || p.statut !== 'attente') return refus(c, 409, 'La partie a déjà commencé.')
  const ids = JSON.parse(p.questions) as string[]
  const i = ids.indexOf(String(b.question_id))
  if (i < 0) return refus(c, 404, 'Question introuvable dans la partie.')
  const banque = await banqueQuiz(db)
  const ancienne = banque.find(q => q.id === ids[i])
  const theme = ancienne?.theme ?? 'cours'
  // Une autre du même groupe (la culture générale et le sport vont ensemble), au même niveau.
  const g = theme === 'islam' ? 'islam' : theme === 'culture' || theme === 'sport' ? 'culture' : 'cours'
  const [nouvelle] = choisirQuestions(banque.filter(q => !ids.includes(q.id)), await classesPartie(db, p),
    { cours: g === 'cours' ? 1 : 0, islam: g === 'islam' ? 1 : 0, culture: g === 'culture' ? 1 : 0 })
  if (nouvelle) ids[i] = nouvelle; else ids.splice(i, 1)
  const stmts = [db.prepare('UPDATE quiz_sessions SET questions = ? WHERE id = ?').bind(JSON.stringify(ids), p.id)]
  if (b.retirer === true && ancienne) stmts.push(...effacerQuestion(db, ancienne.id))
  await db.batch(stmts)
  return c.json({ ok: true, remplacee: !!nouvelle })
})

/** Faire avancer la partie : attente → question 1 → correction → question 2 … → fin. */
app.post('/quiz/sessions/:id/suivant', async c => {
  const db = c.env.DB
  const p = await db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').bind(c.req.param('id')).first<PartieLigne>()
  if (!p) return refus(c, 404, 'Partie introuvable.')
  // N'avance que depuis l'état vu par l'écran : un double appui ou deux écrans ouverts ne sautent
  // plus la correction (audit TAL-04).
  const b = await corpsJson(c)
  if (typeof b.statut === 'string' && (b.statut !== p.statut || Number(b.rang) !== p.rang)) return c.json({ ok: true, deja: true })
  const garde = 'AND statut = ? AND rang = ?'
  let ids = JSON.parse(p.questions) as string[]
  if (p.statut === 'attente') {
    const { results: joueurs } = await db.prepare('SELECT e.classe FROM quiz_joueurs j JOIN eleves e ON e.id = j.eleve_id WHERE j.session_id = ?').bind(p.id).all<{ classe: string }>()
    if (!joueurs.length) return refus(c, 409, 'Personne n’a encore rejoint la partie.')
    // Les questions déjà tirées et relues par le bénévole, sinon un tirage maintenant.
    if (!ids.length) ids = choisirQuestions(await banqueQuiz(db), joueurs.map(j => j.classe), repartition(p.nombre), Math.random, await notionsARevoir(db, p.id))
    if (!ids.length) return refus(c, 409, 'Pas encore de questions : demande-les au Mac (« Préparer des questions »).')
    const quand = maintenant()
    await db.batch([
      db.prepare(`UPDATE quiz_sessions SET questions = ?, rang = 0, statut = 'question', debut_q = ? WHERE id = ? ${garde}`).bind(JSON.stringify(ids), quand, p.id, p.statut, p.rang),
      ...ids.map(q => db.prepare('UPDATE quiz_questions SET jouee = jouee + 1, jouee_le = ? WHERE id = ?').bind(quand, q)),
    ])
  } else if (p.statut === 'question') {
    const r = await db.prepare(`UPDATE quiz_sessions SET statut = 'correction' WHERE id = ? ${garde}`).bind(p.id, p.statut, p.rang).run()
    if (r.meta.changes) await garderClassement(db, p.id)
  } else if (p.statut === 'correction') {
    if (p.rang + 1 >= ids.length) {
      const r = await db.prepare(`UPDATE quiz_sessions SET statut = 'fin' WHERE id = ? ${garde}`).bind(p.id, p.statut, p.rang).run()
      if (r.meta.changes) await garderClassement(db, p.id)
    } else await db.prepare(`UPDATE quiz_sessions SET statut = 'question', rang = rang + 1, debut_q = ? WHERE id = ? ${garde}`).bind(maintenant(), p.id, p.statut, p.rang).run()
  }
  return c.json({ ok: true })
})

app.post('/quiz/sessions/:id/finir', async c => {
  await c.env.DB.prepare(`UPDATE quiz_sessions SET statut = 'fin' WHERE id = ?`).bind(c.req.param('id')).run()
  await garderClassement(c.env.DB, c.req.param('id'))
  return c.json({ ok: true })
})

// ── Quiz : le Mac remplit la banque de questions ─────────────────────────────

app.get('/agent/quiz/contexte', async c => {
  const cr = c.req.query('creneau')
  const db = c.env.DB
  const { results: eleves } = await db.prepare(`SELECT e.prenom, e.classe, e.filiere, e.niveau, e.matieres FROM eleves e WHERE e.actif = 1
    ${estCreneau(cr) ? `AND ${LIKE_CRENEAU}` : ''}`).bind(...(estCreneau(cr) ? [`%,${cr},%`] : [])).all()
  const { results: deja } = await db.prepare('SELECT classe, matiere, enonce FROM quiz_questions ORDER BY cree_le DESC LIMIT 300').all()
  return c.json({ creneau: cr, eleves, deja })
})

app.post('/agent/quiz/questions', async c => {
  const b = await corpsJson(c)
  if (!Array.isArray(b.questions)) return refus(c, 400, 'questions[] attendu.')
  const stmts = []
  for (const q of b.questions as Record<string, unknown>[]) {
    const choix = Array.isArray(q.choix) ? q.choix.map(x => texte(x, 200)).filter(Boolean) : []
    const bonne = Number(q.bonne)
    const theme = estTheme(q.theme) ? q.theme : 'cours'
    if (!CLASSES.includes(q.classe as never) || !estMatiere(q.matiere) || !texte(q.enonce) || choix.length < 2 || choix.length > 4
      || !Number.isInteger(bonne) || bonne < 0 || bonne >= choix.length) return refus(c, 400, `Question invalide : ${JSON.stringify(q).slice(0, 200)}`)
    // Une photo de Wikimedia Commons seulement (licence libre, crédit affiché).
    const image = typeof q.image_url === 'string' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(q.image_url) ? q.image_url.slice(0, 500) : null
    stmts.push(db(c).prepare('INSERT INTO quiz_questions (id, classe, matiere, theme, notion, image_url, image_credit, enonce, choix, bonne, explication, source, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(nouvelId(), q.classe, q.matiere, theme, texte(q.notion, 120), image, image ? texte(q.image_credit, 200) : '', texte(q.enonce, 400), JSON.stringify(choix), bonne, texte(q.explication, 400), texte(q.source, 200), maintenant()))
  }
  if (stmts.length) await c.env.DB.batch(stmts)
  if (typeof b.creneau === 'string') {
    const l = (await lireEtat<string[]>(c.env.DB, 'quiz_a_preparer')) ?? []
    await ecrireEtat(c.env.DB, 'quiz_a_preparer', l.filter(x => x !== b.creneau))
  }
  return c.json({ ok: true, n: stmts.length })
})
/** Les questions sans photo, pour les compléter (taleem.mjs quiz-sans-image). */
app.get('/agent/quiz/sans-image', async c => {
  const n = Math.min(200, Math.max(1, Number(c.req.query('n')) || 50))
  const { results } = await c.env.DB.prepare('SELECT id, theme, classe, matiere, enonce, choix, bonne FROM quiz_questions WHERE image_url IS NULL ORDER BY cree_le LIMIT ?')
    .bind(n).all<{ id: string; theme: string; classe: string; matiere: string; enonce: string; choix: string; bonne: number }>()
  return c.json(results.map(q => ({ id: q.id, theme: q.theme, classe: q.classe, matiere: q.matiere, enonce: q.enonce, reponse: JSON.parse(q.choix)[q.bonne] })))
})

/** Ajouter des photos à des questions existantes (Wikimedia Commons seulement). */
app.put('/agent/quiz/images', async c => {
  const b = await corpsJson(c)
  if (!Array.isArray(b.images)) return refus(c, 400, 'images[] attendu.')
  const stmts = (b.images as Record<string, unknown>[])
    .filter(x => typeof x.id === 'string' && typeof x.image_url === 'string' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(x.image_url))
    .map(x => c.env.DB.prepare('UPDATE quiz_questions SET image_url = ?, image_credit = ? WHERE id = ?').bind(String(x.image_url).slice(0, 500), texte(x.image_credit, 200), x.id))
  if (stmts.length) await c.env.DB.batch(stmts)
  return c.json({ ok: true, n: stmts.length })
})
const db = (c: Context<{ Bindings: Env; Variables: Vars }>) => c.env.DB

// ── La bibliothèque de vidéos (fiches Découverte) ────────────────────────────

const VIDEO_COLS = 'id, titre, chaine, duree_s, sujet, nb, rang_min'

/** Chercher une vidéo : mots, chaîne, matière, au plus la classe de l'élève (`rang`). `ids` : celles-là seulement. */
app.get('/videos', async c => {
  const db = c.env.DB
  const ids = (c.req.query('ids') ?? '').split(',').filter(x => /^[\w-]{11}$/.test(x)).slice(0, 10)
  if (ids.length) {
    const { results } = await db.prepare(`SELECT ${VIDEO_COLS} FROM videos WHERE nb > 0 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()
    return c.json({ videos: results, total: results.length, chaines: [] })
  }
  const conds = ['nb > 0'], vals: (string | number)[] = []
  const chaine = c.req.query('chaine'), matiere = c.req.query('matiere'), rang = Number(c.req.query('rang') ?? NaN)
  if (chaine) { conds.push('chaine = ?'); vals.push(chaine) }
  if (estMatiere(matiere)) { conds.push("matieres LIKE '%,' || ? || ',%'"); vals.push(matiere) }
  if (Number.isInteger(rang) && rang >= 0) { conds.push('rang_min <= ?'); vals.push(rang) }
  for (const m of pourChercher(texte(c.req.query('q'), 100)).split(' ').filter(Boolean).slice(0, 6)) { conds.push('instr(recherche, ?) > 0'); vals.push(m) }
  const ou = conds.join(' AND ')
  const [videos, total, chaines] = await db.batch([
    db.prepare(`SELECT ${VIDEO_COLS} FROM videos WHERE ${ou} ORDER BY publiee_le DESC, titre LIMIT 30`).bind(...vals),
    db.prepare(`SELECT COUNT(*) AS n FROM videos WHERE ${ou}`).bind(...vals),
    db.prepare('SELECT chaine, COUNT(*) AS n FROM videos WHERE nb > 0 GROUP BY chaine ORDER BY chaine'),
  ])
  return c.json({ videos: videos.results, total: (total.results[0] as { n: number }).n, chaines: chaines.results })
})

async function uneVideo(db: D1Database, id: string) {
  const v = await db.prepare('SELECT id, titre, chaine, duree_s, sujet, episodes FROM videos WHERE id = ? AND nb > 0').bind(id).first<Record<string, unknown>>()
  return v ? { ...v, episodes: JSON.parse(String(v.episodes)) } : null
}
app.get('/videos/:id', async c => {
  const v = await uneVideo(c.env.DB, c.req.param('id'))
  return v ? c.json(v) : refus(c, 404, 'Vidéo introuvable.')
})
app.get('/agent/videos/:id', async c => {
  const v = await uneVideo(c.env.DB, c.req.param('id'))
  return v ? c.json(v) : refus(c, 404, 'Vidéo introuvable.')
})
/** Les vidéos déjà lues, écartées comprises : le Mac ne les refait pas. */
app.get('/agent/videos', async c => {
  const { results } = await c.env.DB.prepare('SELECT id, nb FROM videos').all()
  return c.json(results)
})
app.put('/agent/videos', async c => {
  const b = await corpsJson(c)
  const v = lireVideoIndexee(b)
  if (!v) return refus(c, 400, 'Vidéo ou épisode invalide.')
  const e = v.episodes, rangs = e.map(x => rangClasse(x.classe))
  const recherche = pourChercher([v.titre, v.chaine, v.sujet, ...e.flatMap(x => [x.titre, x.question, x.idee, x.voir, x.domaine])].join(' '))
  await c.env.DB.prepare(`INSERT OR REPLACE INTO videos (id, chaine, titre, duree_s, sujet, episodes, nb, rang_min, matieres, recherche, publiee_le, indexee_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    v.id, v.chaine, v.titre, v.duree_s, v.sujet, JSON.stringify(e), e.length, e.length ? Math.min(...rangs) : 0,
    `,${[...new Set(e.map(x => x.matiere))].join(',')},`, recherche, v.publiee_le, maintenant(),
  ).run()
  return c.json({ ok: true, episodes: e.length })
})

// ── Demandes ─────────────────────────────────────────────────────────────────

app.get('/demandes', async c => {
  const { results } = await c.env.DB.prepare(`
    SELECT ${DEMANDE_COLS}, e.prenom, e.initiale, e.classe, e.filiere FROM demandes d JOIN eleves e ON e.id = d.eleve_id
    WHERE d.statut IN ('en_attente', 'en_cours', 'erreur') OR d.cree_le >= ?
    ORDER BY d.cree_le DESC LIMIT 100`).bind(new Date(Date.now() - 7 * 864e5).toISOString()).all()
  return c.json(results)
})

app.post('/demandes', async c => {
  const b = await corpsJson(c)
  if (typeof b.eleve_id !== 'string') return refus(c, 400, 'Choisis un élève.')
  if (!(typeof b.type === 'string' && b.type in TYPES_FICHE)) return refus(c, 400, 'Choisis le type de fiche.')
  if ('lecon' in TYPES_FICHE[b.type as keyof typeof TYPES_FICHE]) return refus(c, 400, 'Ce type de fiche part d’une leçon photographiée.')
  if (!estMatiere(b.matiere)) return refus(c, 400, 'Choisis la matière.')
  const e = await c.env.DB.prepare('SELECT id, classe FROM eleves WHERE id = ?').bind(b.eleve_id).first<{ id: string; classe: string }>()
  if (!e) return refus(c, 404, 'Élève introuvable.')
  // Bac ou brevet blanc : de vrais sujets d'examen, donc en 3e (brevet), 1re (épreuves anticipées) ou terminale.
  if (b.type === 'bac_blanc' && !['3e', '1re', 'Tle'].includes(e.classe))
    return refus(c, 400, 'Un examen blanc se fait en 3e (brevet), en 1re ou en terminale (bac).')
  // Découverte : la fiche part d'une vidéo ; sa matière, c'est Claude qui la dit en publiant.
  const video = b.type === 'decouverte' ? idVideo(b.video_url) : null
  if (b.type === 'decouverte' && !video) return refus(c, 400, 'Colle le lien d’une vidéo YouTube.')
  const episode = video ? lireEpisode(b.episode, video) : null
  // Épisode au-dessus de sa classe : le site l'a dit au bénévole, qui a confirmé avant d'envoyer.
  const avis = episode && b.confirme === true ? texte(b.avis, 500) : ''
  const id = nouvelId()
  if (b.duree_min != null && lireDuree(b.duree_min) === null) return refus(c, 400, `Durée : entre ${DUREE_MIN} et ${DUREE_MAX} minutes.`)
  // Une fiche de cours par chapitre : si la même attend déjà, on ne la demande pas deux fois.
  if (b.type === 'cours') {
    const deja = await c.env.DB.prepare(`SELECT id FROM demandes WHERE eleve_id = ? AND type = 'cours' AND matiere = ?
      AND lower(trim(notion)) = lower(trim(?)) AND statut IN ('en_attente', 'en_cours')`).bind(b.eleve_id, b.matiere, texte(b.notion, 200)).first<{ id: string }>()
    if (deja) return c.json({ id: deja.id, deja: true })
  }
  await c.env.DB.prepare(`INSERT INTO demandes (id, eleve_id, type, matiere, notion, consignes, urgent, duree_min, par, cree_le, video_url, episode, avis, confirme)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, b.eleve_id, b.type, b.matiere, texte(b.notion, 200), texte(b.consignes, 2000), b.urgent ? 1 : 0, lireDuree(b.duree_min), c.get('qui'), maintenant(), video && lienVideo(video), episode, avis || null, avis ? 1 : 0,
  ).run()
  return c.json({ id }, 201)
})

app.post('/demandes/:id/annuler', async c => {
  await c.env.DB.prepare("UPDATE demandes SET statut = 'annulee' WHERE id = ? AND statut IN ('en_attente', 'erreur')")
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

app.post('/demandes/:id/relancer', async c => {
  await c.env.DB.prepare(`UPDATE demandes SET statut = 'en_attente', erreur = NULL, prise_le = NULL, etape = NULL, progres = 0,
    confirme = CASE WHEN avis IS NOT NULL THEN 1 ELSE 0 END WHERE id = ? AND statut IN ('erreur', 'annulee')`)
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ── Leçons : la leçon à apprendre en photo, puis contrôle, réponses, mémo ────

app.post('/lecons', async c => {
  const b = await corpsJson(c)
  if (typeof b.eleve_id !== 'string') return refus(c, 400, 'Choisis un élève.')
  if (!estMatiere(b.matiere)) return refus(c, 400, 'Choisis la matière.')
  const e = await c.env.DB.prepare('SELECT id FROM eleves WHERE id = ?').bind(b.eleve_id).first()
  if (!e) return refus(c, 404, 'Élève introuvable.')
  const id = nouvelId()
  await c.env.DB.prepare('INSERT INTO lecons (id, eleve_id, date, matiere, titre, par, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, b.eleve_id, dateSaisie(b.date) ? b.date : aujourdhui(), b.matiere, texte(b.titre, 200), c.get('qui'), maintenant()).run()
  return c.json({ id }, 201)
})

app.post('/lecons/:id/photos', async c => {
  const f = await c.req.formData().catch(() => null)
  const photo = f?.get('photo')
  if (!(photo instanceof File)) return refus(c, 400, 'Photo manquante.')
  if (!MIMES_PHOTO.includes(photo.type) || !(await vraieImage(photo))) return refus(c, 400, 'Envoie une photo (JPEG, PNG ou WebP).')
  if (photo.size > PHOTO_MAX_OCTETS) return refus(c, 413, 'Photo trop lourde.')
  const l = await c.env.DB.prepare('SELECT id FROM lecons WHERE id = ?').bind(c.req.param('id')).first()
  if (!l) return refus(c, 404, 'Leçon introuvable.')
  const id = nouvelId()
  await c.env.DB.prepare('INSERT INTO lecon_photos (id, lecon_id, mime, taille, data, cree_le) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, c.req.param('id'), photo.type, photo.size, await photo.arrayBuffer(), maintenant()).run()
  return c.json({ id }, 201)
})

app.get('/lecon-photos/:id/image', async c => {
  const r = await c.env.DB.prepare('SELECT mime, data FROM lecon_photos WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; data: unknown }>()
  if (!r) return refus(c, 404, 'Photo introuvable.')
  return new Response(octets(r.data), { headers: { 'content-type': r.mime, 'cache-control': 'private, max-age=31536000, immutable' } })
})

/** Une leçon et tout son fil : photos, contrôles et mémos, demandes en cours, réponses de l'élève. */
app.get('/lecons/:id', async c => {
  const db = c.env.DB, id = c.req.param('id')
  const l = await db.prepare(`SELECT l.*, ${PHOTOS_LECON_JSON} AS photos, e.prenom, e.initiale, e.classe
    FROM lecons l JOIN eleves e ON e.id = l.eleve_id WHERE l.id = ?`).bind(id).first<Record<string, unknown>>()
  if (!l) return refus(c, 404, 'Leçon introuvable.')
  const [fiches, demandes, copies] = await db.batch([
    db.prepare(`SELECT ${FICHE_COLS} FROM fiches f WHERE f.lecon_id = ? ORDER BY f.cree_le`).bind(id),
    db.prepare(`SELECT ${DEMANDE_COLS} FROM demandes d WHERE d.lecon_id = ? ORDER BY d.cree_le`).bind(id),
    db.prepare(`SELECT id, fiche_id, commentaire, analyse, analysee_le, par, cree_le FROM copies
      WHERE fiche_id IN (SELECT id FROM fiches WHERE lecon_id = ?) ORDER BY cree_le`).bind(id),
  ])
  return c.json({ ...avecPhotos(l), fiches: fiches.results, demandes: demandes.results, copies: copies.results })
})

app.patch('/lecons/:id', async c => {
  const b = await corpsJson(c)
  const sets: string[] = [], vals: unknown[] = []
  if ('titre' in b) { sets.push('titre = ?'); vals.push(texte(b.titre, 200)) }
  if ('matiere' in b) {
    if (!estMatiere(b.matiere)) return refus(c, 400, 'Matière inconnue.')
    sets.push('matiere = ?'); vals.push(b.matiere)
  }
  if (sets.length) await c.env.DB.prepare(`UPDATE lecons SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, c.req.param('id')).run()
  return c.json({ ok: true })
})

app.delete('/lecons/:id', async c => {
  const id = c.req.param('id')
  const deja = await c.env.DB.batch([
    c.env.DB.prepare("UPDATE demandes SET statut = 'annulee' WHERE lecon_id = ? AND statut = 'en_attente'").bind(id),
    c.env.DB.prepare('DELETE FROM lecon_photos WHERE lecon_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM lecons WHERE id = ?').bind(id),
  ]).then(r => r[2].meta.changes)
  return deja ? c.json({ ok: true }) : refus(c, 404, 'Déjà supprimée ou introuvable.')
})

/** Demander à Claude un contrôle, un mémo ou la fiche de cours de cette leçon. */
app.post('/lecons/:id/demande', async c => {
  const b = await corpsJson(c)
  if (b.type !== 'controle' && b.type !== 'memo' && b.type !== 'cours') return refus(c, 400, 'Contrôle, mémo ou cours.')
  const l = await c.env.DB.prepare('SELECT eleve_id, matiere, titre FROM lecons WHERE id = ?').bind(c.req.param('id'))
    .first<{ eleve_id: string; matiere: string; titre: string }>()
  if (!l) return refus(c, 404, 'Leçon introuvable.')
  const enCours = await c.env.DB.prepare("SELECT id FROM demandes WHERE lecon_id = ? AND type = ? AND statut IN ('en_attente', 'en_cours')")
    .bind(c.req.param('id'), b.type).first<{ id: string }>()
  if (enCours) return c.json({ id: enCours.id })
  const id = nouvelId()
  await c.env.DB.prepare(`INSERT INTO demandes (id, eleve_id, type, matiere, notion, consignes, urgent, par, cree_le, lecon_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, l.eleve_id, b.type, l.matiere, l.titre, texte(b.consignes, 2000), b.urgent ? 1 : 0, c.get('qui'), maintenant(), c.req.param('id'),
  ).run()
  return c.json({ id }, 201)
})

// ── Le Mac (agent) ───────────────────────────────────────────────────────────

app.post('/agent/pouls', async c => {
  const b = await corpsJson(c)
  await ecrireEtat(c.env.DB, 'pouls', {
    vu_le: maintenant(), travail: texte(b.travail, 200) || null,
    pause: typeof b.pause === 'string' && !Number.isNaN(Date.parse(b.pause)) ? b.pause : null,
    economie: typeof b.economie === 'string' && !Number.isNaN(Date.parse(b.economie)) ? b.economie : null,
    fond: typeof b.fond === 'number' && Number.isInteger(b.fond) && b.fond >= 0 && b.fond <= 3 ? b.fond : 0,
  })
  // Une demande prise il y a plus de 20 minutes sans réponse : le Mac a dû s'arrêter en route.
  await c.env.DB.prepare(`UPDATE demandes SET statut = 'en_attente', prise_le = NULL, etape = NULL, progres = 0
    WHERE statut = 'en_cours' AND prise_le < ?`).bind(new Date(Date.now() - 20 * 60e3).toISOString()).run()
  return c.json({ ok: true })
})

// ── Remarques des bénévoles sur le site : Claude répond, Faiz décide ──

app.get('/remarques', async c => {
  const { results } = await c.env.DB.prepare('SELECT * FROM remarques ORDER BY cree_le DESC LIMIT 200').all()
  return c.json({ remarques: results, decideur: estDecideur(c) })
})
app.post('/remarques', async c => {
  const b = await corpsJson(c)
  const t = texte(b.texte, 2000)
  if (!(typeof b.genre === 'string' && b.genre in GENRES_REMARQUE)) return refus(c, 400, 'Bug ou idée ?')
  if (t.length < 10) return refus(c, 400, 'Décris un peu plus (10 caractères au moins).')
  const id = nouvelId()
  await c.env.DB.prepare('INSERT INTO remarques (id, genre, texte, page, par, cree_le) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, b.genre, t, texte(b.page, 40) || null, c.get('qui'), maintenant()).run()
  return c.json({ id }, 201)
})
/** Seul Faiz décide (TALEEM_DECIDEUR) : on le fait, on ne le fait pas, ou on revient sur la décision. */
const estDecideur = (c: C) => !c.get('agent') && c.get('qui').toLowerCase() === (c.env.TALEEM_DECIDEUR ?? 'Faiz').toLowerCase()
app.post('/remarques/:id/decision', async c => {
  if (!estDecideur(c)) return refus(c, 403, 'C’est Faiz qui décide.')
  const b = await corpsJson(c)
  const d = b.decision === null ? null : typeof b.decision === 'string' && b.decision in DECISIONS ? b.decision : undefined
  if (d === undefined) return refus(c, 400, 'Décision inconnue.')
  const r = await c.env.DB.prepare('UPDATE remarques SET decision = ?, decide_le = ? WHERE id = ?').bind(d, d ? maintenant() : null, c.req.param('id')).run()
  return r.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Remarque introuvable.')
})

app.get('/agent/remarques', async c => {
  const { results } = await c.env.DB.prepare('SELECT id, genre, texte, page, par, cree_le FROM remarques WHERE reponse IS NULL ORDER BY cree_le LIMIT 20').all()
  return c.json(results)
})
app.post('/agent/remarques/:id/reponse', async c => {
  const b = await corpsJson(c)
  const r = texte(b.reponse, 4000)
  if (!r || !(typeof b.pertinence === 'string' && b.pertinence in PERTINENCES)) return refus(c, 400, 'Réponse et pertinence attendues.')
  const res = await c.env.DB.prepare('UPDATE remarques SET reponse = ?, pertinence = ?, repondu_le = ? WHERE id = ?')
    .bind(r, b.pertinence, maintenant(), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Remarque introuvable.')
})

app.get('/agent/travail', async c => {
  const db = c.env.DB
  const quiz = (await lireEtat<string[]>(db, 'quiz_a_preparer')) ?? []
  const avecReserve = c.req.query('reserve') !== '0'
  const [demandes, copies, reserve, remarques] = await db.batch([
    db.prepare(`SELECT d.*, e.prenom, e.classe, e.filiere, e.niveau, e.fiches_aerees FROM demandes d JOIN eleves e ON e.id = d.eleve_id
      WHERE d.statut = 'en_attente' ORDER BY d.urgent DESC, d.cree_le`),
    db.prepare(`SELECT c.eleve_id, e.prenom, COUNT(*) AS n, MAX(c.cree_le) AS derniere
      FROM copies c JOIN eleves e ON e.id = c.eleve_id WHERE c.analyse IS NULL GROUP BY c.eleve_id`),
    // La réserve compte aussi les fiches ouvertes (« imprimée ») mais pas encore faites : regarder
    // une fiche ne doit pas en faire fabriquer une autre. La suivante part quand elle est « Faite ».
    // Un seul passage sur l'index fiches_eleve ; rien du tout quand le veilleur n'en a pas besoin.
    avecReserve
      ? db.prepare(`SELECT e.id AS eleve_id, e.prenom, e.classe, e.filiere, e.niveau, COUNT(f.id) AS n,
          CASE WHEN COUNT(f.id) THEN json_group_array(f.type) ELSE '[]' END AS types
        FROM eleves e LEFT JOIN fiches f ON f.eleve_id = e.id AND f.statut IN ('reserve', 'imprimee')
        WHERE e.actif = 1 GROUP BY e.id`)
      : db.prepare('SELECT 1 WHERE 0'),
    db.prepare('SELECT id, genre, texte, page, par, cree_le FROM remarques WHERE reponse IS NULL ORDER BY cree_le LIMIT 5'),
  ])
  return c.json({
    demandes: demandes.results, copies: copies.results, quiz, remarques: remarques.results,
    reserve: (reserve.results as Record<string, unknown>[]).map(r => ({ ...r, types: JSON.parse(String((r as { types?: string }).types ?? '[]')) })),
  })
})

app.post('/agent/demandes/:id/prendre', async c => {
  const res = await c.env.DB.prepare("UPDATE demandes SET statut = 'en_cours', prise_le = ?, etape = NULL, progres = 3 WHERE id = ? AND statut = 'en_attente'")
    .bind(maintenant(), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 409, 'Déjà prise ou annulée.')
})

/** Rendre une demande à la file sans la compter en échec (quota Claude atteint). */
app.post('/agent/demandes/:id/rendre', async c => {
  await c.env.DB.prepare("UPDATE demandes SET statut = 'en_attente', prise_le = NULL, etape = NULL, progres = 0 WHERE id = ? AND statut = 'en_cours'")
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

app.post('/agent/demandes/:id/echec', async c => {
  const b = await corpsJson(c)
  await c.env.DB.prepare("UPDATE demandes SET statut = 'erreur', erreur = ? WHERE id = ?")
    .bind(texte(b.erreur, 500) || 'Échec sans détail.', c.req.param('id')).run()
  return c.json({ ok: true })
})

/**
 * Fiche Découverte : la vidéo semble trop difficile pour cet élève. La demande attend que le
 * bénévole confirme (« Réessayer » la relance avec `confirme`) ; une fois confirmée, plus d'avis.
 */
app.post('/agent/demandes/:id/avis', async c => {
  const avis = texte((await corpsJson(c)).avis, 500)
  if (!avis) return refus(c, 400, 'avis attendu.')
  const res = await c.env.DB.prepare(`UPDATE demandes SET statut = 'erreur', erreur = NULL, avis = ?, etape = NULL, progres = 0
    WHERE id = ? AND type = 'decouverte' AND statut = 'en_cours' AND confirme = 0`).bind(avis, c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 409, 'Le bénévole a déjà confirmé (ou la demande n’est plus en cours) : fais la fiche.')
})

/** L'étape où en est la fabrication (barre de progression du site). */
app.post('/agent/demandes/:id/progres', async c => {
  const b = await corpsJson(c)
  if (!(typeof b.etape === 'string' && b.etape in ETAPES)) return refus(c, 400, 'Étape inconnue.')
  const p = ETAPES[b.etape as keyof typeof ETAPES].progres
  await c.env.DB.prepare("UPDATE demandes SET etape = ?, progres = MAX(progres, ?) WHERE id = ? AND statut = 'en_cours'")
    .bind(b.etape, p, c.req.param('id')).run()
  return c.json({ ok: true })
})

/**
 * Les fiches de cours de tous les élèves d'une classe (sans prénom) : une fiche de cours
 * déjà faite sur le même chapitre se reprend pour un autre élève au lieu d'être refaite.
 */
app.get('/agent/cours', async c => {
  const classe = c.req.query('classe') ?? ''
  const { results } = await c.env.DB.prepare(`SELECT f.id, f.eleve_id, f.matiere, f.notion, f.titre, f.resume, f.sources, f.lecon_id, f.cree_le,
      e.classe, e.filiere, e.niveau, e.fiches_aerees
    FROM fiches f JOIN eleves e ON e.id = f.eleve_id
    WHERE f.type = 'cours' AND f.statut != 'archivee' AND e.classe = ? ORDER BY f.cree_le DESC LIMIT 200`).bind(classe).all()
  return c.json(results)
})

app.get('/agent/eleves/:id/contexte', async c => {
  const d = await dossier(c.env.DB, c.req.param('id'))
  return d ? c.json(d) : refus(c, 404, 'Élève introuvable.')
})

app.put('/agent/eleves/:id/profil', async c => {
  const b = await corpsJson(c)
  await c.env.DB.prepare('UPDATE eleves SET profil = ? WHERE id = ?').bind(texte(b.profil, 20000), c.req.param('id')).run()
  return c.json({ ok: true })
})

app.put('/agent/notions', async c => {
  const b = await corpsJson(c)
  if (typeof b.eleve_id !== 'string' || !Array.isArray(b.notions)) return refus(c, 400, 'eleve_id et notions[] attendus.')
  const stmts = []
  // L'état d'avant, pour garder l'histoire des progrès (points de récompense).
  const { results: avant } = await c.env.DB.prepare('SELECT matiere, notion, etat FROM notions WHERE eleve_id = ?')
    .bind(b.eleve_id).all<{ matiere: string; notion: string; etat: string }>()
  const etatAvant = new Map(avant.map(a => [`${a.matiere}|${a.notion}`, a.etat]))
  for (const n of b.notions as Record<string, unknown>[]) {
    if (!estMatiere(n.matiere) || !texte(n.notion) || !(typeof n.etat === 'string' && n.etat in ETATS_NOTION)) {
      return refus(c, 400, `Notion invalide : ${JSON.stringify(n)}`)
    }
    const ancien = etatAvant.get(`${n.matiere}|${texte(n.notion, 200)}`) ?? null
    if (ancien !== n.etat) {
      stmts.push(c.env.DB.prepare('INSERT INTO notions_historique (eleve_id, matiere, notion, avant, apres, date) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(b.eleve_id, n.matiere, texte(n.notion, 200), ancien, n.etat, maintenant()))
    }
    stmts.push(c.env.DB.prepare(`INSERT INTO notions (eleve_id, matiere, notion, etat, commentaire, maj_le) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
      ON CONFLICT(eleve_id, matiere, notion) DO UPDATE SET etat = excluded.etat, commentaire = excluded.commentaire, maj_le = excluded.maj_le`)
      .bind(b.eleve_id, n.matiere, texte(n.notion, 200), n.etat, texte(n.commentaire, 1000), maintenant()))
  }
  if (stmts.length) await c.env.DB.batch(stmts)
  return c.json({ ok: true, n: stmts.length })
})

/** La qualité notée par Claude sur une copie (points de récompense), nettoyée ; null si rien. */
function lireQualite(v: unknown): string | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const q: QualiteCopie = {}
  if (typeof o.complet === 'boolean') q.complet = o.complet
  if (typeof o.soigne === 'boolean') q.soigne = o.soigne
  if (o.reussite === 'bien' || o.reussite === 'en_progres' || o.reussite === 'difficile') q.reussite = o.reussite
  if (typeof o.corrige === 'boolean') q.corrige = o.corrige
  if (typeof o.note10 === 'number' && o.note10 >= 0 && o.note10 <= 10) q.note10 = o.note10
  return Object.keys(q).length ? JSON.stringify(q) : null
}

app.put('/agent/copies/:id/analyse', async c => {
  const b = await corpsJson(c)
  await c.env.DB.prepare('UPDATE copies SET analyse = ?, analysee_le = ?, fiche_id = COALESCE(?, fiche_id), qualite = COALESCE(?, qualite) WHERE id = ?')
    .bind(texte(b.analyse, 8000), maintenant(), typeof b.fiche_id === 'string' ? b.fiche_id : null, lireQualite(b.qualite), c.req.param('id')).run()
  return c.json({ ok: true })
})

/** Les ressources d'où viennent les exercices, nettoyées (JSON), null si aucune, false si illisible. */
function lireSources(v: unknown): string | null | false {
  if (v == null || v === '') return null
  let l: unknown
  try { l = JSON.parse(String(v)) } catch { return false }
  if (!Array.isArray(l)) return false
  const propres = l.slice(0, 12).map(s => {
    const o = (s ?? {}) as Record<string, unknown>
    const url = texte(o.url, 500)
    return {
      // L'identifiant dans la bibliothèque : sans lui, deja-fait.txt ne sait pas quels exercices sont pris.
      ...(texte(o.id, 100) ? { id: texte(o.id, 100) } : {}),
      titre: texte(o.titre, 200), url: /^https?:\/\//.test(url) ? url : '',
      pages: texte(o.pages, 60), exercices: texte(o.exercices, 300),
      format: texte(o.format, 80), contexte: texte(o.contexte, 80),
    }
  }).filter(s => s.titre)
  return propres.length ? JSON.stringify(propres) : null
}

app.post('/agent/fiches', async c => {
  const f = await c.req.formData().catch(() => null)
  if (!f) return refus(c, 400, 'Formulaire attendu.')
  const champ = (k: string, max = 300) => texte(f.get(k), max)
  const eleveId = champ('eleve_id'), type = champ('type'), matiere = champ('matiere')
  const enonce = f.get('enonce'), corrige = f.get('corrige')
  if (!eleveId || !(type in TYPES_FICHE) || !estMatiere(matiere) || !champ('titre')) return refus(c, 400, 'eleve_id, type, matiere et titre attendus.')
  if (!(enonce instanceof File) || enonce.size > PDF_MAX_OCTETS) return refus(c, 400, 'PDF de l’énoncé manquant ou trop lourd.')
  if (corrige instanceof File && corrige.size > PDF_MAX_OCTETS) return refus(c, 413, 'PDF du corrigé trop lourd.')
  const id = nouvelId(), demandeId = champ('demande_id') || null
  const demande = demandeId
    ? await c.env.DB.prepare('SELECT lecon_id, video_url, episode FROM demandes WHERE id = ?').bind(demandeId).first<{ lecon_id: string | null; video_url: string | null; episode: string | null }>()
    : null
  const lecon = champ('lecon_id') || demande?.lecon_id
  const sources = lireSources(f.get('sources'))
  if (sources === false) return refus(c, 400, 'sources : JSON attendu, [{ "titre", "url", "pages", "exercices" }].')
  const avecCorrige = corrige instanceof File, cree = maintenant()
  // Le code imprimé sur la fiche (QR code) : unique, le Mac en tire un autre s'il est pris.
  const code = f.get('code') ? lireCode(f.get('code')) : null
  if (f.get('code') && !code) return refus(c, 400, 'Code de fiche invalide.')
  if (code && await c.env.DB.prepare('SELECT 1 FROM fiches WHERE code = ?').bind(code).first()) return refus(c, 409, 'Code déjà pris.')
  const stmts = [c.env.DB.prepare(`INSERT INTO fiches (id, code, eleve_id, type, matiere, notion, titre, resume, enonce, corrige, tex, demande_id, lecon_id, sources, duree_min, cree_le, corrige_le, video_url, episode)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, code, eleveId, type, matiere, champ('notion', 200), champ('titre', 200), champ('resume', 1000),
    await enonce.arrayBuffer(), avecCorrige ? await corrige.arrayBuffer() : null,
    texte(f.get('tex'), 200_000), demandeId, lecon || null, sources, lireDuree(champ('duree_min')), cree, avecCorrige ? cree : null,
    ...(type === 'decouverte' ? [demande?.video_url ?? null, demande?.episode ?? null] : [null, null]),
  )]
  if (demandeId) {
    stmts.push(c.env.DB.prepare("UPDATE demandes SET statut = 'faite', faite_le = ?, fiche_id = ?, erreur = NULL, etape = NULL, progres = 100 WHERE id = ?")
      .bind(maintenant(), id, demandeId))
  }
  await c.env.DB.batch(stmts)
  return c.json({ id }, 201)
})

/**
 * Le corrigé arrive après l'énoncé : l'élève commence pendant que Claude l'écrit.
 */
app.post('/agent/fiches/:id/corrige', async c => {
  const f = await c.req.formData().catch(() => null)
  const corrige = f?.get('corrige')
  if (!(corrige instanceof File) || corrige.size > PDF_MAX_OCTETS) return refus(c, 400, 'PDF du corrigé manquant ou trop lourd.')
  const res = await c.env.DB.prepare('UPDATE fiches SET corrige = ?, corrige_le = ?, sources = COALESCE(?, sources) WHERE id = ?')
    .bind(await corrige.arrayBuffer(), maintenant(), lireSources(f?.get('sources')) || null, c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Fiche introuvable.')
})

// ── Statistiques ─────────────────────────────────────────────────────────────

const entier = (v: unknown, max = 1e12): number | null => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : null
}

/**
 * Le veilleur note chaque passage de Claude. Pour une fiche, le Worker retrouve celle qui
 * a été publiée (par la demande, ou pour la réserve la dernière fiche sans demande de
 * l'élève depuis le début) et en tire le temps avant l'énoncé et avant le corrigé.
 * L'élève ne sert qu'à retrouver la fiche : il n'est pas gardé.
 */
app.post('/agent/executions', async c => {
  const b = await corpsJson(c)
  if (!estGenre(b.genre)) return refus(c, 400, 'genre : demande, reserve, reprise, copies, index ou quiz.')
  const debut = typeof b.debut === 'string' && !Number.isNaN(Date.parse(b.debut)) ? new Date(b.debut).toISOString() : null
  const duree = entier(b.duree_s, 86_400)
  if (!debut || duree === null) return refus(c, 400, 'debut (ISO) et duree_s attendus.')
  const demandeId = texte(b.demande_id, 100) || null, eleveId = texte(b.eleve_id, 100) || null
  type F = { id: string; type: string; matiere: string; cree_le: string; corrige_le: string | null }
  let fiche: F | null = null
  if (demandeId) {
    fiche = await c.env.DB.prepare(`SELECT f.id, f.type, f.matiere, f.cree_le, f.corrige_le FROM fiches f
      JOIN demandes d ON d.fiche_id = f.id WHERE d.id = ?`).bind(demandeId).first<F>()
  } else if (eleveId && b.genre === 'reserve') {
    fiche = await c.env.DB.prepare(`SELECT id, type, matiere, cree_le, corrige_le FROM fiches
      WHERE eleve_id = ? AND demande_id IS NULL AND cree_le >= ? ORDER BY cree_le DESC LIMIT 1`).bind(eleveId, debut).first<F>()
  }
  // Les étapes : { etape: secondes depuis le début }, seulement les étapes connues.
  const etapes: Record<string, number> = {}
  if (b.etapes && typeof b.etapes === 'object') {
    for (const [k, v] of Object.entries(b.etapes as Record<string, unknown>)) {
      const n = entier(v, 86_400)
      if (k in ETAPES && n !== null) etapes[k] = n
    }
  }
  const depuis = (iso: string | null | undefined) => {
    if (!iso) return null
    const s = (Date.parse(iso) - Date.parse(debut)) / 1000
    return s >= 0 ? Math.round(s) : null
  }
  const cout = typeof b.cout_usd === 'number' && Number.isFinite(b.cout_usd) && b.cout_usd >= 0 ? b.cout_usd : null
  await c.env.DB.prepare(`INSERT INTO executions (id, genre, type, matiere, demande_id, fiche_id, modele, ok, quota, debut, duree_s,
      enonce_s, corrige_s, etapes, tours, jetons_entree, jetons_sortie, jetons_cache, cout_usd)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    nouvelId(), b.genre, fiche?.type ?? (texte(b.type, 40) || null), fiche?.matiere ?? (texte(b.matiere, 40) || null),
    demandeId, fiche?.id ?? null, texte(b.modele, 80) || null, b.ok && (b.genre === 'copies' || b.genre === 'index' || fiche) ? 1 : 0,
    b.quota ? 1 : 0, debut, duree, depuis(fiche?.cree_le), depuis(fiche?.corrige_le),
    Object.keys(etapes).length ? JSON.stringify(etapes) : null, entier(b.tours, 10_000),
    entier(b.jetons_entree), entier(b.jetons_sortie), entier(b.jetons_cache), cout,
  ).run()
  return c.json({ ok: true, fiche_id: fiche?.id ?? null }, 201)
})

/** Les comptes de la période (?jours=7|30|90|0), pour la page Stats et `taleem.mjs stats`. */
app.get('/stats', async c => {
  const db = c.env.DB
  const periode = lirePeriode(c.req.query('jours') ?? 30)
  const depuis = debutPeriode(periode)
  // Le graphique remonte SEMAINES séances, même si la période est plus courte.
  const graphique = new Date(Date.now() - (SEMAINES * 7 + 7) * 864e5).toISOString()
  const fichesDepuis = depuis && depuis > graphique ? graphique : depuis ?? ''
  const [fiches, demandes, executions, total, premiere] = await db.batch([
    db.prepare(`SELECT f.type, f.matiere, f.statut, f.cree_le, f.imprimee_le, f.demande_id, f.eleve_id, e.prenom, e.initiale
      FROM fiches f JOIN eleves e ON e.id = f.eleve_id WHERE f.cree_le >= ?`).bind(fichesDepuis),
    db.prepare(`SELECT type, CASE WHEN statut = 'erreur' AND avis IS NOT NULL AND confirme = 0 THEN 'en_attente' ELSE statut END AS statut, cree_le, prise_le, faite_le FROM demandes WHERE cree_le >= ?`).bind(depuis ?? ''),
    db.prepare(`SELECT genre, type, matiere, modele, ok, quota, debut, duree_s, enonce_s, corrige_s, etapes, tours,
      jetons_entree, jetons_sortie, jetons_cache, cout_usd FROM executions WHERE debut >= ?`).bind(depuis ?? ''),
    db.prepare('SELECT COUNT(*) AS n FROM fiches'),
    db.prepare('SELECT MIN(debut) AS d FROM executions'),
  ])
  return c.json(calculerStats({
    fiches: fiches.results as unknown as FicheStat[],
    demandes: demandes.results as unknown as DemandeStat[],
    executions: executions.results as unknown as ExecutionStat[],
    periode,
    depuisToujours: (total.results[0] as { n: number } | undefined)?.n ?? 0,
    mesuresDepuis: (premiere.results[0] as { d: string | null } | undefined)?.d ?? null,
  }))
})

app.notFound(c => refus(c, 404, 'Adresse inconnue.'))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Erreur du serveur.' }, 500)
})

/**
 * Le lendemain de la séance (tâche planifiée du lundi matin, wrangler.jsonc) : les élèves
 * pas pointés sont notés absents. Seulement si l'appel a été fait ce jour-là (sinon pas de
 * séance : vacances), et pas les élèves ajoutés après.
 */
async function absentsDuLendemain(db: D1Database, date: string) {
  if (await lireEtat(db, CLE_SANS_SEANCE + date)) return 0  // pas de soutien ce dimanche-là
  // Seulement les créneaux où l'appel a commencé : un créneau oublié ne devient pas absent
  // (audit TAL-03). Un élève de plusieurs créneaux compte si l'un d'eux a été pointé.
  const [eleves, pointes] = await db.batch([
    db.prepare('SELECT id, creneau, cree_le FROM eleves WHERE actif = 1'),
    db.prepare('SELECT eleve_id FROM presences WHERE date = ?').bind(date),
  ])
  const liste = eleves.results as { id: string; creneau: string | null; cree_le: string }[]
  const deja = new Set((pointes.results as { eleve_id: string }[]).map(x => x.eleve_id))
  const creneauxDe = (e: { creneau: string | null }) => { const l = lireCreneaux(e.creneau); return l.length ? l : ['aucun'] }
  const commences = new Set(liste.filter(e => deja.has(e.id)).flatMap(creneauxDe))
  const absents = liste.filter(e => !deja.has(e.id) && e.cree_le <= `${date}T23:59:59Z` && creneauxDe(e).some(x => commences.has(x)))
  if (absents.length) {
    const quand = maintenant()
    await db.batch(absents.map(e => db.prepare(`INSERT OR IGNORE INTO presences (eleve_id, date, statut, par, maj_le) VALUES (?, ?, 'absent', 'automatique', ?)`).bind(e.id, date, quand)))
  }
  console.log(`absents du lendemain (${date}) : ${absents.length}, créneaux pointés : ${[...commences].join(', ') || 'aucun'}`)
  return absents.length
}

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => app.fetch(req, env, ctx),
  scheduled: (_ev: ScheduledController, env: Env, ctx: ExecutionContext) => ctx.waitUntil(Promise.all([
    absentsDuLendemain(env.DB, derniereSeance(aujourdhui())),
    env.DB.prepare('DELETE FROM sessions_fermees WHERE jusqua < ?').bind(Math.floor(Date.now() / 1000)).run(),
  ])),
} satisfies ExportedHandler<Env>
