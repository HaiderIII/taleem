import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { Button, Champ, Erreur, Input, Select } from './ui'
import { api } from '../lib/api'
import { aujourdhui } from '../lib/dates'
import { reduirePhoto } from '../lib/image'
import type { Fiche } from '../lib/types'
import { MATIERES, PHOTO_MAX_OCTETS, type Matiere } from '../../shared/scolaire'

/** Photographier les copies : réduites sur le téléphone, puis envoyées une à une. */
export default function EnvoiCopies({ eleveId, matieres, fiches, onEnvoye }: {
  eleveId: string; matieres: Matiere[]; fiches: Fiche[]; onEnvoye: () => void
}) {
  const entree = useRef<HTMLInputElement>(null)
  const [matiere, setMatiere] = useState<Matiere | ''>(matieres[0] ?? '')
  const [ficheId, setFicheId] = useState('')
  const [legende, setLegende] = useState('')
  const [avancee, setAvancee] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(fichiers: FileList | null) {
    if (!fichiers?.length) return
    setErreur(null)
    const liste = [...fichiers]
    for (const [i, f] of liste.entries()) {
      setAvancee(`Photo ${i + 1} sur ${liste.length}…`)
      try {
        const blob = await reduirePhoto(f)
        if (blob.size > PHOTO_MAX_OCTETS) throw new Error('Photo trop lourde même réduite.')
        const fd = new FormData()
        fd.set('eleve_id', eleveId)
        fd.set('date', aujourdhui())
        fd.set('matiere', matiere)
        fd.set('legende', legende)
        if (ficheId) fd.set('fiche_id', ficheId)
        fd.set('photo', new File([blob], 'copie.jpg', { type: 'image/jpeg' }))
        await api.form('/copies', fd)
      } catch (e) {
        setErreur(`Photo ${i + 1} : ${(e as Error).message}`)
      }
    }
    setAvancee(null); setLegende('')
    if (entree.current) entree.current.value = ''
    onEnvoye()
  }

  const recentes = fiches.filter(f => f.statut === 'imprimee' || f.statut === 'faite').slice(0, 10)
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Champ label="Matière">
          <Select value={matiere} onChange={e => setMatiere(e.target.value as Matiere)}>
            <option value="">Non précisée</option>
            {(Object.keys(MATIERES) as Matiere[]).map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}
          </Select>
        </Champ>
        <Champ label="C’est une fiche Taleem ?">
          <Select value={ficheId} onChange={e => setFicheId(e.target.value)}>
            <option value="">Non, ses devoirs ou autre</option>
            {recentes.map(f => <option key={f.id} value={f.id}>{f.titre}</option>)}
          </Select>
        </Champ>
        <Champ label="Légende">
          <Input value={legende} onChange={e => setLegende(e.target.value)} placeholder="Ex. devoir de conjugaison" maxLength={300} />
        </Champ>
      </div>
      <input ref={entree} type="file" accept="image/*" capture="environment" multiple className="sr-only" id={`photo-${eleveId}`}
        onChange={e => void envoyer(e.target.files)} />
      <Button variant="primary" onClick={() => entree.current?.click()} disabled={!!avancee}>
        <Camera size={18} aria-hidden /> {avancee ?? 'Prendre ou choisir des photos'}
      </Button>
      {erreur && <Erreur>{erreur}</Erreur>}
    </div>
  )
}
