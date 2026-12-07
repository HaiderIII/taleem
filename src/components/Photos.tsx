import { useEffect, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import { Button, Erreur, cx } from './ui'
import { reduirePhoto } from '../lib/image'
import { PHOTO_MAX_OCTETS } from '../../shared/scolaire'

/**
 * Prendre ou choisir des photos : réduites sur le téléphone (≈ 200-400 Ko), puis
 * envoyées une à une par `envoyer`, qui reçoit un fichier JPEG prêt pour un FormData.
 */
export function AjoutPhotos({ libelle, envoyer, onFini, variant = 'primary', desactive = false }: {
  libelle: string
  desactive?: boolean
  envoyer: (photo: File) => Promise<unknown>
  onFini: () => void
  variant?: 'primary' | 'secondary'
}) {
  const entree = useRef<HTMLInputElement>(null)
  const [avancee, setAvancee] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function partir(fichiers: FileList | null) {
    if (!fichiers?.length) return
    setErreur(null)
    const liste = [...fichiers]
    for (const [i, f] of liste.entries()) {
      setAvancee(liste.length > 1 ? `Photo ${i + 1} sur ${liste.length}…` : 'Envoi…')
      try {
        const blob = await reduirePhoto(f)
        if (blob.size > PHOTO_MAX_OCTETS) throw new Error('photo trop lourde même réduite.')
        await envoyer(new File([blob], 'photo.jpg', { type: 'image/jpeg' }))
      } catch (e) {
        setErreur(`Photo ${i + 1} : ${(e as Error).message}`)
      }
    }
    setAvancee(null)
    if (entree.current) entree.current.value = ''
    onFini()
  }

  return (
    <div className="space-y-2">
      <input ref={entree} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden
        onChange={e => void partir(e.target.files)} />
      <Button variant={variant} onClick={() => entree.current?.click()} disabled={!!avancee || desactive}>
        <Camera size={18} aria-hidden /> {avancee ?? libelle}
      </Button>
      {erreur && <Erreur>{erreur}</Erreur>}
    </div>
  )
}

/** Une rangée de vignettes ; un appui ouvre la photo en grand dans un nouvel onglet. */
export function Vignettes({ urls, petit = false }: { urls: { url: string; alt: string }[]; petit?: boolean }) {
  if (!urls.length) return null
  return (
    <ul className="flex flex-wrap gap-2">
      {urls.map(u => (
        <li key={u.url}>
          <a href={u.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-line/15 transition-transform duration-court hover:-translate-y-px">
            <img src={u.url} alt={u.alt} loading="lazy" className={cx('object-cover', petit ? 'h-20 w-16' : 'h-32 w-24')} />
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * Des photos gardées sur le téléphone avant l'envoi (réduites tout de suite) : vignettes
 * avec une croix pour en retirer une, et le bouton pour en prendre d'autres.
 */
export function PhotosLocales({ photos, onChange, libelle, encore }: {
  photos: File[]; onChange: (p: File[]) => void; libelle: string; encore: string
}) {
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    const u = photos.map(p => URL.createObjectURL(p))
    setUrls(u)
    return () => u.forEach(x => URL.revokeObjectURL(x))
  }, [photos])
  // Les photos d'un même choix arrivent une à une : on les ajoute toutes à la fin.
  const ajout = useRef<File[]>([])
  return (
    <div className="space-y-3">
      {urls.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {urls.map((u, i) => (
            <li key={u} className="relative">
              <img src={u} alt={`Photo ${i + 1}`} className="h-32 w-24 rounded-lg border border-line/15 object-cover" />
              <button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => onChange(photos.filter((_, j) => j !== i))}
                className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-line/20 bg-card text-ink shadow-sm">
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <AjoutPhotos variant={photos.length ? 'secondary' : 'primary'} libelle={photos.length ? encore : libelle}
        envoyer={async f => { ajout.current.push(f) }} onFini={() => { if (ajout.current.length) onChange([...photos, ...ajout.current.splice(0)]) }} />
    </div>
  )
}
