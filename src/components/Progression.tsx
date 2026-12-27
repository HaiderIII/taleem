import { useEffect } from 'react'
import { Check, RotateCcw, TriangleAlert } from 'lucide-react'
import { Button, cx, erreurLisible } from './ui'
import { api } from '../lib/api'
import { useDonnees } from '../lib/useDonnees'
import type { Demande } from '../lib/types'
import { dureeFiche, heure, type Etat } from './MacStatut'
import { ETAPES, FICHES_EN_MEME_TEMPS, attenteMinutes } from '../../shared/scolaire'


/** Recharge toutes les `ms` tant que `actif` (une fiche est en fabrication). */
export function useRafraichir(actif: boolean, recharger: () => unknown, ms = 4000) {
  useEffect(() => {
    if (!actif) return
    const t = setInterval(() => void recharger(), ms)
    return () => clearInterval(t)
  }, [actif, recharger, ms])
}

/** Claude trouve la vidéo trop difficile : la fiche attend la réponse du bénévole. */
export const aConfirmer = (d: Demande) => d.statut === 'erreur' && !!d.avis && !d.confirme

export const estActive = (d: Demande) => d.statut === 'en_attente' || d.statut === 'en_cours'

/**
 * Où en est une fiche demandée : une barre qui avance avec ce que fait Claude, une phrase
 * simple, et le temps qui reste. En attente : sa place dans la file, ou le Mac éteint.
 */
export default function Progression({ d, onChange, compact = false }: { d: Demande; onChange?: () => void; compact?: boolean }) {
  const { donnees: etat, recharger } = useDonnees<Etat>(estActive(d) ? '/etat' : null)
  useRafraichir(estActive(d), recharger, 15_000)

  if (aConfirmer(d)) {
    return (
      <div className="space-y-3 rounded-lg bg-now/20 px-4 py-3" role="status">
        <p className="flex items-center gap-2 text-body font-semibold text-ink"><TriangleAlert size={18} aria-hidden className="shrink-0" /> Vidéo peut-être trop compliquée. Tu es sûr de ton choix ?</p>
        <p className="text-body-sm text-ink">{d.avis}</p>
        {onChange && <Button onClick={() => void api.post(`/demandes/${d.id}/relancer`).then(onChange)}><Check size={16} aria-hidden /> Oui, faire la fiche quand même</Button>}
      </div>
    )
  }
  if (d.statut === 'erreur') {
    return (
      <div className="space-y-2" role="status">
        <p className="text-body-sm text-attention">La fiche n’a pas pu être faite.{d.erreur && ` ${erreurLisible(d.erreur.replace(/^La fabrication n’a pas abouti\.\s*/, ''))}`}</p>
        {onChange && <Button onClick={() => void api.post(`/demandes/${d.id}/relancer`).then(onChange)}><RotateCcw size={16} aria-hidden /> Réessayer</Button>}
      </div>
    )
  }
  if (d.statut === 'annulee') return <p className="text-body-sm text-muted">Demande annulée.</p>

  const macEteint = etat && (!etat.mac.en_ligne || !!etat.mac.pause)
  let pct: number, texte: string, detail: string | null = null
  if (d.statut === 'faite') {
    pct = 100; texte = 'Prête'
  } else if (d.statut === 'en_cours') {
    pct = Math.max(3, d.progres ?? 0)
    texte = d.etape ? ETAPES[d.etape].label : 'Claude se met au travail'
    // Le temps réel des dernières fiches (médiane), sinon 2 minutes.
    const total = etat?.duree_s ?? 120
    const reste = Math.ceil(total * (100 - pct) / 100 / 60)
    detail = reste >= 2 ? `Encore ${reste} minutes environ.` : 'Encore une minute environ.'
  } else if (etat?.mac.pause) {
    pct = 0; texte = `En attente : reprise vers ${heure(etat.mac.pause)}`
    detail = 'Claude a atteint sa limite d’utilisation pour le moment. La fiche se fera toute seule à la reprise.'
  } else if (macEteint) {
    pct = 0; texte = 'En attente : le Mac est éteint'
    detail = 'La fiche sera faite dès qu’il se rallume.'
  } else {
    pct = 1
    const avant = d.avant ?? 0
    // Le Mac fait plusieurs fiches à la fois : tant qu'une place est libre, elle part tout de suite.
    const place = avant + (etat?.fond ?? 0) < FICHES_EN_MEME_TEMPS
    texte = place ? 'Le Mac va s’y mettre' : `En file : ${avant} fiche${avant > 1 ? 's' : ''} avant la sienne`
    detail = place ? `Prête dans ${dureeFiche(etat?.duree_s)}.` : `Environ ${attenteMinutes(avant, etat?.duree_s ?? 120)} minutes en tout.`
  }

  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={texte} className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={cx('font-semibold text-ink', compact ? 'text-body-sm' : 'text-body')}>{texte}</span>
        {d.statut === 'en_cours' && <span className="text-label tabular-nums text-muted">{pct} %</span>}
      </div>
      <div className={cx('overflow-hidden rounded-full bg-sunken', compact ? 'h-2' : 'h-3')}>
        <div
          className={cx(
            'h-full rounded-full transition-[width] duration-long ease-doux',
            d.statut === 'faite' ? 'bg-success' : macEteint ? 'bg-subtle' : 'bg-accent',
            d.statut === 'en_attente' && !macEteint && 'w-1/12 motion-safe:animate-pulse',
          )}
          style={d.statut === 'en_attente' && !macEteint ? undefined : { width: `${pct}%` }}
        />
      </div>
      {detail && !compact && <p className="text-micro text-muted">{detail}</p>}
    </div>
  )
}
