import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Chargement, Erreur, Page, PageHeader, Tabs, useTabParam } from '../components/ui'
import FormDemande from '../components/FormDemande'
import RangerFiches from '../components/RangerFiches'
import MacStatut from '../components/MacStatut'
import ListeDemandes from '../components/ListeDemandes'
import { useDonnees } from '../lib/useDonnees'
import type { Demande, Fiche } from '../lib/types'
import { PASTILLE_NOUVELLE, useFichesVues } from '../lib/fichesVues'
import { TYPES_FORMULAIRE } from '../../shared/scolaire'

const ONGLETS = ['imprimer', 'demander', 'file', 'faites'] as const

export default function Fiches() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('imprimer', ONGLETS)
  // Depuis le menu des jeux (« Mini-jeu ») : ?type=jeu choisit déjà le type de la demande.
  const [params] = useSearchParams()
  const typeInitial = TYPES_FORMULAIRE.find(t => t === params.get('type'))
  const fiches = useDonnees<Fiche[]>('/fiches')
  const demandes = useDonnees<Demande[]>('/demandes')
  const enCours = demandes.donnees?.filter(d => d.statut === 'en_attente' || d.statut === 'en_cours' || d.statut === 'erreur') ?? []

  // Tant qu'une demande est en cours, on suit son avancement toutes les 4 s.
  const attente = enCours.some(d => d.statut !== 'erreur')
  useEffect(() => {
    if (!attente) return
    const t = setInterval(() => { void demandes.recharger(); void fiches.recharger() }, 4_000)
    return () => clearInterval(t)
  }, [attente, demandes.recharger, fiches.recharger]) // eslint-disable-line react-hooks/exhaustive-deps

  const recharger = () => { void fiches.recharger(); void demandes.recharger() }
  // La file montre ce qui attend ou se fabrique ; les fiches prêtes depuis peu restent à portée, repliées.
  const recentes = demandes.donnees?.filter(d => d.statut === 'faite' && d.faite_le && Date.now() - Date.parse(d.faite_le) < 3 * 3600e3) ?? []
  const aImprimer = fiches.donnees?.filter(f => f.statut === 'reserve' || f.statut === 'imprimee') ?? []
  const faites = fiches.donnees?.filter(f => f.statut === 'faite' || f.statut === 'archivee') ?? []
  const { estNouvelle } = useFichesVues()
  const nouvelles = aImprimer.filter(estNouvelle).length
  // Le nom de l'onglet, avec la pastille jaune quand une fiche vient d'arriver.
  const avecPastille = (texte: string, n: number) => n
    ? <span className="inline-flex items-center gap-1.5">{texte}<span aria-hidden className={PASTILLE_NOUVELLE} /><span className="sr-only">, {n} nouvelle{n > 1 ? 's' : ''}</span></span>
    : texte

  return (
    <Page>
      <PageHeader section="fiches" subtitle="Préparées par Claude pour chaque élève, à imprimer. Le corrigé est à part, pour le bénévole." />
      {onglet !== 'demander' && <div className="mb-5"><MacStatut /></div>}
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'imprimer', label: avecPastille(`À imprimer${aImprimer.length ? ` (${aImprimer.length})` : ''}`, nouvelles) },
        { id: 'demander', label: 'Demander' },
        { id: 'file', label: `File${enCours.length ? ` (${enCours.length})` : ''}` },
        { id: 'faites', label: 'Faites' },
      ]} />
      {fiches.erreur && <Erreur>{fiches.erreur}</Erreur>}
      {onglet === 'imprimer' && (fiches.donnees ? <RangerFiches fiches={aImprimer} onChange={recharger} vide="Aucune fiche prête pour l’instant." /> : <Chargement />)}
      {onglet === 'demander' && <FormDemande typeInitial={typeInitial} onEnvoyee={() => { recharger(); setOnglet('file') }} />}
      {onglet === 'file' && (demandes.donnees ? (
        <>
          <ListeDemandes demandes={enCours} avecEleve onChange={recharger} />
          {recentes.length > 0 && (
            <details className="group mt-6 rounded-xl border border-line/15 bg-card">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span className="flex-1">Prêtes ces dernières heures</span>
                <span className="rounded-full bg-sunken px-2.5 py-0.5 text-label tabular-nums text-muted">{recentes.length}</span>
              </summary>
              <div className="border-t border-line/10 px-4"><ListeDemandes demandes={recentes} avecEleve onChange={recharger} /></div>
            </details>
          )}
        </>
      ) : <Chargement />)}
      {onglet === 'faites' && (fiches.donnees ? <RangerFiches fiches={faites} onChange={recharger} vide="Rien pour l’instant." /> : <Chargement />)}
    </Page>
  )
}
