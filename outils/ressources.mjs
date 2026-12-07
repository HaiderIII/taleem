#!/usr/bin/env node
/**
 * ressources : la bibliothèque de Claude, où il prend les exercices des fiches.
 * Catalogue : ressources/bibliotheque.json (versionné). Les PDF (ressources/pdf/) et leur
 * texte (ressources/texte/) restent sur le Mac, hors de git : `telecharger` les refait.
 * Index des chapitres, écrit par Claude la nuit : ressources/index/<id>.json (versionné).
 *
 *   node outils/ressources.mjs telecharger [--id <id>]   télécharge ce qui manque et extrait le texte
 *   node outils/ressources.mjs liste [--classe 5e] [--matiere maths] [--filiere STMG] [--public soutien]
 *   node outils/ressources.mjs chercher "fractions égales" [mêmes filtres] [--max 10]
 *                                                        les pages qui en parlent le plus, avec un extrait
 *   node outils/ressources.mjs page <id> <n> [--image <dossier>]
 *                                                        le texte d'une page (et son image PNG, pour les figures)
 *   node outils/ressources.mjs ajouter <url> --id <id> --titre "<t>" --matiere <m> --classes 5e,4e
 *        [--filieres STMG] [--public soutien|classe|approfondi] [--type exercices] [--corrige inclus|non|<id>]
 *        [--origine "Académie"]                         ajoute un PDF d'une source acceptée
 *   node outils/ressources.mjs a-indexer                  le prochain PDF sans index des chapitres
 *   node outils/ressources.mjs index <id> <fichier.json>  enregistre l'index des chapitres d'un PDF
 *   node outils/ressources.mjs bilan                      ce que couvre la bibliothèque, et ses trous
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGUE = join(racine, 'ressources', 'bibliotheque.json')
const DOSSIER_PDF = join(racine, 'ressources', 'pdf')
const DOSSIER_TEXTE = join(racine, 'ressources', 'texte')
const DOSSIER_INDEX = join(racine, 'ressources', 'index')
const NAVIGATEUR = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15'

/** Sources acceptées pour `ajouter` : ministère, académies, universités, lycées, profs identifiés. */
const SOURCES_ACCEPTEES = [
  /(^|\.)education\.gouv\.fr$/, /(^|\.)education\.fr$/, /(^|\.)ac-[a-z-]+\.fr$/, /(^|\.)e-lyco\.fr$/,
  /(^|\.)univ-[a-z-]+\.fr$/, /(^|\.)ube\.fr$/, /(^|\.)apmep\.fr$/, /(^|\.)reseau-canope\.fr$/,
  /(^|\.)lycee-[a-z0-9-]+\.(fr|com|eu)$/, /(^|\.)louislegrand\.fr$/, /(^|\.)sesamath\.net$/,
  /(^|\.)coopmaths\.fr$/, /(^|\.)maths-et-tiques\.fr$/, /(^|\.)chingmath\.fr$/, /(^|\.)labolycee\.org$/,
  /(^|\.)laclassedemallory\.net$/, /(^|\.)sujetdebac\.fr$/, /(^|\.)fondation-lamap\.org$/,
]

const ORDRE_CLASSES = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2de', '1re', 'Tle']
/** La classe d'avant (pour un élève en difficulté), ou null. */
export const classeAvant = c => { const i = ORDRE_CLASSES.indexOf(c); return i > 0 ? ORDRE_CLASSES[i - 1] : null }

export const lireCatalogue = () => JSON.parse(readFileSync(CATALOGUE, 'utf8'))
const ecrireCatalogue = c => writeFileSync(CATALOGUE, JSON.stringify(c, null, 2) + '\n')
export const cheminPdf = r => join(DOSSIER_PDF, r.matiere, `${r.id}.pdf`)
const cheminTexte = r => join(DOSSIER_TEXTE, `${r.id}.txt`)
const cheminIndex = r => join(DOSSIER_INDEX, `${r.id}.json`)

/** Minuscules, sans accents ni ligatures : « Équations » et « equations » se retrouvent. */
export const normaliser = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’']/g, ' ')

function sourceAcceptee(url) {
  let u = new URL(url)
  // Une copie de web.archive.org vaut ce que vaut le site d'origine.
  if (u.hostname === 'web.archive.org') {
    const m = u.pathname.match(/^\/web\/\d+[a-z_]*\/(https?:\/\/.+)$/)
    if (!m) return false
    u = new URL(m[1])
  }
  return SOURCES_ACCEPTEES.some(re => re.test(u.hostname))
}

function telechargerUn(r) {
  const pdf = cheminPdf(r)
  mkdirSync(dirname(pdf), { recursive: true })
  if (!existsSync(pdf)) {
    execFileSync('curl', ['-sSL', '--max-time', '180', '-A', NAVIGATEUR, '-o', pdf, r.url])
    const debut = readFileSync(pdf).subarray(0, 5).toString()
    if (debut !== '%PDF-') { execFileSync('rm', ['-f', pdf]); throw new Error('ce n’est pas un PDF (page d’erreur ?)') }
  }
  mkdirSync(DOSSIER_TEXTE, { recursive: true })
  if (!existsSync(cheminTexte(r))) execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', pdf, cheminTexte(r)])
  return pages(r)
}

/** Le texte, page par page (pdftotext sépare les pages par un saut de page). */
function pages(r) {
  if (!existsSync(cheminTexte(r))) return []
  const p = readFileSync(cheminTexte(r), 'utf8').split('\f')
  if (p.length && !p.at(-1).trim()) p.pop()
  return p
}

/** Les filtres communs à liste et chercher. */
function filtrer(ressources, o) {
  return ressources.filter(r =>
    (!o.classe || r.classes.includes(o.classe)) &&
    (!o.matiere || r.matiere === o.matiere) &&
    (!o.public || r.public === o.public) &&
    (!o.type || r.type === o.type) &&
    // Une filière (STMG, pro…) voit ses documents et ceux qui valent pour tous.
    (!o.filiere ? !r.filieres : !r.filieres || r.filieres.includes(o.filiere)))
}

const resumeIndex = r => {
  if (!existsSync(cheminIndex(r))) return null
  try { return JSON.parse(readFileSync(cheminIndex(r), 'utf8')) } catch { return null }
}

/** Cherche les pages qui parlent le plus des mots donnés. */
export function chercher(requete, o = {}) {
  // Sans la marque du pluriel : « fractions » trouve aussi « fraction ».
  const mots = normaliser(requete).split(/[^a-z0-9]+/).filter(m => m.length > 2).map(m => m.length > 4 ? m.replace(/(s|x)$/, '') : m)
  if (!mots.length) return []
  const resultats = []
  for (const r of filtrer(lireCatalogue().ressources, o)) {
    const index = resumeIndex(r)
    pages(r).forEach((texte, i) => {
      const t = normaliser(texte)
      let score = 0, trouves = 0
      for (const m of mots) {
        const n = t.split(m).length - 1
        if (n) { trouves++; score += Math.min(n, 6) }
      }
      if (!trouves) return
      // Tous les mots présents comptent plus qu'un seul répété ; le chapitre de l'index aussi.
      score *= trouves / mots.length
      const chapitre = index?.chapitres?.find(c => i + 1 >= c.debut && i + 1 <= (c.fin ?? c.debut))
      if (chapitre && mots.some(m => normaliser(`${chapitre.titre} ${(chapitre.notions ?? []).join(' ')}`).includes(m))) score *= 1.5
      const k = t.indexOf(mots.find(m => t.includes(m)))
      const extrait = texte.slice(Math.max(0, k - 80), k + 220).replace(/\s+/g, ' ').trim()
      resultats.push({ id: r.id, page: i + 1, score: Math.round(score * 10) / 10, titre: r.titre, public: r.public,
        corrige: r.corrige, chapitre: chapitre?.titre, extrait })
    })
  }
  return resultats.sort((a, b) => b.score - a.score).slice(0, Number(o.max ?? 10))
}

function options(args) {
  const o = { _: [] }
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2)
      o[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true
    } else o._.push(args[i])
  }
  return o
}

const commandes = {
  telecharger(o) {
    const cat = lireCatalogue()
    let ok = 0, echecs = 0
    for (const r of cat.ressources.filter(r => !o.id || r.id === o.id)) {
      try {
        const p = telechargerUn(r)
        const mots = p.join(' ').split(/\s+/).filter(Boolean).length
        // Peu de mots par page : un PDF scanné (des images), dont le texte ne se lit pas.
        const scanne = p.length && mots / p.length < 30
        if (scanne && !r.scanne) { r.scanne = true; ecrireCatalogue(cat) }
        console.log(`ok   ${r.id} : ${p.length} pages${scanne ? ' (scanné : lire les pages en image)' : ''}`)
        ok++
      } catch (e) {
        console.log(`ÉCHEC ${r.id} : ${e.message.split('\n')[0]}`)
        echecs++
      }
    }
    console.log(`\n${ok} PDF prêts, ${echecs} échecs.`)
  },

  liste(o) {
    for (const r of filtrer(lireCatalogue().ressources, o)) {
      const n = pages(r).length
      const index = resumeIndex(r)
      console.log(`${r.id} · ${r.titre}`)
      console.log(`   ${r.matiere} · ${r.classes.join(', ')}${r.filieres ? ` · ${r.filieres.join(', ')}` : ''} · ${r.public} · ${r.type} · corrigé : ${r.corrige} · ${n ? `${n} pages` : 'pas téléchargé'}`)
      if (index?.chapitres) console.log(`   chapitres : ${index.chapitres.map(c => `${c.titre} (p. ${c.debut}${c.fin && c.fin !== c.debut ? `-${c.fin}` : ''})`).join(' ; ')}`)
    }
  },

  chercher(o) {
    const res = chercher(o._.join(' '), o)
    if (!res.length) return console.log('Rien trouvé. Essayer d’autres mots, une classe voisine, ou sans --public.')
    for (const r of res) {
      console.log(`${r.id} p. ${r.page} (score ${r.score}, ${r.public}, corrigé : ${r.corrige})${r.chapitre ? ` · ${r.chapitre}` : ''}`)
      console.log(`   ${r.titre}`)
      console.log(`   « ${r.extrait} »`)
    }
  },

  page(o) {
    const [id, n] = o._
    const r = lireCatalogue().ressources.find(x => x.id === id)
    if (!r) throw new Error(`ressource inconnue : ${id}`)
    const p = pages(r)
    const i = Number(n)
    if (!(i >= 1 && i <= p.length)) throw new Error(`page ${n} : le document a ${p.length} pages`)
    console.log(`── ${r.titre}, page ${i}/${p.length} ──\n${p[i - 1]}`)
    if (o.image) {
      mkdirSync(o.image, { recursive: true })
      const base = join(o.image, `${id}_p${i}`)
      execFileSync('pdftoppm', ['-f', String(i), '-l', String(i), '-r', '110', '-png', '-singlefile', cheminPdf(r), base])
      console.log(`\nImage : ${base}.png`)
    }
  },

  ajouter(o) {
    const url = o._[0]
    for (const k of ['id', 'titre', 'matiere', 'classes']) if (!o[k]) throw new Error(`--${k} manquant`)
    if (!url || !sourceAcceptee(url)) throw new Error('source non acceptée : ministère, académies, universités, IREM, APMEP, lycées publics, sites de profs de la liste')
    if (!/^[a-z0-9-]+$/.test(o.id)) throw new Error('--id : minuscules, chiffres et tirets')
    const cat = lireCatalogue()
    if (cat.ressources.some(r => r.id === o.id || r.url === url)) throw new Error('déjà dans la bibliothèque')
    const r = {
      id: o.id, titre: o.titre, url, matiere: o.matiere, classes: String(o.classes).split(','),
      ...(o.filieres ? { filieres: String(o.filieres).split(',') } : {}),
      public: o.public ?? 'classe', type: o.type ?? 'exercices', corrige: o.corrige ?? 'non', origine: o.origine ?? 'Autre',
      ajoute_le: new Date().toISOString().slice(0, 10),
    }
    const p = telechargerUn(r)
    cat.ressources.push(r)
    ecrireCatalogue(cat)
    console.log(`Ajouté : ${r.id}, ${p.length} pages.`)
  },

  'a-indexer'() {
    const r = lireCatalogue().ressources.find(r => existsSync(cheminPdf(r)) && !existsSync(cheminIndex(r)) && r.type !== 'corrige')
    if (!r) return console.log('rien')
    console.log(JSON.stringify({ id: r.id, titre: r.titre, matiere: r.matiere, classes: r.classes, pages: pages(r).length, pdf: cheminPdf(r), texte: cheminTexte(r) }, null, 2))
  },

  index(o) {
    const [id, fichier] = o._
    const r = lireCatalogue().ressources.find(x => x.id === id)
    if (!r) throw new Error(`ressource inconnue : ${id}`)
    const index = JSON.parse(readFileSync(fichier, 'utf8'))
    if (!Array.isArray(index.chapitres) || index.chapitres.some(c => !c.titre || !(c.debut >= 1))) {
      throw new Error('format : { "chapitres": [{ "titre", "debut", "fin", "notions": [], "niveau": "soutien|classe|approfondi", "corrige_page" }] }')
    }
    mkdirSync(DOSSIER_INDEX, { recursive: true })
    writeFileSync(cheminIndex(r), JSON.stringify({ ...index, indexe_le: new Date().toISOString().slice(0, 10) }, null, 2) + '\n')
    console.log(`Index enregistré : ${index.chapitres.length} chapitres.`)
  },

  bilan() {
    const res = lireCatalogue().ressources
    const indexes = existsSync(DOSSIER_INDEX) ? readdirSync(DOSSIER_INDEX).length : 0
    const prets = res.filter(r => existsSync(cheminPdf(r))).length
    console.log(`${res.length} ressources, ${prets} téléchargées, ${indexes} indexées.\n`)
    const parMatiere = {}
    for (const r of res) for (const c of r.classes) {
      const k = `${r.matiere}${r.filieres ? ` (${r.filieres.join('/')})` : ''}`
      ;(parMatiere[k] ??= {})[c] = ((parMatiere[k] ??= {})[c] ?? 0) + 1
    }
    for (const [m, cl] of Object.entries(parMatiere).sort()) console.log(`${m} : ${Object.entries(cl).map(([c, n]) => `${c} ${n}`).join(', ')}`)
  },
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, ...reste] = process.argv.slice(2)
  const f = commandes[cmd]
  if (!f) {
    console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0])
    process.exit(cmd ? 1 : 0)
  }
  try { f(options(reste)) } catch (e) { console.error(e.message); process.exit(1) }
}
