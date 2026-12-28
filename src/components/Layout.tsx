import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutGrid, LogOut, X } from 'lucide-react'
import { envoyerTout } from '../lib/fileAppel'
import { SECTIONS, sectionPour } from '../lib/sections'
import { useSession } from '../lib/session'
import { useApparition } from '../lib/apparition'
import Connexion from './Connexion'
import { cx } from './ui'
import BoutonTheme from './BoutonTheme'
import Logo from './Logo'

/*
 * La navigation :
 *   - téléphone : une barre fixe en bas, à portée du pouce (4 sections + « Plus »),
 *     et « Plus » ouvre un panneau avec toutes les sections, en grand ;
 *   - ordinateur : les sections en haut, toutes visibles.
 */
export default function Layout() {
  // Les pointages de l'appel qui n'ont pas pu partir repartent d'ici, quelle que soit la page.
  useEffect(() => {
    const t = setInterval(() => void envoyerTout(), 15000)
    window.addEventListener('online', envoyerTout)
    return () => { clearInterval(t); window.removeEventListener('online', envoyerTout) }
  }, [])
  const { prenom, pret, deconnecter } = useSession()
  const location = useLocation()
  const [plus, setPlus] = useState(false)
  const ordinateur = useOrdinateur()

  useEffect(() => {
    const s = sectionPour(location.pathname)
    document.title = s && s.id !== 'jour' ? `${s.label} · Taleem` : 'Taleem'
    window.scrollTo(0, 0)
    setPlus(false)
  }, [location.pathname])
  useApparition()

  if (!pret) return null
  if (!prenom) return <Connexion />
  const actuelle = sectionPour(location.pathname)
  const dansPlus = !!actuelle && !actuelle.bas

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/10 bg-bg/95 backdrop-blur-sm" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="colonne flex h-14 items-center gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 no-underline">
            <Logo className="h-9 w-9" />
            <span className="text-title font-semibold text-ink">Taleem</span>
          </NavLink>
          <span className="ml-auto truncate text-label text-muted">{prenom}</span>
          {ordinateur && <span className="mx-3"><BoutonTheme largeur={84} /></span>}
          <button onClick={() => void deconnecter()} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors duration-court hover:bg-sunken hover:text-ink" aria-label="Se déconnecter" title="Se déconnecter">
            <LogOut size={18} aria-hidden />
          </button>
        </div>
        <nav aria-label="Sections" className="colonne hidden md:block">
          <div className="flex flex-wrap gap-1 pb-2">
            {SECTIONS.map(s => (
              <NavLink key={s.id} to={s.to} end={s.to === '/'}
                className={({ isActive }) => cx(
                  'flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-3 text-label font-semibold no-underline transition-colors duration-court ease-doux',
                  isActive ? 'bg-ink text-bg' : 'text-muted hover:bg-sunken hover:text-ink',
                )}>
                <s.icon size={16} strokeWidth={2} aria-hidden />
                {s.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      {/* Téléphone : la barre du bas. */}
      <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-line/10 bg-bg/95 backdrop-blur-sm md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-lg justify-between px-1">
          {SECTIONS.filter(s => s.bas).map(s => (
            <NavLink key={s.id} to={s.to} end={s.to === '/'}
              className={({ isActive }) => cx('flex min-h-[60px] min-w-[56px] flex-auto flex-col items-center justify-center gap-1 px-1 max-[350px]:min-w-0 max-[350px]:px-0 no-underline', isActive ? 'text-accent' : 'text-muted')}>
              {({ isActive }) => (
                <>
                  <span className={cx('flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-court', isActive && 'bg-accent/10')}>
                    <s.icon size={20} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden />
                  </span>
                  <span className={cx('whitespace-nowrap text-micro', isActive ? 'font-semibold' : 'font-medium')}>{s.court}</span>
                </>
              )}
            </NavLink>
          ))}
          <button onClick={() => setPlus(true)} aria-haspopup="dialog" aria-expanded={plus}
            className={cx('flex min-h-[60px] min-w-[56px] flex-auto flex-col items-center justify-center gap-1 px-1 max-[350px]:min-w-0 max-[350px]:px-0', dansPlus ? 'text-accent' : 'text-muted')}>
            <span className={cx('flex h-7 w-12 items-center justify-center rounded-full', dansPlus && 'bg-accent/10')}>
              <LayoutGrid size={20} strokeWidth={dansPlus ? 2.3 : 1.9} aria-hidden />
            </span>
            <span className={cx('text-micro', dansPlus ? 'font-semibold' : 'font-medium')}>Plus</span>
          </button>
        </div>
      </nav>
      {plus && <PanneauPlus onFermer={() => setPlus(false)} onDeconnecter={() => void deconnecter()} />}
    </div>
  )
}

/** Vrai à partir de 768 px : l'interrupteur jour / nuit est alors dans l'en-tête, sinon dans « Plus ». */
function useOrdinateur() {
  const [oui, setOui] = useState(() => matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const m = matchMedia('(min-width: 768px)'), suivre = () => setOui(m.matches)
    m.addEventListener('change', suivre)
    return () => m.removeEventListener('change', suivre)
  }, [])
  return oui
}

/** Toutes les sections en grand, depuis le bas de l'écran (téléphone). */
function PanneauPlus({ onFermer, onDeconnecter }: { onFermer: () => void; onDeconnecter: () => void }) {
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef(onFermer)
  fermer.current = onFermer
  // Le focus entre dans le panneau, y reste (Tab boucle) et revient au bouton « Plus » ensuite.
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.querySelector<HTMLElement>('[data-premier]')?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return fermer.current()
      if (e.key !== 'Tab' || !boite.current) return
      const l = [...boite.current.querySelectorAll<HTMLElement>('a[href], button:not([tabindex="-1"])')]
      const [premier, dernier] = [l[0], l[l.length - 1]]
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier?.focus() }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier?.focus() }
    }
    window.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', touche); document.body.style.overflow = ''; avant?.focus() }
  }, [])

  return (
    <div ref={boite} className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Toutes les sections">
      <button aria-label="Fermer" tabIndex={-1} onClick={onFermer} className="absolute inset-0 bg-voile/40 motion-safe:animate-[fondu_160ms_ease-out]" />
      <div className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-2xl bg-bg px-5 pt-3 shadow-xl motion-safe:animate-[monte_280ms_cubic-bezier(.2,.7,.2,1)]"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line/20" aria-hidden />
        <div className="mb-4 mt-2 flex items-center gap-3">
          <h2 className="flex-1 text-title font-semibold text-ink">Toutes les sections</h2>
          <BoutonTheme largeur={96} />
          <button data-premier onClick={onFermer} aria-label="Fermer" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-sunken">
            <X size={20} aria-hidden />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {SECTIONS.map(s => (
            <li key={s.id}>
              <NavLink to={s.to} end={s.to === '/'} onClick={onFermer}
                className={({ isActive }) => cx(
                  'flex h-full min-h-[88px] flex-col gap-1.5 rounded-xl border p-3 no-underline transition-colors duration-court',
                  isActive ? 'border-accent bg-accent/5' : 'border-line/15 bg-card',
                )}>
                <s.icon size={22} strokeWidth={1.9} className="text-accent" aria-hidden />
                <span className="text-body font-semibold text-ink">{s.label}</span>
                <span className="text-micro leading-snug text-muted">{s.aide}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <button onClick={onDeconnecter} className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-body-sm font-semibold text-muted hover:bg-sunken">
          <LogOut size={18} aria-hidden /> Se déconnecter
        </button>
      </div>
    </div>
  )
}
