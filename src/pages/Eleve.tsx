import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookOpenCheck, Camera, ChevronRight, Trash2 } from 'lucide-react'
import {
  Block, Button, Chargement, Chip, Erreur, LienBouton, Page, PageHeader, Pastille, Tabs, Vide, cx, useTabParam, TexteClaude, TexteLong } from '../components/ui'
import FormEleve from '../components/FormEleve'
import FormDemande from '../components/FormDemande'
import ListeFiches from '../components/ListeFiches'
import ListeDemandes from '../components/ListeDemandes'
import { Vignettes } from '../components/Photos'
import IlAFini from '../components/IlAFini'
import { estActive, useRafraichir } from '../components/Progression'
import { etatLecon } from './Lecon'
import NotePassation from '../components/NotePassation'
import { PointsEleve } from '../components/Points'
import ChoixCreneaux from '../components/Creneaux'
import { ClasseChip, MatiereChip } from '../components/Teintes'
import { api } from '../lib/api'
import { dateCourte, dateLongue, quand } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type Dossier, type Fiche, type Notion } from '../lib/types'
import { CRENEAUX, ETATS_NOTION, MATIERES, ORIGINES, PRESENCES, cycle, lireCreneaux, type EtatNotion, type Matiere } from '../../shared/scolaire'

const ONGLETS = ['suivi', 'lecons', 'cours', 'fiches', 'copies', 'historique', 'reglages'] as const
type Onglet = typeof ONGLETS[number]

export default function Eleve() {
  const { id = '' } = useParams()
  const { donnees: d, erreur, recharger } = useDonnees<Dossier>(`/eleves/${id}`)
  const [onglet, setOnglet] = useTabParam<Onglet>('suivi', ONGLETS)
  // Une fiche en fabrication : on suit son avancement.
  useRafraichir(!!d?.demandes.some(estActive), recharger)

  if (erreur) return <Page><PageHeader section="eleves" /><Erreur>{erreur}</Erreur></Page>
  if (!d) return <Page><PageHeader section="eleves" /><Chargement /></Page>
  const e = d.eleve
  const reserve = d.fiches.filter(f => f.statut === 'reserve').length
  const nbCours = chapitres(d).length

  return (
    <Page>
      <PageHeader section="eleves" title={nomEleve(e)}
        subtitle={<span className="flex flex-wrap items-center gap-2"><ClasseChip classe={e.classe} filiere={e.filiere} />{lireCreneaux(e.creneau).map(c => <span key={c} className="rounded-full bg-accent/10 px-2.5 py-0.5 text-micro font-semibold text-accent">{CRENEAUX[c].label}</span>)}{e.matieres.length ? e.matieres.map(m => <MatiereChip key={m} matiere={m} />) : 'matières à préciser'}{!e.actif && ' · ne vient plus'}</span>}
        actions={e.actif && <div className="grid w-full grid-cols-2 items-start gap-2 sm:flex sm:w-auto">
          <LienBouton variant="primary" to={`/eleves/${e.id}/lecon`} className="!whitespace-normal px-3 text-center leading-tight"><BookOpenCheck size={18} aria-hidden className="shrink-0" /> Contrôler une leçon</LienBouton>
          <IlAFini d={d} recharger={recharger} />
        </div>} />
      <Tabs value={onglet} onChange={setOnglet} tabs={[
        { id: 'suivi', label: 'Suivi' },
        { id: 'lecons', label: `Leçons${d.lecons.length ? ` (${d.lecons.length})` : ''}` },
        { id: 'cours', label: `Cours${nbCours ? ` (${nbCours})` : ''}` },
        { id: 'fiches', label: `Fiches${reserve ? ` (${reserve})` : ''}` },
        { id: 'copies', label: `Travaux${d.travaux.length ? ` (${d.travaux.length})` : ''}` },
        { id: 'historique', label: 'Historique' },
        { id: 'reglages', label: 'Modifier' },
      ]} />
      {onglet === 'suivi' && <Suivi d={d} recharger={recharger} />}
      {onglet === 'lecons' && <Lecons d={d} />}
      {onglet === 'cours' && <Cours d={d} recharger={recharger} />}
      {onglet === 'fiches' && (
        <>
          <Block title="À imprimer" aside={`${reserve} en réserve`}>
            <ListeFiches fiches={d.fiches.filter(f => f.statut === 'reserve' || f.statut === 'imprimee')} onChange={recharger}
              vide="Pas de fiche prête. Demande-en une ci-dessous, ou attends la réserve préparée par le Mac." />
          </Block>
          <Block title="Demander une fiche"><FormDemande eleveId={e.id} classeEleve={e.classe} matieres={e.matieres} onEnvoyee={recharger} /></Block>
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

/** Le quiz dans le dossier : seulement les questions de sa classe, et ce qu'il a raté. */
function QuizDuDossier({ q, classe }: { q: NonNullable<Dossier['quiz']>; classe: string }) {
  const nom = (cle: string) => cle.startsWith('cours:') ? (MATIERES[cle.slice(6) as Matiere] ?? cle.slice(6)) : ({ culture: 'Culture générale', sport: 'Sport', islam: 'Culture de l’islam' } as Record<string, string>)[cle] ?? cle
  return (
    <Block title="Quiz" aside={q.reponses ? `${Math.round((100 * q.justes) / q.reponses)} % de bonnes réponses` : undefined}>
      <p className="mb-3 text-body-sm text-muted">Seulement les questions de {classe}.{q.au_dessus_justes > 0 && <> Et {q.au_dessus_justes} bonne{q.au_dessus_justes > 1 ? 's' : ''} réponse{q.au_dessus_justes > 1 ? 's' : ''} à des questions d’une classe au-dessus (bonus).</>}</p>
      {q.par_theme.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-2">
          {q.par_theme.sort((a, b) => b.n - a.n).map(t => <li key={t.cle} className="rounded-full bg-sunken px-3 py-1 text-body-sm text-ink">{nom(t.cle)} <b>{t.justes}/{t.n}</b></li>)}
        </ul>
      )}
      {q.ratees.length > 0 && (
        <>
          <p className="mb-1 text-label font-semibold text-ink">À revoir</p>
          <ul className="divide-y divide-line/10">
            {q.ratees.slice(0, 8).map((x, i) => (
              <li key={i} className="py-2 text-body-sm">
                <span className="text-ink">{x.enonce}</span>
                <span className="block text-muted">{x.notion ? `${x.notion} · ` : ''}la réponse : <b className="text-ink">{x.reponse}</b> · {dateCourte(x.date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Block>
  )
}

function Suivi({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const [creneauEnvoi, setCreneauEnvoi] = useState(false)
  const derniere = d.comportements[0]
  const parMatiere = useMemo(() => {
    const m = new Map<Matiere, Notion[]>()
    d.notions.forEach(n => m.set(n.matiere, [...(m.get(n.matiere) ?? []), n]))
    return [...m.entries()]
  }, [d.notions])

  return (
    <>
      {d.eleve.actif && (
        <Block title="Ses créneaux le dimanche" aside={creneauEnvoi ? 'Enregistrement…' : lireCreneaux(d.eleve.creneau).length > 1 ? 'Plusieurs créneaux' : undefined}>
          <ChoixCreneaux value={d.eleve.creneau} desactive={creneauEnvoi}
            onChange={async c => { setCreneauEnvoi(true); try { await api.patch(`/eleves/${d.eleve.id}`, { creneau: c }); recharger() } finally { setCreneauEnvoi(false) } }} />
        </Block>
      )}
      {derniere && <Block title="À savoir en arrivant"><NotePassation n={derniere} /></Block>}
      {d.eleve.infos && <Block title="Ce que les bénévoles ont noté"><p className="texte whitespace-pre-line">{d.eleve.infos}</p></Block>}
      {d.eleve.actif && <PointsEleve eleveId={d.eleve.id} />}
      {d.quiz && (d.quiz.reponses > 0 || d.quiz.au_dessus_justes > 0) && <QuizDuDossier q={d.quiz} classe={d.eleve.classe} />}
      <Block title="Le point de Claude" aside={cycle(d.eleve.classe) === 'primaire' ? 'Primaire' : cycle(d.eleve.classe) === 'college' ? 'Collège' : 'Lycée'}>
        {d.eleve.profil
          ? <TexteClaude className="text-body">{d.eleve.profil}</TexteClaude>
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

// ── Cours ────────────────────────────────────────────────────────────────────

const cle = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(les?|la|des|du)\s+|^l['’]\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Ses fiches de cours, la plus récente de chaque chapitre, par matière. */
function chapitres(d: Dossier) {
  const vus = new Map<string, Fiche>()
  // d.fiches arrive de la plus récente à la plus ancienne : on garde la première de chaque chapitre.
  for (const f of d.fiches) {
    if (f.type !== 'cours' || f.statut === 'archivee') continue
    const k = `${f.matiere}|${cle(f.notion || f.titre)}`
    if (!vus.has(k)) vus.set(k, f)
  }
  return [...vus.values()]
}

function Cours({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const parMatiere = useMemo(() => {
    const m = new Map<Matiere, Fiche[]>()
    for (const f of chapitres(d)) m.set(f.matiere, [...(m.get(f.matiere) ?? []), f])
    for (const l of m.values()) l.sort((a, b) => (a.notion || a.titre).localeCompare(b.notion || b.titre, 'fr'))
    return [...m.entries()]
  }, [d])
  const enCours = d.demandes.filter(x => x.type === 'cours' && x.statut !== 'faite' && x.statut !== 'annulee')
  return (
    <>
      <Block>
        <p className="text-body-sm text-muted">Une fiche par chapitre, à donner à l’élève, qui la garde pour réviser à la maison. En <strong className="font-semibold text-attention">rouge</strong>, la leçon à savoir par cœur ; en <strong className="font-semibold text-success">vert</strong>, les méthodes pour réussir les exercices, avec un exemple.</p>
      </Block>
      {enCours.length > 0 && <Block title="En préparation"><ListeDemandes demandes={enCours} onChange={recharger} /></Block>}
      {parMatiere.length === 0
        ? <Block title="Ses cours"><Vide>Pas encore de fiche de cours. Demande la première ci-dessous.</Vide></Block>
        : parMatiere.map(([m, fiches]) => (
          <Block key={m} title={MATIERES[m]} aside={`${fiches.length} chapitre${fiches.length > 1 ? 's' : ''}`}>
            <ListeFiches fiches={fiches} onChange={recharger} vide="" />
          </Block>
        ))}
      <Block title="Demander la fiche d’un chapitre">
        <FormDemande eleveId={d.eleve.id} matieres={d.eleve.matieres} onEnvoyee={recharger} typeInitial="cours" />
      </Block>
    </>
  )
}

// ── Leçons ───────────────────────────────────────────────────────────────────

function Lecons({ d }: { d: Dossier }) {
  return (
    <>
      <Block>
        <p className="mb-4 text-body-sm text-muted">Une leçon à apprendre ? Prends-la en photo : Claude prépare un petit contrôle. Ensuite, la photo de ses réponses, et Claude corrige et fait un mémo pour réviser ce qui reste.</p>
        <LienBouton variant="primary" to={`/eleves/${d.eleve.id}/lecon`}><BookOpenCheck size={18} aria-hidden /> Contrôler une leçon</LienBouton>
      </Block>
      <Block title="Ses leçons">
        {d.lecons.length === 0 ? <Vide>Aucune leçon pour l’instant.</Vide> : (
          <ul className="divide-y divide-line/10">
            {d.lecons.map(l => {
              const fiches = d.fiches.filter(f => f.lecon_id === l.id)
              const etat = etatLecon(fiches, d.demandes.filter(x => x.lecon_id === l.id), d.copies)
              return (
                <li key={l.id} className="apparait">
                  <Link to={`/lecons/${l.id}`} className="group flex min-h-[64px] items-center gap-3 py-3 no-underline">
                    {l.photos[0] && <img src={`/api/lecon-photos/${l.photos[0]}/image`} alt="" loading="lazy" className="h-14 w-11 shrink-0 rounded-md border border-line/15 object-cover" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold text-ink group-hover:text-accent">{l.titre || `Leçon de ${MATIERES[l.matiere].toLowerCase()}`}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-micro text-muted">
                        <MatiereChip matiere={l.matiere} />{dateCourte(l.date)}<Chip tone={etat.ton}>{etat.texte}</Chip>
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-subtle" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Block>
    </>
  )
}

// ── Travaux ──────────────────────────────────────────────────────────────────

function Copies({ d, recharger }: { d: Dossier; recharger: () => void }) {
  const sesCopies = (travailId: string) => d.copies.filter(c => c.travail_id === travailId)
  const isolees = d.copies.filter(c => !c.travail_id)
  return (
    <>
      <Block>
        <p className="mb-4 text-body-sm text-muted">Le travail fait en classe, en devoirs ou en contrôle : l’énoncé et sa copie. Claude les lit pour connaître son niveau et ce que sa classe voit en ce moment. Évite les visages et les noms de famille dans le cadre.</p>
        <LienBouton variant="primary" to={`/travaux?nouveau=1&eleve=${d.eleve.id}`}><Camera size={18} aria-hidden /> Déposer un travail</LienBouton>
      </Block>
      <Block title="Ses travaux">
        {d.travaux.length === 0 && isolees.length === 0 ? <Vide>Aucun travail déposé pour l’instant.</Vide> : (
          <ul className="space-y-6">
            {d.travaux.map(t => {
              const copies = sesCopies(t.id)
              const note = copies.find(c => c.note_ecole)?.note_ecole
              return (
                <li key={t.id} className="apparait">
                  <Link to={`/travaux/${t.id}?eleve=${d.eleve.id}`} className="flex flex-wrap items-center gap-2 no-underline">
                    <Chip tone={t.origine === 'controle' ? 'attention' : 'neutre'}>{ORIGINES[t.origine]}</Chip>
                    <MatiereChip matiere={t.matiere} />
                    <span className="text-body font-semibold text-ink hover:text-accent">{t.titre || 'Sans titre'}</span>
                    <span className="text-micro text-muted">{dateCourte(t.date)}</span>
                    {note && <Chip tone="now">Note : {note}</Chip>}
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-4">
                    {t.enonces.length > 0 && <div><p className="mb-1 text-micro text-muted">Énoncé</p><Vignettes petit urls={t.enonces.map(e => ({ url: `/api/enonces/${e}/image`, alt: 'Énoncé' }))} /></div>}
                    <div><p className="mb-1 text-micro text-muted">Sa copie</p><Vignettes petit urls={copies.map(c => ({ url: `/api/copies/${c.id}/image`, alt: `Copie du ${dateCourte(c.date)}` }))} /></div>
                  </div>
                  {copies.find(c => c.commentaire)?.commentaire && <p className="mt-2 text-body-sm">{copies.find(c => c.commentaire)!.commentaire}</p>}
                  {copies.filter(c => c.analyse).map(c => <TexteLong key={c.id} className="mt-2">{c.analyse!}</TexteLong>)}
                  {copies.length > 0 && !copies.some(c => c.analyse) && <p className="mt-2 text-micro text-muted">Pas encore lu par Claude.</p>}
                </li>
              )
            })}
            {isolees.map(c => (
              <li key={c.id} className="apparait">
                <p className="mb-2 text-body font-semibold">{c.legende || (c.matiere ? MATIERES[c.matiere as Matiere] : 'Photo')} <span className="text-micro font-normal text-muted">{dateCourte(c.date)}</span></p>
                <Vignettes petit urls={[{ url: `/api/copies/${c.id}/image`, alt: 'Copie' }]} />
                {c.analyse && <TexteLong className="mt-2">{c.analyse}</TexteLong>}
                <button type="button" className="mt-1 inline-flex min-h-[44px] items-center text-micro font-semibold text-attention" onClick={() => { if (confirm('Supprimer cette photo ?')) void api.delete(`/copies/${c.id}`).then(recharger) }}>Supprimer</button>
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
      <Block title={e.actif ? 'Ne vient plus' : 'Revient'}>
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
