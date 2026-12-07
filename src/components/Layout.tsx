import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { SECTIONS, sectionPour } from '../lib/sections'
import { useSession } from '../lib/session'
import { useApparition } from '../lib/apparition'
import Connexion from './Connexion'
import { cx } from './ui'

export default function Layout() {
  const { prenom, pret, deconnecter } = useSession()
  const location = useLocation()

  useEffect(() => {
    const s = sectionPour(location.pathname)
    document.title = s && s.id !== 'jour' ? `${s.label} · Taleem` : 'Taleem'
    window.scrollTo(0, 0)
  }, [location.pathname])
  useApparition()
  // L'onglet de la section ouverte reste visible dans la barre qui défile.
  useEffect(() => {
    document.querySelector('nav[aria-label="Sections"] a[aria-current="page"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [location.pathname, prenom])

  if (!pret) return null
  if (!prenom) return <Connexion />

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/10 bg-bg/95 backdrop-blur-sm" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="colonne flex h-14 items-center gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 no-underline">
            <img src="/icon.svg" alt="" className="h-8 w-8" />
            <span className="text-title font-semibold text-ink">Taleem</span>
          </NavLink>
          <span className="ml-auto truncate text-label text-muted">{prenom}</span>
          <button onClick={() => void deconnecter()} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors duration-court hover:bg-sunken hover:text-ink" aria-label="Se déconnecter" title="Se déconnecter">
            <LogOut size={18} aria-hidden />
          </button>
        </div>
        <nav aria-label="Sections" className="colonne">
          <div className="-mx-1 flex gap-1 overflow-x-auto scrollbar-none px-1 pb-2">
            {SECTIONS.map(s => (
              <NavLink
                key={s.id}
                to={s.to}
                end={s.to === '/'}
                className={({ isActive }) => cx(
                  'flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-label font-semibold no-underline transition-colors duration-court ease-doux',
                  isActive ? 'bg-ink text-white' : 'text-muted hover:bg-sunken hover:text-ink',
                )}
              >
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
    </div>
  )
}
