import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Chargement, Erreur, Input, LienBouton, Page, PageHeader, Select, Vide, cx } from '../components/ui'
import { FORMES } from '../components/QuizReponses'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { THEMES, estTheme, type Theme } from '../../shared/quiz'
import { CLASSES, MATIERES, estMatiere } from '../../shared/scolaire'

interface Q {
  id: string; theme: string; classe: string; matiere: string; enonce: string; choix: string[]; bonne: number; explication: string; source: string
  image_url: string | null; image_credit: string; jouee: number; jouee_le: string | null; cree_le: string; par: string
}
const PAR_PAGE = 30

/**
 * Toutes les questions prêtes pour les prochains quiz, à relire : filtres par thème,
 * classe, matière, photo et usage, recherche, et une question fausse ou gênante se retire.
 */
export default function QuizBanque() {
  const { donnees, erreur, setDonnees } = useDonnees<Q[]>('/quiz/questions')
  const [theme, setTheme] = useState<Theme | ''>('')
  const [classe, setClasse] = useState('')
  const [matiere, setMatiere] = useState('')
  const [filtre, setFiltre] = useState<'' | 'sans-photo' | 'jamais'>('')
  const [q, setQ] = useState('')
  const [n, setN] = useState(PAR_PAGE)
  const [echec, setEchec] = useState<string | null>(null)

  const liste = useMemo(() => (donnees ?? []).filter(x =>
    (!theme || (estTheme(x.theme) ? x.theme : 'cours') === theme) && (!classe || x.classe === classe) && (!matiere || x.matiere === matiere)
    && (filtre !== 'sans-photo' || !x.image_url) && (filtre !== 'jamais' || !x.jouee)
    && (!q || `${x.enonce} ${x.choix.join(' ')}`.toLowerCase().includes(q.toLowerCase()))), [donnees, theme, classe, matiere, filtre, q])
  const classes = useMemo(() => [...new Set((donnees ?? []).map(x => x.classe))].sort((a, b) => CLASSES.indexOf(a as never) - CLASSES.indexOf(b as never)), [donnees])
  const matieres = useMemo(() => [...new Set((donnees ?? []).filter(x => (x.theme || 'cours') === 'cours').map(x => x.matiere))], [donnees])
  const puce = (actif: boolean) => cx('min-h-[40px] rounded-lg border-2 px-3 text-body-sm font-semibold', actif ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 bg-card text-muted')

  return (
    <Page>
      <div className="mb-4"><Link to="/quiz/direct" className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">← Quiz en direct</Link></div>
      <PageHeader section="quiz" title="La banque de questions"
        subtitle="Toutes les questions prêtes pour les prochains quiz, avec leurs bonnes réponses : à relire sur ton téléphone, pas sur l’écran projeté."
        actions={<LienBouton to="/quiz/banque/nouvelle" variant="primary"><Plus size={18} aria-hidden /> Ajouter une question</LienBouton>} />
      {erreur && <Erreur>{erreur}</Erreur>}
      {echec && <Erreur>{echec}</Erreur>}
      {!donnees ? <Chargement /> : (
        <>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Thème">
            <button type="button" aria-pressed={!theme} className={puce(!theme)} onClick={() => { setTheme(''); setN(PAR_PAGE) }}>Tous</button>
            {(Object.keys(THEMES) as Theme[]).map(t => <button key={t} type="button" aria-pressed={theme === t} className={puce(theme === t)} onClick={() => { setTheme(t); setN(PAR_PAGE) }}>{THEMES[t]}</button>)}
          </div>
          <div className="mb-3 grid gap-2 sm:grid-cols-3">
            <Select value={classe} onChange={e => { setClasse(e.target.value); setN(PAR_PAGE) }} aria-label="Classe">
              <option value="">Toutes les classes</option>{classes.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={matiere} onChange={e => { setMatiere(e.target.value); setN(PAR_PAGE) }} aria-label="Matière" disabled={theme !== '' && theme !== 'cours'}>
              <option value="">Toutes les matières</option>{matieres.map(m => <option key={m} value={m}>{estMatiere(m) ? MATIERES[m] : m}</option>)}
            </Select>
            <Select value={filtre} onChange={e => { setFiltre(e.target.value as typeof filtre); setN(PAR_PAGE) }} aria-label="Filtre">
              <option value="">Toutes</option><option value="sans-photo">Sans photo</option><option value="jamais">Jamais posées</option>
            </Select>
          </div>
          <div className="mb-4"><Input type="search" value={q} onChange={e => { setQ(e.target.value); setN(PAR_PAGE) }} placeholder="Chercher dans les questions" aria-label="Chercher" /></div>
          <p className="mb-3 text-body-sm text-muted">{liste.length} question{liste.length > 1 ? 's' : ''} sur {donnees.length}</p>
          {!liste.length ? <Vide>Aucune question ne correspond.</Vide> : (
            <ol className="space-y-3">
              {liste.slice(0, n).map(x => {
                const t = estTheme(x.theme) ? x.theme : 'cours'
                return (
                  <li key={x.id} className="rounded-xl border border-line/15 bg-card p-4">
                    <p className="mb-1 text-body-sm text-muted">
                      {THEMES[t]}{t === 'cours' && estMatiere(x.matiere) ? ` · ${MATIERES[x.matiere]}` : ''} · niveau {x.classe}
                      {' · '}ajoutée par {x.par} le {dateCourte(x.cree_le.slice(0, 10))}
                      {' · '}{x.jouee ? `posée ${x.jouee} fois${x.jouee_le ? `, la dernière le ${dateCourte(x.jouee_le.slice(0, 10))}` : ''}` : 'jamais posée'}
                    </p>
                    <div className="flex gap-3">
                      {x.image_url && <img src={x.image_url} alt="" loading="lazy" className="h-20 w-28 shrink-0 rounded-lg object-cover" />}
                      <p className="text-body font-semibold text-ink">{x.enonce}</p>
                    </div>
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {x.choix.map((c, i) => {
                        const F = FORMES[i]
                        return <li key={i} className={cx('flex items-center gap-2 rounded-lg px-3 py-2 text-body-sm', i === x.bonne ? 'bg-success/10 font-semibold text-success' : 'bg-sunken text-ink')}>
                          <F.icone size={16} aria-hidden className="shrink-0" /> {c} {i === x.bonne && <span className="ml-auto">✓</span>}
                        </li>
                      })}
                    </ul>
                    {x.explication && <p className="mt-2 text-body-sm text-muted">{x.explication}</p>}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-micro text-muted">{[x.source && `Source : ${x.source}`, x.image_credit && `Photo : ${x.image_credit}`].filter(Boolean).join(' · ')}</span>
                      <Button variant="ghost" onClick={async () => {
                        if (!confirm('Retirer cette question de la banque pour toujours ?')) return
                        try { await api.delete(`/quiz/questions/${x.id}`); setDonnees(l => l?.filter(y => y.id !== x.id) ?? null) } catch (e) { setEchec((e as Error).message) }
                      }}><Trash2 size={16} aria-hidden /> Retirer</Button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          {liste.length > n && <div className="mt-4"><Button onClick={() => setN(k => k + PAR_PAGE)}>Voir {Math.min(PAR_PAGE, liste.length - n)} de plus</Button></div>}
        </>
      )}
    </Page>
  )
}
