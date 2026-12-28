/** La page de comparaison (public/logos.html), le temps de choisir : `node design/logo/page.mjs`. */
import { writeFileSync } from 'node:fs'
import { ARCADES, LOGOS, MARIAGE, SERIE2 } from './generer.mjs'
const couleurs = (svg, c) => svg.replace(/(fill|stroke)="([PSFC])"/g, (_, q, k) => `style="${q}:${c[k]}"`)
const V = { P: 'var(--p)', S: 'var(--s)', F: 'var(--f)', C: 'var(--clair)' }
const dessin = (l, t, c = V) => `<svg width="${t}" height="${t}" viewBox="0 0 64 64" aria-hidden="true">${couleurs(l.svg, c)}</svg>`
// Les accords : principale et accent le jour, la nuit, puis le fond et l'accent de l'icône.
const ACCORDS = {
  petrole: ['Pétrole et or', '#0F5C66', '#D49A2A', '#6CC9CF', '#E9BE5A', '#0F5C66', '#EBBC48'],
  cuivre: ['Pétrole et cuivre', '#0F5C66', '#C4622D', '#6CC9CF', '#F0966A', '#0F5C66', '#F0A070'],
  encre: ['Encre et or', '#18282D', '#C98F22', '#F0ECE0', '#E9BE5A', '#18282D', '#E3AF3D'],
  lapis: ['Lapis et or', '#21418F', '#D49A2A', '#94B0FF', '#E9BE5A', '#21418F', '#EBBC48'],
  emeraude: ['Émeraude et or', '#12604A', '#D49A2A', '#78CFB0', '#E9BE5A', '#12604A', '#EBBC48'],
  aubergine: ['Aubergine et or', '#6B3A72', '#D49A2A', '#D8A8DE', '#E9BE5A', '#6B3A72', '#EBBC48'],
  terre: ['Terre cuite et pétrole', '#A8492A', '#0F5C66', '#F0986F', '#6CC9CF', '#A8492A', '#F4D9A0'],
}
const icone = (l, t, a) => { const [, , , , , fond, s] = ACCORDS[a] ?? [], F = fond ?? 'var(--plein)', S = s ?? 'var(--s-clair)'
  return l.plein ? `<span class="icone" style="width:${t}px;height:${t}px">${dessin(l, t, { P: F, S, C: '#FDFBF5', F })}</span>`
    : `<span class="icone" style="width:${t}px;height:${t}px;background:${F}">${dessin(l, Math.round(t * .7), { P: '#FDFBF5', S, F, C: '#FDFBF5' })}</span>` }
const bloc = (l, titre, t = 200) => `<section><h2>${titre}</h2><p>${l.idee}</p><div class="grille"><div>${dessin(l, t)}</div><div class="usages"><div class="entete">${dessin(l, 44)}<b>Taleem</b></div><div class="ligne">${icone(l, 84)}${icone(l, 48)}${dessin(l, 32)}${dessin(l, 20)}</div></div></div></section>`
const formes = Object.values(ARCADES).map((l, i) => bloc(l, `${'ABCDE'[i]}. ${l.nom}`)).join('')
const reunis = Object.values(MARIAGE).map((l, i) => bloc(l, `${'FGH'[i]}. ${l.nom}`)).join('')
const COLONNES = { F: MARIAGE.feuilles, A: ARCADES.fer, B: ARCADES.brise, C: ARCADES.pierres, D: ARCADES.livre, E: ARCADES.jour, 14: SERIE2.pousse }
const tableau = `<div class="defile"><table><thead><tr><th></th>${['F', 'A', 'B', 'C', 'D', 'E', '14'].map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${Object.entries(ACCORDS).map(([k, a], i) => `<tr><th>${i + 1}. ${a[0]}</th>${['F', 'A', 'B', 'C', 'D', 'E', '14'].map(c => `<td>${icone(COLONNES[c], 72, k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const autres = [...Object.values(LOGOS), ...Object.values(SERIE2)].map((l, i) => `<figure>${dessin(l, 88)}<figcaption>${i + 1}. ${l.nom}</figcaption></figure>`).join('')
const regle = (sel, p, s, plein, clair) => `${sel}{--p:${p};--s:${s}${plein ? `;--plein:${plein};--s-clair:${clair}` : ''}}`
writeFileSync(new URL('../../public/logos.html', import.meta.url), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Le T d’arcade · Taleem</title>
<style>
@font-face{font-family:Geist;src:url(/fonts/geist-variable.woff2) format('woff2');font-weight:100 900}
:root{--f:#FDFBF5;--encre:#18282D;--doux:#4C5C5F;--trait:#e3ddcd;--clair:#BFD8D6}
[data-t=nuit]{--f:#0E181B;--encre:#F0ECE0;--doux:#B6C1BE;--trait:#2a3d42;--clair:#FDFBF5}
${Object.entries(ACCORDS).map(([k, a]) => regle(`[data-p=${k}]`, a[1], a[2], a[5], a[6]) + regle(`[data-t=nuit][data-p=${k}]`, a[3], a[4])).join('\n')}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--encre);font:400 16px/1.55 Geist,system-ui,sans-serif}
main{max-width:1180px;margin:auto;padding:32px clamp(20px,5vw,64px) 80px}h1{font-size:30px;line-height:1.15;letter-spacing:-.03em;margin:0 0 8px}h2{font-size:20px;margin:0}.serie{font-size:24px;letter-spacing:-.02em;margin:48px 0 4px}p{margin:6px 0;color:var(--doux);max-width:62ch}
.choix{position:sticky;top:0;z-index:2;background:var(--f);padding:12px 0;display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--trait)}
button{min-height:44px;padding:0 12px;border-radius:6px;border:1px solid var(--trait);background:transparent;color:var(--encre);font:600 15px Geist,system-ui,sans-serif;cursor:pointer}button[aria-pressed=true]{background:var(--encre);color:var(--f)}
.liste{display:grid;gap:0 56px}@media(min-width:900px){.liste{grid-template-columns:1fr 1fr}}
section{padding:32px 0;border-bottom:1px solid var(--trait)}.grille{display:flex;flex-wrap:wrap;gap:28px;align-items:center;margin-top:20px}.usages{display:grid;gap:22px}.entete{display:flex;align-items:center;gap:12px}.entete b{font-size:28px;letter-spacing:-.025em;font-weight:600}
.ligne{display:flex;align-items:center;gap:16px}.icone{display:inline-flex;align-items:center;justify-content:center;border-radius:23%;overflow:hidden;background:var(--plein)}
.defile{overflow-x:auto;margin-top:16px}table{border-collapse:collapse}th{font-weight:600;text-align:left;padding:8px 18px 8px 0;font-size:15px;position:sticky;left:0;background:var(--f)}thead th{text-align:center;position:static}td{padding:8px 12px 8px 0}
.autres{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:24px;margin-top:20px}figure{margin:0}figcaption{font-size:15px;color:var(--doux);margin-top:8px}
</style></head><body><main>
<h1>Le T d’arcade</h1><p>Entre deux arches, la colonne dessine le T de Taleem. En tête, il se marie avec la pousse : ses bras deviennent deux feuilles. Donne-moi une lettre et un numéro, par exemple « F1 ».</p>
<div class="choix" role="group" aria-label="Couleurs">${Object.entries(ACCORDS).map(([k, a], i) => `<button data-c="${k}" aria-pressed="${!i}">${i + 1}. ${a[0]}</button>`).join('')}<button data-nuit aria-pressed="false">Nuit</button></div>
<h2 class="serie">Le T et la pousse réunis</h2><div class="liste">${reunis}</div><h2 class="serie">Le T d’arcade seul</h2><div class="liste">${formes}</div>
<h2 class="serie">Toutes les combinaisons, en icône</h2>${tableau}
<h2 class="serie">Les autres pistes</h2><div class="autres">${autres}</div>
</main><script src="/logos.js"></script></body></html>
`)
writeFileSync(new URL('../../public/logos.js', import.meta.url), `const r = document.documentElement
r.dataset.p = 'petrole'
document.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
  r.dataset.p = b.dataset.c
  document.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
}))
const n = document.querySelector('[data-nuit]')
n.addEventListener('click', () => { const nuit = r.dataset.t !== 'nuit'; if (nuit) r.dataset.t = 'nuit'; else delete r.dataset.t; n.setAttribute('aria-pressed', String(nuit)) })
`)
