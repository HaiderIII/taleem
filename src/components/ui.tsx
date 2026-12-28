import { useCallback, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { SECTION, type SectionId } from '../lib/sections'
import { COULEURS, type Couleur } from '../../shared/scolaire'
import { blocs, morceaux } from '../../shared/texte'

/*
 * Primitives de la charte Taleem (docs/charte.md). Une page se compose de :
 *   <Page> → <PageHeader> → <Tabs> (facultatif) → des <Block>.
 */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ── Page ─────────────────────────────────────────────────────────────────────

export function Page({ children }: { children: ReactNode }) {
  return <div className="colonne pb-bar">{children}</div>
}

/** Pas de surtitre (règle Fineec) : l'icône de la section, le titre, une phrase utile. */
export function PageHeader({
  section, title, subtitle, actions,
}: { section: SectionId; title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  const s = SECTION[section]
  const Icon = s.icon
  return (
    <header className="pt-7 pb-6 sm:pt-12 sm:pb-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="flex min-w-0 items-center gap-3 text-heading font-semibold text-ink sm:text-display">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent sm:h-12 sm:w-12">
            <Icon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="min-w-0">{title ?? s.label}</span>
        </h1>
        {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {subtitle && <p className="mt-3 max-w-2xl text-body text-muted">{subtitle}</p>}
    </header>
  )
}

// ── Onglets ──────────────────────────────────────────────────────────────────

export interface TabDef<T extends string> { id: T; label: ReactNode }

export function Tabs<T extends string>({
  tabs, value, onChange, className,
}: { tabs: TabDef<T>[]; value: T; onChange: (id: T) => void; className?: string }) {
  return (
    <div className={cx('onglets -mx-marge mb-6 border-b border-line/10 bg-bg/95 px-marge py-2.5 md:sticky md:top-[calc(7rem+env(safe-area-inset-top))] md:z-30 md:backdrop-blur-sm', className)}>
      {/* Téléphone : tous les onglets visibles en grille, rien à faire glisser. */}
      <div role="tablist" className={cx('grid gap-2 md:flex md:flex-wrap', tabs.length === 2 ? 'grid-cols-2' : tabs.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={value === t.id}
            onClick={() => onChange(t.id)}
            className={cx(
              'min-h-[44px] whitespace-nowrap rounded-lg border px-3 text-label font-semibold transition-colors duration-court ease-doux md:px-4',
              // Sur trois colonnes, un onglet resté seul sur sa ligne la prend toute.
              tabs.length > 4 && tabs.length % 3 === 1 && i === tabs.length - 1 && 'col-span-3',
              value === t.id ? 'border-accent bg-accent text-on-accent' : 'border-line/15 bg-card text-muted hover:border-line/40 hover:text-ink',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Onglet courant gardé dans l'adresse (`?tab=…`), pour qu'un lien ouvre le bon onglet. */
export function useTabParam<T extends string>(fallback: T, allowed: readonly T[]): [T, (t: T) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab') as T | null
  const value = raw && allowed.includes(raw) ? raw : fallback
  const set = useCallback((t: T) => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      if (t === fallback) next.delete('tab'); else next.set('tab', t)
      return next
    }, { replace: true })
  }, [setParams, fallback])
  return [value, set]
}

// ── Blocs ────────────────────────────────────────────────────────────────────

export function Block({
  title, aside, children, className,
}: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('apparait border-t border-line/10 py-6 first:border-t-0 first:pt-0 [.onglets+&]:border-t-0 [.onglets+&]:pt-0', className)}>
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {title && <h2 className="text-title font-semibold text-ink">{title}</h2>}
          {aside && <div className="ml-auto text-label text-muted">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

/**
 * Un groupe qui se plie et se déplie (un cycle, une classe…). Le site retient sur ce
 * téléphone ce que le bénévole a plié. `toujoursOuvert` (une recherche en cours) l'ouvre.
 * Niveau 1 : une carte (cycle) ; niveau 2 : une ligne dans la carte (classe).
 */
export function Repli({
  id, titre, compte, niveau = 1, toujoursOuvert = false, children,
}: { id: string; titre: ReactNode; compte?: ReactNode; niveau?: 1 | 2; toujoursOuvert?: boolean; children: ReactNode }) {
  const cle = `taleem.repli.${id}`
  const [ouvert, setOuvert] = useState(() => { try { return localStorage.getItem(cle) !== 'plie' } catch { return true } })
  return (
    <details open={toujoursOuvert || ouvert}
      onToggle={e => {
        const o = (e.currentTarget as HTMLDetailsElement).open
        if (toujoursOuvert || o === ouvert) return
        setOuvert(o)
        try { if (o) localStorage.removeItem(cle); else localStorage.setItem(cle, 'plie') } catch { /* navigation privée */ }
      }}
      className={niveau === 1 ? 'group/cycle mb-4 rounded-xl border border-line/15 bg-card' : 'group/classe border-t border-line/10 first:border-t-0'}>
      <summary className={cx('flex min-h-[48px] cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden',
        niveau === 1 ? 'min-h-[56px] px-4 py-2 text-title font-semibold text-ink' : 'py-2 text-body font-semibold text-ink')}>
        <span className="min-w-0 flex-1">{titre}</span>
        {compte != null && <span className="shrink-0 rounded-full bg-sunken px-2.5 py-0.5 text-label tabular-nums text-muted">{compte}</span>}
        <ChevronDown size={18} aria-hidden className={cx('shrink-0 text-muted transition-transform duration-court', niveau === 1 ? 'group-open/cycle:rotate-180' : 'group-open/classe:rotate-180')} />
      </summary>
      <div className={niveau === 1 ? 'border-t border-line/10 px-4' : 'pb-2'}>{children}</div>
    </details>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-xl border border-line/15 bg-card', className)}>{children}</div>
}

export function Row({
  to, icon, label, detail, value, href,
}: { to?: string; href?: string; icon?: ReactNode; label: ReactNode; detail?: ReactNode; value?: ReactNode }) {
  const body = (
    <>
      {icon && <span className="shrink-0 text-muted">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium text-ink">{label}</span>
        {detail && <span className="block text-body-sm text-muted">{detail}</span>}
      </span>
      {value && <span className="shrink-0 text-body-sm text-muted">{value}</span>}
      {(to || href) && <ChevronRight size={18} className="shrink-0 text-subtle transition-transform duration-court group-hover:translate-x-0.5" aria-hidden />}
    </>
  )
  const base = 'flex min-h-[56px] items-center gap-3 py-3'
  const lien = cx(base, 'group -mx-3 rounded-lg px-3 no-underline transition-colors duration-court hover:bg-sunken')
  if (to) return <Link to={to} className={lien}>{body}</Link>
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={lien}>{body}</a>
  return <div className={base}>{body}</div>
}

// ── Petits éléments ──────────────────────────────────────────────────────────

type ChipTone = 'neutre' | 'accent' | 'succes' | 'attention' | 'now' | 'jeu'
const CHIP: Record<ChipTone, string> = {
  neutre:    'bg-sunken text-muted',
  accent:    'bg-accent/10 text-accent',
  succes:    'bg-success/10 text-success',
  attention: 'bg-attention/10 text-attention',
  now:       'bg-now text-sur-now',
  jeu:       'bg-jeu/10 text-jeu',
}

export function Chip({ tone = 'neutre', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-2 py-0.5 text-micro font-semibold', CHIP[tone], className)}>
      {children}
    </span>
  )
}

export function Button({
  variant = 'secondary', className, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-body-sm font-semibold',
        'transition-[background-color,border-color,color,transform] duration-court ease-doux disabled:pointer-events-none disabled:opacity-40',
        variant === 'primary' && 'bg-accent text-on-accent hover:-translate-y-px hover:bg-accent/90 active:translate-y-0',
        variant === 'secondary' && 'border border-line/20 bg-card text-ink hover:border-line/50',
        variant === 'ghost' && 'text-muted hover:bg-sunken hover:text-ink',
        variant === 'danger' && 'border border-attention/40 bg-card text-attention hover:bg-attention/5',
        className,
      )}
    />
  )
}

export function LienBouton({ to, children, variant = 'secondary', className }: { to: string; children: ReactNode; variant?: 'primary' | 'secondary'; className?: string }) {
  return (
    <Link to={to} className={cx(
      'inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-body-sm font-semibold no-underline transition-colors duration-court',
      variant === 'primary' ? 'bg-accent text-on-accent hover:bg-accent/90' : 'border border-line/20 bg-card text-ink hover:border-line/50',
      className,
    )}>{children}</Link>
  )
}

// ── Champs ───────────────────────────────────────────────────────────────────

const CHAMP = 'w-full rounded-lg border border-line/20 bg-card px-3 text-ink outline-none transition-colors duration-court'

export function Champ({ label, aide, children }: { label: ReactNode; aide?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-label font-semibold text-ink">{label}</span>
      {children}
      {aide && <span className="mt-1 block text-micro text-muted">{aide}</span>}
    </label>
  )
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(CHAMP, props.className)} />
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(CHAMP, 'pr-8', props.className)} />
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(CHAMP, 'py-2.5', props.className)} />
}

/** Choix en boutons (un seul possible), pour le pouce. */
export function Choix<T extends string>({
  options, value, onChange, label, tons, className,
}: {
  options: { id: T; label: ReactNode }[]
  value: T | null
  onChange: (v: T | null) => void
  label: string
  tons?: Partial<Record<T, string>>
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('flex flex-wrap gap-2', className)}>
      {options.map(o => {
        const actif = value === o.id
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onChange(actif ? null : o.id)}
            className={cx(
              'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-center text-body-sm font-semibold leading-tight transition-colors duration-court ease-doux sm:px-3.5',
              actif ? (tons?.[o.id] ?? 'border-accent bg-accent text-on-accent') : 'border-line/20 bg-card text-muted hover:border-line/50 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Une ligne de Claude, avec son gras et son italique. */
function Ligne({ texte }: { texte: string }) {
  return <>{morceaux(texte).map((m, i) => m.gras ? <strong key={i} className="font-semibold text-ink">{m.texte}</strong> : m.italique ? <em key={i}>{m.texte}</em> : <span key={i}>{m.texte}</span>)}</>
}

/** Un texte écrit par Claude (markdown léger) : titres, listes, gras, sans astérisques à l'écran. */
export function TexteClaude({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cx('space-y-2', className)}>
      {blocs(children).map((b, i) => b.type === 'titre'
        ? <p key={i} className={cx('font-semibold text-ink', i > 0 && 'pt-2')}>{b.texte}</p>
        : b.type === 'liste'
        ? (b.ordonnee
          ? <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((t, j) => <li key={j}><Ligne texte={t} /></li>)}</ol>
          : <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((t, j) => <li key={j}><Ligne texte={t} /></li>)}</ul>)
        : <p key={i} className="whitespace-pre-line"><Ligne texte={b.texte} /></p>)}
    </div>
  )
}

/**
 * Un long texte de Claude (correction, analyse) : les premières lignes, puis « Lire la
 * suite » pour ne pas noyer l'écran du téléphone. Court, il s'affiche en entier.
 */
export function TexteLong({ children, titre, className }: { children: string; titre?: ReactNode; className?: string }) {
  const [ouvert, setOuvert] = useState(false)
  const long = children.length > 420 || children.split('\n').length > 8
  return (
    <div className={cx('rounded-lg bg-sunken p-3 sm:p-4', className)}>
      {titre && <p className="mb-1 text-label font-semibold text-ink">{titre}</p>}
      <TexteClaude className={cx('text-body-sm', long && !ouvert && 'max-h-[9.5rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_70%,transparent)]')}>{children}</TexteClaude>
      {long && (
        <button type="button" onClick={() => setOuvert(o => !o)} aria-expanded={ouvert}
          className="mt-1 inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">
          {ouvert ? 'Replier' : 'Lire la suite'}
        </button>
      )}
    </div>
  )
}

/** Les erreurs de fabrication, en français et sans jargon pour le bénévole. */
export function erreurLisible(e: string | null | undefined): string {
  if (!e) return ''
  if (/hit your .*limit|usage limit|rate limit|limite d.utilisation/i.test(e)) return 'Claude avait atteint sa limite d’utilisation. Réessaie un peu plus tard.'
  if (/timed? ?out|délai|ETIMEDOUT/i.test(e)) return 'Claude a mis trop de temps. Réessaie.'
  return e
}

// ── Comportement ─────────────────────────────────────────────────────────────

export const TON_COULEUR: Record<Couleur, string> = {
  vert:   'border-vert bg-vert text-sur-plein',
  orange: 'border-orange bg-orange text-sur-plein',
  rouge:  'border-rouge bg-rouge text-sur-plein',
}

/** La couleur ne parle jamais seule : un rond et le mot. */
export function Pastille({ couleur }: { couleur: Couleur | null | undefined }) {
  if (!couleur) return null
  const fond = { vert: 'bg-vert', orange: 'bg-orange', rouge: 'bg-rouge' }[couleur]
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-label font-semibold text-ink">
      <span aria-hidden className={cx('inline-block h-3 w-3 rounded-full', fond)} />
      {COULEURS[couleur].label}
    </span>
  )
}

// ── États ────────────────────────────────────────────────────────────────────

export function Vide({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-sunken px-5 py-6 text-body text-muted">{children}</p>
}

export function Erreur({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-lg border border-attention/30 bg-attention/5 px-4 py-3 text-body-sm text-attention">{children}</p>
}

export function Chargement() {
  return <p className="py-6 text-body text-muted" aria-live="polite">Chargement…</p>
}
