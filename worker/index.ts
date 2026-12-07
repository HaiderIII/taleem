/**
 * Taleem sur Cloudflare : ce Worker sert l'API sous /api, le reste (dist/) est servi
 * tel quel. Deux sortes d'accès :
 *   - les bénévoles, avec le code commun et leur prénom (cookie signé) ;
 *   - le Mac (veilleur, outils/taleem.mjs), avec le jeton TALEEM_AGENT_TOKEN, qui seul
 *     peut publier des fiches et tenir le profil et les notions des élèves.
 */
import { Hono, type Context } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import {
  COOKIE, DUREE_S, creerJeton, egal, lireJeton, nettoyerPrenom,
} from '../shared/session'
import {
  CLASSES, COULEURS, ETATS_NOTION, PRESENCES, STATUTS_FICHE, TYPES_FICHE,
  PDF_MAX_OCTETS, PHOTO_MAX_OCTETS, POULS_MAX_MS, estDate, estMatiere,
} from '../shared/scolaire'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  TALEEM_CODE?: string
  TALEEM_SECRET?: string
  TALEEM_AGENT_TOKEN?: string
}

type Vars = { qui: string; agent: boolean }
type C = Context<{ Bindings: Env; Variables: Vars }>

const app = new Hono<{ Bindings: Env; Variables: Vars }>().basePath('/api')

const maintenant = () => new Date().toISOString()
const nouvelId = () => crypto.randomUUID()
const refus = (c: C, status: 400 | 401 | 403 | 404 | 409 | 413 | 503, error: string) => c.json({ error }, status)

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

app.post('/session', async c => {
  const { TALEEM_CODE, TALEEM_SECRET } = c.env
  if (!TALEEM_CODE || !TALEEM_SECRET) return refus(c, 503, 'Le site n’est pas encore configuré.')
  const b = await corpsJson(c)
  const prenom = nettoyerPrenom(b.prenom)
  if (!prenom) return refus(c, 400, 'Écris ton prénom.')
  if (!egal(texte(b.code, 200), TALEEM_CODE)) {
    await new Promise(r => setTimeout(r, 800)) // freine les essais en série
    return refus(c, 401, 'Ce code n’est pas le bon.')
  }
  setCookie(c, COOKIE, await creerJeton(prenom, TALEEM_SECRET), {
    httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: DUREE_S,
  })
  return c.json({ prenom })
})

app.delete('/session', c => {
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

// Tout le reste demande une session ou le jeton du Mac.
app.use('*', async (c, next) => {
  const auth = c.req.header('authorization')
  const jeton = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (jeton && c.env.TALEEM_AGENT_TOKEN && egal(jeton, c.env.TALEEM_AGENT_TOKEN)) {
    c.set('qui', 'Claude'); c.set('agent', true)
    return next()
  }
  const prenom = c.env.TALEEM_SECRET ? await lireJeton(getCookie(c, COOKIE), c.env.TALEEM_SECRET) : null
  if (!prenom) return refus(c, 401, 'Connecte-toi.')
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
  const pouls = await lireEtat<{ vu_le: string; travail?: string }>(c.env.DB, 'pouls')
  const enLigne = !!pouls && Date.now() - Date.parse(pouls.vu_le) < POULS_MAX_MS
  const file = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM demandes WHERE statut IN ('en_attente', 'en_cours')",
  ).first<{ n: number }>()
  return c.json({ mac: { en_ligne: enLigne, vu_le: pouls?.vu_le ?? null, travail: enLigne ? pouls?.travail ?? null : null }, file: file?.n ?? 0 })
})

// ── Élèves ───────────────────────────────────────────────────────────────────

interface EleveLigne {
  id: string; prenom: string; initiale: string; classe: string; matieres: string
  infos: string; profil: string; actif: number; cree_le: string
}
const eleveJson = (e: EleveLigne) => ({ ...e, matieres: JSON.parse(e.matieres || '[]') as string[], actif: !!e.actif })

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
    'INSERT INTO eleves (id, prenom, initiale, classe, matieres, infos, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(id, v.prenom, v.initiale ?? '', v.classe, v.matieres ?? '[]', v.infos ?? '', maintenant()).run()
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
  await c.env.DB.batch(
    ['presences', 'comportements', 'notions', 'copies', 'fiches', 'demandes']
      .map(t => c.env.DB.prepare(`DELETE FROM ${t} WHERE eleve_id = ?`).bind(id))
      .concat(c.env.DB.prepare('DELETE FROM eleves WHERE id = ?').bind(id)),
  )
  return c.json({ ok: true })
})

async function dossier(db: D1Database, id: string) {
  const e = await db.prepare('SELECT * FROM eleves WHERE id = ?').bind(id).first<EleveLigne>()
  if (!e) return null
  const [notions, comportements, presences, copies, fiches, demandes] = await db.batch([
    db.prepare('SELECT matiere, notion, etat, commentaire, maj_le FROM notions WHERE eleve_id = ? ORDER BY matiere, notion').bind(id),
    db.prepare('SELECT date, couleur, note, par FROM comportements WHERE eleve_id = ? ORDER BY date DESC LIMIT 40').bind(id),
    db.prepare('SELECT date, statut FROM presences WHERE eleve_id = ? ORDER BY date DESC LIMIT 80').bind(id),
    db.prepare('SELECT id, date, matiere, legende, fiche_id, par, taille, analyse, analysee_le, cree_le FROM copies WHERE eleve_id = ? ORDER BY cree_le DESC LIMIT 60').bind(id),
    db.prepare('SELECT id, type, matiere, notion, titre, resume, statut, demande_id, cree_le, imprimee_le, imprimee_par, corrige IS NOT NULL AS a_corrige FROM fiches WHERE eleve_id = ? ORDER BY cree_le DESC LIMIT 60').bind(id),
    db.prepare('SELECT id, type, matiere, notion, consignes, urgent, par, statut, erreur, fiche_id, cree_le FROM demandes WHERE eleve_id = ? ORDER BY cree_le DESC LIMIT 20').bind(id),
  ])
  return {
    eleve: eleveJson(e),
    notions: notions.results, comportements: comportements.results, presences: presences.results,
    copies: copies.results, fiches: fiches.results, demandes: demandes.results,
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
    SELECT e.id, e.prenom, e.initiale, e.classe, e.matieres,
      p.statut AS presence, k.couleur, k.note, k.par AS note_par,
      (SELECT json_object('date', date, 'couleur', couleur, 'note', note, 'par', par)
         FROM comportements WHERE eleve_id = e.id AND date < ?1 ORDER BY date DESC LIMIT 1) AS precedente,
      (SELECT COUNT(*) FROM fiches f WHERE f.eleve_id = e.id AND f.statut = 'reserve') AS reserve
    FROM eleves e
    LEFT JOIN presences p ON p.eleve_id = e.id AND p.date = ?1
    LEFT JOIN comportements k ON k.eleve_id = e.id AND k.date = ?1
    WHERE e.actif = 1
    ORDER BY e.prenom COLLATE NOCASE`).bind(date).all<Record<string, unknown> & { matieres: string; precedente: string | null }>()
  return c.json(results.map(r => ({
    ...r, matieres: JSON.parse(r.matieres || '[]'),
    precedente: r.precedente ? JSON.parse(r.precedente) : null,
  })))
})

app.put('/presences', async c => {
  const b = await corpsJson(c)
  if (!estDate(b.date) || typeof b.eleve_id !== 'string') return refus(c, 400, 'Demande incomplète.')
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
  if (!estDate(b.date) || typeof b.eleve_id !== 'string') return refus(c, 400, 'Demande incomplète.')
  const couleur = b.couleur === null || b.couleur === undefined ? null : b.couleur
  if (couleur !== null && !(typeof couleur === 'string' && couleur in COULEURS)) return refus(c, 400, 'Couleur inconnue.')
  const note = texte(b.note, 2000)
  if (couleur === null && !note) {
    await c.env.DB.prepare('DELETE FROM comportements WHERE eleve_id = ? AND date = ?').bind(b.eleve_id, b.date).run()
    return c.json({ ok: true })
  }
  await c.env.DB.prepare(`INSERT INTO comportements (eleve_id, date, couleur, note, par, maj_le) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT(eleve_id, date) DO UPDATE SET couleur = excluded.couleur, note = excluded.note, par = excluded.par, maj_le = excluded.maj_le`)
    .bind(b.eleve_id, b.date, couleur, note, c.get('qui'), maintenant()).run()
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

app.post('/copies', async c => {
  const f = await c.req.formData().catch(() => null)
  const photo = f?.get('photo')
  const eleveId = f?.get('eleve_id')
  if (!f || typeof eleveId !== 'string' || !(photo instanceof File)) return refus(c, 400, 'Photo manquante.')
  if (!MIMES_PHOTO.includes(photo.type)) return refus(c, 400, 'Envoie une photo (JPEG, PNG ou WebP).')
  if (photo.size > PHOTO_MAX_OCTETS) return refus(c, 413, 'Photo trop lourde.')
  const date = f.get('date')
  const matiere = f.get('matiere')
  const ficheId = f.get('fiche_id')
  const id = nouvelId()
  await c.env.DB.prepare(`INSERT INTO copies (id, eleve_id, date, matiere, legende, fiche_id, par, mime, taille, data, cree_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, eleveId, estDate(date) ? date : new Date().toISOString().slice(0, 10),
    estMatiere(matiere) ? matiere : '', texte(f.get('legende'), 300),
    typeof ficheId === 'string' && ficheId ? ficheId : null,
    c.get('qui'), photo.type, photo.size, await photo.arrayBuffer(), maintenant(),
  ).run()
  return c.json({ id }, 201)
})

app.get('/copies/:id/image', async c => {
  const r = await c.env.DB.prepare('SELECT mime, data FROM copies WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; data: unknown }>()
  if (!r) return refus(c, 404, 'Photo introuvable.')
  return new Response(octets(r.data), { headers: { 'content-type': r.mime, 'cache-control': 'private, max-age=31536000, immutable' } })
})

app.delete('/copies/:id', async c => {
  await c.env.DB.prepare('DELETE FROM copies WHERE id = ?').bind(c.req.param('id')).run()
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
    SELECT f.id, f.eleve_id, e.prenom, e.initiale, e.classe, f.type, f.matiere, f.notion, f.titre, f.resume,
      f.statut, f.cree_le, f.imprimee_le, f.imprimee_par, f.corrige IS NOT NULL AS a_corrige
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
      imprimee_par = CASE WHEN ?2 THEN ?4 ELSE imprimee_par END
    WHERE id = ?5`).bind(b.statut, imprimee ? 1 : 0, maintenant(), c.get('qui'), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 404, 'Fiche introuvable.')
})

// ── Demandes ─────────────────────────────────────────────────────────────────

app.get('/demandes', async c => {
  const { results } = await c.env.DB.prepare(`
    SELECT d.*, e.prenom, e.initiale, e.classe FROM demandes d JOIN eleves e ON e.id = d.eleve_id
    WHERE d.statut IN ('en_attente', 'en_cours', 'erreur') OR d.cree_le >= ?
    ORDER BY d.cree_le DESC LIMIT 100`).bind(new Date(Date.now() - 7 * 864e5).toISOString()).all()
  return c.json(results)
})

app.post('/demandes', async c => {
  const b = await corpsJson(c)
  if (typeof b.eleve_id !== 'string') return refus(c, 400, 'Choisis un élève.')
  if (!(typeof b.type === 'string' && b.type in TYPES_FICHE)) return refus(c, 400, 'Choisis le type de fiche.')
  if (!estMatiere(b.matiere)) return refus(c, 400, 'Choisis la matière.')
  const e = await c.env.DB.prepare('SELECT id FROM eleves WHERE id = ?').bind(b.eleve_id).first()
  if (!e) return refus(c, 404, 'Élève introuvable.')
  const id = nouvelId()
  await c.env.DB.prepare(`INSERT INTO demandes (id, eleve_id, type, matiere, notion, consignes, urgent, par, cree_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, b.eleve_id, b.type, b.matiere, texte(b.notion, 200), texte(b.consignes, 2000), b.urgent ? 1 : 0, c.get('qui'), maintenant(),
  ).run()
  return c.json({ id }, 201)
})

app.post('/demandes/:id/annuler', async c => {
  await c.env.DB.prepare("UPDATE demandes SET statut = 'annulee' WHERE id = ? AND statut IN ('en_attente', 'erreur')")
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

app.post('/demandes/:id/relancer', async c => {
  await c.env.DB.prepare("UPDATE demandes SET statut = 'en_attente', erreur = NULL, prise_le = NULL WHERE id = ? AND statut IN ('erreur', 'annulee')")
    .bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ── Le Mac (agent) ───────────────────────────────────────────────────────────

app.post('/agent/pouls', async c => {
  const b = await corpsJson(c)
  await ecrireEtat(c.env.DB, 'pouls', { vu_le: maintenant(), travail: texte(b.travail, 200) || null })
  // Une demande prise il y a plus de 20 minutes sans réponse : le Mac a dû s'arrêter en route.
  await c.env.DB.prepare(`UPDATE demandes SET statut = 'en_attente', prise_le = NULL
    WHERE statut = 'en_cours' AND prise_le < ?`).bind(new Date(Date.now() - 20 * 60e3).toISOString()).run()
  return c.json({ ok: true })
})

app.get('/agent/travail', async c => {
  const db = c.env.DB
  const [demandes, copies, reserve] = await db.batch([
    db.prepare(`SELECT d.*, e.prenom, e.classe FROM demandes d JOIN eleves e ON e.id = d.eleve_id
      WHERE d.statut = 'en_attente' ORDER BY d.urgent DESC, d.cree_le`),
    db.prepare(`SELECT c.eleve_id, e.prenom, COUNT(*) AS n, MAX(c.cree_le) AS derniere
      FROM copies c JOIN eleves e ON e.id = c.eleve_id WHERE c.analyse IS NULL GROUP BY c.eleve_id`),
    db.prepare(`SELECT e.id AS eleve_id, e.prenom, e.classe,
        (SELECT COUNT(*) FROM fiches f WHERE f.eleve_id = e.id AND f.statut = 'reserve') AS n
      FROM eleves e WHERE e.actif = 1`),
  ])
  return c.json({ demandes: demandes.results, copies: copies.results, reserve: reserve.results })
})

app.post('/agent/demandes/:id/prendre', async c => {
  const res = await c.env.DB.prepare("UPDATE demandes SET statut = 'en_cours', prise_le = ? WHERE id = ? AND statut = 'en_attente'")
    .bind(maintenant(), c.req.param('id')).run()
  return res.meta.changes ? c.json({ ok: true }) : refus(c, 409, 'Déjà prise ou annulée.')
})

app.post('/agent/demandes/:id/echec', async c => {
  const b = await corpsJson(c)
  await c.env.DB.prepare("UPDATE demandes SET statut = 'erreur', erreur = ? WHERE id = ?")
    .bind(texte(b.erreur, 500) || 'Échec sans détail.', c.req.param('id')).run()
  return c.json({ ok: true })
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
  for (const n of b.notions as Record<string, unknown>[]) {
    if (!estMatiere(n.matiere) || !texte(n.notion) || !(typeof n.etat === 'string' && n.etat in ETATS_NOTION)) {
      return refus(c, 400, `Notion invalide : ${JSON.stringify(n)}`)
    }
    stmts.push(c.env.DB.prepare(`INSERT INTO notions (eleve_id, matiere, notion, etat, commentaire, maj_le) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
      ON CONFLICT(eleve_id, matiere, notion) DO UPDATE SET etat = excluded.etat, commentaire = excluded.commentaire, maj_le = excluded.maj_le`)
      .bind(b.eleve_id, n.matiere, texte(n.notion, 200), n.etat, texte(n.commentaire, 1000), maintenant()))
  }
  if (stmts.length) await c.env.DB.batch(stmts)
  return c.json({ ok: true, n: stmts.length })
})

app.put('/agent/copies/:id/analyse', async c => {
  const b = await corpsJson(c)
  await c.env.DB.prepare('UPDATE copies SET analyse = ?, analysee_le = ?, fiche_id = COALESCE(?, fiche_id) WHERE id = ?')
    .bind(texte(b.analyse, 8000), maintenant(), typeof b.fiche_id === 'string' ? b.fiche_id : null, c.req.param('id')).run()
  return c.json({ ok: true })
})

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
  const stmts = [c.env.DB.prepare(`INSERT INTO fiches (id, eleve_id, type, matiere, notion, titre, resume, enonce, corrige, tex, demande_id, cree_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    id, eleveId, type, matiere, champ('notion', 200), champ('titre', 200), champ('resume', 1000),
    await enonce.arrayBuffer(), corrige instanceof File ? await corrige.arrayBuffer() : null,
    texte(f.get('tex'), 200_000), demandeId, maintenant(),
  )]
  if (demandeId) {
    stmts.push(c.env.DB.prepare("UPDATE demandes SET statut = 'faite', faite_le = ?, fiche_id = ?, erreur = NULL WHERE id = ?")
      .bind(maintenant(), id, demandeId))
  }
  await c.env.DB.batch(stmts)
  return c.json({ id }, 201)
})

app.notFound(c => refus(c, 404, 'Adresse inconnue.'))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Erreur du serveur.' }, 500)
})

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => app.fetch(req, env, ctx),
} satisfies ExportedHandler<Env>
