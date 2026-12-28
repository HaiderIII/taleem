/** La page de comparaison (public/logos.html), le temps de choisir : `node design/logo/page.mjs`. */
import { writeFileSync } from 'node:fs'
import { LOGOS } from './generer.mjs'
const couleurs = (svg, p, s, f) => svg.replace(/fill="P"/g, `style="fill:${p}"`).replace(/fill="S"/g, `style="fill:${s}"`).replace(/fill="F"/g, `style="fill:${f}"`).replace(/stroke="P"/g, `style="stroke:${p}"`).replace(/stroke="F"/g, `style="stroke:${f}"`)
const dessin = (l, t, p = 'var(--p)', s = 'var(--s)', f = 'var(--f)') => `<svg width="${t}" height="${t}" viewBox="0 0 64 64" aria-hidden="true">${couleurs(l.svg, p, s, f)}</svg>`
// L'icône du téléphone : le fond plein, le dessin en clair. La porte remplit tout le carré.
const icone = (k, l, t) => k === 'porte'
  ? `<span class="icone" style="width:${t}px;height:${t}px"><svg width="${t}" height="${t}" viewBox="8 4 48 48">${couleurs(l.svg.replace(/<rect[^>]*>/, '<rect width="64" height="64" fill="P"/>'), 'var(--plein)', 'var(--s)', '#fff')}</svg></span>`
  : `<span class="icone" style="width:${t}px;height:${t}px">${dessin(l, Math.round(t * .72), '#fff', 'var(--s-clair)', 'var(--plein)')}</span>`
const AVIS = {
  porte: 'Mon premier choix : on la reconnaît même toute petite, et elle dit l’Andalousie et l’école sans un mot.',
  plume: 'Mon deuxième choix : la plus originale, et la plus calme.',
  ta: 'La plus personnelle. De loin, elle peut faire penser à un sourire : à toi de voir si ça te plaît.',
  khatam: 'Solide et lisible, mais plus attendue.',
  entrelacs: 'La plus décorative, très belle en grand. En tout petit, la tresse se perd.',
  mezquita: 'La plus proche d’un vrai monument. C’est aussi la moins sobre.',
}
const blocs = Object.entries(LOGOS).map(([k, l], i) => `
<section>
  <h2>${i + 1}. ${l.nom}</h2>
  <p>${l.idee}</p>
  <div class="grille">
    <div class="grand">${dessin(l, 200)}</div>
    <div class="usages">
      <div class="entete">${dessin(l, 40)}<b>Taleem</b></div>
      <div class="ligne">${icone(k, l, 84)}${icone(k, l, 48)}${dessin(l, 32)}${dessin(l, 20)}</div>
    </div>
  </div>
  <p class="avis">${AVIS[k]}</p>
</section>`).join('')
writeFileSync(new URL('../../public/logos.html', import.meta.url), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Logos à comparer · Taleem</title>
<style>
@font-face{font-family:Geist;src:url(/fonts/geist-variable.woff2) format('woff2');font-weight:100 900}
:root{--p:#2348B8;--s:#E0A526;--plein:#2348B8;--s-clair:#FFD43B;--f:#fff;--encre:#141E38;--doux:#4A546E;--trait:#dfe3ee}
[data-p=azulejo]{--p:#17567A;--s:#C9782B;--plein:#17567A;--s-clair:#F0B35C}
[data-p=alhambra]{--p:#A2492B;--s:#1F6B5A;--plein:#A2492B;--s-clair:#F3D9A4}
[data-p=jardin]{--p:#1D5F4C;--s:#D09A2C;--plein:#1D5F4C;--s-clair:#F1C75B}
[data-t=nuit]{--f:#10141F;--encre:#E8ECF6;--doux:#B0B9CF;--trait:#2b3348;--p:#8AAAFF;--s:#E9B949}
[data-t=nuit][data-p=azulejo]{--p:#7CC0E4;--s:#E9A05A}[data-t=nuit][data-p=alhambra]{--p:#EE9A7A;--s:#6FC7B0}[data-t=nuit][data-p=jardin]{--p:#7CCBB0;--s:#E9BE5A}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--encre);font:400 16px/1.55 Geist,system-ui,sans-serif}
main{max-width:1180px;margin:auto;padding:32px clamp(20px,5vw,64px) 80px}h1{font-size:30px;line-height:1.15;letter-spacing:-.03em;margin:0 0 8px}h2{font-size:20px;margin:0}p{margin:6px 0;color:var(--doux);max-width:62ch}
.choix{position:sticky;top:0;z-index:2;background:var(--f);padding:12px 0;display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--trait);margin-bottom:8px}
button{min-height:44px;padding:0 14px;border-radius:6px;border:1px solid var(--trait);background:transparent;color:var(--encre);font:600 15px Geist,system-ui,sans-serif;cursor:pointer}button[aria-pressed=true]{background:var(--encre);color:var(--f)}
.liste{display:grid;gap:0 56px}@media(min-width:900px){.liste{grid-template-columns:1fr 1fr}}
section{padding:32px 0;border-bottom:1px solid var(--trait)}.grille{display:flex;flex-wrap:wrap;gap:28px;align-items:center;margin:20px 0 14px}.usages{display:grid;gap:22px}.entete{display:flex;align-items:center;gap:12px}.entete b{font-size:26px;letter-spacing:-.025em;font-weight:600}
.ligne{display:flex;align-items:center;gap:16px}.icone{display:inline-flex;align-items:center;justify-content:center;border-radius:23%;overflow:hidden;background:var(--plein)}.avis{color:var(--encre)}
</style></head><body><main>
<h1>Six logos pour Taleem</h1><p>Chaque piste en grand, à côté du nom, en icône de téléphone et en tout petit. Change les couleurs et passe en nuit pour comparer.</p>
<div class="choix" role="group" aria-label="Couleurs"><button data-c="" aria-pressed="true">Couleurs du site</button><button data-c="azulejo" aria-pressed="false">Azulejo</button><button data-c="alhambra" aria-pressed="false">Terre de l’Alhambra</button><button data-c="jardin" aria-pressed="false">Jardin</button><button data-nuit aria-pressed="false">Nuit</button></div>
<div class="liste">${blocs}</div></main><script src="/logos.js"></script></body></html>
`)
writeFileSync(new URL('../../public/logos.js', import.meta.url), `const r = document.documentElement
document.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.c) r.dataset.p = b.dataset.c; else delete r.dataset.p
  document.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
}))
const n = document.querySelector('[data-nuit]')
n.addEventListener('click', () => { const nuit = r.dataset.t !== 'nuit'; if (nuit) r.dataset.t = 'nuit'; else delete r.dataset.t; n.setAttribute('aria-pressed', String(nuit)) })
`)
