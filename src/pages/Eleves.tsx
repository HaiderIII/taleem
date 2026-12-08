import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Block, Button, Chargement, Erreur, Input, Page, PageHeader, Row, Vide } from '../components/ui'
import FormEleve from '../components/FormEleve'
import { Avatar, ClasseChip, MatiereChip } from '../components/Teintes'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe } from '../lib/types'
import { CLASSES, cycle } from '../../shared/scolaire'

const CYCLES = [['primaire', 'Primaire'], ['college', 'Collège'], ['lycee', 'Lycée']] as const

export default function Eleves() {
  const { donnees, erreur } = useDonnees<EleveListe[]>('/eleves')
  const [ajout, setAjout] = useState(false)
  const [q, setQ] = useState('')
  const naviguer = useNavigate()

  const groupes = useMemo(() => {
    const f = (donnees ?? []).filter(e => e.actif && (!q || `${e.prenom} ${e.classe}`.toLowerCase().includes(q.toLowerCase())))
    // Trois groupes plutôt qu'un par classe : avec peu d'élèves par classe, la liste reste courte.
    const rang = (e: EleveListe) => CLASSES.indexOf(e.classe as typeof CLASSES[number])
    return CYCLES.map(([id, nom]) => [nom, f.filter(e => cycle(e.classe) === id)
      .sort((a, b) => rang(a) - rang(b) || a.prenom.localeCompare(b.prenom))] as const).filter(([, l]) => l.length)
  }, [donnees, q])
  const anciens = donnees?.filter(e => !e.actif) ?? []

  return (
    <Page>
      <PageHeader section="eleves" subtitle="Chaque élève a son dossier : son niveau, ses notions, ses copies et ses fiches."
        actions={!ajout && <Button variant="primary" onClick={() => setAjout(true)}><Plus size={18} aria-hidden /> Ajouter</Button>} />
      {ajout && (
        <Block title="Nouvel élève">
          <FormEleve libelle="Ajouter l’élève" onAnnuler={() => setAjout(false)} onValider={async d => {
            const { id } = await api.post<{ id: string }>('/eleves', d)
            naviguer(`/eleves/${id}`)
          }} />
        </Block>
      )}
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : donnees.length === 0 ? (
        !ajout && <Vide>Aucun élève pour l’instant. Commence par en ajouter un.</Vide>
      ) : (
        <>
          <div className="mb-6 max-w-sm"><Input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher un prénom ou une classe" aria-label="Chercher un élève" /></div>
          {groupes.map(([nom, liste]) => (
            <Block key={nom} title={nom} aside={`${liste.length} élève${liste.length > 1 ? 's' : ''}`}>
              {liste.map(e => (
                <Row key={e.id} to={`/eleves/${e.id}`} label={nomEleve(e)} icon={<Avatar prenom={e.prenom} classe={e.classe} />}
                  detail={<>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <ClasseChip classe={e.classe} filiere={e.filiere} />
                      {e.matieres.length ? e.matieres.map(m => <MatiereChip key={m} matiere={m} />) : 'Matières à préciser'}
                    </span>
                    {(e.reserve > 0 || e.derniere_venue) && <span className="mt-1 block text-micro text-muted">
                      {[e.reserve ? `${e.reserve} fiche${e.reserve > 1 ? 's' : ''} en réserve` : null, e.derniere_venue ? `dernière venue le ${dateCourte(e.derniere_venue)}` : null].filter(Boolean).join(' · ')}
                    </span>}
                  </>} />
              ))}
            </Block>
          ))}
          {anciens.length > 0 && (
            <Block title="Ne viennent plus" aside={`${anciens.length}`}>
              {anciens.map(e => <Row key={e.id} to={`/eleves/${e.id}`} label={nomEleve(e)} icon={<Avatar prenom={e.prenom} classe={e.classe} />} detail={e.classe} />)}
            </Block>
          )}
        </>
      )}
    </Page>
  )
}
