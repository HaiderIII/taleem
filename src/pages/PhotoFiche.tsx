import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Camera, CheckCircle2, ScanLine } from 'lucide-react'
import { Block, Button, Champ, Chargement, Erreur, Input, Page, PageHeader } from '../components/ui'
import { Avatar, ClasseChip, MatiereChip } from '../components/Teintes'
import { api } from '../lib/api'
import { reduirePhoto } from '../lib/image'
import { lireCodePhoto } from '../lib/qr'
import { nomEleve } from '../lib/types'
import { lireCode } from '../../shared/code'
import { PHOTO_MAX_OCTETS, TYPES_FICHE, type Matiere, type TypeFiche } from '../../shared/scolaire'

interface FicheCode {
  id: string; code: string; type: TypeFiche; matiere: Matiere; titre: string; statut: string
  eleve_id: string; prenom: string; initiale: string; classe: string; filiere: string | null; photos: number
}

async function envoyerPage(f: FicheCode, fichier: File, feuille?: number) {
  const blob = await reduirePhoto(fichier)
  if (blob.size > PHOTO_MAX_OCTETS) throw new Error('photo trop lourde même réduite.')
  const fd = new FormData()
  fd.set('photo', new File([blob], 'page.jpg', { type: 'image/jpeg' }))
  if (feuille) fd.set('feuille', String(feuille))
  await api.form(`/fiches/${f.id}/copies`, fd)
}

/**
 * Photographier une fiche faite. Le QR code du coin bas droit dit de quelle fiche il
 * s'agit : la photo est rangée comme copie de l'élève, et la fiche passe à « Faite »
 * (le Mac prépare alors la suivante). Viser le QR code avec l'appareil photo du téléphone
 * ouvre directement cette page (/f/<code>).
 */
export default function PhotoFiche() {
  const { code: codeAdresse } = useParams()
  const naviguer = useNavigate()
  const lieu = useLocation()
  const entree = useRef<HTMLInputElement>(null)
  const pages = useRef<HTMLInputElement>(null)
  const [fiche, setFiche] = useState<FicheCode | null>(null)
  const [envoyees, setEnvoyees] = useState(0)
  const [enAttente, setEnAttente] = useState<File | null>(null)  // la photo dont on n'a pas lu le code
  const [saisie, setSaisie] = useState('')
  const [etat, setEtat] = useState<'' | 'lecture' | 'envoi' | 'chargement'>('')
  const [erreur, setErreur] = useState<string | null>(null)

  // Arrivé par le QR code (appareil photo du téléphone) : la fiche est dans l'adresse.
  useEffect(() => {
    setFiche(null); setErreur(null)
    setEnvoyees((lieu.state as { envoyees?: number } | null)?.envoyees ?? 0)
    if (!codeAdresse) return
    setEtat('chargement')
    api.get<FicheCode>(`/fiches/code/${encodeURIComponent(codeAdresse)}`)
      .then(setFiche, e => setErreur((e as Error).message)).finally(() => setEtat(''))
  }, [codeAdresse])

  async function trouverPuisEnvoyer(code: string, photo: File, feuille?: number) {
    setEtat('envoi'); setErreur(null)
    try {
      const f = await api.get<FicheCode>(`/fiches/code/${code}`)
      await envoyerPage(f, photo, feuille)
      setFiche(f); setEnvoyees(1); setEnAttente(null); setSaisie('')
      naviguer(`/f/${f.code}`, { replace: true, state: { envoyees: 1 } })
    } catch (e) { setErreur((e as Error).message); setEnAttente(photo) }
    finally { setEtat('') }
  }

  // D'autres feuilles de cette fiche : leur QR code donne leur numéro, l'ordre ne compte pas.
  async function ajouterPages(fichiers: FileList | null) {
    if (!fiche || !fichiers?.length) return
    const liste = [...fichiers]
    if (pages.current) pages.current.value = ''
    setEtat('envoi'); setErreur(null)
    for (const photo of liste) {
      try {
        const lu = await lireCodePhoto(photo).catch(() => null)
        await envoyerPage(fiche, photo, lu?.code === fiche.code ? lu.feuille : undefined)
        setEnvoyees(n => n + 1)
      } catch (e) { setErreur((e as Error).message) }
    }
    setEtat('')
  }

  async function premierePhoto(fichiers: FileList | null) {
    const photo = fichiers?.[0]
    if (entree.current) entree.current.value = ''
    if (!photo) return
    setEtat('lecture'); setErreur(null)
    const lu = await lireCodePhoto(photo).catch(() => null)
    if (lu) return trouverPuisEnvoyer(lu.code, photo, lu.feuille)
    setEtat(''); setEnAttente(photo)
  }

  return (
    <Page>
      <PageHeader section="fiches" title="Photographier une fiche faite"
        subtitle="Le QR code en haut à droite de la fiche dit de quel élève elle vient. La photo rejoint ses copies, Claude la lit, et la fiche passe à « Faite » : la suivante se prépare." />
      {erreur && <Erreur>{erreur}</Erreur>}
      {etat === 'chargement' && <Chargement />}

      {!fiche && etat !== 'chargement' && (
        <Block>
          <input ref={entree} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden
            onChange={e => void premierePhoto(e.target.files)} />
          {!enAttente ? (
            <Button variant="primary" className="w-full sm:w-auto" disabled={!!etat} onClick={() => entree.current?.click()}>
              <ScanLine size={18} aria-hidden /> {etat === 'lecture' ? 'Lecture du code…' : etat === 'envoi' ? 'Envoi…' : 'Prendre la fiche en photo'}
            </Button>
          ) : (
            <form className="space-y-3" onSubmit={e => {
              e.preventDefault()
              const code = lireCode(saisie)
              if (!code) return setErreur('Le code a 5 lettres ou chiffres, écrit en bas à droite de la fiche (par exemple 7K3PA).')
              void trouverPuisEnvoyer(code, enAttente)
            }}>
              <p className="text-body text-ink">Je ne lis pas le QR code sur cette photo. Tape le code écrit en bas à droite de la fiche.</p>
              <div className="max-w-xs">
                <Champ label="Code de la fiche">
                  <Input value={saisie} onChange={e => setSaisie(e.target.value)} autoCapitalize="characters" autoComplete="off" inputMode="text"
                    placeholder="7K3PA" maxLength={8} className="min-h-[44px] font-mono text-title tracking-widest" />
                </Champ>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" type="submit" disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Valider'}</Button>
                <Button onClick={() => { setEnAttente(null); setErreur(null); entree.current?.click() }}>Reprendre la photo</Button>
              </div>
              <p className="text-body-sm text-muted">Une fiche plus ancienne, sans code : passe par <Link to="/travaux?nouveau=1" className="font-semibold text-accent">Photographier une copie</Link>.</p>
            </form>
          )}
        </Block>
      )}

      {fiche && (
        <Block title={<span className="inline-flex flex-wrap items-center gap-3"><Avatar prenom={fiche.prenom} classe={fiche.classe} />{nomEleve(fiche)} <ClasseChip classe={fiche.classe} filiere={fiche.filiere} /></span>}
          aside={<span className="font-mono">Code {fiche.code}</span>}>
          <p className="text-body font-semibold text-ink">{fiche.titre}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-body-sm text-muted">{TYPES_FICHE[fiche.type]?.label ?? fiche.type} <MatiereChip matiere={fiche.matiere} /></p>
          {envoyees > 0 && (
            <p className="mt-4 flex items-start gap-2 text-body text-success" aria-live="polite">
              <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0" />
              <span>{envoyees} page{envoyees > 1 ? 's' : ''} envoyée{envoyees > 1 ? 's' : ''}. La fiche est « Faite » : Claude lira la copie, et la suivante se prépare.</span>
            </p>
          )}
          {envoyees === 0 && fiche.photos > 0 && <p className="mt-4 text-body-sm text-muted">Déjà {fiche.photos} photo{fiche.photos > 1 ? 's' : ''} pour cette fiche.</p>}
          <div className="mt-5 flex flex-wrap items-start gap-3">
            <input ref={pages} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden
              onChange={e => void ajouterPages(e.target.files)} />
            <Button variant={envoyees ? 'secondary' : 'primary'} disabled={etat === 'envoi'} onClick={() => pages.current?.click()}>
              <Camera size={18} aria-hidden /> {etat === 'envoi' ? 'Envoi…' : envoyees ? 'Ajouter des feuilles' : 'Photographier la fiche'}
            </Button>
            {envoyees > 0 && (
              <Button onClick={() => naviguer('/f')}><Camera size={18} aria-hidden /> Une autre fiche</Button>
            )}
          </div>
        </Block>
      )}
    </Page>
  )
}
