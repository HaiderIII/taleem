import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import {
  Block, Button, Chargement, Chip, Erreur, Page, PageHeader, Pastille, Tabs, Vide, cx, useTabParam,
} from '../components/ui'
import FormEleve from '../components/FormEleve'
import FormDemande from '../components/FormDemande'
import ListeFiches from '../components/ListeFiches'
import ListeDemandes from '../components/ListeDemandes'
import EnvoiCopies from '../components/EnvoiCopies'
import NotePassation from '../components/NotePassation'
import { api } from '../lib/api'
import { dateCourte, dateLongue, quand } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type Dossier, type Notion } from '../lib/types'
import { ETATS_NOTION, MATIERES, PRESENCES, cycle, type EtatNotion, type Matiere } from '../../shared/scolaire'

const ONGLETS = ['suivi', 'fiches', 'copies', 'historique', 'reglages'] as const
type Onglet = typeof ONGLETS[number]

export default function Eleve() {
  const { id = '' } = useParams()
  const { donnees: d, erreur, recharger } = useDonnees<Dossier>(`/eleves/${id}`)
  const [onglet, setOnglet] = useTabParam<Onglet>('suivi', ONGLETS)

  if (erreur) return <Page><PageHeader section="eleves" /><Erreur>{erreur}</Erreur></Page>
  if (!d) return <Page><PageHeader section="eleves" /><Chargement /></Page>
  const e = d.eleve
  const reserve = d.fiches.filter(f => f.statut === 'reserve').length

  return (
    <Page>
      <PageHeader section="eleves" title={nomEleve(e)}
        subtitle={<>{e.classe} · {e.matieres.map(m => MATIERES[m]).join(', ') || 'matières à préciser'}{!e.actif && ' · ne vient plus'}</>} />
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'suivi', label: 'Suivi' },
        { id: 'fiches', label: `Fiches${reserve ? ` (${reserve})` : ''}` },
        { id: 'copies', label: `Copies${d.copies.length ? ` (${d.copies.length})` : ''}` },
        { id: 'historique', label: 'Historique' },
        { id: 'reglages', label: 'Modifier' },
      ]} />
      {onglet === 'suivi' && <Suivi d={d} />}
      {onglet === 'fiches' && (
        <>
          <Block title="À imprimer" aside={`${reserve} en réserve`}>
            <ListeFiches fiches={d.fiches.filter(f => f.statut === 'reserve' || f.statut === 'imprimee')} onChange={recharger}
              vide="Pas de fiche prête. Demande-en une ci-dessous, ou attends la réserve préparée par le Mac." />
          </Block>
          <Block title="Demander une fiche"><FormDemande eleveId={e.id} onEnvoyee={recharger} /></Block>
          {d.demandes.some(x => x.statut !== 'faite' && x.statut !== 'annulee') && (
            <Block title="Demandes en cours"><ListeDemandes demandes={d.demandes.filter(x => x.statut !== 'faite' && x.statut !== 'annulee')} onChange={recharger} /></Block>
          )}
          <Block title="Déjà faites">
            <ListeFiches fiches={d.fiches.filter(f => f.statut === 'faite' || f.statut === 'archivee')} onChange={recharger} vide="Rien pour l’instant." />
          </Block>
        </>
      )}
      {onglet === 'copies' && <Copies d={d} recharger={recharger} />}
      {onglet === 'historique' && <Historique d={d} />}
      {onglet === 'reglages' && <Reglages d={d} recharger={recharger} />}
    </Page>
  )
}

// ── Suivi ────────────────────────────────────────────────────────────────────

const TON_ETAT: Record<EtatNotion, string> = {
  acquis:    'bg-success/10 text-success',
  en_cours:  'bg-now/40 text-now-ink',
  difficile: 'bg-attention/10 text-attention',
  non_vu:    'bg-sunken text-muted',
}

function Suivi({ d }: { d: Dossier }) {
  const derniere = d.comportements[0]
  const parMatiere = useMemo(() => {
    const m = new Map<Matiere, Notion[]>()
    d.notions.forEach(n => m.set(n.matiere, [...(m.get(n.matiere) ?? []), n]))
    return [...m.entries()]
  }, [d.notions])

  return (
    <>
      {derniere && <Block title="À savoir en arrivant"><NotePassation n={derniere} /></Block>}
      {d.eleve.infos && <Block title="Ce que les bénévoles ont noté"><p className="texte whitespace-pre-line">{d.eleve.infos}</p></Block>}
      <Block title="Le point de Claude" aside={cycle(d.eleve.classe) === 'primaire' ? 'Primaire' : cycle(d.eleve.classe) === 'college' ? 'Collège' : 'Lycée'}>
        {d.eleve.profil
          ? <div className="prose-taleem space-y-2 whitespace-pre-line text-body">{d.eleve.profil}</div>
          : <Vide>Claude écrira ici le niveau observé, les points forts et les erreurs qui reviennent, dès les premières copies photographiées.</Vide>}
      </Block>
      <Block title="Les notions" aside={<span className="flex flex-wrap gap-2">{(Object.keys(ETATS_NOTION) as EtatNotion[]).map(k => <span key={k} className={cx('rounded-sm px-1.5 text-micro font-semibold', TON_ETAT[k])}>{ETATS_NOTION[k]}</span>)}</span>}>
        {parMatiere.length === 0 ? <Vide>Pas encore de notion suivie.</Vide> : parMatiere.map(([m, notions]) => (
          <div key={m} className="mb-5 last:mb-0">
            <h3 className="mb-2 text-label font-semibold text-muted">{MATIERES[m]}</h3>
            <ul className="flex flex-wrap gap-2">
              {notions.map(n => (
                <li key={n.notion} title={n.commentaire || ETATS_NOTION[n.etat]}
                  className={cx('rounded-lg px-3 py-1.5 text-body-sm font-medium', TON_ETAT[n.etat])}>
                  {n.notion}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Block>
    </>
  )
}

// ── Copies ───────────────────────────────────────────────────────────────────

function Copies({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  return (
    <>
      <Block title="Photographier son travail">
        <p className="mb-4 text-body-sm text-muted">Claude lit les photos pour ajuster son niveau et préparer les prochaines fiches. Évite les visages et les noms de famille dans le cadre.</p>
        <EnvoiCopies eleveId={d.eleve.id} matieres={d.eleve.matieres} fiches={d.fiches} onEnvoye={recharger} />
      </Block>
      <Block title="Ses copies">
        {d.copies.length === 0 ? <Vide>Aucune photo pour l’instant.</Vide> : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {d.copies.map(c => (
              <li key={c.id} className="apparait">
                <button onClick={() => setOuverte(ouverte === c.id ? null : c.id)} className="block w-full overflow-hidden rounded-xl border border-line/15">
                  <img src={`/api/copies/${c.id}/image`} alt={c.legende || `Copie du ${dateCourte(c.date)}`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                </button>
                <p className="mt-1.5 text-body-sm font-medium">{c.legende || (c.matiere ? MATIERES[c.matiere as Matiere] : 'Copie')}</p>
                <p className="text-micro text-muted">{dateCourte(c.date)}{c.par && `, ${c.par}`} · {c.analyse ? 'lue par Claude' : 'pas encore lue'}</p>
                {ouverte === c.id && (
                  <div className="mt-2 space-y-2">
                    {c.analyse && <p className="whitespace-pre-line rounded-lg bg-sunken p-3 text-body-sm">{c.analyse}</p>}
                    <a href={`/api/copies/${c.id}/image`} target="_blank" rel="noreferrer" className="block text-label font-semibold text-accent">Voir en grand</a>
                    <Button variant="danger" onClick={() => { if (confirm('Supprimer cette photo ?')) void api.delete(`/copies/${c.id}`).then(recharger) }}>
                      <Trash2 size={16} aria-hidden /> Supprimer
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Block>
    </>
  )
}

// ── Historique ───────────────────────────────────────────────────────────────

function Historique({ d }: { d: Dossier }) {
  const venues = d.presences.filter(p => p.statut === 'present' || p.statut === 'retard').length
  return (
    <>
      <Block title="Présences" aside={d.presences.length ? `${venues} venues sur ${d.presences.length} séances` : undefined}>
        {d.presences.length === 0 ? <Vide>Pas encore d’appel.</Vide> : (
          <ul className="flex flex-wrap gap-2">
            {d.presences.map(p => (
              <li key={p.date}><Chip tone={p.statut === 'present' ? 'succes' : p.statut === 'absent' ? 'attention' : 'neutre'}>{dateCourte(p.date)} · {PRESENCES[p.statut]}</Chip></li>
            ))}
          </ul>
        )}
      </Block>
      <Block title="Comportement et notes">
        {d.comportements.length === 0 ? <Vide>Pas encore de note.</Vide> : (
          <ul className="space-y-4">
            {d.comportements.map(k => (
              <li key={k.date}>
                <p className="flex flex-wrap items-center gap-x-3 text-body-sm">
                  <span className="font-semibold first-letter:uppercase">{dateLongue(k.date)}</span>
                  <Pastille couleur={k.couleur} />
                  {k.par && <span className="text-micro text-muted">par {k.par}</span>}
                </p>
                {k.note && <p className="texte mt-1 whitespace-pre-line">{k.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </Block>
    </>
  )
}

// ── Modifier ─────────────────────────────────────────────────────────────────

function Reglages({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const e = d.eleve
  const naviguer = useNavigate()
  const [ok, setOk] = useState(false)
  return (
    <>
      <Block title="Son dossier">
        <FormEleve depart={e} libelle="Enregistrer" onValider={async v => { await api.patch(`/eleves/${e.id}`, v); setOk(true); recharger() }} />
        {ok && <p className="mt-3 text-body-sm font-semibold text-success" role="status">Enregistré.</p>}
      </Block>
      <Block title={e.actif ? 'Il ne vient plus' : 'Il revient'}>
        <p className="mb-3 text-body-sm text-muted">{e.actif ? 'Le dossier est gardé mais l’élève disparaît de l’appel et de la réserve de fiches.' : 'L’élève revient dans l’appel et la réserve de fiches.'}</p>
        <Button onClick={() => void api.patch(`/eleves/${e.id}`, { actif: !e.actif }).then(recharger)}>{e.actif ? 'Retirer de l’appel' : 'Remettre dans l’appel'}</Button>
      </Block>
      <Block title="Effacer toutes ses données">
        <p className="mb-3 text-body-sm text-muted">À faire quand la famille le demande ou en fin d’accompagnement : l’élève, ses présences, ses notes, ses photos et ses fiches sont supprimés pour de bon.</p>
        <Button variant="danger" onClick={() => {
          if (prompt(`Pour confirmer, écris le prénom : ${e.prenom}`)?.trim() === e.prenom) void api.delete(`/eleves/${e.id}`).then(() => naviguer('/eleves'))
        }}><Trash2 size={16} aria-hidden /> Tout effacer</Button>
      </Block>
      <p className="text-micro text-muted">Dossier créé {quand(e.cree_le)}. <Link to="/eleves" className="text-accent">Tous les élèves</Link></p>
    </>
  )
}
