import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookMarked, FileText, Lightbulb, Printer, RotateCcw, Send, Trash2 } from 'lucide-react'
import { Button, Champ, Chargement, Erreur, Page, PageHeader, Textarea, TexteLong } from '../components/ui'
import { Etape, FilEtapes } from '../components/Etape'
import { ClasseChip, MatiereChip } from '../components/Teintes'
import { PhotosLocales, Vignettes } from '../components/Photos'
import Progression, { estActive, useRafraichir } from '../components/Progression'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type Demande, type Fiche, type LeconFil } from '../lib/types'
import { MATIERES, TYPES_FICHE } from '../../shared/scolaire'

type Copie = LeconFil['copies'][number]

/**
 * Le fil d'une leçon : la leçon en photo → le contrôle à imprimer → la photo de ses
 * réponses → la correction de Claude et un mémo → un nouveau contrôle si besoin.
 */
export default function Lecon() {
  const { id = '' } = useParams()
  const naviguer = useNavigate()
  const { donnees: l, erreur, recharger } = useDonnees<LeconFil>(`/lecons/${id}`)
  useRafraichir(!!l?.demandes.some(estActive), recharger)

  if (erreur) return <Page><PageHeader section="eleves" /><Erreur>{erreur}</Erreur></Page>
  if (!l) return <Page><PageHeader section="eleves" /><Chargement /></Page>

  // Le fil, dans l'ordre : chaque fiche, et chaque demande pas encore devenue fiche.
  const enAttente = l.demandes.filter(d => d.statut !== 'faite' && d.statut !== 'annulee')
  const elements: ({ fiche: Fiche } | { demande: Demande })[] = [
    ...l.fiches.map(fiche => ({ fiche })), ...enAttente.map(demande => ({ demande })),
  ].sort((a, b) => ('fiche' in a ? a.fiche.cree_le : a.demande.cree_le).localeCompare('fiche' in b ? b.fiche.cree_le : b.demande.cree_le))
  const reponses = (f: Fiche) => l.copies.filter(c => c.fiche_id === f.id)
  const controles = l.fiches.filter(f => f.type === 'controle')
  const dernier = controles[controles.length - 1]
  const occupe = enAttente.some(estActive)

  // Où en est-on, pour le fil du haut.
  const actuelle = !dernier ? 1 : !reponses(dernier).length ? 2 : !l.fiches.some(f => f.type === 'memo' && f.cree_le > dernier.cree_le) ? 3 : 4

  let n = 1
  return (
    <Page>
      <PageHeader section="eleves" title={l.titre || `Leçon de ${MATIERES[l.matiere].toLowerCase()}`}
        subtitle={<span className="flex flex-wrap items-center gap-2"><Link to={`/eleves/${l.eleve_id}?tab=lecons`} className="inline-flex min-h-[44px] items-center font-semibold text-accent">{nomEleve(l)}</Link><ClasseChip classe={l.classe} /><MatiereChip matiere={l.matiere} /><span>{dateCourte(l.date)}</span></span>} />
      <FilEtapes etapes={['Leçon', 'Contrôle', 'Réponses', 'Mémo']} actuelle={actuelle} />

      <Etape n={n++} titre="La leçon" etat="fait">
        <Vignettes urls={l.photos.map((p, i) => ({ url: `/api/lecon-photos/${p}/image`, alt: `Leçon, page ${i + 1}` }))} />
      </Etape>

      {elements.map(el => {
        if ('demande' in el) {
          const d = el.demande
          return (
            <Etape key={d.id} n={n++} etat="actuel" titre={d.type === 'controle' ? 'Claude prépare le contrôle' : d.type === 'cours' ? 'Claude prépare la fiche de cours' : 'Claude corrige et prépare le mémo'}>
              <Progression d={d} onChange={recharger} />
            </Etape>
          )
        }
        const f = el.fiche
        if (f.type === 'memo') {
          return (
            <Etape key={f.id} n={n++} etat="fait" titre="Le mémo" aide="L’essentiel de la leçon sur une page, avec des astuces pour retenir. À imprimer et à garder dans son cahier.">
              <BoutonsFiche f={f} recharger={recharger} />
            </Etape>
          )
        }
        if (f.type === 'cours') {
          return (
            <Etape key={f.id} n={n++} etat="fait" titre="La fiche de cours" aide="En rouge ce qu’il doit savoir par cœur, en vert les méthodes pour les exercices. Elle est à lui : il la garde pour réviser chez lui.">
              <BoutonsFiche f={f} recharger={recharger} />
            </Etape>
          )
        }
        const rep = reponses(f)
        return (
          <Etape key={f.id} n={n++} etat={rep.length ? 'fait' : 'actuel'}
            titre={controles.length > 1 ? `Contrôle n° ${controles.indexOf(f) + 1}` : 'Le contrôle'}
            aide={rep.length ? undefined : 'Imprime-le, laisse-le faire seul, puis prends ses réponses en photo. Le corrigé est pour toi.'}>
            <BoutonsFiche f={f} recharger={recharger} />
            {rep.length ? <Reponses copies={rep} /> : <EnvoiReponses l={l} f={f} recharger={recharger} />}
          </Etape>
        )
      })}

      {!occupe && dernier && (
        <Etape n={n++} etat="actuel" titre="Et maintenant ?" aide="S’il n’a pas tout su, un nouveau contrôle reprend ce qui reste. Le mémo l’aide à réviser.">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => void api.post(`/lecons/${l.id}/demande`, { type: 'controle', urgent: true, consignes: 'Nouveau contrôle : insiste sur ce qu’il n’a pas su la dernière fois.' }).then(recharger)}>
              <RotateCcw size={16} aria-hidden /> Refaire un contrôle
            </Button>
            <Button onClick={() => void api.post(`/lecons/${l.id}/demande`, { type: 'memo', urgent: true }).then(recharger)}>
              <Lightbulb size={16} aria-hidden /> Un mémo de la leçon
            </Button>
            {!l.fiches.some(f => f.type === 'cours') && <BoutonCours l={l} recharger={recharger} />}
          </div>
        </Etape>
      )}
      {!occupe && !dernier && !enAttente.length && (
        <Etape n={n++} etat="actuel" titre="Demander le contrôle">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => void api.post(`/lecons/${l.id}/demande`, { type: 'controle', urgent: true }).then(recharger)}>Préparer le contrôle</Button>
            {!l.fiches.some(f => f.type === 'cours') && <BoutonCours l={l} recharger={recharger} />}
          </div>
        </Etape>
      )}

      <div className="mt-6 border-t border-line/10 pt-6">
        <Button variant="ghost" onClick={() => {
          if (confirm('Supprimer cette leçon et ses photos ? Les fiches déjà faites restent dans son dossier.')) void api.delete(`/lecons/${l.id}`).then(() => naviguer(`/eleves/${l.eleve_id}?tab=lecons`))
        }}><Trash2 size={16} aria-hidden /> Supprimer la leçon</Button>
      </div>
    </Page>
  )
}

/** La fiche de cours de cette leçon : à lui donner pour réviser chez lui. */
function BoutonCours({ l, recharger }: { l: LeconFil; recharger: () => void }) {
  return (
    <Button onClick={() => void api.post(`/lecons/${l.id}/demande`, { type: 'cours' }).then(recharger)}>
      <BookMarked size={16} aria-hidden /> La fiche de cours
    </Button>
  )
}

/** Imprimer la fiche (elle passe « imprimée ») et ouvrir le corrigé. */
function BoutonsFiche({ f, recharger }: { f: Fiche; recharger: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`/api/fiches/${f.id}/enonce`} target="_blank" rel="noreferrer"
        onClick={() => f.statut === 'reserve' && void api.patch(`/fiches/${f.id}`, { statut: 'imprimee' }).then(recharger)}
        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-body-sm font-semibold text-on-accent no-underline transition-colors duration-court hover:bg-accent/90">
        <Printer size={16} aria-hidden /> Imprimer {f.type === 'memo' ? 'le mémo' : f.type === 'cours' ? 'le cours' : 'le contrôle'}
      </a>
      {!!f.a_corrige && (
        <a href={`/api/fiches/${f.id}/corrige`} target="_blank" rel="noreferrer"
          className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-line/20 px-4 text-body-sm font-semibold text-ink no-underline transition-colors duration-court hover:border-line/50">
          <FileText size={16} aria-hidden /> Corrigé
        </a>
      )}
      {f.resume && <p className="w-full text-body-sm text-muted">{f.resume}</p>}
    </div>
  )
}

/** Ses réponses déjà envoyées, et ce que Claude en a dit. */
function Reponses({ copies }: { copies: Copie[] }) {
  const analyse = copies.find(c => c.analyse)?.analyse
  const remarque = copies.find(c => c.commentaire)?.commentaire
  return (
    <div className="space-y-3">
      <p className="text-label font-semibold text-muted">Ses réponses</p>
      <Vignettes petit urls={copies.map((c, i) => ({ url: `/api/copies/${c.id}/image`, alt: `Ses réponses, page ${i + 1}` }))} />
      {remarque && <p className="text-body-sm"><span className="font-semibold">Ta remarque :</span> {remarque}</p>}
      {analyse
        ? <TexteLong titre="La correction de Claude">{analyse}</TexteLong>
        : <p className="text-body-sm text-muted">Claude corrige ses réponses avec le mémo, juste en dessous.</p>}
    </div>
  )
}

/** Photographier ses réponses : Claude les corrige et prépare le mémo sur ce qu'il n'a pas su. */
function EnvoiReponses({ l, f, recharger }: { l: LeconFil; f: Fiche; recharger: () => void }) {
  const [photos, setPhotos] = useState<File[]>([])
  const [remarque, setRemarque] = useState('')
  const [envoi, setEnvoi] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer() {
    setErreur(null)
    try {
      for (const [i, p] of photos.entries()) {
        setEnvoi(photos.length > 1 ? `Envoi de la photo ${i + 1} sur ${photos.length}…` : 'Envoi de la photo…')
        const fd = new FormData()
        fd.set('eleve_id', l.eleve_id); fd.set('photo', p); fd.set('fiche_id', f.id); fd.set('matiere', l.matiere)
        fd.set('legende', `Réponses : ${f.titre}`)
        if (i === 0 && remarque.trim()) fd.set('commentaire', remarque.trim())
        await api.form('/copies', fd)
      }
      setEnvoi('Demande de la correction…')
      await api.patch(`/fiches/${f.id}`, { statut: 'faite' })
      await api.post(`/lecons/${l.id}/demande`, {
        type: 'memo', urgent: true,
        consignes: `Ses réponses au contrôle « ${f.titre} » viennent d’être envoyées en photo.` +
          (remarque.trim() ? ` Remarque du bénévole : ${remarque.trim()}` : '') +
          ' Corrige-les d’abord, puis fais le mémo sur ce qu’il n’a pas su.',
      })
      recharger()
    } catch (err) {
      setErreur((err as Error).message)
      setEnvoi(null)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-line/15 p-4">
      <p className="text-body font-semibold text-ink">Quand il a fini : ses réponses</p>
      <PhotosLocales photos={photos} onChange={setPhotos} libelle="Photographier ses réponses" encore="Ajouter une page" />
      {photos.length > 0 && (
        <>
          <Champ label="Ce que tu as remarqué (facultatif)">
            <Textarea value={remarque} onChange={e => setRemarque(e.target.value)} maxLength={1000}
              placeholder="Ex. il a hésité sur la 3, il a regardé sa leçon pour la dernière." />
          </Champ>
          {erreur && <Erreur>{erreur}</Erreur>}
          <Button variant="primary" className="w-full sm:w-auto" disabled={!!envoi} onClick={() => void envoyer()}>
            <Send size={16} aria-hidden /> {envoi ?? 'Envoyer à Claude'}
          </Button>
          <p className="text-micro text-muted">Claude corrige, te dit ce qu’il sait et ce qui reste, et prépare un mémo pour réviser.</p>
        </>
      )}
    </div>
  )
}

/** Pour la liste des leçons d'un élève : où en est une leçon, en quelques mots. */
export function etatLecon(fiches: Fiche[], demandes: Demande[], copies: { fiche_id: string | null }[]): { texte: string; ton: 'now' | 'accent' | 'succes' | 'neutre' | 'attention' } {
  const active = demandes.find(estActive)
  if (active) return { texte: `${TYPES_FICHE[active.type].label} en préparation`, ton: 'accent' }
  if (demandes.some(d => d.statut === 'erreur')) return { texte: 'Échec, à relancer', ton: 'attention' }
  const ctrl = fiches.filter(f => f.type === 'controle').pop()
  if (!ctrl) return { texte: 'Pas encore de contrôle', ton: 'neutre' }
  if (!copies.some(c => c.fiche_id === ctrl.id)) return { texte: 'Contrôle prêt : à faire', ton: 'now' }
  if (fiches.some(f => f.type === 'memo' && f.cree_le > ctrl.cree_le)) return { texte: 'Corrigé, mémo prêt', ton: 'succes' }
  return { texte: 'Réponses envoyées', ton: 'neutre' }
}

