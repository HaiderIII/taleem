import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { cx } from '../ui'
import type { Eclipse } from './moteur'

/** Les proportions du moteur (geometrie dans moteur.ts, vérifié par un test), sans le charger. */
export const taille = (largeur: number) => ({ hauteur: Math.round((largeur * 305) / 648.2), marge: Math.round(largeur * 0.22) })

/**
 * L'interrupteur « éclipse » : une lune qui roule devant le soleil (repris d'Athar Finance). On la
 * touche ou on la fait glisser ; la page change de thème quand elle passe le milieu. Le moteur
 * (WebGL 2) se charge à part ; en l'attendant, ou sans lui, c'est un interrupteur simple.
 */
export default function EclipseSwitch({ nuit, onChange, largeur = 150 }: { nuit: boolean; onChange: (nuit: boolean) => void; largeur?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const moteur = useRef<Eclipse | null>(null)
  const [anime, setAnime] = useState(false)
  const rappel = useRef(onChange), voulu = useRef(nuit)
  useLayoutEffect(() => { rappel.current = onChange; voulu.current = nuit })
  const { hauteur, marge } = taille(largeur)

  useEffect(() => {
    let parti = false
    void import('./moteur').then(({ demarrerEclipse }) => {
      if (parti || !canvas.current || !bouton.current) return
      const e = demarrerEclipse({ canvas: canvas.current, bouton: bouton.current, largeur, sombre: voulu.current, onBascule: s => rappel.current(s) })
      if (e) { moteur.current = e; setAnime(true) }
    }).catch(() => { /* moteur indisponible : l'interrupteur simple reste */ })
    return () => { parti = true; moteur.current?.detruire(); moteur.current = null; setAnime(false) }
  }, [largeur])

  // Le thème changé ailleurs (l'autre bouton) : la lune suit, sans renvoyer le choix.
  useEffect(() => { moteur.current?.suivre(nuit) }, [nuit])

  return (
    <div className="relative shrink-0" style={{ width: largeur, height: hauteur }}>
      {/* La marge laisse déborder les étincelles et les étoiles ; elle ne capte rien. */}
      <canvas ref={canvas} aria-hidden className={cx('pointer-events-none absolute max-w-none', !anime && 'invisible')}
        style={{ left: -marge, top: -marge, width: largeur + 2 * marge, height: hauteur + 2 * marge }} />
      <button ref={bouton} type="button" role="switch" aria-checked={nuit} aria-label="Mode nuit"
        onClick={() => { if (!moteur.current) onChange(!nuit) }}
        className={cx('absolute inset-x-0 -inset-y-1.5 touch-none rounded-full [-webkit-tap-highlight-color:transparent]', anime && 'cursor-grab active:cursor-grabbing')}>
        {!anime && (
          <span aria-hidden className={cx('absolute inset-x-0 inset-y-1.5 rounded-full border border-line/20', nuit ? 'bg-sunken' : 'bg-sunken')}>
            <span style={{ width: hauteur - 8, height: hauteur - 8, left: nuit ? largeur - hauteur + 3 : 3 }}
              className={cx('absolute top-[3px] flex items-center justify-center rounded-full transition-[left] duration-moyen ease-doux', nuit ? 'bg-ink text-bg' : 'bg-now text-sur-now')}>
              {nuit ? <Moon size={hauteur * 0.36} /> : <Sun size={hauteur * 0.36} />}
            </span>
          </span>
        )}
      </button>
    </div>
  )
}
