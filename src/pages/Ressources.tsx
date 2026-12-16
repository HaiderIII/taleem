import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { Chip, Input, Page, PageHeader, Select, Vide, cx } from '../components/ui'
import { NIVEAUX, RESSOURCES, TYPES_RESSOURCE, type Niveau, type TypeRessource } from '../data/ressources'

const sansAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * Une seule page, pensée pour trouver vite (règle Fineec) : recherche instantanée,
 * filtres avec leur nombre d'éléments, nombre de résultats, et une adresse qui garde
 * la sélection (?type=…&niveau=…&q=…), à partager.
 */
export default function Ressources() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const type = params.get('type') as TypeRessource | null
  const niveau = params.get('niveau') as Niveau | null

  const maj = (k: string, v: string | null) => setParams(prev => {
    const n = new URLSearchParams(prev)
    if (v) n.set(k, v); else n.delete(k)
    return n
  }, { replace: true })

  const cherche = useMemo(() => {
    const mots = sansAccents(q).split(/\s+/).filter(Boolean)
    return RESSOURCES.filter(r => mots.every(m => sansAccents(`${r.titre} ${r.description} ${r.origine}`).includes(m)))
  }, [q])
  const resultats = cherche.filter(r => (!type || r.type === type) && (!niveau || r.niveaux.includes(niveau)))
  const compteType = (t: TypeRessource) => cherche.filter(r => r.type === t && (!niveau || r.niveaux.includes(niveau))).length
  const compteNiveau = (n: Niveau) => cherche.filter(r => r.niveaux.includes(n) && (!type || r.type === type)).length

  return (
    <Page>
      <PageHeader section="ressources" subtitle="Les sites officiels de l’Éducation nationale, les livrets de grands lycées et les fiches que des professeurs publient. Chaque lien a été vérifié et dit d’où il vient." />
      <div className="mb-5 max-w-md">
        <Input type="search" value={q} onChange={e => maj('q', e.target.value || null)} placeholder="Chercher : fractions, brevet, lecture…" aria-label="Chercher une ressource" />
      </div>
      <Filtres label="Type" valeur={type} onChange={v => maj('type', v)}
        options={(Object.keys(TYPES_RESSOURCE) as TypeRessource[]).map(t => ({ id: t, label: TYPES_RESSOURCE[t], n: compteType(t) }))} />
      <Filtres label="Niveau" valeur={niveau} onChange={v => maj('niveau', v)}
        options={(Object.keys(NIVEAUX) as Niveau[]).map(n => ({ id: n, label: NIVEAUX[n], n: compteNiveau(n) }))} />
      <p className="mb-4 mt-6 text-label text-muted" aria-live="polite">{resultats.length} ressource{resultats.length > 1 ? 's' : ''}</p>
      {resultats.length === 0 ? <Vide>Rien ne correspond. Essaie un autre mot ou retire un filtre.</Vide> : (
        <ul className="divide-y divide-line/10 border-t border-line/10">
          {resultats.map(r => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noreferrer" className="group -mx-3 flex gap-3 rounded-lg px-3 py-4 no-underline transition-colors duration-court hover:bg-sunken">
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-ink group-hover:text-accent">{r.titre}</span>
                  <span className="mt-0.5 block text-body-sm text-muted">{r.description}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    <Chip tone={r.origine === 'Ministère' ? 'accent' : r.origine === 'Profs, en accès libre' || r.origine === 'Autre' ? 'neutre' : 'succes'}>{r.origine}</Chip>
                    <Chip>{TYPES_RESSOURCE[r.type]}</Chip>
                    {r.niveaux.length < 3 && r.niveaux.map(n => <Chip key={n}>{NIVEAUX[n]}</Chip>)}
                    {r.format && <Chip tone="now">{r.format}</Chip>}
                  </span>
                </span>
                <ExternalLink size={18} className="mt-1 shrink-0 text-subtle group-hover:text-accent" aria-label="S’ouvre dans un nouvel onglet" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}

function Filtres<T extends string>({ label, valeur, onChange, options }: {
  label: string; valeur: T | null; onChange: (v: T | null) => void; options: { id: T; label: string; n: number }[]
}) {
  return (
    <div className="mb-2" role="group" aria-label={label}>
      {/* Au téléphone, une liste déroulante : huit boutons prendraient tout l'écran. */}
      <label className="block sm:hidden">
        <span className="sr-only">{label}</span>
        <Select value={valeur ?? ''} onChange={e => onChange((e.target.value || null) as T | null)}>
          <option value="">{label} : tous</option>
          {options.filter(o => o.n || valeur === o.id).map(o => <option key={o.id} value={o.id}>{label} : {o.label} ({o.n})</option>)}
        </Select>
      </label>
      <div className="hidden flex-wrap gap-2 sm:flex">
        <Bouton actif={!valeur} onClick={() => onChange(null)}>{label} : tous</Bouton>
        {options.map(o => (
          <Bouton key={o.id} actif={valeur === o.id} onClick={() => onChange(valeur === o.id ? null : o.id)} desactive={!o.n && valeur !== o.id}>
            {o.label} <span className="font-normal">{o.n}</span>
          </Bouton>
        ))}
      </div>
    </div>
  )
}

function Bouton({ actif, onClick, desactive, children }: { actif: boolean; onClick: () => void; desactive?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={desactive} aria-pressed={actif}
      type="button" className={cx('min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 text-label font-semibold transition-colors duration-court ease-doux disabled:opacity-40',
        actif ? 'border-accent bg-accent text-on-accent' : 'border-line/15 bg-card text-muted hover:border-line/40 hover:text-ink')}>
      {children}
    </button>
  )
}
