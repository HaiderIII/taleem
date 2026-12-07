import { useMemo, useState } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import ListeFiches from './ListeFiches'
import { Avatar, ClasseChip, MatiereChip } from './Teintes'
import { Choix, Vide, cx } from './ui'
import { nomEleve, type Fiche } from '../lib/types'
import { MATIERES, TYPES_FICHE, type Matiere } from '../../shared/scolaire'
import { PASTILLE_NOUVELLE, marquerVues, useFichesVues } from '../lib/fichesVues'

type Rangement = 'eleve' | 'matiere' | 'date'
const RANGEMENTS: { id: Rangement; label: string }[] = [
  { id: 'eleve', label: 'Élève' },
  { id: 'matiere', label: 'Matière' },
  { id: 'date', label: 'Date' },
]
const CLE = 'taleem.rangement-fiches'

interface Groupe { cle: string; titre: React.ReactNode; fiches: Fiche[] }

/** Range une fiche dans « aujourd'hui », « cette semaine »… d'après sa date de création. */
function periode(iso: string, maintenant = Date.now()): { cle: string; label: string } {
  const jours = (maintenant - Date.parse(iso)) / 86_400_000
  if (jours < 1 && new Date(iso).toDateString() === new Date(maintenant).toDateString()) return { cle: '0', label: 'Aujourd’hui' }
  if (jours < 7) return { cle: '1', label: 'Cette semaine' }
  if (jours < 31) return { cle: '2', label: 'Ce mois-ci' }
  return { cle: '3', label: 'Plus ancien' }
}

/**
 * Les fiches rangées plutôt qu'à la suite : par élève, par matière ou par date, avec une
 * recherche (prénom, titre, notion) et un filtre par matière. Chaque groupe se replie.
 */
export default function RangerFiches({ fiches, onChange, vide }: { fiches: Fiche[]; onChange: () => void; vide: string }) {
  const [rangement, setRangement] = useState<Rangement>(() => (localStorage.getItem(CLE) as Rangement) || 'eleve')
  const [recherche, setRecherche] = useState('')
  const [matiere, setMatiere] = useState<Matiere | null>(null)
  const changerRangement = (r: Rangement | null) => { if (!r) return; setRangement(r); localStorage.setItem(CLE, r) }
  // Nouvelles fiches : une pastille sur le groupe tant qu'on ne l'a pas déplié. Une fois
  // déplié, elles comptent comme vues, mais gardent l'étiquette « Nouvelle » jusqu'au départ.
  const { estNouvelle } = useFichesVues()
  const [aMontrer, setAMontrer] = useState<Set<string>>(() => new Set())
  function ouvert(g: Groupe, estOuvert: boolean) {
    if (!estOuvert) return
    const ids = g.fiches.filter(estNouvelle).map(f => f.id)
    if (!ids.length) return
    setAMontrer(s => new Set([...s, ...ids]))
    marquerVues(ids)
  }

  const matieres = useMemo(() => [...new Set(fiches.map(f => f.matiere))].filter(m => m in MATIERES), [fiches])
  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    return fiches.filter(f => (!matiere || f.matiere === matiere) && (!q ||
      `${f.prenom ?? ''} ${f.titre} ${f.notion} ${TYPES_FICHE[f.type].label}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)))
  }, [fiches, recherche, matiere])

  const groupes = useMemo<Groupe[]>(() => {
    const m = new Map<string, Groupe>()
    for (const f of filtrees) {
      let cle: string, titre: React.ReactNode
      if (rangement === 'eleve') {
        cle = `${f.prenom ?? ''}|${f.eleve_id ?? ''}`
        titre = <span className="flex min-w-0 items-center gap-2.5"><Avatar prenom={f.prenom ?? '?'} classe={f.classe} /><span className="truncate">{nomEleve(f)}</span><ClasseChip classe={f.classe} filiere={f.filiere} /></span>
      } else if (rangement === 'matiere') {
        cle = MATIERES[f.matiere] ?? f.matiere
        titre = <MatiereChip matiere={f.matiere} className="px-3 py-1 text-body" />
      } else {
        const p = periode(f.cree_le)
        cle = p.cle; titre = p.label
      }
      const g = m.get(cle) ?? { cle, titre, fiches: [] }
      g.fiches.push(f)
      m.set(cle, g)
    }
    return [...m.values()].sort((a, b) => a.cle.localeCompare(b.cle, 'fr'))
  }, [filtrees, rangement])

  if (!fiches.length) return <Vide>{vide}</Vide>
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-label font-semibold text-muted">Ranger par</span>
          <Choix label="Ranger les fiches" value={rangement} onChange={changerRangement} options={RANGEMENTS} className="grid flex-1 grid-cols-3 sm:flex sm:flex-none" />
        </div>
        <div className="relative">
          <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Chercher un élève, un titre, une notion"
            aria-label="Chercher une fiche"
            className="min-h-[48px] w-full rounded-lg border border-line/20 bg-card pl-10 pr-10 text-body text-ink placeholder:text-subtle focus:border-accent focus:outline-none" />
          {recherche && (
            <button type="button" onClick={() => setRecherche('')} aria-label="Effacer la recherche"
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-muted"><X size={18} aria-hidden /></button>
          )}
        </div>
        {matieres.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par matière">
            {matieres.map(m => (
              <button key={m} type="button" onClick={() => setMatiere(matiere === m ? null : m)} aria-pressed={matiere === m}
                className={cx('min-h-[40px] rounded-lg border-2 px-1 transition-colors duration-court', matiere === m ? 'border-accent' : 'border-transparent')}>
                <MatiereChip matiere={m} className="px-2.5 py-1 text-body-sm" />
              </button>
            ))}
          </div>
        )}
      </div>

      {!groupes.length && <Vide>Aucune fiche ne correspond.</Vide>}
      {groupes.map(g => {
        const n = g.fiches.filter(estNouvelle).length
        return (
        <details key={g.cle} open={!!recherche || !!matiere} onToggle={e => ouvert(g, (e.currentTarget as HTMLDetailsElement).open)}
          className="group rounded-xl border border-line/15 bg-card">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-2 text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {/* Une fiche vient d'arriver : pastille jaune dans le coin, comme une notification. */}
            <span className="relative min-w-0 flex-1">
              {n > 0 && <span aria-hidden className={`absolute -left-1.5 -top-1 z-10 ${PASTILLE_NOUVELLE}`} />}
              {g.titre}
              {n > 0 && <span className="sr-only">, {n > 1 ? `${n} nouvelles fiches` : 'une nouvelle fiche'}</span>}
            </span>
            <span className="shrink-0 rounded-full bg-sunken px-2.5 py-0.5 text-label tabular-nums text-muted">{g.fiches.length}</span>
            <ChevronDown size={18} aria-hidden className="shrink-0 text-muted transition-transform duration-court group-open:rotate-180" />
          </summary>
          <div className="border-t border-line/10 px-4">
            <ListeFiches fiches={g.fiches} avecEleve={rangement !== 'eleve'} onChange={onChange} vide="" nouvelles={aMontrer} />
          </div>
        </details>
        )
      })}
    </div>
  )
}
