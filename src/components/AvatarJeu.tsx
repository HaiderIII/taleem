import { useState } from 'react'
import { ACCESSOIRES, ANIMAUX, ecrireAvatar, lireAvatar, type Accessoire, type Animal } from '../../shared/avatars'
import { Button, cx } from './ui'

/** Où poser l'accessoire sur l'animal (en % de la case). */
const PLACES = {
  chapeau: 'left-[22%] top-[-22%] w-[56%] -rotate-12',
  yeux: 'left-[18%] top-[22%] w-[64%]',
  cou: 'left-[30%] top-[66%] w-[40%]',
}
/** Le pingouin est dessiné en entier : sa tête est plus haut et plus petite. */
const PLACES_PINGOUIN = { chapeau: 'left-[30%] top-[-20%] w-[40%] -rotate-12', yeux: 'left-[33%] top-[12%] w-[34%]', cou: 'left-[38%] top-[34%] w-[24%]' }

/** Une image de profil du quiz : l'animal, et son accessoire par-dessus. */
export default function AvatarJeu({ avatar, taille = 48, className }: { avatar: string | null | undefined; taille?: number; className?: string }) {
  const a = lireAvatar(avatar)
  if (!a) return null
  const acc = a.accessoire ? ACCESSOIRES[a.accessoire] : null
  return (
    <span className={cx('relative inline-block shrink-0', className)} style={{ width: taille, height: taille }} aria-label={`${ANIMAUX[a.animal].nom}${acc ? ` avec ${acc.nom.toLowerCase()}` : ''}`} role="img">
      <img src={`/avatars/${ANIMAUX[a.animal].fichier}.svg`} alt="" className="h-full w-full" draggable={false} />
      {acc && <img src={`/avatars/${acc.fichier}.svg`} alt="" className={cx('absolute', (a.animal === 'pingouin' ? PLACES_PINGOUIN : PLACES)[acc.place])} draggable={false} />}
    </span>
  )
}

/** Changer son image : un animal, puis un accessoire (ou aucun). */
export function ChoixAvatar({ avatar, onChoisir, envoi = false }: { avatar: string | null; onChoisir: (a: string) => void; envoi?: boolean }) {
  const depart = lireAvatar(avatar)
  const [animal, setAnimal] = useState<Animal>(depart?.animal ?? 'lion')
  const [accessoire, setAccessoire] = useState<Accessoire | null>(depart?.accessoire ?? null)
  const choisi = ecrireAvatar({ animal, accessoire })
  const case_ = (oui: boolean) => cx('flex aspect-square items-center justify-center rounded-xl border-2 p-1 transition-colors', oui ? 'border-accent bg-accent/10' : 'border-line/15 bg-card')
  return (
    <div className="space-y-4">
      <div className="flex justify-center"><AvatarJeu avatar={choisi} taille={112} /></div>
      <div>
        <p className="mb-2 text-label font-semibold text-ink">L’animal</p>
        <ul className="grid grid-cols-5 gap-2">
          {(Object.keys(ANIMAUX) as Animal[]).map(x => (
            <li key={x}><button type="button" aria-pressed={animal === x} aria-label={ANIMAUX[x].nom} onClick={() => setAnimal(x)} className={case_(animal === x)}>
              <AvatarJeu avatar={x} taille={40} />
            </button></li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-2 text-label font-semibold text-ink">L’accessoire</p>
        <ul className="grid grid-cols-4 gap-2">
          <li><button type="button" aria-pressed={!accessoire} onClick={() => setAccessoire(null)} className={cx(case_(!accessoire), 'text-body-sm font-semibold text-muted')}>Aucun</button></li>
          {(Object.keys(ACCESSOIRES) as Accessoire[]).map(x => (
            <li key={x}><button type="button" aria-pressed={accessoire === x} aria-label={ACCESSOIRES[x].nom} onClick={() => setAccessoire(x)} className={case_(accessoire === x)}>
              <img src={`/avatars/${ACCESSOIRES[x].fichier}.svg`} alt="" className="h-9 w-9" />
            </button></li>
          ))}
        </ul>
      </div>
      <Button variant="primary" className="w-full" disabled={envoi} onClick={() => onChoisir(choisi)}>{envoi ? 'Enregistrement…' : 'C’est mon image'}</Button>
    </div>
  )
}
