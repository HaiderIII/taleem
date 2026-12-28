/**
 * Les propositions de logo (28/12/2026) : `node design/logo/generer.mjs` écrit un SVG par piste.
 * Repère 64 × 64. P : la couleur principale, S : l'accent, F : ce qui passe derrière (le fond).
 */
import { writeFileSync } from 'node:fs'
const f = x => Number(x.toFixed(2)), pt = (r, a, cx = 32, cy = 32) => [f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a))]
const rad = d => (d * Math.PI) / 180
/** L'étoile à huit branches : deux carrés croisés (contour). */
export const etoile8 = (R, cx = 32, cy = 32, tour = 0) => {
  const r = (R * Math.cos(rad(45))) / Math.cos(rad(22.5))
  return 'M' + Array.from({ length: 16 }, (_, i) => pt(i % 2 ? r : R, rad(i * 22.5 - 90 + tour), cx, cy).join(' ')).join('L') + 'Z'
}
/** Une ouverture en arc outrepassé (fer à cheval) : le cercle descend `d` degrés sous son diamètre, puis les montants. */
export const arc = (cx, cy, r, bas, d = 32) => {
  const [x1, y1] = pt(r, rad(180 - d), cx, cy), [x2] = pt(r, rad(d), cx, cy)
  return `M${x1} ${bas}V${y1}A${r} ${r} 0 1 1 ${x2} ${y1}V${bas}Z`
}

/** L'entrelacs : deux carrés tressés, chacun passant dessus puis dessous. */
function entrelacs(R, w, jeu) {
  const s = []
  for (const k of [0, 1]) {
    const S = [0, 1, 2, 3].map(i => pt(R, rad(i * 90 + 45 * k - 90)))
    for (let i = 0; i < 4; i++) {
      const [a, b] = [S[i], S[(i + 1) % 4]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), au = t => [f(a[0] + (b[0] - a[0]) * t), f(a[1] + (b[1] - a[1]) * t)]
      // Les deux croisements d'un côté : à (√2 − 1)/√2 ≈ 0,293 de chaque bout. Dessus au premier, dessous au second.
      const u = 1 - (Math.SQRT2 - 1) / Math.SQRT2, g = jeu / L
      s.push(`M${a.join(' ')}L${au(u - g).join(' ')}`, `M${au(u + g).join(' ')}L${b.join(' ')}`)
    }
  }
  return `<path d="${s.join('')}" fill="none" stroke="P" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="miter"/>` +
    [0, 1].flatMap(k => [0, 1, 2, 3].map(i => { const [x, y] = pt(R, rad(i * 90 + 45 * k - 90)); return `<rect x="${f(x - w / 2)}" y="${f(y - w / 2)}" width="${w}" height="${w}" fill="P" transform="rotate(${45 * (1 - k)} ${x} ${y})"/>` })).join('')
}

const livre = (y, l, h, creux, e) => `M32 ${y + creux}C${32 - l * .35} ${y - 1} ${32 - l * .7} ${y - 1.5} ${32 - l} ${y}V${y + h}C${32 - l * .7} ${y + h - 1.5} ${32 - l * .35} ${y + h - 1} 32 ${y + h + creux}C${32 + l * .35} ${y + h - 1} ${32 + l * .7} ${y + h - 1.5} ${32 + l} ${y + h}V${y}C${32 + l * .7} ${y - 1.5} ${32 + l * .35} ${y - 1} 32 ${y + creux}Z${e ?? ''}`

export const LOGOS = {
  porte: { nom: 'La porte', idee: 'L’arc outrepassé de Cordoue dans son cadre, et une étoile qui attend derrière. On entre pour apprendre.',
    svg: `<rect x="6" y="4" width="52" height="56" rx="3" fill="P"/><path d="${arc(32, 29, 16.5, 61, 34)}" fill="F"/><path d="${etoile8(8.6, 32, 29)}" fill="S"/>` },
  plume: { nom: 'L’arc-plume', idee: 'Un arc brisé andalou qui est aussi une plume de calligraphe. L’architecture et l’écriture en une seule forme.',
    svg: `<path d="M32 3C36 14 51 21 51 34C51 41 47.5 45 45 49H19C16.5 45 13 41 13 34C13 21 28 14 32 3Z" fill="P"/><path d="M32 12V33" stroke="F" stroke-width="2.6"/><circle cx="32" cy="35" r="4.4" fill="F"/><rect x="17" y="53" width="30" height="6.5" rx="1" fill="S"/>` },
  ta: { nom: 'Le ت-livre', idee: 'La lettre tâ’, première de تعلیم : le livre ouvert fait son corps, deux losanges de calame font ses points.',
    svg: `<path d="M7 25V43C17 41.5 27 43.5 32 50.5C37 43.5 47 41.5 57 43V25" fill="none" stroke="P" stroke-width="7" stroke-linejoin="miter"/><path d="M24.6 12.4L31 18.8L24.6 25.2L18.2 18.8Z" fill="S"/><path d="M39.4 12.4L45.8 18.8L39.4 25.2L33 18.8Z" fill="S"/>` },
  khatam: { nom: 'L’étoile-livre', idee: 'L’étoile à huit branches des zelliges, avec un livre ouvert découpé en son cœur.',
    svg: `<path d="${etoile8(29)}" fill="P"/><path d="${livre(24, 14, 15, 3)}" fill="F"/><path d="M32 27V42" stroke="P" stroke-width="2.4"/>` },
  entrelacs: { nom: 'L’entrelacs', idee: 'Deux carrés tressés, l’un par-dessus l’autre : les bénévoles et les élèves. Au centre, l’étoile.',
    svg: entrelacs(28, 4, 6.4) + `<path d="${etoile8(8.8)}" fill="S"/>` },
  mezquita: { nom: 'Les arches', idee: 'L’arc aux pierres alternées de la mosquée-cathédrale de Cordoue, posé sur un livre ouvert.',
    svg: (() => {
      const n = 7, d0 = 180 - 30, d1 = 360 + 30, R = 24, r = 13, cy = 27.5, s = []
      for (let i = 0; i < n; i++) { const a = rad(d0 + ((d1 - d0) * i) / n), b = rad(d0 + ((d1 - d0) * (i + 1)) / n), [p1, p2, p3, p4] = [pt(R, a, 32, cy), pt(R, b, 32, cy), pt(r, b, 32, cy), pt(r, a, 32, cy)]
        s.push(`<path d="M${p1.join(' ')}A${R} ${R} 0 0 1 ${p2.join(' ')}L${p3.join(' ')}A${r} ${r} 0 0 0 ${p4.join(' ')}Z" fill="${i % 2 ? 'S' : 'P'}"/>`) }
      return s.join('') + `<path d="M32 60C26 53 17 51 6 52V44.5C17 43.5 27 45 32 50.5C37 45 47 43.5 58 44.5V52C47 51 38 53 32 60Z" fill="P"/>`
    })() },
}
export const remplir = (svg, p, s, fond) => svg.replace(/"P"/g, `"${p}"`).replace(/"S"/g, `"${s}"`).replace(/"F"/g, `"${fond}"`)
if (process.argv[1] === new URL(import.meta.url).pathname)
  for (const [k, l] of Object.entries(LOGOS)) writeFileSync(new URL(`${k}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${remplir(l.svg, '#2348B8', '#E0A526', '#FFFFFF')}</svg>\n`)
