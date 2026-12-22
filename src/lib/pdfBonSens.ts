import type { Carte } from '../../shared/bonSens'
import { MATIERES_BON_SENS } from '../../shared/bonSens'
import { PRONONCIATIONS, SONS } from '../../shared/prononciations'

export interface Paquet { eleve: { prenom: string; initiale: string; classe: string }; cartes: Carte[] }

/** Une couleur par langue pour le bandeau des cartes (pas celles des réponses du quiz). */
const TEINTES: Record<string, [number, number, number]> = {
  anglais: [0.24, 0.35, 0.67], espagnol: [0.72, 0.33, 0.13], allemand: [0.33, 0.33, 0.38],
}
const MM = 72 / 25.4

/**
 * Le PDF du bon sens : une page de règles, puis le paquet de chaque élève (8 cartes par page
 * A4, traits de découpe). Chaque carte : la langue, le mot, sa prononciation, trois définitions A, B, C, « pour
 * <prénom> » (celui qui doit deviner), et la réponse en bas, pour le lecteur.
 * Polices standard (Helvetica) : les caractères hors de leur jeu sont remplacés.
 */
export async function pdfBonSens(paquets: Paquet[], date: string): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  doc.setTitle(`Le bon sens, ${date}`)
  const f = await doc.embedFont(StandardFonts.Helvetica), g = await doc.embedFont(StandardFonts.HelveticaBold), it = await doc.embedFont(StandardFonts.HelveticaOblique)
  const jeu = new Set(f.getCharacterSet())
  const propre = (t: string) => [...t.replace(/[’‘]/g, '\'').replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/ | /g, ' ')].map(ch => jeu.has(ch.codePointAt(0)!) ? ch : '?').join('')
  const lignes = (t: string, police: typeof f, taille: number, largeur: number) => {
    const mots = propre(t).split(/\s+/), l: string[] = []
    let cour = ''
    for (const m of mots) {
      const essai = cour ? `${cour} ${m}` : m
      if (police.widthOfTextAtSize(essai, taille) <= largeur) cour = essai
      else { if (cour) l.push(cour); cour = m }
    }
    if (cour) l.push(cour)
    return l
  }
  const encre = rgb(0.08, 0.12, 0.22), gris = rgb(0.45, 0.48, 0.55)
  const [W, H] = [595.28, 841.89], marge = 12 * MM, ecart = 4 * MM

  // Page 1 : les règles.
  const p0 = doc.addPage([W, H])
  let y = H - 25 * MM
  const ecrire = (t: string, police = f, taille = 12, couleur = encre, avant = 0) => {
    y -= avant
    for (const l of lignes(t, police, taille, W - 50 * MM)) { p0.drawText(l, { x: 25 * MM, y, size: taille, font: police, color: couleur }); y -= taille * 1.45 }
  }
  ecrire('Le bon sens', g, 26)
  ecrire('Un mot, trois définitions : une seule est la bonne.', it, 13, gris, 4)
  ecrire('Comment jouer', g, 15, encre, 14)
  for (const [i, r] of [
    'Découpez les cartes en suivant les pointillés. Chaque carte porte le prénom de l’élève qui doit deviner : c’est son paquet, à son niveau.',
    'On joue à deux (ou en deux équipes). Prends le paquet de l’autre, lis-lui une carte : le mot, puis les définitions A, B et C.',
    'Il choisit une réponse. La bonne est écrite en bas de la carte : ne la montre pas avant qu’il ait répondu.',
    'Bonne réponse : 2 points. Puis c’est à l’autre de lire. Le premier à 10 points gagne.',
    'Après la réponse, relisez ensemble la bonne définition et l’exemple : c’est là qu’on retient le mot.',
  ].entries()) ecrire(`${i + 1}. ${r}`, f, 12, encre, 6)
  ecrire('Variante bluff (à partir de la 4e)', g, 15, encre, 14)
  ecrire('Avant de lire, le lecteur invente une quatrième définition, fausse mais crédible, et la glisse parmi les trois autres. Si l’autre la choisit, le lecteur gagne 1 point. Inventer une fausse définition qui a l’air vraie oblige à bien comprendre le mot.', f, 12, encre, 6)
  ecrire('Bien prononcer', g, 15, encre, 14)
  ecrire('Sous chaque mot, sa prononciation écrite à la française : lis toutes les lettres, et appuie sur la syllabe en MAJUSCULES.', f, 12, encre, 6)
  for (const l of (Object.keys(SONS) as (keyof typeof SONS)[]).filter(x => paquets.some(p => p.cartes.some(k => k.matiere === x))))
    ecrire(`${MATIERES_BON_SENS[l]}. ${SONS[l]}`, f, 11, encre, 4)
  ecrire(`Planche du ${date.split('-').reverse().join('/')} : ${paquets.map(p => `${p.eleve.prenom} ${p.eleve.initiale}.`).join(', ')}`, it, 10, gris, 18)

  // Les cartes : 2 colonnes × 4 rangées par page, chaque élève sur ses propres pages.
  const cw = (W - 2 * marge - ecart) / 2, ch = (H - 2 * marge - 3 * ecart) / 4
  const pointilles = { dashArray: [4, 3], borderColor: rgb(0.6, 0.62, 0.68), borderWidth: 0.8 }
  for (const p of paquets) {
    p.cartes.forEach((k, i) => {
      const page = i % 8 === 0 ? doc.addPage([W, H]) : doc.getPage(doc.getPageCount() - 1)
      const col = i % 2, ran = Math.floor((i % 8) / 2)
      const x = marge + col * (cw + ecart), yh = H - marge - ran * (ch + ecart)
      page.drawRectangle({ x, y: yh - ch, width: cw, height: ch, ...pointilles })
      const [r, v, b] = TEINTES[k.matiere] ?? [0.3, 0.3, 0.3]
      page.drawRectangle({ x: x + 1, y: yh - 17, width: cw - 2, height: 16, color: rgb(r, v, b) })
      page.drawText(propre(`${MATIERES_BON_SENS[k.matiere]} · ${k.classe}`).toUpperCase(), { x: x + 8, y: yh - 12, size: 8, font: g, color: rgb(1, 1, 1) })
      const pour = propre(`pour ${p.eleve.prenom} ${p.eleve.initiale}.`)
      page.drawText(pour, { x: x + cw - 8 - f.widthOfTextAtSize(pour, 8), y: yh - 12, size: 8, font: f, color: rgb(1, 1, 1) })
      // Le mot, aussi grand que la carte le permet.
      let t = 21
      while (t > 12 && g.widthOfTextAtSize(propre(k.mot), t) > cw - 16) t--
      page.drawText(propre(k.mot), { x: x + (cw - g.widthOfTextAtSize(propre(k.mot), t)) / 2, y: yh - 40, size: t, font: g, color: encre })
      const dit = propre(PRONONCIATIONS[k.matiere][k.mot] ?? '')
      if (dit) page.drawText(dit, { x: x + (cw - f.widthOfTextAtSize(dit, 10)) / 2, y: yh - 55, size: 10, font: f, color: rgb(r, v, b) })
      let yy = yh - (dit ? 71 : 58)
      k.choix.forEach((d, j) => {
        const l = lignes(d, f, 10.5, cw - 30)
        page.drawText('ABC'[j], { x: x + 8, y: yy, size: 11, font: g, color: rgb(r, v, b) })
        for (const ligne of l.slice(0, 3)) { page.drawText(ligne, { x: x + 22, y: yy, size: 10.5, font: f, color: encre }); yy -= 13 }
        yy -= 4
      })
      // L'exemple entier, s'il reste la place au-dessus de la réponse ; jamais coupé.
      const ex = k.exemple ? lignes(`Ex. : ${k.exemple}`, it, 7.5, cw - 16) : []
      if (yy - 9 * (ex.length - 1) > yh - ch + 14) for (const ligne of ex) { page.drawText(ligne, { x: x + 8, y: yy, size: 7.5, font: it, color: gris }); yy -= 9 }
      page.drawText(`Réponse : ${'ABC'[k.bonne]}`, { x: x + cw - 8 - g.widthOfTextAtSize(`Réponse : ${'ABC'[k.bonne]}`, 8), y: yh - ch + 7, size: 8, font: g, color: gris })
    })
  }
  const octets = await doc.save()
  return new Blob([octets as BlobPart], { type: 'application/pdf' })
}
