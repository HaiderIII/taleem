import { useState } from 'react'
import { ACCESSOIRES, ANIMAUX, PLACES, accessoiresDe, ecrireAvatar, lireAvatar, type Animal, type Avatar, type Place } from '../../shared/avatars'
import { DessinAvatar } from './avatarDessins'
import { Button, cx } from './ui'

/** Dans les cases d'accessoires, on cadre sur l'endroit où il se porte. */
const ZOOM: Record<Place, string | undefined> = { tete: undefined, yeux: '18 24 64 64', cou: '18 42 64 64' }

const decrire = (a: Avatar) => {
  const acc = [a.tete, a.yeux, a.cou].filter(Boolean).map(x => ACCESSOIRES[x!].nom.toLowerCase())
  return `${ANIMAUX[a.animal].nom}${acc.length ? ` avec ${acc.join(', ')}` : ''}`
}

/** Une image de profil du quiz : l'animal et ce qu'il porte. */
export default function AvatarJeu({ avatar, taille = 48, className }: { avatar: string | null | undefined; taille?: number; className?: string }) {
  const a = lireAvatar(avatar)
  if (!a) return null
  return (
    <span className={cx('inline-block shrink-0', className)} style={{ width: taille, height: taille }} role="img" aria-label={decrire(a)}>
      <DessinAvatar a={a} taille={taille} />
    </span>
  )
}

/**
 * Changer son image : un animal, puis de quoi l'habiller, une chose par place (tête,
 * yeux, cou). Chaque choix est montré sur son propre animal.
 */
export function ChoixAvatar({ avatar, onChoisir, envoi = false }: { avatar: string | null; onChoisir: (a: string) => void; envoi?: boolean }) {
  const [a, setA] = useState<Avatar>(() => lireAvatar(avatar) ?? { animal: 'lion', tete: null, yeux: null, cou: null })
  const case_ = (oui: boolean) => cx('flex aspect-square w-full items-center justify-center rounded-xl border-2 p-0.5 transition-colors', oui ? 'border-accent bg-accent/10' : 'border-line/15 bg-card')
  return (
    <div className="space-y-5">
      <div className="flex justify-center"><DessinAvatar a={a} taille={132} /></div>
      <fieldset>
        <legend className="mb-2 text-label font-semibold text-ink">L’animal</legend>
        <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {(Object.keys(ANIMAUX) as Animal[]).map(x => (
            <li key={x}><button type="button" aria-pressed={a.animal === x} aria-label={ANIMAUX[x].nom} onClick={() => setA({ ...a, animal: x })} className={case_(a.animal === x)}>
              <DessinAvatar a={{ animal: x, tete: null, yeux: null, cou: null }} taille={52} />
            </button></li>
          ))}
        </ul>
      </fieldset>
      {(Object.keys(PLACES) as Place[]).map(p => (
        <fieldset key={p}>
          <legend className="mb-2 text-label font-semibold text-ink">{PLACES[p]}</legend>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            <li><button type="button" aria-pressed={!a[p]} onClick={() => setA({ ...a, [p]: null })} className={cx(case_(!a[p]), 'text-body-sm font-semibold text-muted')}>Rien</button></li>
            {accessoiresDe(p).map(x => (
              <li key={x}><button type="button" aria-pressed={a[p] === x} aria-label={ACCESSOIRES[x].nom} onClick={() => setA({ ...a, [p]: x })} className={case_(a[p] === x)}>
                <DessinAvatar a={{ animal: a.animal, tete: null, yeux: null, cou: null, [p]: x }} taille={60} cadre={ZOOM[p]} />
              </button></li>
            ))}
          </ul>
        </fieldset>
      ))}
      <Button variant="primary" className="w-full" disabled={envoi} onClick={() => onChoisir(ecrireAvatar(a))}>{envoi ? 'Enregistrement…' : 'C’est mon image'}</Button>
    </div>
  )
}
