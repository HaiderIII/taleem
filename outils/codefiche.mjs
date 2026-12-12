/**
 * Le code de la fiche, apposé sur chaque page du PDF au moment de la publication : un QR
 * code dans le cadre bleu du haut (l'adresse /f/<code> du site) et le code en clair en bas à droite. Le
 * bénévole photographie la fiche faite, le site la reconnaît (voir shared/code.ts).
 * La place est réservée par latex/taleem.cls (carré blanc du cadre, rien à droite du pied).
 */
import { randomInt } from 'node:crypto'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'

export const ALPHABET_CODE = 'ACDEFHJKMNPRTUVWXY3479'  // le même que shared/code.ts
export const nouveauCode = () => Array.from({ length: 5 }, () => ALPHABET_CODE[randomInt(ALPHABET_CODE.length)]).join('')

/** Les fiches qu'on rapporte pour les photographier ; les autres restent chez l'élève. */
export const TYPES_A_CODE = ['exercices', 'jeu', 'quiz', 'evaluation', 'melange', 'controle']

const MM = 72 / 25.4

/** Le PDF (octets) avec le code sur chaque page. */
export async function marquerPdf(octets, code, url) {
  const pdf = await PDFDocument.load(octets)
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size, modules = qr.modules.data
  const police = await pdf.embedFont(StandardFonts.CourierBold)
  const encre = rgb(0.08, 0.12, 0.22)
  // Page 1 : le QR code dans le carré blanc du cadre bleu (latex/taleem.cls : 16 mm de marge,
  // carré à 3 mm du haut du cadre, qui commence à 14 mm du haut de la page).
  // Chaque page : le code en clair en bas à droite, à taper si le QR code ne se lit pas.
  pdf.getPages().forEach((page, i) => {
    const { width, height } = page.getSize()
    if (i === 0) {
      const cote = 16 * MM, x0 = width - 16 * MM - 4 * MM - cote, yHaut = height - 18 * MM, m = cote / n
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (modules[r * n + c]) page.drawRectangle({ x: x0 + c * m, y: yHaut - (r + 1) * m, width: m + 0.05, height: m + 0.05, color: rgb(0, 0, 0) })
        }
      }
    }
    const texte = `Code ${code}`, taille = 10
    page.drawText(texte, { x: width - 16 * MM - police.widthOfTextAtSize(texte, taille), y: 5.2 * MM, size: taille, font: police, color: encre })
  })
  return pdf.save()
}
