import { useState, type FormEvent } from 'react'
import { Button, Champ, Choix, Erreur, Input, Select, Textarea } from './ui'
import type { Eleve } from '../lib/types'
import { CLASSES, FILIERES, MATIERES, NIVEAUX_ELEVE, cycle, type Filiere, type Matiere, type NiveauEleve, CRENEAUX, type Creneau } from '../../shared/scolaire'

export type DonneesEleve = Pick<Eleve, 'prenom' | 'initiale' | 'classe' | 'matieres' | 'infos' | 'filiere' | 'niveau' | 'fiches_aerees' | 'creneau'>

/** Les matières proposées d'abord ; les autres sous « Plus de matières ». */
const COURANTES: Matiere[] = ['maths', 'francais', 'anglais', 'physique', 'svt', 'histoire', 'methode']

export default function FormEleve({ depart, libelle, onValider, onAnnuler }: {
  depart?: DonneesEleve; libelle: string; onValider: (d: DonneesEleve) => Promise<void>; onAnnuler?: () => void
}) {
  const [d, setD] = useState<DonneesEleve>(depart ?? { prenom: '', initiale: '', classe: '', matieres: [], infos: '', filiere: null, niveau: 'classe', fiches_aerees: false, creneau: null })
  const lycee = !!d.classe && cycle(d.classe) === 'lycee'
  const autres = (Object.keys(MATIERES) as Matiere[]).filter(m => !COURANTES.includes(m) && m !== 'plusieurs' && m !== 'autre')
  const [plusDeMatieres, setPlusDeMatieres] = useState(() => d.matieres.some(m => autres.includes(m)))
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
          <Select value={d.classe} onChange={e => maj({ classe: e.target.value, ...(cycle(e.target.value) !== 'lycee' ? { filiere: null } : {}) })} required>
            <option value="">Choisir</option>
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Champ>
      </div>
      {lycee && (
        <Champ label="Voie" aide="La 2de générale et technologique est commune : la voie compte surtout à partir de la 1re.">
          <Select value={d.filiere ?? 'generale'} onChange={e => maj({ filiere: e.target.value === 'generale' ? null : e.target.value as Filiere })}>
            {(Object.keys(FILIERES) as Filiere[]).map(f => <option key={f} value={f}>{FILIERES[f].label}</option>)}
          </Select>
        </Champ>
      )}
      <div>
        <p className="mb-1.5 text-label font-semibold">Son créneau le dimanche</p>
        <Choix label="Son créneau le dimanche" value={(d.creneau ?? null) as Creneau | null} onChange={c => maj({ creneau: c })}
          options={(Object.keys(CRENEAUX) as Creneau[]).map(id => ({ id, label: CRENEAUX[id].label }))} className="grid grid-cols-3 sm:flex" />
      </div>
      <div>
        <p className="mb-1.5 text-label font-semibold">Par rapport à sa classe</p>
        <Choix label="Par rapport à sa classe" value={d.niveau} onChange={n => n && maj({ niveau: n })}
          className="grid grid-cols-3 sm:flex"
          options={(Object.keys(NIVEAUX_ELEVE) as NiveauEleve[]).map(n => ({ id: n, label: NIVEAUX_ELEVE[n].label }))} />
        <p className="mt-1.5 text-micro text-muted">{NIVEAUX_ELEVE[d.niveau].aide} Claude choisit ses ressources en fonction.</p>
      </div>
      <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-line/20 px-3 py-2.5 has-[:checked]:border-accent has-[:checked]:bg-accent/5">
        <input type="checkbox" className="mt-1" checked={d.fiches_aerees} onChange={e => maj({ fiches_aerees: e.target.checked })} />
        <span>
          <span className="block text-body-sm font-semibold text-ink">Fiches aérées</span>
          <span className="block text-micro text-muted">Plus gros caractères, plus d’espace, moins d’exercices par page.</span>
        </span>
      </label>
      <fieldset>
        <legend className="mb-1.5 text-label font-semibold">Matières suivies</legend>
        <div className="flex flex-wrap gap-2">
          {[...COURANTES, ...(plusDeMatieres ? autres : autres.filter(m => d.matieres.includes(m)))].map(m => (
            <label key={m} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-line/20 px-3 has-[:checked]:border-accent has-[:checked]:bg-accent/5">
              <input type="checkbox" checked={d.matieres.includes(m)} onChange={() => basculer(m)} />
              <span className="whitespace-nowrap text-body-sm font-medium">{MATIERES[m]}</span>
            </label>
          ))}
          {!plusDeMatieres && (
            <button type="button" onClick={() => setPlusDeMatieres(true)}
              className="min-h-[44px] rounded-lg border border-dashed border-line/30 px-3 text-body-sm font-semibold text-accent">
              Plus de matières
            </button>
          )}
        </div>
      </fieldset>
      <Champ label="À savoir" aide="Ce qui aide : ses goûts, un besoin particulier, ce qui marche avec l’élève. Rien de médical ni de familial.">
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
