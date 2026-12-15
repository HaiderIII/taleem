import { useEffect } from 'react'
import { useDonnees } from '../lib/useDonnees'
import { quand } from '../lib/dates'
import { cx } from './ui'
import { FICHES_EN_MEME_TEMPS } from '../../shared/scolaire'

export interface Etat { mac: { en_ligne: boolean; vu_le: string | null; travail: string | null; pause?: string | null; economie?: string | null }; file: number; en_cours?: number; fond?: number; duree_s?: number | null }

/** « 2 minutes environ », d'après le temps réel des dernières fiches. */
export function dureeFiche(s: number | null | undefined): string {
  if (!s) return '2 minutes environ'
  if (s < 75) return 'environ une minute'
  return `${Math.round(s / 60)} minutes environ`
}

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
  const { mac, file, duree_s } = donnees
  const enCours = donnees.en_cours ?? 0
  // Il fait plusieurs fiches à la fois : une demande part tout de suite tant qu'une place est libre.
  // Une lecture de copies (ou la réserve) prend aussi une place.
  const libres = Math.max(0, FICHES_EN_MEME_TEMPS - enCours - (donnees.fond ?? 0))
  const pret = mac.en_ligne && !mac.pause && file === 0 && libres > 0
  const texte = mac.pause
    ? `Claude a atteint sa limite d’utilisation : les fiches reprennent vers ${heure(mac.pause)}. Les fiches en réserve restent disponibles.`
    : !mac.en_ligne
    ? `Le Mac est éteint${mac.vu_le ? ` (vu ${quand(mac.vu_le)})` : ''} : les demandes attendent son retour. Pense aux fiches en réserve, et préviens Faiz : il suffit de rallumer le Mac (le veilleur repart seul).`
    : pret && !mac.travail
    ? `Le Mac est prêt à faire des fiches : l’énoncé arrive en ${dureeFiche(duree_s)}.`
    : pret
    ? `Le Mac travaille (${mac.travail}) et peut faire encore ${libres} fiche${libres > 1 ? 's' : ''} en même temps : une nouvelle demande démarre tout de suite.`
    : mac.travail
    ? `Le Mac travaille : ${mac.travail}.${file > 0 ? ` ${file} demande${file > 1 ? 's' : ''} attend${file > 1 ? 'ent' : ''} une place.` : ''}`
    : `${file} demande${file > 1 ? 's' : ''} dans la file : le Mac s’en occupe.`
  return (
    <p className={cx('flex items-start gap-2.5 text-body-sm', compact ? 'text-muted' : 'rounded-lg bg-sunken px-4 py-3 text-ink')} aria-live="polite">
      <span aria-hidden className={cx('mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full', mac.pause ? 'bg-orange' : mac.en_ligne ? 'bg-vert' : 'bg-subtle',
        pret && 'motion-safe:animate-pulse')} />
      <span className={cx(pret && !compact && 'font-semibold')}>{texte}
        {mac.economie && !mac.pause && <span className="mt-1 block font-normal text-muted">Le quota de Claude de la semaine est presque épuisé : la lecture des copies et les fiches d’avance reprennent {new Date(mac.economie).toLocaleString('fr-FR', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).replace(':00', ' h').replace(':', ' h ')}. Les fiches demandées continuent.</span>}
      </span>
    </p>
  )
}
