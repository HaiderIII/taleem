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
import { spawn, spawnSync } from 'node:child_process'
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

/**
 * Combien de dessins et de schémas dans une fiche, et combien on en attend (règle de Faiz :
 * beaucoup de dessins propres). Au lycée, plus sobre. Le même dessin répété compte une fois.
 */
export function compterDessins(tex) {
  const t = tex.replace(/(^|[^\\])%.*$/gm, '$1')
  const poses = new Set([...t.matchAll(/\\pic\b[^{;]*\{([^}]*)\}/g)].map(m => m[1].trim()))
  for (const m of t.matchAll(/\\replique(?:\[\w*\])?\{([^}]*)\}/g)) poses.add(m[1].trim())
  const bulles = (t.match(/\\(bulle|replique)\b/g) ?? []).length
  const schemas = (t.match(/\\(disque|barre|droite|repere|frise|thermometre|adessiner)(?![a-zA-Z])/g) ?? [])
  // Un TikZ sans dessin prêt est un schéma fait pour la fiche.
  const figures = [...t.matchAll(/\\begin\{tikzpicture\}([\s\S]*?)\\end\{tikzpicture\}/g)].filter(m => !/\\pic\b/.test(m[1])).length
  // Au lycée et dans une fiche de cours, c'est plus sobre.
  const sobre = /\\legende\b/.test(t) || /\\documentclass\[[^\]]*\blycee\b/.test(t)
  // Un schéma dessiné à côté d'un dessin prêt (dans une vignette) compte aussi : plusieurs tracés.
  const traces = !schemas.length && !figures && (t.match(/\\draw\b/g) ?? []).length >= 3 ? 1 : 0
  return { total: poses.size + Math.min(bulles, 1) + new Set(schemas).size + figures, schemas: schemas.length + figures + traces, attendu: sobre ? 4 : 6 }
}

/** Le rappel ajouté à la sortie d'un énoncé trop pauvre en dessins (rien pour un corrigé). */
export function rappelDessins(tex) {
  if (/\\documentclass\[[^\]]*\bcorrige\b/.test(tex)) return ''
  const d = compterDessins(tex)
  if (d.total >= d.attendu && d.schemas) return `Dessins : ${d.total}, dont ${d.schemas} schémas : bien.`
  return `Dessins : ${d.total} (${d.attendu} attendus au moins, dont un schéma qui sert). Avant de publier, ajoutes-en qui servent : ` +
    'une vignette par problème, une question qui se répond en regardant, un schéma à compléter, un cadre à dessiner (skill, « 1 octies »). ' +
    'Exceptions : bac ou brevet blanc ; évaluation et contrôle, seulement une scène et les figures utiles.'
}

/**
 * Ce que coûte une fiche : ses pages, la plus grande bande blanche de chacune, et l'encre (part de
 * la feuille couverte, les trois couleurs comptées). `ppm` : la sortie de pdftoppm (P6, une image par page).
 */
export function mesurerPages(ppm) {
  const pages = []
  for (let i = 0; i < ppm.length;) {
    const tete = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(i, i + 40).toString('latin1'))
    if (!tete) break
    const l = Number(tete[1]), h = Number(tete[2]), debut = i + tete[0].length
    let encre = 0, vide = 0, bande = 0, vu = false
    for (let y = 0; y < h; y++) {
      let ligne = 0
      for (let x = debut + y * l * 3; x < debut + (y + 1) * l * 3; x++) ligne += 255 - ppm[x]
      encre += ligne
      if (ligne > 200) { if (vu) vide = Math.max(vide, bande); vu = true; bande = 0 } else bande++
    }
    pages.push({ paysage: l > h, vide: Math.round((100 * vide) / h), encre: Math.round((1000 * encre) / (l * h * 3 * 255)) / 10 })
    i = debut + l * h * 3
  }
  return pages
}

/** Le bilan du format, et le conseil : Claude choisit à chaque fiche (règle de Faiz : lisible, peu de feuilles, peu d'encre). */
export function conseilFormat(pages, tex = null) {
  if (!pages.length) return ''
  const n = pages.length, paysage = pages[0].paysage, fin = pages[n - 1], encre = Math.max(...pages.map(p => p.encre))
  const c = []
  if (tex !== null) {
    if (!/^\s*%\s*Format\s*:\s*(portrait|paysage)\b.{10,}/im.test(tex)) c.push('choisis le format et dis pourquoi, en première ligne du .tex : « % Format : paysage, réponses courtes, tient sur une page »')
    const t = tex.replace(/(^|[^\\])%.*$/gm, '$1')
    const lignes = [...t.matchAll(/\\(?:lignes|seyes)\{(\d+)\}/g)].reduce((s, m) => s + Number(m[1]), 0)
    const courtes = (t.match(/\\(trou|case|coche|fracvide)(?![a-zA-Z])/g) ?? []).length
    if (!paysage && n === 2 && courtes >= 12 && lignes <= 4 && !/\\documentclass\[[^\]]*\b(primaire|aeree)\b/.test(t))
      c.push(`${courtes} réponses courtes et ${lignes} lignes à écrire : en paysage à deux colonnes (\\begin{colonnes}), ça peut tenir sur une page ; essaie, quitte à enlever un exercice`)
  }
  if (n > 2) c.push(`${n} pages, donc ${Math.ceil(n / 2)} feuilles : ramène à 2 pages (enlève une question), sauf durée d'une heure ou plus`)
  else if (n === 2 && paysage) c.push('le paysage sert à tenir sur une page : resserre sur une seule, ou repasse en portrait recto verso (au dos, un paysage s’imprime à l’envers)')
  else if (n === 2 && fin.vide >= 45 && !c.some(x => x.includes('colonnes'))) c.push('la page 2 est vide pour une bonne part : essaie une seule page en paysage, avec \\begin{colonnes} ; si la fiche est aérée exprès (primaire, difficulté), rends plutôt cette place à l’écriture et au dessin')
  if (encre > 9) c.push('beaucoup d’encre : pas de grand aplat de couleur, des contours et des hachures')
  return `Format : ${paysage ? 'paysage' : 'portrait'}, ${n} page${n > 1 ? 's' : ''} ; plus grand vide : ${pages.map(p => `${p.vide} %`).join(', ')} ; encre : ${encre} %. ` +
    (c.length ? `À revoir : ${c.join(' ; ')}.` : 'Rien à revoir.')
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
  if (r.ok) { const m = rappelDessins(readFileSync(resolve(f), 'utf8')); if (m) console.log(m)
    const v = spawnSync('pdftoppm', ['-r', '40', resolve(f).replace(/\.tex$/, '.pdf')], { maxBuffer: 256 * 1024 * 1024 })
    const tex = readFileSync(resolve(f), 'utf8')
    if (v.status === 0) console.log(conseilFormat(mesurerPages(v.stdout), /\\documentclass\[[^\]]*\bcorrige\b/.test(tex) ? null : tex))
  }
  process.exit(r.ok ? 0 : 1)
}
