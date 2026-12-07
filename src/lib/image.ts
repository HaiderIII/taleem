/**
 * Réduit une photo de copie sur le téléphone avant l'envoi : 1600 px au plus grand
 * côté, JPEG qualité 0,8. Une page photographiée passe de 3-5 Mo à 200-400 Ko,
 * et reste lisible par Claude.
 */
export async function reduirePhoto(fichier: File, cote = 1600, qualite = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(fichier, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const echelle = Math.min(1, cote / Math.max(bitmap.width, bitmap.height))
  const l = Math.round(bitmap.width * echelle), h = Math.round(bitmap.height * echelle)
  const canvas = document.createElement('canvas')
  canvas.width = l; canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Impossible de préparer la photo.')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, l, h)
  ctx.drawImage(bitmap, 0, 0, l, h)
  bitmap.close()
  const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, 'image/jpeg', qualite))
  if (!blob) throw new Error('Impossible de préparer la photo.')
  return blob
}
