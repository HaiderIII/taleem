import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ImagePlus, Plus } from 'lucide-react'
import { Block, Button, Champ, Erreur, Input, Page, PageHeader, Select, Textarea, cx } from '../components/ui'
import { FORMES } from '../components/QuizReponses'
import { api } from '../lib/api'
import { reduirePhoto } from '../lib/image'
import { CLASSES, MATIERES } from '../../shared/scolaire'
import { LABELS_HORS_ECOLE } from '../../shared/remarques'

const MATIERES_QUIZ = (Object.keys(MATIERES) as (keyof typeof MATIERES)[]).filter(m => !['methode', 'plusieurs', 'autre'].includes(m))

/**
 * Un bénévole ajoute une question au quiz : la question, 2 à 4 propositions (on coche la
 * bonne), un label, le niveau, une photo si on veut. Son prénom et la date restent sur la
 * question dans la banque (traçage) ; dans le jeu, rien de tout ça n'apparaît.
 */
export default function QuizNouvelle() {
  // Depuis une partie (« Ajouter une question à cette partie ») : elle y entre directement.
  const [params] = useSearchParams()
  const partie = params.get('partie')
  const naviguer = useNavigate()
  const [enonce, setEnonce] = useState('')
  const [choix, setChoix] = useState(['', '', '', ''])
  const [bonne, setBonne] = useState<number | null>(null)
  const [label, setLabel] = useState('')
  const [classe, setClasse] = useState('')
  const [explication, setExplication] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [ajoutees, setAjoutees] = useState(0)

  const apercu = useMemo(() => photo ? URL.createObjectURL(photo) : null, [photo])
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu) }, [apercu])
  const remplies = choix.filter(c => c.trim()).length
  async function ajouter(e: React.FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null)
    try {
      // Les propositions vides sont retirées : la bonne réponse suit sa proposition.
      const gardees = choix.map((c, i) => ({ c: c.trim(), i })).filter(x => x.c)
      const fd = new FormData()
      fd.set('enonce', enonce.trim()); fd.set('label', label); fd.set('classe', classe); fd.set('explication', explication.trim())
      gardees.forEach((x, k) => fd.set(`choix${k}`, x.c))
      fd.set('bonne', String(gardees.findIndex(x => x.i === bonne)))
      if (photo) fd.set('photo', new File([await reduirePhoto(photo, 1280)], 'photo.jpg', { type: 'image/jpeg' }))
      if (partie) fd.set('partie', partie)
      await api.form('/quiz/questions', fd)
      if (partie) { naviguer(`/quiz/${partie}/questions`); return }
      setAjoutees(n => n + 1)
      setEnonce(''); setChoix(['', '', '', '']); setBonne(null); setExplication(''); setPhoto(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (x) { setErreur((x as Error).message) } finally { setEnvoi(false) }
  }

  return (
    <Page>
      <div className="mb-4"><Link to={partie ? `/quiz/${partie}/questions` : '/quiz/banque'} className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">{partie ? '← Les questions de la partie' : '← La banque de questions'}</Link></div>
      <PageHeader section="quiz" title={partie ? 'Ajouter une question à la partie' : 'Ajouter une question'}
        subtitle={partie
          ? 'Elle entre dans cette partie à la place d’une question tirée au sort, et reste dans la banque pour les prochains quiz. Ton prénom et la date restent dans la banque, pas dans le jeu.'
          : 'Elle rejoint la banque et peut sortir dans les prochains quiz. Ton prénom et la date restent dans la banque, pas dans le jeu.'} />
      {ajoutees > 0 && <p className="mb-4 flex items-center gap-2 rounded-lg bg-success/10 px-4 py-3 text-body font-semibold text-success"><Check size={18} aria-hidden /> {ajoutees === 1 ? 'Question ajoutée.' : `${ajoutees} questions ajoutées.`} Tu peux en écrire une autre.</p>}
      <form onSubmit={ajouter}>
        <Block>
          <div className="space-y-4">
            <Champ label="La question"><Textarea value={enonce} onChange={e => setEnonce(e.target.value)} rows={2} maxLength={400} required placeholder="Quelle est la capitale du Maroc ?" /></Champ>
            <div>
              <p className="mb-2 text-label font-semibold text-ink">Les propositions <span className="font-normal text-muted">(2 à 4, touche le rond de la bonne)</span></p>
              <ul className="space-y-2">
                {choix.map((c, i) => {
                  const F = FORMES[i]
                  return (
                    <li key={i} className="flex items-center gap-2">
                      <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', F.fond)}><F.icone size={20} aria-hidden className={cx('fill-current', F.texte)} /></span>
                      <Input value={c} onChange={e => setChoix(l => l.map((x, k) => k === i ? e.target.value : x))} maxLength={120} placeholder={i < 2 ? `Proposition ${i + 1}` : `Proposition ${i + 1} (facultative)`} aria-label={`Proposition ${i + 1}`} />
                      <button type="button" onClick={() => setBonne(i)} disabled={!c.trim()} aria-pressed={bonne === i} aria-label={`Proposition ${i + 1} : la bonne réponse`}
                        className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 disabled:opacity-30', bonne === i ? 'border-success bg-success text-sur-plein' : 'border-line/25 text-transparent')}>
                        <Check size={20} aria-hidden />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Le label">
                <Select value={label} onChange={e => setLabel(e.target.value)} required>
                  <option value="">Choisir…</option>
                  <optgroup label="Une matière">{MATIERES_QUIZ.map(m => <option key={m} value={m}>{MATIERES[m]}</option>)}</optgroup>
                  <optgroup label="Hors école">{(Object.keys(LABELS_HORS_ECOLE) as (keyof typeof LABELS_HORS_ECOLE)[]).map(t => <option key={t} value={t}>{LABELS_HORS_ECOLE[t]}</option>)}</optgroup>
                </Select>
              </Champ>
              <Champ label="Le niveau" aide="La classe à partir de laquelle on sait répondre.">
                <Select value={classe} onChange={e => setClasse(e.target.value)} required>
                  <option value="">Choisir…</option>{CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Champ>
            </div>
            <Champ label="L’explication (facultative)" aide="Une phrase montrée à la correction."><Input value={explication} onChange={e => setExplication(e.target.value)} maxLength={400} /></Champ>
            <div>
              <p className="mb-2 text-label font-semibold text-ink">Une photo <span className="font-normal text-muted">(facultative : jamais de personne, et qui ne donne pas la réponse)</span></p>
              <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border border-line/20 bg-card px-4 text-body-sm font-semibold text-ink">
                <ImagePlus size={18} aria-hidden /> {photo ? 'Changer la photo' : 'Choisir une photo'}
                <input type="file" accept="image/*" className="sr-only" onChange={e => setPhoto(e.target.files?.[0] ?? null)} />
              </label>
              {apercu && <div className="mt-3 flex items-start gap-3"><img src={apercu} alt="" className="h-28 w-40 rounded-lg object-cover" /><Button variant="ghost" onClick={() => setPhoto(null)}>Retirer</Button></div>}
            </div>
          </div>
        </Block>
        {erreur && <Erreur>{erreur}</Erreur>}
        <Button type="submit" variant="primary" className="w-full sm:w-auto" disabled={envoi || !enonce.trim() || remplies < 2 || bonne === null || !choix[bonne]?.trim() || !label || !classe}>
          <Plus size={18} aria-hidden /> {envoi ? 'Ajout…' : partie ? 'Ajouter à la partie' : 'Ajouter la question'}
        </Button>
      </form>
    </Page>
  )
}
