import { useState, type FormEvent } from 'react'
import { Button, Champ, Erreur, Input, Select, Textarea } from './ui'
import type { Eleve } from '../lib/types'
import { CLASSES, MATIERES, type Matiere } from '../../shared/scolaire'

export type DonneesEleve = Pick<Eleve, 'prenom' | 'initiale' | 'classe' | 'matieres' | 'infos'>

export default function FormEleve({ depart, libelle, onValider, onAnnuler }: {
  depart?: DonneesEleve; libelle: string; onValider: (d: DonneesEleve) => Promise<void>; onAnnuler?: () => void
}) {
  const [d, setD] = useState<DonneesEleve>(depart ?? { prenom: '', initiale: '', classe: '', matieres: [], infos: '' })
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const maj = (p: Partial<DonneesEleve>) => setD(x => ({ ...x, ...p }))
  const basculer = (m: Matiere) => maj({ matieres: d.matieres.includes(m) ? d.matieres.filter(x => x !== m) : [...d.matieres, m] })

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null)
    try { await onValider(d) } catch (err) { setErreur((err as Error).message) } finally { setEnvoi(false) }
  }

  return (
    <form onSubmit={envoyer} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_8rem_10rem]">
        <Champ label="Prénom"><Input value={d.prenom} onChange={e => maj({ prenom: e.target.value })} required maxLength={30} /></Champ>
        <Champ label="Initiale du nom" aide="Pas le nom entier."><Input value={d.initiale} onChange={e => maj({ initiale: e.target.value })} maxLength={2} /></Champ>
        <Champ label="Classe">
          <Select value={d.classe} onChange={e => maj({ classe: e.target.value })} required>
            <option value="">Choisir</option>
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Champ>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-label font-semibold">Matières suivies</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MATIERES) as Matiere[]).map(m => (
            <label key={m} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-line/20 px-3 has-[:checked]:border-accent has-[:checked]:bg-accent/5">
              <input type="checkbox" checked={d.matieres.includes(m)} onChange={() => basculer(m)} />
              <span className="whitespace-nowrap text-body-sm font-medium">{MATIERES[m]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Champ label="À savoir" aide="Ce qui aide à le suivre : ce qu’il aime, un besoin particulier, ce qui marche avec lui. Rien de médical ni de familial.">
        <Textarea value={d.infos} onChange={e => maj({ infos: e.target.value })} maxLength={4000} />
      </Champ>
      {erreur && <Erreur>{erreur}</Erreur>}
      <div className="flex gap-2">
        <Button variant="primary" type="submit" disabled={envoi}>{envoi ? 'Enregistrement…' : libelle}</Button>
        {onAnnuler && <Button type="button" variant="ghost" onClick={onAnnuler}>Annuler</Button>}
      </div>
    </form>
  )
}
