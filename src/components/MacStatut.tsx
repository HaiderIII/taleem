import { useEffect } from 'react'
import { useDonnees } from '../lib/useDonnees'
import { quand } from '../lib/dates'
import { cx } from './ui'

export interface Etat { mac: { en_ligne: boolean; vu_le: string | null; travail: string | null; pause?: string | null }; file: number }

/** « 17 h 10 » */
export const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')

/** Dit si le Mac peut fabriquer une fiche tout de suite, ou si la demande attendra. */
export default function MacStatut({ compact = false }: { compact?: boolean }) {
  const { donnees, recharger } = useDonnees<Etat>('/etat')
  useEffect(() => {
    const t = setInterval(() => void recharger(), 20_000)
    return () => clearInterval(t)
  }, [recharger])
  if (!donnees) return null
  const { mac, file } = donnees
  const pret = mac.en_ligne && !mac.pause && !mac.travail && file === 0
  const texte = mac.pause
    ? `Claude a atteint sa limite d’utilisation : les fiches reprennent vers ${heure(mac.pause)}. Les fiches en réserve restent disponibles.`
    : !mac.en_ligne
    ? `Le Mac est éteint${mac.vu_le ? ` (vu ${quand(mac.vu_le)})` : ''} : les demandes attendent son retour. Pense aux fiches en réserve.`
    : pret
    ? 'Le Mac est prêt à faire des fiches : une demande est prête en 5 minutes environ.'
    : mac.travail
    ? `Le Mac travaille : ${mac.travail}.${file > 0 ? ` ${file} demande${file > 1 ? 's' : ''} dans la file.` : ' Une nouvelle demande passera juste après.'}`
    : `${file} demande${file > 1 ? 's' : ''} dans la file : le Mac s’en occupe.`
  return (
    <p className={cx('flex items-start gap-2.5 text-body-sm', compact ? 'text-muted' : 'rounded-lg bg-sunken px-4 py-3 text-ink')} aria-live="polite">
      <span aria-hidden className={cx('mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full', mac.pause ? 'bg-orange' : mac.en_ligne ? 'bg-vert' : 'bg-subtle',
        pret && 'motion-safe:animate-pulse')} />
      <span className={cx(pret && !compact && 'font-semibold')}>{texte}</span>
    </p>
  )
}
