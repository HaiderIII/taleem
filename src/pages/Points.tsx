import { useMemo } from 'react'
import { Block, Chargement, Erreur, Page, PageHeader, Repli, Row, Tabs, Vide, useTabParam } from '../components/ui'
import { Avatar, ClasseChip } from '../components/Teintes'
import { DetailFamilles, ORDRE_FAMILLES, type ReponsePoints } from '../components/Points'
import { useDonnees } from '../lib/useDonnees'
import { dateCourte } from '../lib/dates'
import { nomEleve } from '../lib/types'
import { parCycleEtClasse } from '../../shared/scolaire'
import { FAMILLES, PLAFOND_JOUR, QUALITES, SERIE } from '../../shared/points'

const ONGLETS = ['points', 'mentions', 'bareme'] as const

/** Les points de récompense de l'année : pour les bénévoles, jamais affichés aux élèves. */
export default function Points() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('points', ONGLETS)
  const { donnees, erreur } = useDonnees<ReponsePoints>('/points')
  const groupes = useMemo(() => parCycleEtClasse(donnees?.eleves ?? []), [donnees])

  return (
    <Page>
      <PageHeader section="points"
        subtitle={`Pour les bénévoles seulement. Depuis la rentrée${donnees ? ` (${dateCourte(donnees.depuis)})` : ''} : l’effort et le progrès comptent autant que le niveau, et on ne retire jamais de points.`} />
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'points', label: 'Points' }, { id: 'mentions', label: 'Mentions' }, { id: 'bareme', label: 'Barème' },
      ]} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {onglet === 'bareme' ? <Bareme /> : !donnees ? <Chargement /> : !groupes.length ? <Vide>Aucun élève pour l’instant.</Vide> : (
        groupes.map(c => (
          <Repli key={c.id} id={`points.${c.id}`} titre={c.nom} compte={c.total}>
            {c.classes.map(({ classe, eleves }) => (
              <Repli key={classe} id={`points.${classe}`} niveau={2} titre={classe} compte={eleves.length}>
                {eleves.map(p => onglet === 'points' ? (
                  <Row key={p.id} to={`/eleves/${p.id}`} label={nomEleve(p)} icon={<Avatar prenom={p.prenom} classe={p.classe} />}
                    detail={<DetailFamilles p={p} />}
                    value={<span className="text-body font-semibold tabular-nums text-ink">{p.total}</span>} />
                ) : (
                  <Row key={p.id} to={`/eleves/${p.id}`} label={nomEleve(p)} icon={<Avatar prenom={p.prenom} classe={p.classe} />}
                    detail={p.mention
                      ? <><span className="font-semibold text-ink">{FAMILLES[p.mention].mention}</span> · {p.familles[p.mention]} points de {FAMILLES[p.mention].label.toLowerCase()}</>
                      : 'Pas encore de mention : pas de points cette année.'}
                    value={<ClasseChip classe={p.classe} filiere={p.filiere} />} />
                ))}
              </Repli>
            ))}
          </Repli>
        ))
      )}
    </Page>
  )
}

function Bareme() {
  return (
    <>
      <Block title="Les règles">
        <ul className="list-disc space-y-2 pl-5 text-body text-ink">
          <li>On ne retire jamais de points : un absent ou une séance difficile rapporte 0, pas moins.</li>
          <li>Une absence excusée ne coûte rien et ne casse pas la série de {SERIE} dimanches.</li>
          <li>La qualité et les progrès se jugent par rapport au niveau de l’élève, pas par rapport aux autres.</li>
          <li>{PLAFOND_JOUR} points par jour au plus : venir souvent compte plus que tout faire en une fois.</li>
          <li>À la fin de l’année, chaque élève reçoit la mention du domaine où il se distingue le plus.</li>
          <li>Les élèves ne voient pas les points.</li>
          <li>La séance d’essai du 6 décembre ne compte pas.</li>
        </ul>
      </Block>
      {ORDRE_FAMILLES.map(f => (
        <Block key={f} title={FAMILLES[f].label}>
          <p className="text-body text-ink">{FAMILLES[f].aide}</p>
          {f === 'attitude' && (
            <ul className="mt-2 space-y-1 text-body-sm text-muted">
              {Object.values(QUALITES).map(q => <li key={q.label}><span className="font-semibold text-ink">{q.label}</span> : {q.aide}</li>)}
            </ul>
          )}
        </Block>
      ))}
    </>
  )
}
