import { useEffect } from 'react'
import { Chargement, Erreur, Page, PageHeader, Tabs, useTabParam } from '../components/ui'
import FormDemande from '../components/FormDemande'
import RangerFiches from '../components/RangerFiches'
import MacStatut from '../components/MacStatut'
import ListeDemandes from '../components/ListeDemandes'
import { useDonnees } from '../lib/useDonnees'
import type { Demande, Fiche } from '../lib/types'

const ONGLETS = ['imprimer', 'demander', 'file', 'faites'] as const

export default function Fiches() {
  const [onglet, setOnglet] = useTabParam<typeof ONGLETS[number]>('imprimer', ONGLETS)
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
  const aImprimer = fiches.donnees?.filter(f => f.statut === 'reserve' || f.statut === 'imprimee') ?? []
  const faites = fiches.donnees?.filter(f => f.statut === 'faite' || f.statut === 'archivee') ?? []

  return (
    <Page>
      <PageHeader section="fiches" subtitle="Les fiches PDF préparées par Claude pour chaque élève, à imprimer. Le corrigé est à part, pour le bénévole." />
      {onglet !== 'demander' && <div className="mb-5"><MacStatut /></div>}
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'imprimer', label: `À imprimer${aImprimer.length ? ` (${aImprimer.length})` : ''}` },
        { id: 'demander', label: 'Demander' },
        { id: 'file', label: `File${enCours.length ? ` (${enCours.length})` : ''}` },
        { id: 'faites', label: 'Faites' },
      ]} />
      {fiches.erreur && <Erreur>{fiches.erreur}</Erreur>}
      {onglet === 'imprimer' && (fiches.donnees ? <RangerFiches fiches={aImprimer} onChange={recharger} vide="Aucune fiche prête pour l’instant." /> : <Chargement />)}
      {onglet === 'demander' && <FormDemande onEnvoyee={() => { recharger(); setOnglet('file') }} />}
      {onglet === 'file' && (demandes.donnees ? <ListeDemandes demandes={demandes.donnees} avecEleve onChange={recharger} /> : <Chargement />)}
      {onglet === 'faites' && (fiches.donnees ? <RangerFiches fiches={faites} onChange={recharger} vide="Rien pour l’instant." /> : <Chargement />)}
    </Page>
  )
}
