import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Block, Card, Chargement, Choix, Erreur, Page, PageHeader, Vide, cx } from '../components/ui'
import { useDonnees } from '../lib/useDonnees'
import { dateCourte } from '../lib/dates'
import { ETAPES, MATIERES, TYPES_FICHE } from '../../shared/scolaire'
import { GENRES, PERIODES, dureeCourte, lirePeriode, type Periode, type Stats as StatsT } from '../../shared/stats'

const nomType = (t: string) => (t in TYPES_FICHE ? TYPES_FICHE[t as keyof typeof TYPES_FICHE].label : t)
const nomMatiere = (m: string) => (m in MATIERES ? MATIERES[m as keyof typeof MATIERES] : m)
const nomGenre = (g: string) => (g in GENRES ? GENRES[g as keyof typeof GENRES] : g)
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`
const dollars = (usd: number) => `${usd.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`

/**
 * Les statistiques des fiches : combien, en combien de temps, et ce que Claude a
 * consommé pour les faire. La période reste dans l'adresse (?jours=30).
 */
export default function Stats() {
  const [params, setParams] = useSearchParams()
  const periode = lirePeriode(params.get('jours') ?? 30)
  const { donnees: st, erreur } = useDonnees<StatsT>(`/stats?jours=${periode}`)
  const choisir = (p: Periode) => setParams(prev => {
    const n = new URLSearchParams(prev)
    if (p === 30) n.delete('jours'); else n.set('jours', String(p))
    return n
  }, { replace: true })

  return (
    <Page>
      <PageHeader section="stats" subtitle="Combien de fiches Claude a faites, en combien de temps, et ce que ça lui a demandé." />
      <Choix label="Période" className="mb-6"
        options={(Object.keys(PERIODES).map(Number) as Periode[]).sort((a, b) => (a || 1e9) - (b || 1e9)).map(p => ({ id: String(p), label: PERIODES[p] }))}
        value={String(periode)} onChange={v => v !== null && choisir(Number(v) as Periode)} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {!st ? (!erreur && <Chargement />) : <Contenu st={st} />}
    </Page>
  )
}

function Contenu({ st }: { st: StatsT }) {
  const f = st.fiches, t = st.temps, cl = st.claude
  const passages = cl.par_genre.reduce((s, g) => s + g.n, 0)
  return (
    <>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tuile titre="Fiches faites" valeur={String(f.total)}
          detail={f.total ? `${f.demandees} demandées, ${f.reserve} d’avance` : `${f.depuis_toujours} depuis le début`} />
        <Tuile titre="De la demande à l’énoncé" valeur={dureeCourte(t.total_s)} detail="médiane, attente comprise" />
        <Tuile titre="Imprimées" valeur={String(f.imprimees)} detail={`sur ${pluriel(f.total, 'fiche')}`} />
        <Tuile titre="Temps de Claude" valeur={dureeCourte(cl.total_s || null)} detail={pluriel(passages, 'passage')} />
      </div>

      <Block title="Par séance" aside="fiches faites dans la semaine qui y mène">
        <Barres items={[...st.semaines].reverse().map(w => ({
          cle: w.seance, label: dateCourte(w.seance), n: w.n,
          detail: w.n ? `${w.demandees} demandée${w.demandees > 1 ? 's' : ''}` : '',
        }))} />
      </Block>

      <Block title="Temps" aside="médianes">
        {st.demandes.total === 0 && !t.par_type.length ? <Vide>Aucune demande sur cette période.</Vide> : (
          <>
            <dl className="grid gap-x-8 sm:grid-cols-2">
              <Ligne label="Attente dans la file" valeur={dureeCourte(t.attente_s)} />
              <Ligne label="Fabrication jusqu’à l’énoncé" valeur={dureeCourte(t.enonce_s)} />
              <Ligne label="Jusqu’au corrigé" valeur={dureeCourte(t.corrige_s)} />
              <Ligne label="Demandes" valeur={`${st.demandes.faites} prêtes sur ${st.demandes.total}`}
                detail={[st.demandes.echecs && pluriel(st.demandes.echecs, 'échec'), st.demandes.annulees && `${st.demandes.annulees} annulée${st.demandes.annulees > 1 ? 's' : ''}`,
                  st.demandes.en_attente && `${st.demandes.en_attente} en attente`].filter(Boolean).join(', ') || undefined} />
            </dl>
            {t.par_type.length > 0 && (
              <>
                <h3 className="mb-1 mt-6 text-body font-semibold text-ink">Par type de fiche</h3>
                <ul className="divide-y divide-line/10">
                  {t.par_type.map(x => (
                    <li key={x.cle} className="flex min-h-[52px] flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                      <span className="w-full min-w-0 text-body text-ink sm:w-auto sm:flex-1">{nomType(x.cle)} <span className="text-body-sm text-muted">({x.n})</span></span>
                      <span className="text-body-sm tabular-nums text-muted">énoncé en <strong className="font-semibold text-ink">{dureeCourte(x.enonce_s)}</strong></span>
                      <span className="text-body-sm tabular-nums text-muted">fini en {dureeCourte(x.duree_s)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {t.etapes.length > 0 && (
              <>
                <h3 className="mb-1 mt-6 text-body font-semibold text-ink">Où passe le temps</h3>
                <p className="mb-2 text-body-sm text-muted">Le moment où chaque étape commence, compté depuis le lancement.</p>
                <ol className="divide-y divide-line/10">
                  {t.etapes.map(e => (
                    <li key={e.etape} className="flex min-h-[48px] items-center gap-3 py-2">
                      <span className="min-w-0 flex-1 text-body-sm text-ink">{ETAPES[e.etape].label}</span>
                      <span className="shrink-0 text-body-sm tabular-nums text-muted">à {dureeCourte(e.s)}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </>
        )}
      </Block>

      <Block title="Ce qui a été fait">
        {f.total === 0 ? <Vide>Aucune fiche sur cette période.</Vide> : (
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-body font-semibold text-ink">Par type</h3>
              <Barres items={f.par_type.map(x => ({ cle: x.cle, label: nomType(x.cle), n: x.n }))} />
            </div>
            <div>
              <h3 className="mb-2 text-body font-semibold text-ink">Par matière</h3>
              <Barres items={f.par_matiere.map(x => ({ cle: x.cle, label: nomMatiere(x.cle), n: x.n }))} />
            </div>
          </div>
        )}
      </Block>

      <Block title="Claude" aside={cl.cout_usd > 0 ? `équivalent API : ${dollars(cl.cout_usd)}` : undefined}>
        {!cl.par_genre.length ? (
          <Vide>{st.mesures_depuis
            ? 'Aucun passage de Claude sur cette période.'
            : 'Le Mac note le temps et la consommation de Claude depuis cette version : les chiffres arriveront avec les prochaines fiches.'}</Vide>
        ) : (
          <>
            <ul className="divide-y divide-line/10">
              {cl.par_genre.map(g => (
                <li key={g.cle} className="py-3">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="flex-1 text-body font-medium text-ink">{nomGenre(g.cle)}</span>
                    <span className="text-body-sm tabular-nums text-muted">{pluriel(g.n, 'passage')}{g.echecs ? `, ${g.echecs} raté${g.echecs > 1 ? 's' : ''}` : ''}</span>
                  </div>
                  <p className="mt-0.5 text-body-sm tabular-nums text-muted">
                    {dureeCourte(g.duree_s)} par passage, {dureeCourte(g.total_s || null)} en tout
                    {g.tours != null && `, ${g.tours} tours`}
                    {g.jetons_sortie > 0 && `, ${Math.round(g.jetons_sortie / 1000).toLocaleString('fr-FR')} k jetons écrits`}
                    {g.cout_usd > 0 && `, ${dollars(g.cout_usd)}`}
                  </p>
                </li>
              ))}
            </ul>
            {cl.par_modele.length > 0 && (
              <p className="mt-4 text-body-sm text-muted">
                Modèles : {cl.par_modele.map(m => `${m.cle} (${pluriel(m.n, 'passage')}${m.cout_usd > 0 ? `, ${dollars(m.cout_usd)}` : ''})`).join(', ')}.
              </p>
            )}
            {cl.quota > 0 && <p className="mt-2 text-body-sm text-attention">Limite d’utilisation de Claude atteinte {cl.quota} fois.</p>}
            <p className="mt-2 text-body-sm text-muted">
              Le montant est ce que coûteraient ces passages au prix de l’API : l’abonnement est forfaitaire, c’est un repère pour voir ce qui pèse sur la limite.
            </p>
          </>
        )}
      </Block>

      {st.eleves.length > 0 && (
        <Block title="Par élève" aside={pluriel(st.eleves.length, 'élève')}>
          <Barres items={st.eleves.map(e => ({ cle: e.eleve_id, label: `${e.prenom}${e.initiale ? ` ${e.initiale}.` : ''}`, n: e.n, to: `/eleves/${e.eleve_id}` }))} />
        </Block>
      )}
    </>
  )
}

function Tuile({ titre, valeur, detail }: { titre: string; valeur: string; detail?: string }) {
  return (
    <Card className="p-4">
      <p className="text-label text-muted">{titre}</p>
      <p className="mt-1 text-heading font-semibold tabular-nums text-ink">{valeur}</p>
      {detail && <p className="mt-1 text-micro text-muted">{detail}</p>}
    </Card>
  )
}

function Ligne({ label, valeur, detail }: { label: string; valeur: string; detail?: string }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-b border-line/10 py-2.5">
      <dt className="min-w-0 flex-1 text-body text-ink">{label}{detail && <span className="block text-body-sm text-muted">{detail}</span>}</dt>
      <dd className="shrink-0 text-body font-semibold tabular-nums text-ink">{valeur}</dd>
    </div>
  )
}

/** Une liste de barres horizontales : le nom, la barre (longueur relative au plus grand), le nombre. */
function Barres({ items }: { items: { cle: string; label: ReactNode; n: number; detail?: string; to?: string }[] }) {
  const max = Math.max(1, ...items.map(x => x.n))
  return (
    <ul className="space-y-1">
      {items.map(x => {
        const corps = (
          <>
            <span className="w-28 shrink-0 text-body-sm leading-snug text-ink [overflow-wrap:anywhere] sm:w-40">{x.label}</span>
            <span aria-hidden className="relative h-2.5 flex-1 overflow-hidden rounded-sm bg-sunken">
              {x.n > 0 && <span className="absolute inset-y-0 left-0 rounded-sm bg-accent" style={{ width: `${Math.max(2, (x.n / max) * 100)}%` }} />}
            </span>
            <span className="w-8 shrink-0 text-right text-body-sm font-semibold tabular-nums text-ink">{x.n}</span>
            {x.detail !== undefined && <span className="hidden w-28 shrink-0 text-micro text-muted sm:block">{x.detail}</span>}
          </>
        )
        const classe = 'flex min-h-[40px] items-center gap-3'
        return (
          <li key={x.cle}>
            {x.to
              ? <Link to={x.to} className={cx(classe, '-mx-2 rounded-lg px-2 no-underline transition-colors duration-court hover:bg-sunken')}>{corps}</Link>
              : <div className={classe}>{corps}</div>}
          </li>
        )
      })}
    </ul>
  )
}
