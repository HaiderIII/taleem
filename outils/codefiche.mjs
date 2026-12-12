/**
 * Le code de la fiche, apposé sur chaque page du PDF au moment de la publication : un QR
 * code en bas à droite (l'adresse /f/<code> du site) et le code en clair à côté. Le
 * bénévole photographie la fiche faite, le site la reconnaît (voir shared/code.ts).
 * La place est réservée par latex/taleem.cls (marge du bas de 24 mm, rien à droite du pied).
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
  for (const page of pdf.getPages()) {
    const { width } = page.getSize()
    const cote = 16 * MM, x0 = width - 16 * MM - cote, y0 = 4 * MM, m = cote / n
    page.drawRectangle({ x: x0 - 2 * MM, y: y0 - 2 * MM, width: cote + 4 * MM, height: cote + 4 * MM, color: rgb(1, 1, 1) })
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (modules[r * n + c]) page.drawRectangle({ x: x0 + c * m, y: y0 + (n - 1 - r) * m, width: m + 0.05, height: m + 0.05, color: rgb(0, 0, 0) })
      }
    }
    const texte = `Code ${code}`, taille = 11
    page.drawText(texte, { x: x0 - 4 * MM - police.widthOfTextAtSize(texte, taille), y: y0 + cote / 2 - taille / 3, size: taille, font: police, color: encre })
  }
  return pdf.save()
}
