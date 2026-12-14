import { lireQr } from '../../shared/code'

/**
 * Le code d'une fiche, lu dans la photo de la page (le QR code en haut à droite) ; null
 * si on ne le trouve pas. D'abord la photo entière, puis chaque quart en plus grand : une
 * page prise de travers, à l'envers ou de loin se lit quand même (essayé jusqu'à 15° et flou).
 */
export async function lireCodePhoto(fichier: File): Promise<{ code: string; feuille: number } | null> {
  const { default: jsQR } = await import('jsqr')
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const essayer = (x: number, y: number, l: number, h: number, cote: number) => {
    const e = Math.min(1, cote / Math.max(l, h))
    canvas.width = Math.round(l * e); canvas.height = Math.round(h * e)
    ctx.drawImage(image, x, y, l, h, 0, 0, canvas.width, canvas.height)
    const r = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
    return r ? lireQr(r.data) : null
  }
  try {
    const { width: l, height: h } = image
    const entier = essayer(0, 0, l, h, 2000)
    if (entier) return entier
    // Le coin haut droit d'abord (photo droite), puis les autres (photo tournée).
    for (const [x, y] of [[l / 2, 0], [0, h / 2], [l / 2, h / 2], [0, 0]]) {
      const code = essayer(Math.floor(x), Math.floor(y), Math.ceil(l / 2), Math.ceil(h / 2), 1400)
      if (code) return code
    }
    return null
  } finally { image.close() }
}
