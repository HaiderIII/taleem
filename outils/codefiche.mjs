/**
 * Le code de la fiche, apposé sur chaque page du PDF au moment de la publication : un QR
 * code dans le cadre bleu du haut (« TALEEM:<code>:<feuille> ») et le code en clair en bas à droite. Le
 * bénévole photographie la fiche faite, le site la reconnaît (voir shared/code.ts).
 * La place est réservée par latex/taleem.cls (carré blanc du cadre, rien à droite du pied).
 */
import { randomInt } from 'node:crypto'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'

export const ALPHABET_CODE = 'ACDEFHJKMNPRTUVWXY3479'  // le même que shared/code.ts
export const nouveauCode = () => Array.from({ length: 5 }, () => ALPHABET_CODE[randomInt(ALPHABET_CODE.length)]).join('')

/** Les fiches qu'on rapporte pour les photographier ; les autres restent chez l'élève. */
export const TYPES_A_CODE = ['exercices', 'jeu', 'quiz', 'evaluation', 'melange', 'decouverte', 'controle']

const MM = 72 / 25.4

/** Dessine un QR code (texte) : coin haut gauche en (x, yHaut), côté en points. */
function dessinerQr(page, texte, x, yHaut, cote) {
  const qr = QRCode.create(texte, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size, modules = qr.modules.data, m = cote / n
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (modules[r * n + c]) page.drawRectangle({ x: x + c * m, y: yHaut - (r + 1) * m, width: m + 0.05, height: m + 0.05, color: rgb(0, 0, 0) })
    }
  }
}

/**
 * Le PDF (octets) avec le code sur chaque feuille. Feuille 1 : le QR code de l'adresse
 * /f/<code> dans le carré blanc du cadre d'en-tête (latex/taleem.cls). Feuilles suivantes :
 * un petit QR code « TALEEM:<code>:<feuille> » en haut à droite, dans la marge. Chaque
 * feuille : « Code XXXXX · feuille 2/3 » en bas à droite. Le site range ainsi les photos
 * dans l'ordre des feuilles, quel que soit l'ordre d'envoi.
 */
export async function marquerPdf(octets, code, url) {
  const pdf = await PDFDocument.load(octets)
  const police = await pdf.embedFont(StandardFonts.CourierBold)
  const encre = rgb(0.08, 0.12, 0.22)
  const pages = pdf.getPages()
  pages.forEach((page, i) => {
    const { width, height } = page.getSize()
    // Le QR code ne porte que le code et la feuille (21 × 21 carrés) : bien plus gros carrés qu'avec
    // l'adresse du site, lisible sur une photo de toute la page prise au téléphone.
    if (i === 0) dessinerQr(page, `TALEEM:${code}:1`, width - 16 * MM - 4 * MM - 20 * MM, height - 25 * MM, 20 * MM)
    else dessinerQr(page, `TALEEM:${code}:${i + 1}`, width - 16 * MM - 15 * MM, height - 4.5 * MM, 15 * MM)
    const texte = pages.length > 1 ? `Code ${code} · feuille ${i + 1}/${pages.length}` : `Code ${code}`, taille = 10
    page.drawText(texte, { x: width - 16 * MM - police.widthOfTextAtSize(texte, taille), y: 5.2 * MM, size: taille, font: police, color: encre })
  })
  return pdf.save()
}
