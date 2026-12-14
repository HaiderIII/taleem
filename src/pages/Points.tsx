import { useMemo, useState } from 'react'
import { Block, Button, Champ, Chargement, Erreur, Input, Page, PageHeader, Repli, Row, Tabs, Vide, useTabParam } from '../components/ui'
import { Avatar, ClasseChip } from '../components/Teintes'
import { DetailFamilles, ORDRE_FAMILLES, type ReponsePoints } from '../components/Points'
import { useDonnees } from '../lib/useDonnees'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { nomEleve } from '../lib/types'
import { CRENEAUX, aujourdhui, lireCreneaux, parCreneauEtClasse, type Creneau } from '../../shared/scolaire'
import { FAMILLES, PLAFOND_JOUR, QUALITES, SERIE, type Famille } from '../../shared/points'

const ONGLETS = ['points', 'classement', 'mentions', 'bareme'] as const

/** Les points de récompense de l'année : pour les bénévoles, jamais affichés aux élèves. */
export default function Points() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('points', ONGLETS)
  const { donnees, erreur, recharger } = useDonnees<ReponsePoints>('/points')
  const groupes = useMemo(() => parCreneauEtClasse(donnees?.eleves ?? []), [donnees])

  return (
    <Page>
      <PageHeader section="points"
        subtitle="Pour les bénévoles seulement. L’effort et le progrès comptent autant que le niveau, et on ne retire jamais de points." />
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'points', label: 'Points' }, { id: 'classement', label: 'Classement' }, { id: 'mentions', label: 'Mentions' }, { id: 'bareme', label: 'Barème' },
      ]} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {donnees && <Depuis key={donnees.depuis} d={donnees} recharger={recharger} />}
      {onglet === 'bareme' ? <Bareme /> : onglet === 'classement' ? (donnees ? <Classement d={donnees} /> : <Chargement />) : !donnees ? <Chargement /> : !groupes.length ? <Vide>Aucun élève pour l’instant.</Vide> : (
        groupes.map(c => (
          <Repli key={c.id} id={`points.creneau.${c.id}`} titre={c.nom} compte={c.total}>
            {c.classes.map(({ classe, eleves }) => (
              <Repli key={classe} id={`points.${c.id}.${classe}`} niveau={2} titre={classe} compte={eleves.length}>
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

/**
 * Le classement, pour les bénévoles : au total ou dans une catégorie, pour tous ou un
 * créneau. Les ex aequo ont le même rang.
 */
function Classement({ d }: { d: ReponsePoints }) {
  const [famille, setFamille] = useState<Famille | 'total'>('total')
  const [creneau, setCreneau] = useState<Creneau | 'tous'>('tous')
  const score = (p: ReponsePoints['eleves'][number]) => famille === 'total' ? p.total : p.familles[famille]
  const liste = d.eleves.filter(p => creneau === 'tous' || lireCreneaux(p.creneau).includes(creneau))
    .sort((a, b) => score(b) - score(a) || a.prenom.localeCompare(b.prenom, 'fr'))
  const rang = (i: number) => liste.findIndex(p => score(p) === score(liste[i])) + 1
  const puce = (actif: boolean) => `min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold transition-colors duration-court ${actif ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 bg-card text-muted'}`
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Catégorie">
        {(['total', ...ORDRE_FAMILLES] as const).map(f => (
          <button key={f} type="button" aria-pressed={famille === f} className={puce(famille === f)} onClick={() => setFamille(f)}>
            {f === 'total' ? 'Total' : FAMILLES[f].label}
          </button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Créneau">
        {(['tous', ...Object.keys(CRENEAUX)] as (Creneau | 'tous')[]).map(c => (
          <button key={c} type="button" aria-pressed={creneau === c} className={puce(creneau === c)} onClick={() => setCreneau(c)}>
            {c === 'tous' ? 'Tous les créneaux' : CRENEAUX[c].label}
          </button>
        ))}
      </div>
      {!liste.length ? <Vide>Aucun élève dans ce créneau.</Vide> : (
        <ol className="divide-y divide-line/10">
          {liste.map((p, i) => (
            <li key={p.id}>
              <Row to={`/eleves/${p.id}`} label={nomEleve(p)} icon={<span className="w-7 text-right text-body font-semibold tabular-nums text-muted">{rang(i)}</span>}
                detail={<ClasseChip classe={p.classe} filiere={p.filiere} />}
                value={<span className="text-body font-semibold tabular-nums text-ink">{score(p)}</span>} />
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

/** La date à partir de laquelle les points comptent, pour tous les bénévoles. */
function Depuis({ d, recharger }: { d: ReponsePoints; recharger: () => void }) {
  const [date, setDate] = useState(d.depuis)
  const [etat, setEtat] = useState<'' | 'envoi' | string>('')
  async function enregistrer(depuis: string | null) {
    setEtat('envoi')
    try { await api.put('/points/depuis', { depuis }); setEtat(''); recharger() }
    catch (e) { setEtat((e as Error).message) }
  }
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <div className="w-full max-w-xs">
        <Champ label="Les points comptent à partir du"
          aide={d.choisie ? `Date choisie. Par défaut : la rentrée (${dateCourte(d.rentree)}).` : 'Par défaut : la rentrée.'}>
          <Input type="date" value={date} max={aujourdhui()} onChange={e => setDate(e.target.value)} className="min-h-[44px]" />
        </Champ>
      </div>
      {date && date !== d.depuis && (
        <Button variant="primary" disabled={etat === 'envoi'} onClick={() => void enregistrer(date)}>{etat === 'envoi' ? 'Enregistrement…' : 'Enregistrer'}</Button>
      )}
      {d.choisie && date === d.depuis && (
        <Button disabled={etat === 'envoi'} onClick={() => void enregistrer(null)}>Revenir à la rentrée</Button>
      )}
      {etat && etat !== 'envoi' && <div className="w-full"><Erreur>{etat}</Erreur></div>}
    </div>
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
