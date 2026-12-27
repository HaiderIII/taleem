#!/usr/bin/env node
/**
 * taleem : l'outil de Claude pour parler au site (API /api/agent).
 * Configuration : .env.agent à la racine du dépôt (TALEEM_URL, TALEEM_AGENT_TOKEN).
 *
 *   node outils/taleem.mjs travail                         ce qui attend (demandes, copies, réserve)
 *   node outils/taleem.mjs contexte <eleve>                tout le dossier d'un élève (JSON)
 *   node outils/taleem.mjs copies <eleve> <dossier> [--toutes]
 *                                                          télécharge ses copies pas encore lues (ou toutes)
 *                                                          et l'énoncé des travaux auxquels elles se rattachent
 *   node outils/taleem.mjs lecon <lecon> <dossier>         télécharge une leçon : ses photos, les contrôles
 *                                                          déjà faits (LaTeX) et les réponses de l'élève
 *   node outils/taleem.mjs prendre <demande>               marque la demande « en cours »
 *   node outils/taleem.mjs echec <demande> "<raison>"      marque la demande en échec
 *   node outils/taleem.mjs avis <demande> "<pourquoi>"     Découverte : vidéo trop difficile, le bénévole doit confirmer
 *   node outils/taleem.mjs publier --eleve <id> --type exercices|jeu|quiz|evaluation|bac_blanc|melange|decouverte|cours|controle|memo --matiere <m>
 *        --titre "<titre>" [--notion "<n>"] [--resume "<r>"] --enonce <pdf> [--corrige <pdf>]
 *        [--tex <fichier.tex>] [--demande <id>] [--sources <sources.json>] [--duree <minutes>]
 *                                                          dépose la fiche sur le site ; sources.json :
 *                                                          [{ "id": "<id bibliothèque>", "pages": "12-13", "exercices": "ex. 4 et 7" }]
 *                                                          (id « programme-langues » : exercices de langue écrits par Claude)
 *                                                          (id « video » : la vidéo de la fiche, video.json à côté ; pages = le passage)
 *   node outils/taleem.mjs corrige <fiche> <corrige.pdf>   ajoute le corrigé à une fiche déjà publiée
 *   node outils/taleem.mjs demander --eleve <id> --type cours --matiere <m> --notion "<chapitre>" [--consignes "<c>"]
 *                                                          met une demande dans la file (une seule par chapitre)
 *   node outils/taleem.mjs tex <fiche> <fichier.tex>       télécharge le LaTeX d'une fiche (reprendre un cours)
 *   node outils/taleem.mjs deja-fait <eleve>              ses fiches récentes : exercices pris, formats, contextes
 *   node outils/taleem.mjs profil <eleve> <fichier.md>     remplace le « point de Claude »
 *   node outils/taleem.mjs notions <eleve> <fichier.json>  met à jour la carte des notions
 *   node outils/taleem.mjs analyse <copie> <fichier.txt> [--fiche <id>] [--qualite <qualite.json>]
 *                                                          qualite.json (points de récompense, pour son niveau) :
 *                                                          { "complet": true, "soigne": true, "reussite": "bien|en_progres|difficile",
 *                                                            "corrige": false, "note10": 7 }
 *                                                          enregistre ce que Claude a lu sur une copie
 *   node outils/taleem.mjs fiche-statut <fiche> faite|archivee
 *   node outils/taleem.mjs image <recherche> [--n 8]      photos libres (Wikimedia Commons) pour le quiz
 *   node outils/taleem.mjs remarques                       les remarques des bénévoles sans réponse
 *   node outils/taleem.mjs remarque <id> <reponse.md> --pertinence pertinent|a_preciser|deja_possible|non_retenu
 *   node outils/taleem.mjs quiz <questions.json> [--creneau g1|g2|g3|tous]
 *                                                          dépose des questions du quiz en direct (skill taleem-quiz)
 *   node outils/taleem.mjs pouls ["ce que fait le Mac"]
 *   node outils/taleem.mjs stats [--jours 7|30|90|0] [--json]
 *                                                          combien de fiches, en combien de temps, ce que
 *                                                          Claude a consommé (0 : depuis le début)
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, openAsBlob } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lireCatalogue } from './ressources.mjs'
import { TYPES_A_CODE, marquerPdf, nouveauCode } from './codefiche.mjs'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')

function config() {
  const env = { ...process.env }
  const f = join(racine, '.env.agent')
  if (existsSync(f)) {
    for (const ligne of readFileSync(f, 'utf8').split('\n')) {
      const m = ligne.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
  if (!env.TALEEM_URL || !env.TALEEM_AGENT_TOKEN) {
    console.error('Il manque TALEEM_URL et TALEEM_AGENT_TOKEN (fichier .env.agent à la racine du dépôt).')
    process.exit(2)
  }
  return { url: env.TALEEM_URL.replace(/\/$/, ''), jeton: env.TALEEM_AGENT_TOKEN }
}

export async function appel(chemin, init = {}) {
  const { url, jeton } = config()
  const res = await fetch(`${url}/api${chemin}`, {
    ...init,
    headers: { authorization: `Bearer ${jeton}`, ...(init.headers ?? {}) },
  })
  const type = res.headers.get('content-type') ?? ''
  const corps = type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer())
  if (!res.ok) throw new Error(`${res.status} ${chemin} : ${corps?.error ?? ''}`)
  return corps
}

const json = (method, corps) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) })

function options(args) {
  const o = { _: [] }
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2)
      const v = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true
      o[k] = v
    } else o._.push(args[i])
  }
  return o
}

const afficher = v => console.log(JSON.stringify(v, null, 2))
const lire = f => readFileSync(f, 'utf8')

/**
 * Ce que l'élève a déjà eu, pour ne pas lui resservir les mêmes exercices ni le même
 * enchaînement de questions : pages déjà prises, formats et contextes des fiches récentes.
 */
export function dejaFait(contexte, n = 10) {
  const fiches = (contexte.fiches ?? []).slice(0, n)
  if (!fiches.length) return 'Aucune fiche encore : rien à éviter.'
  const lignes = ['Ses fiches récentes (la plus récente d’abord) :']
  const pages = new Set()
  for (const f of fiches) {
    let sources = []
    try { sources = JSON.parse(f.sources ?? '[]') } catch {}
    const formats = sources.map(s => s.format).filter(Boolean)
    const contextes = sources.map(s => s.contexte).filter(Boolean)
    lignes.push(`- ${String(f.cree_le).slice(0, 10)} · ${f.type} · ${f.matiere} · « ${f.titre} »` +
      (formats.length ? ` · formats : ${formats.join(', ')}` : '') + (contextes.length ? ` · contextes : ${contextes.join(', ')}` : ''))
    for (const s of sources) if (s.id && s.id !== 'video' && s.id !== PROGRAMME_LANGUES.id) pages.add(`${s.id} p. ${s.pages}${s.exercices ? ` (${s.exercices})` : ''}`)
  }
  if (pages.size) lignes.push('', 'Exercices déjà pris (ne pas reprendre) :', ...[...pages].map(p => `- ${p}`))
  // Son classeur de cours : les chapitres qui ont déjà leur fiche (rouge : par cœur, vert : méthodes).
  const cours = (contexte.fiches ?? []).filter(f => f.type === 'cours' && f.statut !== 'archivee')
  if (cours.length) lignes.push('', 'Ses fiches de cours (chapitres déjà faits, la plus récente d’abord) :',
    ...cours.map(f => `- ${String(f.cree_le).slice(0, 10)} · ${f.matiere} · ${f.notion || f.titre} (fiche ${f.id})`))
  return lignes.join('\n')
}

/** Le 1er septembre de l'année scolaire en cours (en août, celle qui arrive). */
export function rentree(d = new Date()) {
  return `${d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1}-09-01`
}

/** En dessous, l'année ne suffit pas à remplir un mini-jeu : on complète avec le programme. */
export const CHAPITRES_POUR_REVISER = 4
/** Le mini-jeu de fin de séance mélange toujours au moins autant de matières. */
export const MATIERES_POUR_REVISER = 3

const ORIGINES_TRAVAIL = { cours: 'en classe', devoirs: 'devoirs', controle: 'contrôle', fiche: 'fiche', autre: 'travail' }
const ETATS = { acquis: 'acquis', en_cours: 'en cours', difficile: 'difficile', non_vu: 'pas encore vu' }
const cle = t => String(t ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Ce que l'élève a fait depuis la rentrée, matière par matière et chapitre par chapitre :
 * ses travaux, ses leçons, ses fiches faites et sa carte des notions. Sert au mini-jeu de
 * fin de séance, qui révise l'année (et pioche dans le programme quand elle est trop courte).
 */
export function faitCetteAnnee(contexte, maintenant = new Date()) {
  const depuis = rentree(maintenant)
  const matieres = new Map()
  const ajouter = (matiere, nom, date, quoi, etat) => {
    if (!matiere || matiere === 'plusieurs' || !String(nom ?? '').trim()) return
    if (date && String(date).slice(0, 10) < depuis) return
    if (!matieres.has(matiere)) matieres.set(matiere, new Map())
    const chapitres = matieres.get(matiere)
    const k = cle(nom)
    if (!chapitres.has(k)) chapitres.set(k, { nom: String(nom).trim(), vus: [], etat: null })
    const c = chapitres.get(k)
    if (quoi) c.vus.push(`${quoi} ${String(date).slice(0, 10)}`)
    if (etat) c.etat = etat
  }
  for (const t of contexte.travaux ?? []) ajouter(t.matiere, t.titre, t.date, ORIGINES_TRAVAIL[t.origine] ?? 'travail')
  for (const l of contexte.lecons ?? []) ajouter(l.matiere, l.titre, l.date, 'leçon')
  // Seulement les fiches qu'il a eues entre les mains (pas la réserve) ; le mélange n'a pas de chapitre.
  for (const f of contexte.fiches ?? []) {
    if (f.type === 'melange' || !['imprimee', 'faite'].includes(f.statut)) continue
    ajouter(f.matiere, f.notion || f.titre, f.cree_le, `fiche ${f.type}`)
  }
  for (const n of contexte.notions ?? []) {
    if (n.etat !== 'non_vu') ajouter(n.matiere, n.notion, n.maj_le, null, ETATS[n.etat])
  }

  const total = [...matieres.values()].reduce((s, c) => s + c.size, 0)
  const lignes = [`Ce qu’il a fait depuis la rentrée (${depuis}), d’après ses travaux, ses leçons, ses fiches et sa carte des notions :`]
  if (!total) lignes.push('', 'Rien encore.')
  for (const [matiere, chapitres] of matieres) {
    lignes.push('', matiere)
    for (const c of chapitres.values()) {
      lignes.push(`- ${c.nom}${c.vus.length ? ` : ${c.vus.join(', ')}` : ''}${c.etat ? ` · ${c.etat}` : ''}`)
    }
  }
  // Le mini-jeu mélange au moins MATIERES_POUR_REVISER matières : dire celles qui manquent.
  const vues = [...matieres.keys()]
  const leSiennes = (contexte.eleve?.matieres ?? []).filter(m => m !== 'plusieurs' && m !== 'methode')
  const manquent = leSiennes.filter(m => !matieres.has(m))
  if (vues.length < MATIERES_POUR_REVISER) {
    lignes.push('', `Matières travaillées cette année : ${vues.length ? vues.join(', ') : 'aucune'}. Le mini-jeu en mélange au moins ` +
      `${MATIERES_POUR_REVISER} : prends les autres dans le programme de sa classe` +
      (manquent.length ? ` (ses matières : ${manquent.join(', ')})` : ' (maths, français, histoire-géo)') + '.')
  }
  lignes.push('', total >= CHAPITRES_POUR_REVISER
    ? `${total} chapitres : assez pour un mini-jeu qui révise son année (voir le skill, « Le mini-jeu de fin de séance »).`
    : `${total} chapitre${total > 1 ? 's' : ''} seulement : complète avec le programme de sa classe (voir le skill, « Le mini-jeu de fin de séance »).`)
  return lignes.join('\n')
}

/**
 * Les langues vivantes : Claude écrit les exercices (accord de Faiz, 2026-12-27 : la bibliothèque n'a
 * que des sujets de bac). Le site le dit au bénévole, avec le lien du programme officiel.
 */
export const PROGRAMME_LANGUES = { id: 'programme-langues', titre: 'Exercices écrits par Claude, d’après le programme officiel de langues vivantes',
  url: 'https://eduscol.education.gouv.fr/4494/langues-vivantes-etrangeres-et-regionales' }

/** Les ressources citées, avec le titre et l'adresse tirés du catalogue de la bibliothèque. */
export function sourcesDe(fichier) {
  const cat = lireCatalogue().ressources
  const liste = JSON.parse(lire(fichier))
  if (!Array.isArray(liste)) throw new Error('sources : une liste [{ id, pages, exercices }] attendue')
  const fVideo = join(dirname(fichier), 'video.json')
  const video = existsSync(fVideo) ? JSON.parse(lire(fVideo)) : null
  return liste.map(s => {
    const r = s.id === 'video' && video
      ? { id: 'video', titre: `Vidéo « ${video.titre} » (${video.chaine})`, url: video.url }
      : s.id === PROGRAMME_LANGUES.id ? PROGRAMME_LANGUES
      : cat.find(x => x.id === s.id)
    if (!r) throw new Error(`sources : « ${s.id} » n’est pas dans la bibliothèque (node outils/ressources.mjs liste)`)
    return { id: r.id, titre: r.titre, url: r.url, pages: r === PROGRAMME_LANGUES ? '' : String(s.pages ?? ''), exercices: String(s.exercices ?? ''),
      format: String(s.format ?? ''), contexte: String(s.contexte ?? '') }
  })
}

/** « 45 s », « 3 min 20 », « 2 h 05 » (comme dureeCourte dans shared/stats.ts). */
export function duree(s) {
  if (s == null) return 'pas mesuré'
  if (s < 60) return `${Math.round(s)} s`
  if (s < 3600) { const m = Math.floor(s / 60), r = Math.round(s % 60); return r ? `${m} min ${String(r).padStart(2, '0')}` : `${m} min` }
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60)
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

const GENRES = { demande: 'fiches demandées', reserve: 'réserve', reprise: 'cours repris sans Claude', copies: 'copies', index: 'bibliothèque', quiz: 'questions du quiz' }

/** Les statistiques du site (GET /stats), en texte lisible. */
export function statsEnTexte(st) {
  const periode = st.periode ? `les ${st.periode} derniers jours` : 'depuis le début'
  const f = st.fiches, t = st.temps, cl = st.claude
  const l = [
    `Taleem, ${periode}`,
    '',
    `Fiches : ${f.total} (${f.demandees} demandées, ${f.reserve} d’avance), ${f.imprimees} imprimées. ${f.depuis_toujours} depuis le début.`,
    `  par type : ${f.par_type.map(x => `${x.cle} ${x.n}`).join(', ') || 'aucune'}`,
    `  par matière : ${f.par_matiere.map(x => `${x.cle} ${x.n}`).join(', ') || 'aucune'}`,
    `Demandes : ${st.demandes.total} (${st.demandes.faites} prêtes, ${st.demandes.echecs} en échec, ${st.demandes.annulees} annulées, ${st.demandes.en_attente} en attente)`,
    '',
    'Temps (médianes) :',
    `  attente dans la file : ${duree(t.attente_s)}`,
    `  fabrication jusqu’à l’énoncé : ${duree(t.enonce_s)}`,
    `  jusqu’au corrigé : ${duree(t.corrige_s)}`,
    `  de la demande à l’énoncé : ${duree(t.total_s)}`,
  ]
  if (t.par_type.length) l.push('  par type (énoncé / passage complet) :', ...t.par_type.map(x => `    ${x.cle} (${x.n}) : ${duree(x.enonce_s)} / ${duree(x.duree_s)}`))
  if (t.etapes.length) l.push('  étapes (début, depuis le lancement) : ' + t.etapes.map(x => `${x.etape} ${duree(x.s)}`).join(', '))
  l.push('', `Claude : ${duree(cl.total_s)} de travail${cl.quota ? `, ${cl.quota} arrêt${cl.quota > 1 ? 's' : ''} par la limite` : ''}, ` +
    `équivalent API ${cl.cout_usd.toFixed(2)} $ (indicatif, l’abonnement est forfaitaire)`)
  for (const g of cl.par_genre) {
    l.push(`  ${GENRES[g.cle] ?? g.cle} : ${g.n} passage${g.n > 1 ? 's' : ''}${g.echecs ? ` dont ${g.echecs} raté${g.echecs > 1 ? 's' : ''}` : ''}, ` +
      `${duree(g.duree_s)} en médiane, ${g.tours ?? '?'} tours, ${Math.round(g.jetons_sortie / 1000)} k jetons écrits, ${g.cout_usd.toFixed(2)} $`)
  }
  if (cl.par_modele.length) l.push('  modèles : ' + cl.par_modele.map(m => `${m.cle} ${m.n} (${m.cout_usd.toFixed(2)} $)`).join(', '))
  if (!st.mesures_depuis) l.push('  (pas encore de mesure détaillée : le veilleur les note depuis cette version)')
  return l.join('\n')
}

const commandes = {
  async travail() { afficher(await appel('/agent/travail')) },

  async contexte(o) { afficher(await appel(`/agent/eleves/${o._[0]}/contexte`)) },

  async copies(o) {
    const [eleve, dossier] = o._
    if (!eleve || !dossier) throw new Error('usage : copies <eleve> <dossier> [--toutes]')
    const d = await appel(`/agent/eleves/${eleve}/contexte`)
    // Les feuilles d'une même fiche dans l'ordre (numéro lu dans leur QR code), puis par date.
    const liste = d.copies.filter(c => o.toutes || !c.analyse)
      .sort((a, b) => String(a.travail_id ?? a.id).localeCompare(String(b.travail_id ?? b.id)) || (a.page ?? 99) - (b.page ?? 99) || String(a.cree_le).localeCompare(String(b.cree_le)))
    mkdirSync(dossier, { recursive: true })
    const travaux = new Map(d.travaux.map(t => [t.id, t]))
    const enoncesFaits = new Map()
    const sortie = []
    for (const c of liste) {
      const fichier = join(dossier, `copie_${c.date}_${c.id.slice(0, 8)}${c.page ? `_feuille${c.page}` : ''}.jpg`)
      writeFileSync(fichier, await appel(`/copies/${c.id}/image`))
      let travail = null
      const t = c.travail_id && travaux.get(c.travail_id)
      if (t) {
        // L'énoncé du travail, téléchargé une fois même si plusieurs copies s'y rattachent.
        if (!enoncesFaits.has(t.id)) {
          const fichiers = []
          for (const [i, e] of t.enonces.entries()) {
            const f = join(dossier, `enonce_${t.id.slice(0, 8)}_${i + 1}.jpg`)
            writeFileSync(f, await appel(`/enonces/${e}/image`))
            fichiers.push(f)
          }
          enoncesFaits.set(t.id, fichiers)
        }
        travail = { id: t.id, origine: t.origine, titre: t.titre, date: t.date, matiere: t.matiere, fiche_id: t.fiche_id, enonces: enoncesFaits.get(t.id) }
      }
      sortie.push({ id: c.id, fichier, date: c.date, matiere: c.matiere, legende: c.legende, note_ecole: c.note_ecole,
        commentaire_benevole: c.commentaire, fiche_id: c.fiche_id, feuille: c.page ?? null, par: c.par, travail })
    }
    afficher(sortie)
  },

  async lecon(o) {
    const [id, dossier] = o._
    if (!id || !dossier) throw new Error('usage : lecon <lecon> <dossier>')
    const l = await appel(`/lecons/${id}`)
    mkdirSync(dossier, { recursive: true })
    const photos = []
    for (const [i, p] of l.photos.entries()) {
      const f = join(dossier, `lecon_${i + 1}.jpg`)
      writeFileSync(f, await appel(`/lecon-photos/${p}/image`))
      photos.push(f)
    }
    // Chaque fiche déjà faite sur cette leçon, avec son LaTeX et les réponses de l'élève.
    const fiches = []
    for (const f of l.fiches) {
      const tex = join(dossier, `fiche_${f.type}_${f.id.slice(0, 8)}.tex`)
      writeFileSync(tex, await appel(`/fiches/${f.id}/tex`).then(t => t.toString()).catch(() => ''))
      const reponses = []
      for (const c of l.copies.filter(c => c.fiche_id === f.id)) {
        const img = join(dossier, `reponses_${f.id.slice(0, 8)}_${c.id.slice(0, 8)}.jpg`)
        writeFileSync(img, await appel(`/copies/${c.id}/image`))
        reponses.push({ copie_id: c.id, fichier: img, deja_corrigee: !!c.analyse, analyse: c.analyse, remarque_benevole: c.commentaire })
      }
      fiches.push({ id: f.id, type: f.type, titre: f.titre, statut: f.statut, cree_le: f.cree_le, tex, reponses })
    }
    afficher({ id: l.id, eleve_id: l.eleve_id, prenom: l.prenom, classe: l.classe, matiere: l.matiere,
      titre: l.titre, date: l.date, photos, fiches })
  },

  // Le Mac demande lui-même une fiche (la fiche de cours d'un chapitre, après des exercices).
  async demander(o) {
    for (const k of ['eleve', 'type', 'matiere']) if (!o[k]) throw new Error(`--${k} manquant`)
    afficher(await appel('/demandes', json('POST', { eleve_id: o.eleve, type: o.type, matiere: o.matiere,
      notion: o.notion ?? '', consignes: o.consignes ?? '', urgent: false })))
  },

  async tex(o) {
    const [id, fichier] = o._
    if (!id || !fichier) throw new Error('usage : tex <fiche> <fichier.tex>')
    mkdirSync(dirname(fichier), { recursive: true })
    writeFileSync(fichier, (await appel(`/fiches/${id}/tex`)).toString())
    afficher({ fichier })
  },

  async prendre(o) { afficher(await appel(`/agent/demandes/${o._[0]}/prendre`, { method: 'POST' })) },

  async echec(o) { afficher(await appel(`/agent/demandes/${o._[0]}/echec`, json('POST', { erreur: o._.slice(1).join(' ') }))) },

  async avis(o) { afficher(await appel(`/agent/demandes/${o._[0]}/avis`, json('POST', { avis: o._.slice(1).join(' ') }))) },

  async publier(o) {
    for (const k of ['eleve', 'type', 'matiere', 'titre', 'enonce']) if (!o[k]) throw new Error(`--${k} manquant`)
    const fd = new FormData()
    fd.set('eleve_id', o.eleve); fd.set('type', o.type); fd.set('matiere', o.matiere); fd.set('titre', o.titre)
    if (o.notion) fd.set('notion', o.notion)
    if (o.resume) fd.set('resume', o.resume)
    if (o.duree) fd.set('duree_min', String(o.duree))
    if (o.demande) fd.set('demande_id', o.demande)
    if (o.corrige) fd.set('corrige', new File([await openAsBlob(o.corrige)], basename(o.corrige), { type: 'application/pdf' }))
    if (o.tex) fd.set('tex', lire(o.tex))
    if (o.sources) fd.set('sources', JSON.stringify(sourcesDe(o.sources)))
    // Une fiche à rapporter porte son code et son QR code (coin bas droit) : la photo de la
    // fiche faite retrouve l'élève. Un code déjà pris (très rare) : on en tire un autre.
    const brut = readFileSync(o.enonce)
    for (let essai = 0; ; essai++) {
      if (TYPES_A_CODE.includes(o.type)) {
        const code = nouveauCode()
        fd.set('code', code)
        fd.set('enonce', new File([await marquerPdf(brut, code, `${config().url}/f/${code}`)], basename(o.enonce), { type: 'application/pdf' }))
      } else fd.set('enonce', new File([brut], basename(o.enonce), { type: 'application/pdf' }))
      try { return afficher(await appel('/agent/fiches', { method: 'POST', body: fd })) }
      catch (e) { if (!String(e.message).startsWith('409') || essai >= 3) throw e }
    }
  },

  async corrige(o) {
    const [fiche, pdf] = o._
    if (!fiche || !pdf) throw new Error('usage : corrige <fiche> <corrige.pdf>')
    const fd = new FormData()
    fd.set('corrige', new File([await openAsBlob(pdf)], basename(pdf), { type: 'application/pdf' }))
    afficher(await appel(`/agent/fiches/${fiche}/corrige`, { method: 'POST', body: fd }))
  },

  async 'deja-fait'(o) {
    console.log(dejaFait(await appel(`/agent/eleves/${o._[0]}/contexte`)))
  },

  async profil(o) { afficher(await appel(`/agent/eleves/${o._[0]}/profil`, json('PUT', { profil: lire(o._[1]) }))) },

  async notions(o) {
    const notions = JSON.parse(lire(o._[1]))
    afficher(await appel('/agent/notions', json('PUT', { eleve_id: o._[0], notions })))
  },

  async analyse(o) {
    const [copie, fichier] = o._
    const qualite = o.qualite ? JSON.parse(lire(o.qualite)) : undefined
    afficher(await appel(`/agent/copies/${copie}/analyse`, json('PUT', { analyse: lire(fichier), fiche_id: o.fiche, qualite })))
  },

  /**
   * Des photos libres pour une question du quiz, cherchées sur Wikimedia Commons (licences
   * CC BY, CC BY-SA, CC0, domaine public) : adresse de la vignette, auteur, licence, page.
   */
  async image(o) {
    const recherche = o._.join(' ')
    if (!recherche) throw new Error('usage : image <recherche> [--n 8]')
    const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrsearch: `${recherche} filetype:bitmap`,
      gsrlimit: String(Number(o.n) || 8), prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '800',
    })
    let d = null
    for (let essai = 0; essai < 4 && !d?.query; essai++) {
      if (essai) await new Promise(r => setTimeout(r, 2000 * essai))
      d = await (await fetch(url, { headers: { 'user-agent': 'Taleem/1.0 (aide aux devoirs, association)' } })).json().catch(() => null)
    }
    if (!d?.query) return afficher({ erreur: d?.error?.info ?? 'Wikimedia Commons ne répond pas, réessaie plus tard.' })
    const libre = l => /^(CC BY|CC0|Public domain|PD)/i.test(l)
    const texteSeul = h => String(h ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    afficher(Object.values(d.query.pages).map(p => {
      const i = p.imageinfo?.[0] ?? {}, m = i.extmetadata ?? {}
      return { titre: p.title, url: String(i.thumburl ?? '').split('?')[0], largeur: i.thumbwidth, hauteur: i.thumbheight, mime: i.mime,
        licence: m.LicenseShortName?.value ?? '', auteur: texteSeul(m.Artist?.value).slice(0, 80), description: texteSeul(m.ImageDescription?.value).slice(0, 200), page: i.descriptionurl }
    }).filter(x => x.url && /jpeg|png/.test(x.mime) && libre(x.licence)))
  },

  async 'quiz-sans-image'(o) { afficher(await appel(`/agent/quiz/sans-image?n=${Number(o.n) || 50}`)) },

  /** Les remarques des bénévoles qui attendent la réponse de Claude. */
  async remarques() { afficher(await appel('/agent/remarques')) },
  /** Répondre à une remarque : node outils/taleem.mjs remarque <id> <reponse.md> --pertinence pertinent|a_preciser|deja_possible|non_retenu */
  async remarque(o) {
    afficher(await appel(`/agent/remarques/${o._[0]}/reponse`, json('POST', { reponse: lire(o._[1]), pertinence: o.pertinence })))
  },

  /** La banque du bon sens : node outils/taleem.mjs bon-sens <mots.json> */
  async 'bon-sens'(o) { afficher(await appel('/agent/bon-sens/mots', json('POST', { mots: JSON.parse(lire(o._[0])) }))) },

  async 'quiz-images'(o) {
    const images = JSON.parse(lire(o._[0]))
    afficher(await appel('/agent/quiz/images', json('PUT', { images })))
  },

  async quiz(o) {
    const questions = JSON.parse(lire(o._[0]))
    if (!Array.isArray(questions)) throw new Error('quiz : une liste de questions attendue')
    afficher(await appel('/agent/quiz/questions', json('POST', { questions, creneau: typeof o.creneau === 'string' ? o.creneau : undefined })))
  },

  async 'fiche-statut'(o) { afficher(await appel(`/fiches/${o._[0]}`, json('PATCH', { statut: o._[1] }))) },

  async pouls(o) { afficher(await appel('/agent/pouls', json('POST', { travail: o._.join(' ') }))) },

  async stats(o) {
    const st = await appel(`/stats?jours=${o.jours ?? 30}`)
    if (o.json) afficher(st)
    else console.log(statsEnTexte(st))
  },
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, ...reste] = process.argv.slice(2)
  const f = commandes[cmd]
  if (!f) {
    console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0])
    process.exit(cmd ? 1 : 0)
  }
  f(options(reste)).catch(e => { console.error(e.message); process.exit(1) })
}
