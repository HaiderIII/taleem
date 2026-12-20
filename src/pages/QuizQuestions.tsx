import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Plus, RefreshCw, Shuffle, Trash2 } from 'lucide-react'
import { Block, Button, Chargement, Erreur, LienBouton, Page, PageHeader, Vide } from '../components/ui'
import { FORMES } from '../components/QuizReponses'
import { api } from '../lib/api'
import { useDonnees } from '../lib/useDonnees'
import { THEMES, estTheme } from '../../shared/quiz'
import { MATIERES, estMatiere } from '../../shared/scolaire'

interface Q { id: string; theme: string; classe: string; matiere: string; enonce: string; choix: string[]; bonne: number; explication: string; image_url: string | null; image_credit: string; source: string }
interface Reponse { statut: string; code: string; creneau: string | null; questions: Q[] }

/**
 * Les questions d'une partie, avec leurs réponses, pour le bénévole avant de lancer : à
 * regarder sur son téléphone (pas sur l'écran projeté). Chaque question se remplace par
 * une autre du même thème et du même niveau, ou quitte la banque si elle ne va pas.
 */
export default function QuizQuestions() {
  const { id = '' } = useParams()
  const { donnees: d, erreur, recharger } = useDonnees<Reponse>(`/quiz/sessions/${id}/questions`)
  const [envoi, setEnvoi] = useState<string | null>(null)
  const [echec, setEchec] = useState<string | null>(null)
  const agir = async (cle: string, f: () => Promise<unknown>) => {
    setEnvoi(cle); setEchec(null)
    try { await f(); await recharger() } catch (e) { setEchec((e as Error).message) } finally { setEnvoi(null) }
  }
  const avant = d?.statut === 'attente'

  return (
    <Page>
      <div className="mb-4"><Link to={`/quiz/${id}`} className="text-body-sm font-semibold text-accent">← Retour à la partie</Link></div>
      <PageHeader section="quiz" title="Les questions de la partie"
        subtitle="À regarder sur ton téléphone, pas sur l’écran projeté : les bonnes réponses sont affichées. Une question ne va pas ? Remplace-la." />
      {erreur && <Erreur>{erreur}</Erreur>}
      {echec && <Erreur>{echec}</Erreur>}
      {!d ? <Chargement /> : (
        <>
          {avant && (
            <Block>
              <Button variant={d.questions.length ? 'secondary' : 'primary'} disabled={!!envoi} onClick={() => void agir('tirer', () => api.post(`/quiz/sessions/${id}/tirer`))}>
                <Shuffle size={18} aria-hidden /> {envoi === 'tirer' ? 'Tirage…' : d.questions.length ? 'Tout retirer au sort' : 'Tirer les questions'}
              </Button>
              <p className="mt-2 text-body-sm text-muted">Au niveau moyen des élèves déjà dans la partie (ou de ceux du créneau s’il n’y a encore personne). « Commencer » gardera ces questions.</p>
              <div className="mt-4"><LienBouton to={`/quiz/banque/nouvelle?partie=${id}`}><Plus size={18} aria-hidden /> Ajouter ma question à cette partie</LienBouton></div>
            </Block>
          )}
          {!d.questions.length ? <Vide>Pas encore de questions tirées pour cette partie.</Vide> : (
            <ol className="space-y-4">
              {d.questions.map((q, n) => {
                const theme = estTheme(q.theme) ? q.theme : 'cours'
                return (
                  <li key={q.id} className="rounded-xl border border-line/15 bg-card p-4">
                    <p className="mb-1 text-body-sm text-muted">
                      {n + 1}. {THEMES[theme]}{theme === 'cours' && estMatiere(q.matiere) ? ` · ${MATIERES[q.matiere]}` : ''} · niveau {q.classe}
                    </p>
                    <div className="flex gap-3">
                      {q.image_url && <img src={q.image_url} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />}
                      <p className="text-body font-semibold text-ink">{q.enonce}</p>
                    </div>
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {q.choix.map((c, i) => {
                        const F = FORMES[i]
                        return (
                          <li key={i} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-body-sm ${i === q.bonne ? 'bg-success/10 font-semibold text-success' : 'bg-sunken text-ink'}`}>
                            <F.icone size={16} aria-hidden className="shrink-0" /> {c} {i === q.bonne && <span className="ml-auto">✓ bonne réponse</span>}
                          </li>
                        )
                      })}
                    </ul>
                    {q.explication && <p className="mt-2 text-body-sm text-muted">{q.explication}</p>}
                    {avant && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button disabled={!!envoi} onClick={() => void agir(q.id, () => api.post(`/quiz/sessions/${id}/remplacer`, { question_id: q.id }))}>
                          <RefreshCw size={16} aria-hidden /> {envoi === q.id ? '…' : 'Remplacer'}
                        </Button>
                        <Button variant="ghost" disabled={!!envoi} onClick={() => { if (confirm('Retirer cette question de la banque pour toujours ? Elle sera remplacée dans la partie.')) void agir(q.id, () => api.post(`/quiz/sessions/${id}/remplacer`, { question_id: q.id, retirer: true })) }}>
                          <Trash2 size={16} aria-hidden /> Retirer de la banque
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}
    </Page>
  )
}
