/** Les icônes du site à partir du logo : `node design/logo/icones.mjs <chemin de playwright/index.mjs>` (SVG, et PNG pour iPhone et Android). */
import { writeFileSync } from 'node:fs'
const { chromium } = await import(process.argv[2] ?? 'playwright')
const dessin = (p, s) => `<path d="M30.6 42.6C15.6 40.4 7.6 27 11 7.6C24.8 13.4 34 26.6 30.6 42.6Z" fill="${p}"/><path d="M34.8 42.6C33 30.6 40 19.6 55.6 16.8C57 31.4 48.4 41.4 34.8 42.6Z" fill="${s}"/><path d="M32 60.3C26 53.8 17 51.8 6 52.8V45.8C17 44.8 27 46.3 32 51.3C37 46.3 47 44.8 58 45.8V52.8C47 51.8 38 53.8 32 60.3Z" fill="${p}"/>`
/** `part` : la place du dessin dans le carré ; `rayon` : les coins (0 : le téléphone les arrondit lui-même). */
const icone = (part, rayon) => { const d = (64 * (1 - part)) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rayon}" fill="#0F5C66"/><g transform="translate(${d.toFixed(2)} ${(d - 1.4).toFixed(2)}) scale(${part})">${dessin('#FDFBF5', '#EBBC48')}</g></svg>` }
const pub = n => new URL(`../../public/${n}`, import.meta.url)
writeFileSync(pub('icon.svg'), icone(.76, 14) + '\n')
writeFileSync(new URL('logo.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${dessin('#0F5C66', '#D49A2A')}</svg>\n`)
const b = await chromium.launch()
for (const [nom, t, part, rayon] of [['apple-touch-icon.png', 180, .7, 0], ['icon-192.png', 192, .76, 14], ['icon-512.png', 512, .76, 14], ['icon-maskable-512.png', 512, .58, 0]]) {
  const p = await b.newPage({ viewport: { width: t, height: t } })
  await p.setContent(`<style>body{margin:0}svg{display:block;width:${t}px;height:${t}px}</style>${icone(part, rayon)}`)
  writeFileSync(pub(nom), await p.screenshot({ omitBackground: true })); await p.close()
}
await b.close()
