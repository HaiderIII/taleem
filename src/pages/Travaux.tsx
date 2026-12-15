import { useCallback, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpenCheck, PenLine, ScanLine } from 'lucide-react'
import { Block, Button, Champ, Chargement, Chip, Choix, Erreur, Input, LienBouton, Page, PageHeader, Select, Vide, cx } from '../components/ui'
import { MatiereChip } from '../components/Teintes'
import { PhotosLocales, Vignettes } from '../components/Photos'
import EnvoiFiches from '../components/EnvoiFiches'
import Enregistre from '../components/Enregistre'
import { api } from '../lib/api'
import { aujourdhui, dateLongue } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe, type Travail } from '../lib/types'
import { MATIERES, ORIGINES, type Matiere, type Origine } from '../../shared/scolaire'

/** Le nom d'un travail : son titre, sinon d'où il vient et sa matière (jamais « sans titre »). */
export const nomTravail = (t: { titre: string; origine: Origine; matiere: Matiere | '' }) =>
  t.titre || `${ORIGINES[t.origine]}${t.matiere ? `, ${MATIERES[t.matiere].toLowerCase()}` : ''}`

type Porte = 'fiches' | 'autre' | null

/**
 * Les travaux : deux portes. Les fiches Taleem faites (photos dans n'importe quel ordre, le
 * site les range grâce à leur QR code) ou autre chose (leçon, exercices du cahier, devoirs,
 * contrôle), en un seul formulaire et un bouton Enregistrer.
 */
export default function Travaux() {
  const [params] = useSearchParams()
  const [porte, setPorte] = useState<Porte>(params.has('nouveau') ? 'autre' : params.has('fiches') ? 'fiches' : null)
  const [bravo, setBravo] = useState<{ texte: string; detail?: string } | null>(null)
  const { donnees, erreur, recharger } = useDonnees<Travail[]>('/travaux')
  const fin = useCallback(() => setBravo(null), [])

  const parDate = useMemo(() => {
    const m = new Map<string, Travail[]>()
    donnees?.forEach(t => m.set(t.date, [...(m.get(t.date) ?? []), t]))
    return [...m.entries()]
  }, [donnees])

  return (
    <Page>
      <PageHeader section="travaux" subtitle="Ce que les élèves ont fait. Claude lit chaque photo pour suivre leur niveau et ce qu’ils voient en classe." />
      {bravo && <Enregistre texte={bravo.texte} detail={bravo.detail} onFin={fin} />}

      <Block>
        <div className="grid gap-3 sm:grid-cols-2">
          <Bouton actif={porte === 'fiches'} onClick={() => setPorte(porte === 'fiches' ? null : 'fiches')} icone={<ScanLine size={22} />}
            titre="Fiches Taleem faites" detail="Toutes les photos d’un coup, dans n’importe quel ordre : le site les range chez chaque élève." />
          <Bouton actif={porte === 'autre'} onClick={() => setPorte(porte === 'autre' ? null : 'autre')} icone={<PenLine size={22} />}
            titre="Autre chose" detail="Une leçon, des exercices du cahier, des devoirs, un contrôle." />
        </div>
      </Block>

      {porte === 'fiches' && (
        <Block title="Fiches Taleem faites">
          <EnvoiFiches onFini={() => { void recharger(); setBravo({ texte: 'Fiches rangées', detail: 'Elles sont chez chaque élève.' }) }} />
        </Block>
      )}
      {porte === 'autre' && (
        <Block title="Autre chose">
          <AutreTravail eleveId={params.get('eleve')} onEnregistre={detail => { void recharger(); setBravo({ texte: 'Enregistré', detail }) }} />
        </Block>
      )}

      {erreur && <Erreur>{erreur}</Erreur>}
      <Block title="Déjà déposés">
        {!donnees ? <Chargement /> : parDate.length === 0 ? <Vide>Aucun travail déposé pour l’instant.</Vide> : parDate.map(([date, travaux]) => (
          <div key={date} className="mb-6">
            <h3 className="mb-2 text-label font-semibold text-muted first-letter:uppercase">{dateLongue(date)}</h3>
            <ul className="space-y-4">{travaux.map(t => <LigneTravail key={t.id} t={t} />)}</ul>
          </div>
        ))}
      </Block>
    </Page>
  )
}

function Bouton({ actif, onClick, icone, titre, detail }: { actif: boolean; onClick: () => void; icone: ReactNode; titre: string; detail: string }) {
  return (
    <button type="button" aria-expanded={actif} onClick={onClick}
      className={cx('flex min-h-[88px] items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors duration-court',
        actif ? 'border-accent bg-accent/10' : 'border-line/15 bg-card hover:border-accent/50')}>
      <span className="mt-0.5 shrink-0 text-accent" aria-hidden>{icone}</span>
      <span>
        <span className="block text-body font-semibold text-ink">{titre}</span>
        <span className="mt-0.5 block text-body-sm text-muted">{detail}</span>
      </span>
    </button>
  )
}

function LigneTravail({ t }: { t: Travail }) {
  const copies = t.copies ?? []
  const eleves = [...new Map(copies.map(c => [c.eleve_id, c])).values()]
  const lues = copies.filter(c => c.analyse).length
  return (
    <li className="apparait">
      <Link to={`/travaux/${t.id}`} className="group -mx-3 block rounded-lg px-3 py-2 no-underline transition-colors duration-court hover:bg-sunken">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={t.origine === 'controle' ? 'attention' : t.origine === 'fiche' ? 'accent' : 'neutre'}>{ORIGINES[t.origine]}</Chip>
          <MatiereChip matiere={t.matiere} />
          <span className="text-body font-semibold text-ink group-hover:text-accent">{nomTravail(t)}</span>
        </div>
        <p className="mt-1 text-body-sm text-muted">
          {eleves.length ? eleves.map(nomEleve).join(', ') : 'Aucune copie d’élève pour l’instant'}
          {copies.length > 0 && ` · ${lues === copies.length ? 'lu par Claude' : `${copies.length - lues} photo${copies.length - lues > 1 ? 's' : ''} à lire`}`}
        </p>
      </Link>
      {t.enonces.length > 0 && <div className="mt-2"><Vignettes petit urls={t.enonces.slice(0, 6).map(id => ({ url: `/api/enonces/${id}/image`, alt: 'Énoncé' }))} /></div>}
    </li>
  )
}

type Quoi = 'lecon' | 'cours' | 'devoirs' | 'controle' | 'autre'
const QUOI: { id: Quoi; label: string }[] = [
  { id: 'lecon', label: 'Leçon à apprendre' }, { id: 'cours', label: 'Exercices en classe' },
  { id: 'devoirs', label: 'Devoirs' }, { id: 'controle', label: 'Contrôle noté' }, { id: 'autre', label: 'Autre' },
]
const EXEMPLES: Record<Exclude<Quoi, 'lecon'>, string> = {
  cours: 'Ex. exercices 3 et 6 p. 24, les fractions', devoirs: 'Ex. exercice 12 p. 84 pour lundi',
  controle: 'Ex. contrôle sur le passé composé', autre: 'Ex. exposé sur les volcans',
}

/**
 * Autre chose qu'une fiche Taleem : pour qui, quoi, la matière, un titre, les photos (énoncé
 * facultatif, sa copie), puis Enregistrer. Une leçon à apprendre part vers le contrôle de leçon.
 */
function AutreTravail({ eleveId, onEnregistre }: { eleveId: string | null; onEnregistre: (detail: string) => void }) {
  const { donnees: eleves } = useDonnees<EleveListe[]>('/eleves')
  const [eleve, setEleve] = useState(eleveId ?? '')
  const [quoi, setQuoi] = useState<Quoi | null>(null)
  const [matiere, setMatiere] = useState<Matiere | ''>('')
  const [titre, setTitre] = useState('')
  const [date, setDate] = useState(aujourdhui)
  const [note, setNote] = useState('')
  const [enonces, setEnonces] = useState<File[]>([])
  const [copies, setCopies] = useState<File[]>([])
  const [avancee, setAvancee] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const actifs = (eleves ?? []).filter(e => e.actif).sort((a, b) => a.prenom.localeCompare(b.prenom, 'fr'))
  const choisi = actifs.find(e => e.id === eleve)
  const pret = !!eleve && !!quoi && quoi !== 'lecon' && !!matiere && titre.trim().length > 1 && copies.length > 0

  async function enregistrer(ev: FormEvent) {
    ev.preventDefault()
    if (!pret || !quoi) return
    setErreur(null)
    try {
      setAvancee('Enregistrement…')
      const { id } = await api.post<{ id: string }>('/travaux', { origine: quoi as Origine, matiere, date, titre: titre.trim() })
      const total = enonces.length + copies.length
      let n = 0
      for (const f of enonces) {
        setAvancee(`Photo ${++n} sur ${total}…`)
        const fd = new FormData(); fd.set('photo', f)
        await api.form(`/travaux/${id}/enonces`, fd)
      }
      for (const f of copies) {
        setAvancee(`Photo ${++n} sur ${total}…`)
        const fd = new FormData(); fd.set('photo', f); fd.set('eleve_id', eleve); fd.set('travail_id', id)
        if (note.trim()) fd.set('note_ecole', note.trim())
        await api.form('/copies', fd)
      }
      onEnregistre(`${titre.trim()} · ${choisi ? nomEleve(choisi) : 'l’élève'}`)
      setTitre(''); setNote(''); setEnonces([]); setCopies([]); setQuoi(null)
    } catch (e) { setErreur((e as Error).message) }
    finally { setAvancee(null) }
  }

  return (
    <form onSubmit={enregistrer} className="space-y-6">
      <Champ label="1. Pour qui">
        <Select value={eleve} onChange={e => setEleve(e.target.value)} required>
          <option value="">Choisir l’élève</option>
          {actifs.map(e => <option key={e.id} value={e.id}>{nomEleve(e)} · {e.classe}</option>)}
        </Select>
      </Champ>
      <div>
        <span className="mb-1.5 block text-label font-semibold">2. Qu’est-ce que c’est</span>
        <Choix label="Qu’est-ce que c’est" options={QUOI} value={quoi} onChange={setQuoi} className="grid grid-cols-2 gap-2 sm:flex" />
      </div>

      {quoi === 'lecon' && (
        <div className="rounded-lg bg-sunken p-4">
          <p className="mb-3 text-body text-ink">Pour une leçon à apprendre, Claude prépare un petit contrôle d’après la photo de la leçon.</p>
          {eleve
            ? <LienBouton variant="primary" to={`/eleves/${eleve}/lecon`}><BookOpenCheck size={18} aria-hidden /> Photographier la leçon</LienBouton>
            : <p className="text-body-sm text-muted">Choisis d’abord l’élève.</p>}
        </div>
      )}

      {quoi && quoi !== 'lecon' && (
        <>
          <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
            <Champ label="3. Matière">
              <Select value={matiere} onChange={e => setMatiere(e.target.value as Matiere)} required>
                <option value="">Choisir</option>
                {(Object.keys(MATIERES) as Matiere[]).filter(m => m !== 'plusieurs').map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}
              </Select>
            </Champ>
            <Champ label="Date"><Input type="date" value={date} max={aujourdhui()} onChange={e => setDate(e.target.value)} required /></Champ>
          </div>
          <Champ label="4. Titre" aide="Pour le retrouver : les exercices, la page, le chapitre.">
            <Input value={titre} onChange={e => setTitre(e.target.value)} placeholder={EXEMPLES[quoi]} maxLength={200} required />
          </Champ>
          {quoi === 'controle' && (
            <div className="max-w-[12rem]"><Champ label="Sa note (facultatif)"><Input value={note} onChange={e => setNote(e.target.value)} placeholder="Ex. 14/20" maxLength={30} /></Champ></div>
          )}
          <div>
            <span className="mb-1.5 block text-label font-semibold">5. L’énoncé <span className="font-normal text-muted">(facultatif : la page du livre, la feuille du professeur)</span></span>
            <PhotosLocales photos={enonces} onChange={setEnonces} libelle="Photographier l’énoncé" encore="Encore une page d’énoncé" />
          </div>
          <div>
            <span className="mb-1.5 block text-label font-semibold">6. Ce qu’il a fait</span>
            <PhotosLocales photos={copies} onChange={setCopies} libelle="Photographier sa copie" encore="Encore une page de sa copie" />
          </div>
          {erreur && <Erreur>{erreur}</Erreur>}
          <div>
            <Button variant="primary" type="submit" disabled={!pret || !!avancee} className="w-full sm:w-auto">{avancee ?? 'Enregistrer'}</Button>
            {!pret && !avancee && <p className="mt-2 text-body-sm text-muted">Il manque : {[!eleve && 'l’élève', !matiere && 'la matière', titre.trim().length < 2 && 'le titre', !copies.length && 'la photo de sa copie'].filter(Boolean).join(', ')}.</p>}
          </div>
        </>
      )}
    </form>
  )
}
