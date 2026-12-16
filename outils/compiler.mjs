#!/usr/bin/env node
/**
 * Compiler une fiche LaTeX sans risque (audit TAL-12) : le .tex doit être dans travail/, et
 * tout fichier qu'il appelle (\documentclass, \input, \include, \includegraphics…) doit rester
 * dans ce dépôt ; un chemin absolu, « ~ » ou une lecture brute (\openin, \read) est refusé.
 * Puis tectonic en mode --untrusted (pas de commandes du système).
 *
 *   node outils/compiler.mjs travail/<id>/enonce.tex
 */
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { dirname, join, relative, resolve, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dedans = (base, p) => { const r = relative(base, p); return !!r && !r.startsWith('..') && !isAbsolute(r) }

/** Les raisons de refuser un .tex (liste vide : on peut compiler). */
export function problemesTex(fichier, vus = new Set()) {
  const chemin = resolve(fichier)
  if (vus.has(chemin)) return []
  vus.add(chemin)
  const tex = readFileSync(chemin, 'utf8').replace(/(^|[^\\])%.*$/gm, '$1')
  const p = []
  if (/\\(openin|read|openout|write18|immediate\s*\\write)\b/.test(tex)) p.push('lecture ou écriture brute de fichier (\\openin, \\read, \\write)')
  if (/\\(input|include)(?![a-zA-Z@])\s*[^{\s\\]/.test(tex)) p.push('\\input sans accolades')
  if (/\\(catcode|csname\s*input)/.test(tex)) p.push('\\catcode ou \\csname : non autorisé dans une fiche')
  const re = /\\(documentclass|input|include|includegraphics|includepdf|lstinputlisting|verbatiminput|usepackage|subfile)\s*(\[[^\]]*\])?\s*\{([^}]*)\}/g
  for (const [, cmd, , arg] of tex.matchAll(re)) {
    for (const nom of arg.split(',').map(s => s.trim()).filter(Boolean)) {
      if (cmd === 'usepackage' || (cmd === 'documentclass' && !nom.includes('/'))) continue
      if (nom.startsWith('/') || nom.startsWith('~') || /^[a-z]:/i.test(nom)) { p.push(`chemin absolu : ${nom}`); continue }
      const cible = resolve(dirname(chemin), nom)
      if (!dedans(racine, cible)) { p.push(`fichier hors du dépôt : ${nom}`); continue }
      if (cmd === 'input' || cmd === 'include') {
        for (const f of [cible, `${cible}.tex`]) { try { p.push(...problemesTex(f, vus)); break } catch { /* essai suivant */ } }
      }
    }
  }
  return p
}

/** Compile ; renvoie { ok, sortie }. */
export function compiler(fichier) {
  const chemin = resolve(fichier)
  if (!dedans(join(racine, 'travail'), chemin)) return Promise.resolve({ ok: false, sortie: 'Le fichier doit être dans travail/.' })
  const p = problemesTex(chemin)
  if (p.length) return Promise.resolve({ ok: false, sortie: `Refusé : ${p.join(' ; ')}` })
  return new Promise(ok => {
    const t = spawn('tectonic', ['-X', 'compile', '--untrusted', chemin.split('/').pop()], { cwd: dirname(chemin) })
    let sortie = ''
    t.stdout.on('data', d => { sortie += d }); t.stderr.on('data', d => { sortie += d })
    t.on('close', code => ok({ ok: code === 0, sortie }))
    t.on('error', e => ok({ ok: false, sortie: e.message }))
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = process.argv[2]
  if (!f) { console.error('Usage : node outils/compiler.mjs travail/<id>/enonce.tex'); process.exit(2) }
  const r = await compiler(f)
  process.stdout.write(r.sortie.split('\n').slice(-25).join('\n') + '\n')
  process.exit(r.ok ? 0 : 1)
}
