import { useRef, useState } from 'react'
import { CheckCircle2, ScanLine, X } from 'lucide-react'
import { Button, Erreur, Input } from './ui'
import { api } from '../lib/api'
import { reduirePhoto } from '../lib/image'
import { lireCodePhoto } from '../lib/qr'
import { nomEleve } from '../lib/types'
import { lireCode } from '../../shared/code'
import { PHOTO_MAX_OCTETS } from '../../shared/scolaire'

interface FicheCode { id: string; code: string; titre: string; prenom: string; initiale: string; classe: string }
interface Photo {
  cle: string; fichier: File; url: string
  etat: 'lecture' | 'lue' | 'suite' | 'inconnue' | 'envoi' | 'rangee' | 'erreur'
  fiche: FicheCode | null; saisie: string; erreur?: string; feuille?: number
}

/**
 * Plusieurs photos de fiches faites d'un coup : le QR code de chaque photo dit à quelle fiche
 * (donc à quel élève) elle revient. Une photo sans QR code (page 2 d'une fiche) suit la photo
 * d'avant ; sinon on tape le code écrit en bas de la page. On vérifie, puis on range tout :
 * chaque photo rejoint les copies de l'élève et sa fiche passe à « Faite ».
 */
export default function EnvoiFiches({ onFini }: { onFini: () => void }) {
  const entree = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const cache = useRef(new Map<string, FicheCode | null>())

  const maj = (cle: string, p: Partial<Photo>) => setPhotos(l => l.map(x => x.cle === cle ? { ...x, ...p } : x))
  async function chercher(code: string) {
    if (!cache.current.has(code)) cache.current.set(code, await api.get<FicheCode>(`/fiches/code/${code}`).catch(() => null))
    return cache.current.get(code) ?? null
  }

  async function choisir(fichiers: FileList | null) {
    if (!fichiers?.length) return
    setErreur(null)
    const nouvelles: Photo[] = [...fichiers].map((f, i) => ({ cle: `${Date.now()}-${i}`, fichier: f, url: URL.createObjectURL(f), etat: 'lecture', fiche: null, saisie: '' }))
    if (entree.current) entree.current.value = ''
    const toutes = [...photos, ...nouvelles]
    setPhotos(toutes)
    // Une à une, dans l'ordre : une page sans QR code suit celle d'avant.
    let avant: FicheCode | null = photos[photos.length - 1]?.fiche ?? null
    for (const p of nouvelles) {
      const lu = await lireCodePhoto(p.fichier).catch(() => null)
      const code = lu?.code
      const fiche = code ? await chercher(code) : null
      if (fiche) { maj(p.cle, { etat: 'lue', fiche, feuille: lu!.feuille }); avant = fiche }
      else if (avant) maj(p.cle, { etat: 'suite', fiche: avant })
      else maj(p.cle, { etat: 'inconnue', erreur: code ? `Aucune fiche avec le code ${code}.` : undefined })
    }
  }

  async function saisir(p: Photo) {
    const code = lireCode(p.saisie)
    if (!code) return maj(p.cle, { erreur: 'Le code a 5 lettres ou chiffres, en bas à droite de la page.' })
    const fiche = await chercher(code)
    maj(p.cle, fiche ? { etat: 'lue', fiche, erreur: undefined, saisie: '' } : { erreur: `Aucune fiche avec le code ${code}.` })
  }

  async function ranger() {
    setEnvoi(true); setErreur(null)
    for (const p of photos.filter(x => x.fiche && x.etat !== 'rangee')) {
      maj(p.cle, { etat: 'envoi' })
      try {
        const blob = await reduirePhoto(p.fichier)
        if (blob.size > PHOTO_MAX_OCTETS) throw new Error('photo trop lourde même réduite')
        const fd = new FormData()
        fd.set('photo', new File([blob], 'page.jpg', { type: 'image/jpeg' }))
        if (p.feuille) fd.set('feuille', String(p.feuille))
        await api.form(`/fiches/${p.fiche!.id}/copies`, fd)
        maj(p.cle, { etat: 'rangee' })
      } catch (e) { maj(p.cle, { etat: 'erreur', erreur: (e as Error).message }) }
    }
    setEnvoi(false)
    onFini()
  }

  const enLecture = photos.some(p => p.etat === 'lecture')
  const aRanger = photos.filter(p => p.fiche && p.etat !== 'rangee')
  const sansFiche = photos.filter(p => !p.fiche && p.etat !== 'lecture').length
  const rangees = photos.filter(p => p.etat === 'rangee')
  const eleves = new Set(rangees.map(p => p.fiche!.id)).size

  return (
    <div className="space-y-4">
      <input ref={entree} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={e => void choisir(e.target.files)} />
      <p className="text-body-sm text-muted">Choisis toutes les photos d’un coup, dans n’importe quel ordre. Le QR code de chaque feuille dit à quel élève et à quelle feuille de la fiche elle revient.</p>
      <Button variant={photos.length ? 'secondary' : 'primary'} disabled={envoi} onClick={() => entree.current?.click()}>
        <ScanLine size={18} aria-hidden /> {photos.length ? 'Ajouter des photos' : 'Choisir les photos'}
      </Button>
      {photos.length > 0 && (
        <ul className="divide-y divide-line/10">
          {photos.map(p => (
            <li key={p.cle} className="flex items-start gap-3 py-3">
              <img src={p.url} alt="" className="h-20 w-16 shrink-0 rounded-md border border-line/15 object-cover" />
              <div className="min-w-0 flex-1 text-body-sm">
                {p.etat === 'lecture' && <span className="text-muted">Lecture du QR code…</span>}
                {p.fiche && (
                  <>
                    <span className="block font-semibold text-ink">{nomEleve(p.fiche)} <span className="font-normal text-muted">· {p.fiche.classe}</span></span>
                    <span className="block text-muted">{p.etat === 'suite' ? 'Page suivante de : ' : ''}{p.fiche.titre} <span className="font-mono">({p.fiche.code})</span>{p.feuille ? <> · feuille {p.feuille}</> : null}</span>
                  </>
                )}
                {p.etat === 'rangee' && <span className="mt-1 flex items-center gap-1 text-success"><CheckCircle2 size={16} aria-hidden /> Rangée</span>}
                {p.etat === 'envoi' && <span className="mt-1 block text-muted">Envoi…</span>}
                {(p.etat === 'inconnue' || p.etat === 'suite') && !envoi && (
                  <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={e => { e.preventDefault(); void saisir(p) }}>
                    <Input value={p.saisie} onChange={e => maj(p.cle, { saisie: e.target.value })} placeholder={p.etat === 'suite' ? 'Autre code ?' : 'Code de la fiche'}
                      aria-label="Code de la fiche, en bas à droite de la page" autoCapitalize="characters" autoComplete="off" maxLength={8} className="min-h-[44px] w-36 font-mono tracking-widest" />
                    <Button type="submit">Valider</Button>
                  </form>
                )}
                {p.erreur && <span className="mt-1 block text-attention">{p.erreur}</span>}
              </div>
              {p.etat !== 'rangee' && p.etat !== 'envoi' && (
                <button type="button" aria-label="Retirer cette photo" onClick={() => setPhotos(l => l.filter(x => x.cle !== p.cle))}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunken"><X size={18} aria-hidden /></button>
              )}
            </li>
          ))}
        </ul>
      )}
      {erreur && <Erreur>{erreur}</Erreur>}
      {aRanger.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" disabled={envoi || enLecture} onClick={() => void ranger()}>
            {envoi ? 'Rangement…' : `Ranger ${aRanger.length} photo${aRanger.length > 1 ? 's' : ''}`}
          </Button>
          {sansFiche > 0 && <span className="text-body-sm text-attention">{sansFiche} photo{sansFiche > 1 ? 's' : ''} sans fiche : tape son code ou retire-la.</span>}
        </div>
      )}
      {rangees.length > 0 && !aRanger.length && (
        <p className="flex items-start gap-2 text-body text-success" aria-live="polite"><CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0" />
          {rangees.length} photo{rangees.length > 1 ? 's' : ''} rangée{rangees.length > 1 ? 's' : ''} ({eleves} fiche{eleves > 1 ? 's' : ''}), passée{eleves > 1 ? 's' : ''} à « Faite ». Claude les lira.</p>
      )}
    </div>
  )
}
