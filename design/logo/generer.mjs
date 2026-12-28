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
/** Dix pétales autour d'une étoile à dix branches : la rosace des girih. */
const rosace = () => Array.from({ length: 10 }, (_, i) => { const a = rad(i * 36 - 90), p = (r, d) => pt(r, a + rad(d)).join(' ')
  return `<path d="M${p(13.5, 0)}L${p(18, 12.5)}L${p(25.5, 11)}L${p(30, 0)}L${p(25.5, -11)}L${p(18, -12.5)}Z" fill="P"/>` }).join('') +
  `<path d="M${Array.from({ length: 20 }, (_, i) => pt(i % 2 ? 11.4 : 6.4, rad(i * 18 - 90)).join(' ')).join('L')}Z" fill="S"/>`

/** Deuxième série : art islamique, savoir, enseignement. */
export const SERIE2 = {
  arcade: { nom: 'Le T d’arcade', idee: 'Entre deux arches, la colonne dessine un T. L’initiale de Taleem est déjà dans l’architecture.',
    svg: `<path d="M5 7H59V25.4A12.5 12.5 0 0 0 38.5 34.5V52.5H43V59H21V52.5H25.5V34.5A12.5 12.5 0 0 0 5 25.4Z" fill="P"/><rect x="21" y="34.5" width="22" height="4.6" rx="1" fill="S"/>` },
  alif: { nom: 'L’alif', idee: 'La première lettre de l’alphabet, dans son cercle. Au Xe siècle, Ibn Muqla mesurait toutes les autres lettres d’après elle, en comptant des points de calame.',
    svg: `<circle cx="32" cy="32" r="26.5" fill="none" stroke="P" stroke-width="4.6"/><path d="M26.5 12.5L35.6 18C34.4 28 34.6 38 37 46.5L30.4 52C28.2 39 28.4 26 26.5 12.5Z" fill="P"/><path d="M46 25.4L52 31.4L46 37.4L40 31.4Z" fill="S"/>` },
  rehal: { nom: 'Le lutrin', idee: 'Le rehal, ce support de bois croisé où l’on pose le livre pour lire et enseigner.',
    svg: `<path d="M11 29.5L45 58.5M53 29.5L19 58.5" stroke="P" stroke-width="6.4"/><path d="M32 33.5C27 25 18 21.5 6 23.5V14C18 12 27 15.5 32 23C37 15.5 46 12 58 14V23.5C46 21.5 37 25 32 33.5Z" fill="S"/>` },
  astrolabe: { nom: 'L’astrolabe', idee: 'L’instrument des savants pour lire l’heure et les étoiles. Le savoir qu’on tient dans la main.',
    svg: `<path d="M24.5 12.5L32 3L39.5 12.5Z" fill="P"/><circle cx="32" cy="36" r="22.6" fill="none" stroke="P" stroke-width="5"/><circle cx="32" cy="30.5" r="10.6" fill="none" stroke="P" stroke-width="3"/><path d="M17.5 50.5L46.5 21.5" stroke="S" stroke-width="4"/><circle cx="32" cy="36" r="3.6" fill="P"/>` },
  lampe: { nom: 'La lampe', idee: 'La lampe de verre émaillé des mosquées et des écoles : la lumière, depuis toujours l’image du savoir.',
    svg: `<path d="M14 6H50L41 22.5C49 25.5 53.5 31.5 53.5 38C53.5 46 46.5 51.5 38.5 53L43 59.5H21L25.5 53C17.5 51.5 10.5 46 10.5 38C10.5 31.5 15 25.5 23 22.5Z" fill="P"/><path d="${etoile8(9.4, 32, 38)}" fill="S"/>` },
  reliure: { nom: 'La reliure', idee: 'Le livre des bibliothèques d’Orient, avec son rabat en pointe et son médaillon en amande.',
    svg: `<path d="M7 9.5A3.5 3.5 0 0 1 10.5 6H42V58H10.5A3.5 3.5 0 0 1 7 54.5Z" fill="P"/><path d="M45 6H49.5L59 32L49.5 58H45Z" fill="P"/><path d="M24.5 15.5C27 20 33.5 24.5 33.5 32C33.5 39.5 27 44 24.5 48.5C22 44 15.5 39.5 15.5 32C15.5 24.5 22 20 24.5 15.5Z" fill="S"/>` },
  rosace: { nom: 'La rosace', idee: 'L’étoile à dix branches des motifs persans, construite à la règle et au compas. L’art et les maths ensemble.', svg: rosace() },
  pousse: { nom: 'La pousse', idee: 'Deux feuilles d’arabesque sortent d’un livre ouvert : ce qu’on apprend grandit.',
    svg: `<path d="M31 43C18 41 9.5 29 12.5 13C17 17 20.5 17.5 23 17C28.5 24 31.5 33 31 43Z" fill="P"/><path d="M34.5 43C33.5 33 38.5 23.5 51.5 20.5C50.5 25.5 51.5 28 53 30C49 38 42.5 42.5 34.5 43Z" fill="S"/><path d="M32 60C26 53.5 17 51.5 6 52.5V45.5C17 44.5 27 46 32 51C37 46 47 44.5 58 45.5V52.5C47 51.5 38 53.5 32 60Z" fill="P"/>` },
}
/** Le bras du T en feuille : dessous, l'arc de l'arcade ; dessus, un bord presque plat qui file en pointe. */
const BRAS = 'M30.7 36.6V10.5C24 6.6 13 5.4 3.5 7.4C4.8 13 7.4 18.4 12.6 18.5A12.5 12.5 0 0 1 23.4 36.6Z', BRAS_D = 'M33.3 36.6V10.5C40 6.6 51 5.4 60.5 7.4C59.2 13 56.6 18.4 51.4 18.5A12.5 12.5 0 0 0 40.6 36.6Z'
const NERVURE = '<path d="M27 32C26.6 22 20.5 14 11 10.4" stroke="F" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M37 32C37.4 22 43.5 14 53 10.4" stroke="F" stroke-width="1.9" fill="none" stroke-linecap="round"/>'
/** Le T et la pousse réunis (28/12/2026) : Faiz hésite entre les deux. */
export const MARIAGE = {
  feuilles: { nom: 'Le T qui pousse', idee: 'Les deux bras du T sont deux feuilles, une pétrole et une dorée. Dessous, on garde les arches.', svg: `<path d="${BRAS}" fill="P"/><path d="${BRAS_D}" fill="S"/><path d="M22 39.4H42V43.4H38V53H42.5V58.4H21.5V53H26V43.4H22Z" fill="P"/>` },
  nervures: { nom: 'Avec les nervures', idee: 'Le même, avec une nervure dans chaque feuille : l’idée se lit plus vite en grand.', svg: `<path d="${BRAS}" fill="P"/><path d="${BRAS_D}" fill="S"/>${NERVURE}<path d="M22 39.4H42V43.4H38V53H42.5V58.4H21.5V53H26V43.4H22Z" fill="P"/>` },
  livre: { nom: 'Sur un livre', idee: 'La tige du T sort d’un livre ouvert, comme dans la pousse.', svg: `<path d="${BRAS}" fill="P"/><path d="${BRAS_D}" fill="S"/><path d="M26.4 39.4H37.6V47.6C43 45 50 44.4 58 45.4V52.2C47.5 51.2 38 53.6 32 60C26 53.6 16.5 51.2 6 52.2V45.4C14 44.4 21 45 26.4 47.6Z" fill="P"/>` },
}

/** Le T d'arcade (choisi le 28/12/2026) : les formes à comparer. L'arc outrepassé a son centre en (51,5 ; 31), rayon 12,5. */
const PIED = 'M26.5 41.6H37.5V53H42V58.4H22V53H26.5Z', CHAPITEAU = '<path d="M20.8 37.2H43.2L41.4 41.8H22.6Z" fill="S"/>'
const FER = 'M5 7.6H59V21A12.5 12.5 0 0 0 40.67 37.25H23.33A12.5 12.5 0 0 0 5 21Z'
const pierres = () => [1, -1].flatMap(c => [1, 3, 5].map(i => {
  const p = (r, d) => { const [x, y] = pt(r, rad(d), 51.5, 31); return `${f(c > 0 ? x : 64 - x)} ${y}` }, a = 150 + i * 20.8, b = a + 20.8, s = c > 0 ? 1 : 0
  return `<path d="M${p(17.4, a)}A17.4 17.4 0 0 ${s} ${p(17.4, b)}L${p(12.4, b)}A12.4 12.4 0 0 ${1 - s} ${p(12.4, a)}Z" fill="S"/>`
})).join('')
export const ARCADES = {
  fer: { nom: 'Arcs en fer à cheval', idee: 'Les arcs se resserrent vers la colonne, comme à Cordoue. Le T est plus fin et plus élégant.', svg: `<path d="${FER}${PIED}" fill="P"/>${CHAPITEAU}` },
  brise: { nom: 'Arcs brisés', idee: 'Des arcs en pointe, comme au Caire ou à Ispahan. Plus vif, plus graphique.',
    svg: `<path d="M5 7.6H59V23.72A19 19 0 0 0 51 18.15A19 19 0 0 0 38.5 36V53H42.5V58.4H21.5V53H25.5V36A19 19 0 0 0 13 18.15A19 19 0 0 0 5 23.72Z" fill="P"/><path d="M21.5 36H42.5V40.6H21.5Z" fill="S"/>` },
  pierres: { nom: 'Pierres alternées', idee: 'Les mêmes arcs, avec les pierres de deux couleurs. Plus riche en grand, plus chargé en petit.', svg: `<path d="${FER}${PIED}" fill="P"/>${pierres()}${CHAPITEAU}` },
  livre: { nom: 'Le T et le livre', idee: 'La colonne repose sur un livre ouvert : l’enseignement se voit tout de suite.',
    svg: `<path d="M5 4.6H59V18A12.5 12.5 0 0 0 40.67 34.25H23.33A12.5 12.5 0 0 0 5 18Z" fill="P"/><path d="M20.8 34.2H43.2L41.4 38.6H22.6Z" fill="S"/><path d="M26.5 38.6H37.5V47.4C43 44.6 50 44 58 45V52C47.5 51 38 53.4 32 60C26 53.4 16.5 51 6 52V45C14 44 21 44.6 26.5 47.4Z" fill="P"/>` },
  jour: { nom: 'Jour et nuit', idee: 'Le T apparaît entre deux portes, l’une dorée, l’autre claire : le jour et la nuit, comme ton bouton.', plein: true,
    svg: `<rect width="64" height="64" rx="13" fill="P"/><path d="${arc(17.4, 28.5, 10.4, 54, 32)}" fill="S"/><path d="${arc(46.6, 28.5, 10.4, 54, 32)}" fill="C"/>` },
}
export const remplir = (svg, p, s, fond) => svg.replace(/"P"/g, `"${p}"`).replace(/"S"/g, `"${s}"`).replace(/"F"/g, `"${fond}"`).replace(/"C"/g, '"#FDFBF5"')
if (process.argv[1] === new URL(import.meta.url).pathname)
  for (const [k, l] of Object.entries({ ...LOGOS, ...SERIE2, ...Object.fromEntries(Object.entries(ARCADES).map(([k, l]) => [`t-${k}`, l])), ...Object.fromEntries(Object.entries(MARIAGE).map(([k, l]) => [`pousse-${k}`, l])) })) writeFileSync(new URL(`${k}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${remplir(l.svg, '#2348B8', '#E0A526', '#FFFFFF')}</svg>\n`)
