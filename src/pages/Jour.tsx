import { Link } from 'react-router-dom'
import { Camera, ClipboardCheck, FileText, ScanLine, Smile } from 'lucide-react'
import { Block, Chargement, Erreur, LienBouton, Page, PageHeader, Vide } from '../components/ui'
import MacStatut, { type Etat } from '../components/MacStatut'
import { Avatar, ClasseChip } from '../components/Teintes'
import { aujourdhui, dateLongue } from '../lib/dates'
import { NOM_JOUR_SEANCE, derniereSeance, estJourDeSeance, joursEntre, prochaineSeance } from '../../shared/scolaire'
import { useSession } from '../lib/session'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type LigneSeance, type Travail } from '../lib/types'

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export default function Jour() {
  const { prenom } = useSession()
  // L'aide aux devoirs a lieu le dimanche. Le dimanche, tout parle de la séance du jour ;
  // les autres jours, l'appel est celui du dernier dimanche et les notes à lire préparent le prochain.
  const auj = aujourdhui()
  const seance = estJourDeSeance(auj)
  const derniere = derniereSeance(auj), prochaine = prochaineSeance(auj)
  const { donnees, erreur } = useDonnees<LigneSeance[]>(`/seance?date=${derniere}`)
  const avant = useDonnees<LigneSeance[]>(seance ? null : `/seance?date=${prochaine}`)
  const pourLaSeance = seance ? donnees : avant.donnees
  const pointes = donnees?.filter(e => e.presence).length ?? 0
  const presents = seance ? donnees?.filter(e => e.presence === 'present' || e.presence === 'retard') ?? [] : []
  const aLire = (presents.length ? presents : pourLaSeance ?? []).filter(e => e.note_a_lire)
  const reserve = donnees?.reduce((s, e) => s + e.reserve, 0) ?? 0
  // Pendant la séance : où en sont les couleurs, les fiches que le Mac prépare, les copies photographiées.
  const colores = presents.filter(e => e.couleur).length
  const { donnees: etat } = useDonnees<Etat>(seance ? '/etat' : null)
  const enPreparation = (etat?.file ?? 0) + (etat?.en_cours ?? 0)
  const { donnees: travaux } = useDonnees<Travail[]>(seance ? '/travaux' : null)
  const copiesDuJour = travaux?.filter(t => t.date === auj).reduce((n, t) => n + (t.copies?.length ?? 0), 0) ?? 0
  const detailFiches = [reserve ? `${reserve} prête${reserve > 1 ? 's' : ''} à imprimer` : null,
    enPreparation ? `${enPreparation} en préparation` : null].filter(Boolean).join(' · ') || 'Demander une fiche'
  const dans = joursEntre(auj, prochaine)
  const sousTitre = seance
    ? <>{majuscule(dateLongue(auj))} · <span className="font-semibold text-ink">jour de séance</span></>
    : <>{majuscule(dateLongue(auj))} · prochaine séance {NOM_JOUR_SEANCE}{dans === 1 ? ', demain' : ` ${dateLongue(prochaine).replace(/^\S+ /, '')}, dans ${dans} jours`}</>

  return (
    <Page>
      <PageHeader section="jour" title={`Bonjour ${prenom}`} subtitle={sousTitre} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : (
        <>
          <Block>
            <div className={seance ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 sm:grid-cols-3'}>
              <Raccourci to="/presences" icone={<ClipboardCheck size={20} />} titre={seance ? 'Faire l’appel' : 'Appel de dimanche dernier'}
                detail={donnees.length ? `${pointes} sur ${donnees.length} pointés` : 'Ajoute d’abord les élèves'} />
              <Raccourci to="/comportement" icone={<Smile size={20} />} titre="Comportement"
                detail={!seance ? 'Les notes de dimanche dernier' : presents.length ? `${colores} sur ${presents.length} avec leur couleur` : 'Couleur et note de fin de séance'} />
              <Raccourci to="/fiches" icone={<FileText size={20} />} titre="Fiches" detail={detailFiches} />
              {seance && <Raccourci to="/travaux?nouveau=1" icone={<Camera size={20} />} titre="Photographier une copie"
                detail={copiesDuJour ? `${copiesDuJour} copie${copiesDuJour > 1 ? 's' : ''} aujourd’hui` : 'Devoirs, contrôle : Claude suit son niveau'} />}
              {seance && <Raccourci to="/f" icone={<ScanLine size={20} />} titre="Photographier une fiche faite"
                detail="Le QR code retrouve l’élève, la suivante se prépare" />}
            </div>
          </Block>
          <Block title={seance ? 'À savoir aujourd’hui' : `À savoir pour ${NOM_JOUR_SEANCE}`} aside={presents.length ? 'élèves présents' : 'tous les élèves'}>
            {!pourLaSeance ? <Chargement /> : aLire.length === 0 ? <Vide>Aucune note laissée à la dernière séance.</Vide> : (
              <>
                <p className="mb-3 text-body-sm text-muted">Une note a été laissée pour eux à la dernière séance. Elle se lit dans leur fiche ou dans Comportement.</p>
                <ul className="space-y-2">
                  {aLire.map(e => (
                    <li key={e.id} className="apparait">
                      <Link to={`/eleves/${e.id}`} className="flex min-h-[48px] items-center gap-3 text-body font-semibold text-ink no-underline hover:text-accent"><Avatar prenom={e.prenom} classe={e.classe} />{nomEleve(e)} <ClasseChip classe={e.classe} filiere={e.filiere} /><span className="ml-auto text-body-sm font-semibold text-accent">Lire la note</span></Link>
                    </li>
                  ))}
                </ul>
              </>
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
