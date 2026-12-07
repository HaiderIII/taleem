import { Link } from 'react-router-dom'
import { ClipboardCheck, FileText, Smile } from 'lucide-react'
import { Block, Chargement, Erreur, LienBouton, Page, PageHeader, Vide } from '../components/ui'
import MacStatut from '../components/MacStatut'
import NotePassation from '../components/NotePassation'
import { Avatar, ClasseChip } from '../components/Teintes'
import { aujourdhui, dateLongue } from '../lib/dates'
import { useSession } from '../lib/session'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type LigneSeance } from '../lib/types'

export default function Jour() {
  const { prenom } = useSession()
  const date = aujourdhui()
  const { donnees, erreur } = useDonnees<LigneSeance[]>(`/seance?date=${date}`)
  const pointes = donnees?.filter(e => e.presence).length ?? 0
  const presents = donnees?.filter(e => e.presence === 'present' || e.presence === 'retard') ?? []
  const aLire = (presents.length ? presents : donnees ?? []).filter(e => e.precedente?.note || e.precedente?.couleur === 'rouge')
  const reserve = donnees?.reduce((s, e) => s + e.reserve, 0) ?? 0

  return (
    <Page>
      <PageHeader section="jour" title={`Bonjour ${prenom}`} subtitle={<span className="first-letter:uppercase">{dateLongue(date)}</span>} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : (
        <>
          <Block>
            <div className="grid gap-3 sm:grid-cols-3">
              <Raccourci to="/presences" icone={<ClipboardCheck size={20} />} titre="Faire l’appel"
                detail={donnees.length ? `${pointes} sur ${donnees.length} pointés` : 'Ajoute d’abord les élèves'} />
              <Raccourci to="/comportement" icone={<Smile size={20} />} titre="Comportement" detail="Couleur et note de fin de séance" />
              <Raccourci to="/fiches" icone={<FileText size={20} />} titre="Fiches" detail={reserve ? `${reserve} prête${reserve > 1 ? 's' : ''} à imprimer` : 'Demander une fiche'} />
            </div>
          </Block>
          <Block title="À savoir aujourd’hui" aside={presents.length ? 'élèves présents' : 'tous les élèves'}>
            {aLire.length === 0 ? <Vide>Aucune note laissée à la dernière séance.</Vide> : (
              <ul className="space-y-5">
                {aLire.map(e => (
                  <li key={e.id} className="apparait">
                    <Link to={`/eleves/${e.id}`} className="mb-2 inline-flex items-center gap-3 text-body font-semibold text-ink no-underline hover:text-accent"><Avatar prenom={e.prenom} classe={e.classe} />{nomEleve(e)} <ClasseChip classe={e.classe} /></Link>
                    <NotePassation n={e.precedente!} />
                  </li>
                ))}
              </ul>
            )}
          </Block>
          <Block title="Fabrication des fiches">
            <MacStatut />
            <div className="mt-4"><LienBouton to="/fiches?tab=demander">Demander une fiche</LienBouton></div>
          </Block>
        </>
      )}
    </Page>
  )
}

function Raccourci({ to, icone, titre, detail }: { to: string; icone: React.ReactNode; titre: string; detail: string }) {
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-xl border border-line/15 p-4 no-underline transition-[border-color,transform] duration-court ease-doux hover:-translate-y-px hover:border-accent">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">{icone}</span>
      <span>
        <span className="block text-body font-semibold text-ink">{titre}</span>
        <span className="block text-body-sm text-muted">{detail}</span>
      </span>
    </Link>
  )
}
