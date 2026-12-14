import { Block, Chargement, Erreur } from './ui'
import { useDonnees } from '../lib/useDonnees'
import { dateCourte } from '../lib/dates'
import { FAMILLES, PLAFOND_JOUR, type Famille, type Gain } from '../../shared/points'

/** Ce que renvoie /api/points pour un élève. */
export interface PointsLigne {
  id: string; prenom: string; initiale: string; classe: string; filiere: string | null; creneau: string | null
  total: number; familles: Record<Famille, number>; gains: Gain[]; plafonne: number; mention: Famille | null
}
export interface ReponsePoints { depuis: string; rentree: string; choisie: boolean; eleves: PointsLigne[] }

export const ORDRE_FAMILLES = Object.keys(FAMILLES) as Famille[]

/** Une pastille par famille où l'élève a des points : « Assiduité 14 ». */
export function DetailFamilles({ p }: { p: PointsLigne }) {
  const l = ORDRE_FAMILLES.filter(f => p.familles[f] > 0)
  if (!l.length) return <span>Pas encore de points</span>
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {l.map(f => (
        <span key={f} className="rounded-full bg-sunken px-2 py-0.5 text-micro text-muted">
          {FAMILLES[f].label} <span className="font-semibold tabular-nums text-ink">{p.familles[f]}</span>
        </span>
      ))}
    </span>
  )
}

/** Les points de l'année d'un élève, dans son dossier (onglet Suivi). */
export function PointsEleve({ eleveId }: { eleveId: string }) {
  const { donnees, erreur } = useDonnees<ReponsePoints>(`/points?eleve=${eleveId}`)
  const p = donnees?.eleves[0]
  return (
    <Block title="Points de l’année" aside={p ? `${p.total} point${p.total > 1 ? 's' : ''}` : undefined}>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : !p ? <p className="text-body-sm text-muted">Pas de points pour un élève qui ne vient plus.</p> : (
        <>
          <p className="mb-3 text-body-sm text-muted">
            Depuis le {dateCourte(donnees.depuis)}, vus seulement par les bénévoles.
            {p.mention && <> Point fort : <span className="font-semibold text-ink">{FAMILLES[p.mention].label.toLowerCase()}</span>.</>}
          </p>
          <DetailFamilles p={p} />
          {p.gains.length > 0 && (
            <ul className="mt-4 divide-y divide-line/10">
              {p.gains.slice(0, 12).map((g, i) => (
                <li key={i} className="flex items-baseline gap-3 py-2 text-body-sm">
                  <span className="w-16 shrink-0 text-muted">{dateCourte(g.date)}</span>
                  <span className="min-w-0 flex-1 text-ink">{g.quoi}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-success">+{g.points}</span>
                </li>
              ))}
            </ul>
          )}
          {p.plafonne > 0 && <p className="mt-2 text-micro text-muted">{p.plafonne} point{p.plafonne > 1 ? 's' : ''} au-delà de {PLAFOND_JOUR} par jour, non comptés.</p>}
        </>
      )}
    </Block>
  )
}
