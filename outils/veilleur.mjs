#!/usr/bin/env node
/**
 * Le veilleur : tourne en fond sur le Mac (launchd, voir outils/installer-veilleur.sh).
 * Toutes les 15 secondes, il donne signe de vie au site et regarde ce qui attend :
 *   1. une demande de fiche (les urgentes d'abord) → Claude Code la fabrique ;
 *   2. des copies photographiées depuis plus de 10 minutes → Claude les lit ;
 *   3. sinon, un élève qui a moins de RESERVE_MIN fiches d'avance → Claude en prépare une
 *      (d'abord une fiche mélange s'il n'en a pas, pour « il a fini »)
 *      (au plus RESERVE_PAR_JOUR par jour, pour ménager l'abonnement).
 * Claude Code tourne sans fenêtre (`claude -p`), avec l'abonnement de Faiz, dans ce dépôt.
 *
 * Réglages (.env.agent ou environnement) : TALEEM_URL, TALEEM_AGENT_TOKEN,
 * TALEEM_RESERVE_MIN (2), TALEEM_RESERVE_PAR_JOUR (6), TALEEM_MODELE (facultatif).
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { appel } from './taleem.mjs'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = (k, d) => process.env[k] ?? lireEnvAgent()[k] ?? d
const RESERVE_MIN = Number(env('TALEEM_RESERVE_MIN', 2))
const RESERVE_PAR_JOUR = Number(env('TALEEM_RESERVE_PAR_JOUR', 6))
const MODELE = env('TALEEM_MODELE', '')
const ATTENTE_COPIES_MS = 10 * 60e3
const DUREE_MAX_MS = 15 * 60e3
const fichierEtat = join(homedir(), '.taleem-veilleur.json')

function lireEnvAgent() {
  const f = join(racine, '.env.agent')
  if (!existsSync(f)) return {}
  return Object.fromEntries(readFileSync(f, 'utf8').split('\n')
    .map(l => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^["']|["']$/g, '')]))
}

const journal = (...a) => console.log(new Date().toLocaleString('fr-FR'), ...a)
const jour = () => new Date().toISOString().slice(0, 10)

function etat() {
  try { return JSON.parse(readFileSync(fichierEtat, 'utf8')) } catch { return {} }
}
function noterReserve() {
  const e = etat()
  const n = e.jour === jour() ? (e.reserve ?? 0) + 1 : 1
  writeFileSync(fichierEtat, JSON.stringify({ jour: jour(), reserve: n }))
}
const reserveDuJour = () => { const e = etat(); return e.jour === jour() ? e.reserve ?? 0 : 0 }

let travailEnCours = ''
async function pouls() {
  try { await appel('/agent/pouls', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ travail: travailEnCours }) }) }
  catch (e) { journal('pouls :', e.message) }
}

/** Lance Claude Code sans fenêtre dans le dépôt, avec seulement les outils utiles. */
function claude(consigne, etiquette) {
  return new Promise(resolve => {
    const dossier = join(racine, 'travail')
    mkdirSync(dossier, { recursive: true })
    const args = [
      '-p', consigne,
      '--permission-mode', 'acceptEdits',
      '--allowedTools',
      'Bash(node outils/taleem.mjs:*)', 'Bash(tectonic:*)', 'Bash(mkdir:*)', 'Bash(cd:*)', 'Bash(ls:*)',
      'Read', 'Write', 'Edit', 'Glob', 'Grep',
      '--output-format', 'text',
    ]
    if (MODELE) args.push('--model', MODELE)
    journal(`→ Claude : ${etiquette}`)
    const p = spawn('claude', args, { cwd: racine, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
    let sortie = ''
    p.stdout.on('data', d => { sortie += d })
    p.stderr.on('data', d => { sortie += d })
    const minuterie = setTimeout(() => { journal('trop long, arrêt'); p.kill('SIGTERM') }, DUREE_MAX_MS)
    p.on('close', code => {
      clearTimeout(minuterie)
      journal(`← Claude (${code}) : ${sortie.trim().split('\n').slice(-3).join(' | ').slice(0, 400)}`)
      resolve({ ok: code === 0, sortie })
    })
    p.on('error', e => { clearTimeout(minuterie); resolve({ ok: false, sortie: e.message }) })
  })
}

async function traiterDemande(d) {
  try { await appel(`/agent/demandes/${d.id}/prendre`, { method: 'POST' }) } catch { return }
  travailEnCours = `fiche pour ${d.prenom}`
  await pouls()
  const { sortie } = await claude(
    `Traite la demande Taleem ${d.id} en suivant .claude/skills/taleem-fiche/SKILL.md. ` +
    `Élève ${d.eleve_id} (${d.prenom}, ${d.classe}). Type : ${d.type}. Matière : ${d.matiere}. ` +
    `Notion : ${d.notion || 'à choisir d’après son suivi'}. Précisions du bénévole (${d.par}) : ${d.consignes || 'aucune'}. ` +
    `Travaille dans travail/${d.id}/. Publie avec --demande ${d.id}. Termine par une ligne de résumé.`,
    `demande ${d.id}`,
  )
  // Si Claude n'a pas publié, la demande est encore « en cours » : on la passe en échec.
  const apres = await appel(`/agent/eleves/${d.eleve_id}/contexte`).then(c => c.demandes.find(x => x.id === d.id))
  if (apres?.statut === 'en_cours') {
    await appel(`/agent/demandes/${d.id}/echec`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ erreur: `La fabrication n’a pas abouti. ${sortie.trim().split('\n').pop()?.slice(0, 300) ?? ''}` }),
    })
  }
}

async function lireCopies(c) {
  travailEnCours = `lecture des copies de ${c.prenom}`
  await pouls()
  await claude(
    `Lis les copies Taleem non lues de l'élève ${c.eleve_id} (${c.prenom}) en suivant .claude/skills/taleem-copies/SKILL.md. ` +
    `Travaille dans travail/copies-${c.eleve_id}/. Termine par une ligne de résumé.`,
    `copies de ${c.prenom}`,
  )
}

async function remplirReserve(r) {
  travailEnCours = `réserve de ${r.prenom}`
  await pouls()
  // Toujours une fiche mélange d'avance (pour « il a fini »), puis exercices et jeux.
  const type = !r.types.includes('melange') ? 'melange' : 'au choix'
  const { ok } = await claude(
    `Prépare une fiche d'avance (réserve) pour l'élève Taleem ${r.eleve_id} (${r.prenom}, ${r.classe}) en suivant ` +
    `.claude/skills/taleem-fiche/SKILL.md, sans demande. ` +
    (type === 'melange'
      ? `Type : melange (matière plusieurs). `
      : `Choisis toi-même la matière et la notion d'après son suivi et ce que sa classe voit en ce moment (travaux), ` +
        `et le type : exercices, ou un mini-jeu si sa dernière fiche était des exercices. `) +
    `Travaille dans travail/reserve-${r.eleve_id}-${Date.now()}/. Termine par une ligne de résumé.`,
    `réserve de ${r.prenom}`,
  )
  if (ok) noterReserve()
}

async function tour() {
  const t = await appel('/agent/travail')
  if (t.demandes.length) return traiterDemande(t.demandes[0])
  const copie = t.copies.find(c => Date.now() - Date.parse(c.derniere) > ATTENTE_COPIES_MS)
  if (copie) return lireCopies(copie)
  if (reserveDuJour() < RESERVE_PAR_JOUR) {
    const r = t.reserve.filter(x => x.n < RESERVE_MIN).sort((a, b) => a.n - b.n)[0]
    if (r) return remplirReserve(r)
  }
}

async function boucle() {
  journal(`veilleur démarré (réserve ${RESERVE_MIN} par élève, ${RESERVE_PAR_JOUR} par jour)`)
  setInterval(() => void pouls(), 30_000)
  for (;;) {
    await pouls()
    try { await tour() } catch (e) { journal('erreur :', e.message) }
    travailEnCours = ''
    await new Promise(r => setTimeout(r, 15_000))
  }
}

void boucle()
