import { useState } from 'react'
import { Bug, Lightbulb, Send } from 'lucide-react'
import { Block, Button, Champ, Chargement, Chip, Choix, Erreur, Page, PageHeader, Select, Textarea, TexteClaude, Vide, cx } from '../components/ui'
import { api } from '../lib/api'
import { dateCourte } from '../lib/dates'
import { useDonnees } from '../lib/useDonnees'
import { SECTIONS } from '../lib/sections'
import { DECISIONS, GENRES_REMARQUE, PERTINENCES, type Decision, type GenreRemarque, type Pertinence } from '../../shared/remarques'

interface Remarque {
  id: string; genre: GenreRemarque; texte: string; page: string | null; par: string; cree_le: string
  reponse: string | null; pertinence: Pertinence | null; repondu_le: string | null; decision: Decision | null; decide_le: string | null
}
const TON_PERTINENCE: Record<Pertinence, 'succes' | 'attention' | 'neutre' | 'accent'> = { pertinent: 'succes', a_preciser: 'attention', deja_possible: 'accent', non_retenu: 'neutre' }

/**
 * Les remarques des bénévoles sur le site : un bug vu, une idée. Le prénom et la date restent.
 * Claude (le Mac) lit le code et répond, gentiment mais sans complaisance ; Faiz décide.
 */
export default function Remarques() {
  const { donnees, erreur, recharger } = useDonnees<{ remarques: Remarque[]; decideur: boolean }>('/remarques')
  const [genre, setGenre] = useState<GenreRemarque | null>(null)
  const [texte, setTexte] = useState('')
  const [page, setPage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [echec, setEchec] = useState<string | null>(null)

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    setEnvoi(true); setEchec(null)
    try { await api.post('/remarques', { genre, texte: texte.trim(), page: page || null }); setTexte(''); setGenre(null); setPage(''); await recharger() }
    catch (x) { setEchec((x as Error).message) } finally { setEnvoi(false) }
  }
  async function decider(id: string, decision: Decision | null) {
    try { await api.post(`/remarques/${id}/decision`, { decision }); await recharger() } catch (x) { setEchec((x as Error).message) }
  }

  return (
    <Page>
      <PageHeader section="remarques" title="Remarques sur le site"
        subtitle="Un bug, une idée pour améliorer le site ? Écris-le ici. Claude vérifie et te répond, puis Faiz décide ce qu’on fait." />
      <form onSubmit={envoyer}>
        <Block>
          <div className="space-y-4">
            <Choix label="Bug ou idée" value={genre} onChange={setGenre}
              options={(Object.keys(GENRES_REMARQUE) as GenreRemarque[]).map(g => ({ id: g, label: <span className="inline-flex items-center gap-1.5">{g === 'bug' ? <Bug size={16} aria-hidden /> : <Lightbulb size={16} aria-hidden />}{GENRES_REMARQUE[g]}</span> }))} />
            <Champ label={genre === 'bug' ? 'Ce qui s’est passé' : 'Ton idée'} aide={genre === 'bug' ? 'Ce que tu faisais, ce que tu attendais, ce qui est arrivé à la place.' : 'Ce que tu voudrais pouvoir faire, et pourquoi ça aiderait.'}>
              <Textarea value={texte} onChange={e => setTexte(e.target.value)} rows={4} maxLength={2000} required />
            </Champ>
            <Champ label="Sur quelle page (facultatif)">
              <Select value={page} onChange={e => setPage(e.target.value)}>
                <option value="">Je ne sais pas, ou plusieurs</option>{SECTIONS.filter(s => s.id !== 'remarques').map(s => <option key={s.id} value={s.label}>{s.label}</option>)}
              </Select>
            </Champ>
          </div>
        </Block>
        {echec && <Erreur>{echec}</Erreur>}
        <Button type="submit" variant="primary" disabled={envoi || !genre || texte.trim().length < 10}><Send size={18} aria-hidden /> {envoi ? 'Envoi…' : 'Envoyer'}</Button>
      </form>

      <h2 className="mb-3 mt-10 text-title font-semibold text-ink">Les remarques</h2>
      {erreur && <Erreur>{erreur}</Erreur>}
      {!donnees ? <Chargement /> : !donnees.remarques.length ? <Vide>Pas encore de remarque.</Vide> : (
        <ol className="space-y-4">
          {donnees.remarques.map(r => (
            <li key={r.id} className="rounded-xl border border-line/15 bg-card p-4">
              <p className="mb-2 flex flex-wrap items-center gap-2 text-body-sm text-muted">
                <Chip tone={r.genre === 'bug' ? 'attention' : 'accent'}>{GENRES_REMARQUE[r.genre]}</Chip>
                {r.par}, le {dateCourte(r.cree_le.slice(0, 10))}{r.page ? ` · ${r.page}` : ''}
              </p>
              <p className="whitespace-pre-line text-body text-ink">{r.texte}</p>
              <div className="mt-3 rounded-lg bg-sunken p-3">
                {r.reponse ? (
                  <>
                    <p className="mb-1 flex flex-wrap items-center gap-2 text-body-sm font-semibold text-ink">Réponse de Claude {r.pertinence && <Chip tone={TON_PERTINENCE[r.pertinence]}>{PERTINENCES[r.pertinence]}</Chip>}</p>
                    <TexteClaude>{r.reponse}</TexteClaude>
                  </>
                ) : <p className="text-body-sm text-muted">Claude n’a pas encore répondu : le Mac la lira en dehors des séances.</p>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {r.decision
                  ? <Chip tone={r.decision === 'a_faire' ? 'succes' : 'neutre'}>Décision de Faiz : {DECISIONS[r.decision]}</Chip>
                  : <span className="text-body-sm text-muted">En attente de la décision de Faiz.</span>}
                {donnees.decideur && (
                  <span className="ml-auto flex flex-wrap gap-2">
                    {(Object.keys(DECISIONS) as Decision[]).map(d => (
                      <button key={d} type="button" onClick={() => void decider(r.id, r.decision === d ? null : d)} aria-pressed={r.decision === d}
                        className={cx('min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold', r.decision === d ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 text-muted')}>{DECISIONS[d]}</button>
                    ))}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Page>
  )
}
