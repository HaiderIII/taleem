import { beforeEach, describe, expect, it } from 'vitest'
import worker, { type Env } from './index'
import { d1Memoire } from './essais/d1'
import { routeDuMac } from './mac'
import { aujourdhui, derniereSeance, prochaineSeance, seanceVoisine } from '../shared/scolaire'

/**
 * Les routes corrigées après l'audit (TAL-14) : le vrai Worker, sur une base en mémoire
 * avec toutes les migrations. Une régression sur ces correctifs fait échouer la CI.
 */
let db: ReturnType<typeof d1Memoire>
let env: Env
const ctx = { waitUntil: () => {}, passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext

beforeEach(() => {
  db = d1Memoire()
  env = { DB: db as unknown as D1Database, ASSETS: {} as Fetcher, TALEEM_CODE: 'code-essai', TALEEM_SECRET: 'secret-essai', TALEEM_AGENT_TOKEN: 'jeton-mac', PAUSE_ERREUR_MS: 0 }
})

interface Reponse { status: number; json: any; cookie: string | null }
async function appel(methode: string, chemin: string, o: { corps?: unknown; cookie?: string; jeton?: string; ip?: string } = {}): Promise<Reponse> {
  const h: Record<string, string> = { 'cf-connecting-ip': o.ip ?? '10.0.0.1' }
  if (o.corps !== undefined) h['content-type'] = 'application/json'
  if (o.cookie) h.cookie = o.cookie
  if (o.jeton) h.authorization = `Bearer ${o.jeton}`
  const r = await worker.fetch(new Request(`https://taleem.test/api${chemin}`, { method: methode, headers: h, body: o.corps === undefined ? undefined : JSON.stringify(o.corps) }), env, ctx)
  const t = await r.text()
  let json: unknown = t
  try { json = JSON.parse(t) } catch { /* texte */ }
  return { status: r.status, json, cookie: r.headers.get('set-cookie')?.split(';')[0] ?? null }
}
async function connexion(prenom = 'Amina') {
  const r = await appel('POST', '/session', { corps: { prenom, code: 'code-essai' } })
  expect(r.status).toBe(200)
  return r.cookie!
}
async function eleve(cookie: string, prenom = 'Yanis', creneau?: string) {
  const r = await appel('POST', '/eleves', { cookie, corps: { prenom, initiale: 'B', classe: '5e', ...(creneau ? { creneau: [creneau] } : {}) } })
  expect(r.status).toBe(201)
  return r.json.id as string
}

describe('connexion (TAL-08, TAL-09)', () => {
  it('se déconnecter ferme la session côté serveur', async () => {
    const cookie = await connexion()
    expect((await appel('GET', '/eleves', { cookie })).status).toBe(200)
    expect((await appel('DELETE', '/session', { cookie })).status).toBe(200)
    expect((await appel('GET', '/eleves', { cookie })).status).toBe(401)
  })
  it('changer le code déconnecte tout le monde', async () => {
    const cookie = await connexion()
    env.TALEEM_CODE = 'nouveau-code'
    expect((await appel('GET', '/eleves', { cookie })).status).toBe(401)
  })
  it('8 erreurs bloquent ce prénom, pas les autres bénévoles du même wifi', async () => {
    for (let i = 0; i < 8; i++) expect((await appel('POST', '/session', { corps: { prenom: 'Karim', code: 'faux' } })).status).toBe(401)
    expect((await appel('POST', '/session', { corps: { prenom: 'Karim', code: 'code-essai' } })).status).toBe(429)
    await connexion('Amina')
  })
  it('30 erreurs bloquent l’adresse, quel que soit le prénom', async () => {
    for (let i = 0; i < 30; i++) await appel('POST', '/session', { corps: { prenom: `Essai${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`, code: 'faux' } })
    expect((await appel('POST', '/session', { corps: { prenom: 'Amina', code: 'code-essai' } })).status).toBe(429)
    expect((await appel('POST', '/session', { corps: { prenom: 'Amina', code: 'code-essai' }, ip: '10.0.0.2' })).status).toBe(200)
  })
})

describe('jeton du Mac (TAL-12)', () => {
  it('ouvre /agent, ferme la liste des élèves et les effacements', async () => {
    expect((await appel('GET', '/agent/travail', { jeton: 'jeton-mac' })).status).toBe(200)
    expect((await appel('GET', '/eleves', { jeton: 'jeton-mac' })).status).toBe(403)
    expect((await appel('DELETE', '/eleves/x', { jeton: 'jeton-mac' })).status).toBe(403)
    expect((await appel('GET', '/agent/travail', { jeton: 'mauvais' })).status).toBe(401)
  })
  it('liste exacte des routes hors /agent', () => {
    expect(routeDuMac('GET', '/api/copies/abc/image')).toBe(true)
    expect(routeDuMac('PATCH', '/api/fiches/abc')).toBe(true)
    expect(routeDuMac('DELETE', '/api/fiches/abc')).toBe(false)
    expect(routeDuMac('GET', '/api/agents')).toBe(false)
  })
  it('la réserve ne se calcule que si le veilleur la demande', async () => {
    const cookie = await connexion()
    await eleve(cookie)
    expect((await appel('GET', '/agent/travail', { jeton: 'jeton-mac' })).json.reserve).toHaveLength(1)
    expect((await appel('GET', '/agent/travail?reserve=0', { jeton: 'jeton-mac' })).json.reserve).toHaveLength(0)
  })
})

describe('appel et saisies (TAL-02, TAL-03, TAL-07, TAL-16, TAL-20)', () => {
  it('l’appel part en lot et signale les élèves inconnus', async () => {
    const cookie = await connexion(), id = await eleve(cookie), date = derniereSeance(aujourdhui())
    const r = await appel('PUT', '/presences/lot', { cookie, corps: { date, presences: [{ eleve_id: id, statut: 'present' }, { eleve_id: 'inconnu', statut: 'absent' }] } })
    expect(r.json.inconnus).toEqual(['inconnu'])
    expect(await db.prepare('SELECT statut FROM presences WHERE eleve_id = ?').bind(id).first('statut')).toBe('present')
  })
  it('refuse les dates impossibles ou futures et les élèves inconnus', async () => {
    const cookie = await connexion(), id = await eleve(cookie)
    expect((await appel('PUT', '/presences', { cookie, corps: { eleve_id: id, date: '2099-02-31', statut: 'present' } })).status).toBe(400)
    expect((await appel('PUT', '/presences/lot', { cookie, corps: { date: '2099-01-01', presences: [] } })).status).toBe(400)
    expect((await appel('PUT', '/presences', { cookie, corps: { eleve_id: 'inconnu', date: aujourdhui(), statut: 'present' } })).status).toBe(404)
  })
  it('ne remplace pas en silence la note d’un autre bénévole', async () => {
    const a = await connexion('Amina'), b = await connexion('Karim'), id = await eleve(a), date = aujourdhui()
    expect((await appel('PUT', '/comportements', { cookie: a, corps: { eleve_id: id, date, note: 'Note A', note_vue: '' } })).status).toBe(200)
    const r = await appel('PUT', '/comportements', { cookie: b, corps: { eleve_id: id, date, note: 'Note B', note_vue: '' } })
    expect(r.status).toBe(409)
    expect(r.json.conflit).toEqual({ note: 'Note A', par: 'Amina' })
    expect((await appel('PUT', '/comportements', { cookie: b, corps: { eleve_id: id, date, note: 'Note A\nNote B', note_vue: 'Note A' } })).status).toBe(200)
  })
  it('supprimer ce qui n’existe pas répond 404', async () => {
    const cookie = await connexion()
    expect((await appel('DELETE', '/copies/inconnue', { cookie })).status).toBe(404)
  })
  it('la tâche du lundi ne note absents que les créneaux où l’appel a commencé', async () => {
    const cookie = await connexion(), date = derniereSeance(aujourdhui())
    const la = await eleve(cookie, 'Lina', 'g1'), pasLa = await eleve(cookie, 'Sami', 'g1'), autre = await eleve(cookie, 'Nour', 'g3')
    await appel('PUT', '/presences/lot', { cookie, corps: { date, presences: [{ eleve_id: la, statut: 'present' }] } })
    // Inscrits avant la séance (un élève inscrit après n'est pas noté absent).
    await db.prepare("UPDATE eleves SET cree_le = '2026-09-01T00:00:00Z'").run()
    let attente: Promise<unknown> = Promise.resolve()
    await worker.scheduled!({} as ScheduledController, env, { ...ctx, waitUntil: (p: Promise<unknown>) => { attente = p } } as ExecutionContext)
    await attente
    const statut = (id: string) => db.prepare('SELECT statut FROM presences WHERE eleve_id = ? AND date = ?').bind(id, date).first('statut')
    expect(await statut(pasLa)).toBe('absent')
    expect(await statut(autre)).toBeNull()
  })
})

describe('quiz en direct (TAL-01, TAL-04)', () => {
  async function partie() {
    const cookie = await connexion(), id = await eleve(cookie)
    for (let i = 0; i < 3; i++) {
      await db.prepare(`INSERT INTO quiz_questions (id, classe, matiere, enonce, choix, bonne, cree_le) VALUES (?, '5e', 'maths', ?, '["a","b"]', 0, '2026-01-01')`).bind(`q${i}`, `Question ${i}`).run()
    }
    const p = (await appel('POST', '/quiz/sessions', { cookie, corps: { nombre: 15 } })).json as { id: string; code: string }
    expect(p.code).toMatch(/^[A-Z0-9]{6}$/)
    expect((await appel('POST', `/jeu/${p.code}/rejoindre`, { corps: { eleve_id: id } })).status).toBe(200)
    return { cookie, id, ...p }
  }
  const etat = (id: string) => db.prepare('SELECT statut, rang FROM quiz_sessions WHERE id = ?').bind(id).first<{ statut: string; rang: number }>()

  it('deux « Suivant » vus depuis le même état n’avancent qu’une fois', async () => {
    const p = await partie()
    await Promise.all([1, 2].map(() => appel('POST', `/quiz/sessions/${p.id}/suivant`, { cookie: p.cookie, corps: { statut: 'attente', rang: -1 } })))
    expect(await etat(p.id)).toEqual({ statut: 'question', rang: 0 })
    await Promise.all([1, 2].map(() => appel('POST', `/quiz/sessions/${p.id}/suivant`, { cookie: p.cookie, corps: { statut: 'question', rang: 0 } })))
    expect(await etat(p.id)).toEqual({ statut: 'correction', rang: 0 })
  })
  it('après le début : plus de prénoms ni d’inscription', async () => {
    const p = await partie()
    const autre = await eleve(p.cookie, 'Ilyes')
    expect((await appel('GET', `/jeu/${p.code}`)).json.eleves?.length).toBeGreaterThan(0)
    await appel('POST', `/quiz/sessions/${p.id}/suivant`, { cookie: p.cookie, corps: { statut: 'attente', rang: -1 } })
    expect((await appel('GET', `/jeu/${p.code}`)).json.eleves ?? []).toHaveLength(0)
    expect((await appel('POST', `/jeu/${p.code}/rejoindre`, { corps: { eleve_id: autre } })).status).toBe(409)
  })
  it('les codes faux en série sont freinés', async () => {
    for (let i = 0; i < 20; i++) expect((await appel('GET', '/jeu/ZZZZZZ')).status).toBe(404)
    expect((await appel('GET', '/jeu/ZZZZZZ')).status).toBe(429)
  })
})

describe('questions des bénévoles et remarques', () => {
  async function form(cookie: string, champs: Record<string, string | Blob>) {
    const fd = new FormData()
    for (const [k, v] of Object.entries(champs)) fd.set(k, v)
    const r = await worker.fetch(new Request('https://taleem.test/api/quiz/questions', { method: 'POST', headers: { cookie, 'cf-connecting-ip': '10.0.0.1' }, body: fd }), env, ctx)
    return { status: r.status, json: await r.json() as any }
  }
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

  it('un bénévole ajoute une question avec photo ; son prénom reste dans la banque, pas dans le jeu', async () => {
    const cookie = await connexion('Amina')
    const r = await form(cookie, { enonce: 'Capitale du Maroc ?', choix0: 'Rabat', choix1: 'Fès', bonne: '0', label: 'culture', classe: '5e', photo: new File([PNG], 'p.png', { type: 'image/png' }) })
    expect(r.status).toBe(201)
    const q = (await appel('GET', '/quiz/questions', { cookie })).json.find((x: any) => x.id === r.json.id)
    expect(q).toMatchObject({ par: 'Amina', theme: 'culture', matiere: 'plusieurs', bonne: 0 })
    const photo = await worker.fetch(new Request(`https://taleem.test${q.image_url}`), env, ctx)
    expect(photo.status).toBe(200)
    expect(photo.headers.get('content-type')).toBe('image/png')
    // La question supprimée emporte sa photo, et seulement la sienne (audit N-02).
    const autre = await form(cookie, { enonce: 'Capitale du Sénégal ?', choix0: 'Dakar', choix1: 'Thiès', bonne: '0', label: 'culture', classe: '5e', photo: new File([PNG], 'p.png', { type: 'image/png' }) })
    const q2 = (await appel('GET', '/quiz/questions', { cookie })).json.find((x: any) => x.id === autre.json.id)
    expect((await appel('DELETE', `/quiz/questions/${r.json.id}`, { cookie })).status).toBe(200)
    const statut = async (url: string) => (await worker.fetch(new Request(`https://taleem.test${url}`), env, ctx)).status
    expect(await statut(q.image_url)).toBe(404)
    expect(await statut(q2.image_url)).toBe(200)
  })
  it('refuse une question incomplète ou une fausse photo', async () => {
    const cookie = await connexion()
    expect((await form(cookie, { enonce: 'Q ?', choix0: 'A', bonne: '0', label: 'maths', classe: '5e' })).status).toBe(400)
    expect((await form(cookie, { enonce: 'Q ?', choix0: 'A', choix1: 'a', bonne: '0', label: 'maths', classe: '5e' })).status).toBe(400)
    expect((await form(cookie, { enonce: 'Q ?', choix0: 'A', choix1: 'B', bonne: '0', label: 'maths', classe: '5e', photo: new File(['<html>'], 'p.png', { type: 'image/png' }) })).status).toBe(400)
  })
  it('remarque : Claude répond, seul Faiz décide', async () => {
    const amina = await connexion('Amina'), faiz = await connexion('Faiz')
    const { json: { id } } = await appel('POST', '/remarques', { cookie: amina, corps: { genre: 'bug', texte: 'Le chrono bloque parfois.', page: 'Jeux' } })
    expect((await appel('GET', '/agent/travail?reserve=0', { jeton: 'jeton-mac' })).json.remarques[0].id).toBe(id)
    expect((await appel('POST', `/agent/remarques/${id}/reponse`, { jeton: 'jeton-mac', corps: { reponse: 'Merci Amina…', pertinence: 'pertinent' } })).status).toBe(200)
    expect((await appel('POST', `/remarques/${id}/decision`, { cookie: amina, corps: { decision: 'a_faire' } })).status).toBe(403)
    expect((await appel('POST', `/remarques/${id}/decision`, { cookie: faiz, corps: { decision: 'a_faire' } })).status).toBe(200)
    const l = (await appel('GET', '/remarques', { cookie: faiz })).json
    expect(l.decideur).toBe(true)
    expect(l.remarques[0]).toMatchObject({ par: 'Amina', pertinence: 'pertinent', decision: 'a_faire' })
  })
})

describe('notes de comportement confinées', () => {
  it('la séance ne donne la note qu’à l’onglet Comportement (?notes=1)', async () => {
    const cookie = await connexion(), id = await eleve(cookie), date = aujourdhui()
    await appel('PUT', '/comportements', { cookie, corps: { eleve_id: id, date, couleur: 'orange', note: 'Note sensible' } })
    const sans = (await appel('GET', `/seance?date=${date}`, { cookie })).json[0]
    expect(sans.note).toBeNull()
    expect(JSON.stringify(sans)).not.toContain('Note sensible')
    expect((await appel('GET', `/seance?date=${date}&notes=1`, { cookie })).json[0].note).toBe('Note sensible')
  })
})

describe('question ajoutée à une partie précise', () => {
  it('elle entre dans la partie en attente, à la place d’une question du même groupe', async () => {
    const cookie = await connexion('Amina')
    await eleve(cookie)
    for (let i = 0; i < 20; i++) await db.prepare(`INSERT INTO quiz_questions (id, classe, matiere, theme, enonce, choix, bonne, cree_le) VALUES (?, '5e', 'plusieurs', 'culture', ?, '["a","b"]', 0, '2026-01-01')`).bind(`c${i}`, `Q${i}`).run()
    const p = (await appel('POST', '/quiz/sessions', { cookie, corps: { nombre: 15 } })).json
    await appel('POST', `/quiz/sessions/${p.id}/tirer`, { cookie })
    const avant = JSON.parse((await db.prepare('SELECT questions FROM quiz_sessions WHERE id = ?').bind(p.id).first('questions')) as string)
    const fd = new FormData()
    for (const [k, v] of Object.entries({ enonce: 'Ma question ?', choix0: 'Oui', choix1: 'Non', bonne: '0', label: 'culture', classe: '5e', partie: p.id })) fd.set(k, v)
    const r = await worker.fetch(new Request('https://taleem.test/api/quiz/questions', { method: 'POST', headers: { cookie }, body: fd }), env, ctx)
    const { id, dans_la_partie } = await r.json() as { id: string; dans_la_partie: boolean }
    expect(dans_la_partie).toBe(true)
    const apres = JSON.parse((await db.prepare('SELECT questions FROM quiz_sessions WHERE id = ?').bind(p.id).first('questions')) as string)
    expect(apres).toContain(id)
    expect(apres.length).toBe(Math.min(15, avant.length + 1)) // ajoutée s’il reste de la place, sinon à la place d’une autre
  })
})

describe('bac blanc', () => {
  it('seulement en 3e, 1re ou terminale', async () => {
    const cookie = await connexion()
    const cinquieme = await eleve(cookie)
    const tle = (await appel('POST', '/eleves', { cookie, corps: { prenom: 'Maya', initiale: 'T', classe: 'Tle' } })).json.id
    expect((await appel('POST', '/demandes', { cookie, corps: { eleve_id: cinquieme, type: 'bac_blanc', matiere: 'maths', notion: 'suites' } })).status).toBe(400)
    expect((await appel('POST', '/demandes', { cookie, corps: { eleve_id: tle, type: 'bac_blanc', matiere: 'physique', notion: 'ondes' } })).status).toBe(201)
    expect((await appel('POST', '/demandes', { cookie, corps: { eleve_id: tle, type: 'bac_blanc', matiere: 'maths', notion: 'suites' } })).status).toBe(201)
  })
})

describe('fiche Découverte', () => {
  it('part d’un lien YouTube, que la fiche garde ; les ressources gardent leur identifiant', async () => {
    const cookie = await connexion(), id = await eleve(cookie)
    const demander = (corps: object) => appel('POST', '/demandes', { cookie, corps: { eleve_id: id, type: 'decouverte', matiere: 'plusieurs', ...corps } })
    expect((await demander({})).status).toBe(400)
    expect((await demander({ video_url: 'https://vimeo.com/123' })).status).toBe(400)
    const d = await demander({ video_url: 'https://youtu.be/eMn43As24Bo?si=suivi' })
    expect(d.status).toBe(201)
    const lien = 'https://www.youtube.com/watch?v=eMn43As24Bo'
    expect((await appel('GET', '/agent/travail?reserve=0', { jeton: 'jeton-mac' })).json.demandes[0].video_url).toBe(lien)
    const fd = new FormData()
    for (const [k, v] of Object.entries({ eleve_id: id, type: 'decouverte', matiere: 'maths', titre: 'Le Jeu de la vie', demande_id: d.json.id, sources: JSON.stringify([{ id: 'video', titre: 'Vidéo', url: lien, pages: '0:00 à 5:00' }]) })) fd.set(k, v)
    fd.set('enonce', new File(['%PDF'], 'e.pdf', { type: 'application/pdf' }))
    expect((await worker.fetch(new Request('https://taleem.test/api/agent/fiches', { method: 'POST', headers: { authorization: 'Bearer jeton-mac' }, body: fd }), env, ctx)).status).toBe(201)
    const f = (await appel('GET', '/fiches', { cookie })).json[0]
    expect(f.video_url).toBe(lien)
    expect(JSON.parse(f.sources)[0].id).toBe('video')
  })
  it('un épisode de la bibliothèque suit la demande puis la fiche ; confirmé d’avance si trop difficile', async () => {
    const cookie = await connexion(), id = await eleve(cookie), jeton = 'jeton-mac'
    const demander = async (corps: object) => (await appel('POST', '/demandes', { cookie, corps: { eleve_id: id, type: 'decouverte', matiere: 'plusieurs', video_url: 'https://youtu.be/eMn43As24Bo', ...corps } })).json.id
    const lire = async (d: string) => (await appel('GET', '/demandes', { cookie })).json.find((x: any) => x.id === d)
    const d = await demander({ episode: 'eMn43As24Bo:2' })
    expect(await lire(d)).toMatchObject({ episode: 'eMn43As24Bo:2', avis: null, confirme: 0 })
    expect(await lire(await demander({ episode: 'autreVideo1:2' }))).toMatchObject({ episode: null })
    expect(await lire(await demander({ episode: 'eMn43As24Bo:6', avis: 'Plutôt dès la 2de.', confirme: true }))).toMatchObject({ avis: 'Plutôt dès la 2de.', confirme: 1 })
    const fd = new FormData()
    for (const [k, v] of Object.entries({ eleve_id: id, type: 'decouverte', matiere: 'maths', titre: 'Le blinker', demande_id: d })) fd.set(k, v)
    fd.set('enonce', new File(['%PDF'], 'e.pdf', { type: 'application/pdf' }))
    await worker.fetch(new Request('https://taleem.test/api/agent/fiches', { method: 'POST', headers: { authorization: `Bearer ${jeton}` }, body: fd }), env, ctx)
    expect((await appel('GET', `/fiches?eleve=${id}`, { cookie })).json[0].episode).toBe('eMn43As24Bo:2')
  })
  it('vidéo trop difficile : le bénévole doit confirmer, une seule fois', async () => {
    const cookie = await connexion(), id = await eleve(cookie), jeton = 'jeton-mac'
    const d = (await appel('POST', '/demandes', { cookie, corps: { eleve_id: id, type: 'decouverte', matiere: 'plusieurs', video_url: 'https://youtu.be/eMn43As24Bo' } })).json.id
    const avis = () => appel('POST', `/agent/demandes/${d}/avis`, { jeton, corps: { avis: 'Trop de maths pour un 5e.' } })
    const demande = async () => (await appel('GET', '/demandes', { cookie })).json[0]
    expect((await avis()).status).toBe(409) // pas encore prise
    await appel('POST', `/agent/demandes/${d}/prendre`, { jeton })
    expect((await avis()).status).toBe(200)
    expect(await demande()).toMatchObject({ statut: 'erreur', erreur: null, avis: 'Trop de maths pour un 5e.', confirme: 0 })
    await appel('POST', `/demandes/${d}/relancer`, { cookie })
    expect(await demande()).toMatchObject({ statut: 'en_attente', confirme: 1 })
    await appel('POST', `/agent/demandes/${d}/prendre`, { jeton })
    expect((await avis()).status).toBe(409)
    expect((await demande()).statut).toBe('en_cours')
  })
})

describe('la bibliothèque de vidéos', () => {
  const ep = (plus = {}) => ({ titre: 'Un trou noir', question: 'Où va la lumière ?', idee: 'Elle ne ressort pas.', voir: 'La gravité courbe sa route.', domaine: 'Physique : astrophysique', matiere: 'physique', de: 10, a: 200, classe: '3e', attention: '', ...plus })
  const video = (id: string, plus = {}) => ({ id, titre: 'L’espace étrange', chaine: 'EGO', duree_s: 600, sujet: 'Les trous noirs.', publiee_le: '2025-01-02', episodes: [ep()], ...plus })
  const deposer = (v: object) => appel('PUT', '/agent/videos', { jeton: 'jeton-mac', corps: v })

  it('se cherche par mot sans accent, chaîne, matière et niveau', async () => {
    const cookie = await connexion()
    expect((await deposer(video('aaaaaaaaaa1'))).status).toBe(200)
    expect((await deposer(video('aaaaaaaaaa2', { titre: 'Les fourmis', chaine: 'Fouloscopie', sujet: 'Marcher en file.', episodes: [ep({ classe: '6e', matiere: 'svt', titre: 'File', question: 'Qui guide ?' })] }))).status).toBe(200)
    expect((await deposer(video('aaaaaaaaaa3', { titre: 'Bande-annonce', episodes: [] }))).status).toBe(200) // écartée
    const chercher = async (q: string) => (await appel('GET', `/videos?${q}`, { cookie })).json
    const ids = async (q: string) => (await chercher(q)).videos.map((v: any) => v.id).sort()
    expect(await ids('')).toEqual(['aaaaaaaaaa1', 'aaaaaaaaaa2'])
    expect((await chercher('')).chaines).toEqual([{ chaine: 'EGO', n: 1 }, { chaine: 'Fouloscopie', n: 1 }])
    expect(await ids('q=ESPACE%20etrange')).toEqual(['aaaaaaaaaa1'])
    expect(await ids('q=%25')).toEqual([])
    expect(await ids('chaine=Fouloscopie')).toEqual(['aaaaaaaaaa2'])
    expect(await ids('matiere=physique')).toEqual(['aaaaaaaaaa1'])
    expect(await ids('rang=5')).toEqual(['aaaaaaaaaa2']) // une 6e
    expect(await ids('ids=aaaaaaaaaa1,aaaaaaaaaa3')).toEqual(['aaaaaaaaaa1'])
    expect((await appel('GET', '/videos/aaaaaaaaaa1', { cookie })).json.episodes[0]).toMatchObject({ n: 1, de: 10, classe: '3e' })
    expect((await appel('GET', '/videos/aaaaaaaaaa3', { cookie })).status).toBe(404)
    expect((await appel('GET', '/agent/videos', { jeton: 'jeton-mac' })).json).toHaveLength(3)
  })
  it('refuse un épisode impossible, et un envoi qui ne vient pas du Mac', async () => {
    expect((await deposer(video('aaaaaaaaaa1', { episodes: [ep({ a: 5 })] }))).status).toBe(400)
    expect((await deposer(video('aaaaaaaaaa1', { episodes: [ep({ classe: 'sixième' })] }))).status).toBe(400)
    expect((await deposer(video('court'))).status).toBe(400)
    expect((await appel('PUT', '/agent/videos', { cookie: await connexion(), corps: video('aaaaaaaaaa1') })).status).toBe(403)
    expect((await appel('GET', '/videos')).status).toBe(401)
  })
})

describe('le bon sens', () => {
  it('planche à son niveau, la même toute la journée', async () => {
    const cookie = await connexion(), id = await eleve(cookie)
    const mots = Array.from({ length: 12 }, (_, i) => ({ mot: `word${i}`, matiere: 'anglais', classe: '5e', bonne: `vrai ${i}`, fausse1: `faux A ${i}`, fausse2: `faux B ${i}` }))
    mots.push({ mot: 'trop dur', matiere: 'anglais', classe: 'Tle', bonne: 'v', fausse1: 'a', fausse2: 'b' })
    expect((await appel('POST', '/agent/bon-sens/mots', { jeton: 'jeton-mac', corps: { mots } })).json.ajoutes).toBe(13)
    const a = (await appel('POST', '/bon-sens/planche', { cookie, corps: { eleve_ids: [id], n: 8 } })).json
    expect(a.paquets[0].cartes).toHaveLength(8)
    expect(a.paquets[0].cartes.some((k: any) => k.mot === 'trop dur')).toBe(false)
    const b = (await appel('POST', '/bon-sens/planche', { cookie, corps: { eleve_ids: [id], n: 8 } })).json
    expect(b.paquets[0].cartes.map((k: any) => k.id)).toEqual(a.paquets[0].cartes.map((k: any) => k.id))
  })
  it('une langue choisie passe avant celles du dossier', async () => {
    const cookie = await connexion(), id = await eleve(cookie)
    const mots = ['anglais', 'espagnol'].flatMap(matiere => Array.from({ length: 10 }, (_, i) => ({ mot: `${matiere} ${i}`, matiere, classe: '5e', bonne: `v ${i}`, fausse1: `a ${i}`, fausse2: `b ${i}` })))
    await appel('POST', '/agent/bon-sens/mots', { jeton: 'jeton-mac', corps: { mots } })
    const r = (await appel('POST', '/bon-sens/planche', { cookie, corps: { eleve_ids: [id], n: 8, langue: 'espagnol' } })).json
    expect(r.paquets[0].cartes.map((k: any) => k.matiere)).toEqual(Array(8).fill('espagnol'))
    expect((await appel('POST', '/bon-sens/planche', { cookie, corps: { eleve_ids: [id], n: 8, langue: 'latin' } })).status).toBe(400)
  })
  it('ses notions d’anglais font monter ou descendre les mots', async () => {
    const cookie = await connexion(), id = await eleve(cookie)
    const mots = ['CM2', '6e', '5e', '4e'].flatMap(classe => Array.from({ length: 10 }, (_, i) => ({ mot: `${classe} ${i}`, matiere: 'anglais', classe, bonne: `v ${i}`, fausse1: `a ${i}`, fausse2: `b ${i}` })))
    await appel('POST', '/agent/bon-sens/mots', { jeton: 'jeton-mac', corps: { mots } })
    const classes = async () => [...new Set((await appel('POST', '/bon-sens/planche', { cookie, corps: { eleve_ids: [id], n: 16 } })).json.paquets[0].cartes.map((k: any) => k.classe))].sort()
    const noter = async (etat: string) => expect((await appel('PUT', '/agent/notions', { jeton: 'jeton-mac', corps: { eleve_id: id, notions: ['prétérit', 'vocabulaire'].map(notion => ({ matiere: 'anglais', notion, etat })) } })).status).toBe(200)
    expect(await classes()).toEqual(['5e', '6e'])
    await noter('difficile'); expect(await classes()).toEqual(['6e', 'CM2'])
    await noter('acquis'); expect(await classes()).toEqual(['4e', '5e'])
  })
})

describe('dimanche sans soutien', () => {
  const lundi = async () => {
    const attentes: Promise<unknown>[] = []
    await worker.scheduled({} as ScheduledController, env, { ...ctx, waitUntil: (p: Promise<unknown>) => { attentes.push(p) } } as ExecutionContext)
    await Promise.all(attentes)
  }
  it('se note, se relit et s’annule', async () => {
    const cookie = await connexion()
    const date = prochaineSeance()
    expect((await appel('PUT', '/sans-seance', { cookie, corps: { date, sans: true } })).status).toBe(200)
    expect((await appel('GET', '/sans-seance', { cookie })).json).toEqual([date])
    expect((await appel('PUT', '/sans-seance', { cookie, corps: { date, sans: false } })).status).toBe(200)
    expect((await appel('GET', '/sans-seance', { cookie })).json).toEqual([])
  })
  it('refuse un autre jour, et un dimanche où l’appel a commencé', async () => {
    const cookie = await connexion(), id = await eleve(cookie), date = derniereSeance()
    expect((await appel('PUT', '/sans-seance', { cookie, corps: { date: '2026-12-26', sans: true } })).status).toBe(400)
    await appel('PUT', '/presences', { cookie, corps: { eleve_id: id, date, statut: 'present' } })
    expect((await appel('PUT', '/sans-seance', { cookie, corps: { date, sans: true } })).status).toBe(409)
  })
  it('personne n’est noté absent le lendemain, même si un téléphone a pointé', async () => {
    const cookie = await connexion(), date = derniereSeance()
    const a = await eleve(cookie, 'Yanis'), b = await eleve(cookie, 'Lina')
    db.prepare('UPDATE eleves SET cree_le = ?').bind('2020-01-01T00:00:00Z').run()
    await appel('PUT', '/sans-seance', { cookie, corps: { date, sans: true } })
    await appel('PUT', '/presences', { cookie, corps: { eleve_id: a, date, statut: 'present' } })
    const lignes = async () => (await appel('GET', `/presences?debut=${date}&fin=${date}`, { cookie })).json
    await lundi()
    expect(await lignes()).toHaveLength(1)
    // Le soutien remis, la règle habituelle reprend.
    await appel('PUT', '/sans-seance', { cookie, corps: { date, sans: false } })
    await lundi()
    expect(await lignes()).toContainEqual(expect.objectContaining({ eleve_id: b, statut: 'absent' }))
  })
  it('les séances voisines sautent ce dimanche', () => {
    const sans = ['2026-12-27']
    expect(prochaineSeance('2026-12-22', sans)).toBe('2027-01-03')
    expect(derniereSeance('2026-12-28', sans)).toBe('2026-12-20')
    expect(seanceVoisine('2026-12-20', 1, sans)).toBe('2027-01-03')
    expect(seanceVoisine('2027-01-03', -1, sans)).toBe('2026-12-20')
  })
})
