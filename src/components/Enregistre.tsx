import { useEffect } from 'react'

/**
 * La confirmation après un enregistrement : une coche verte qui s'anime au milieu de l'écran,
 * le temps que le bénévole voie que c'est bon, puis elle s'efface d'elle-même.
 */
export default function Enregistre({ texte, detail, onFin }: { texte: string; detail?: string; onFin: () => void }) {
  useEffect(() => { const t = setTimeout(onFin, 1800); return () => clearTimeout(t) }, [onFin])
  return (
    <div role="status" aria-live="assertive" onClick={onFin}
      className="fixed inset-0 z-50 flex items-center justify-center bg-voile/30 px-6" style={{ animation: 'fondu .2s ease-out both' }}>
      <div className="flex max-w-xs flex-col items-center rounded-2xl bg-card px-8 py-7 text-center shadow-xl">
        <svg viewBox="0 0 52 52" className="coche-rond h-20 w-20" aria-hidden>
          <circle cx="26" cy="26" r="25" className="fill-success" />
          <path d="M15 27 l7 7 l15 -16" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="coche-trait" />
        </svg>
        <p className="mt-4 text-title font-semibold text-ink">{texte}</p>
        {detail && <p className="mt-1 text-body-sm text-muted">{detail}</p>}
        <p className="mt-1 text-body-sm text-muted">Claude va le lire.</p>
      </div>
    </div>
  )
}
