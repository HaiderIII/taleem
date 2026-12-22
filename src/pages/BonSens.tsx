import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { Block, Button, Chargement, Erreur, Page, PageHeader, cx } from '../components/ui'
import { ClasseChip } from '../components/Teintes'
import { api } from '../lib/api'
import { useDonnees } from '../lib/useDonnees'
import { nomEleve, type EleveListe } from '../lib/types'
import { pdfBonSens, type Paquet } from '../lib/pdfBonSens'
import { CLASSES, CRENEAUX, lireCreneaux, type Creneau } from '../../shared/scolaire'
import { MATIERES_BON_SENS, type MatiereBonSens } from '../../shared/bonSens'

const TAILLES = [8, 12, 16] as const

/**
 * Le bon sens : le bénévole coche les élèves qui jouent, le site tire les mots de chacun
 * (sa classe, ses langues, son niveau ; sans Claude) et fabrique le PDF des cartes à découper.
 */
export default function BonSens() {
  const { donnees: eleves, erreur } = useDonnees<EleveListe[]>('/eleves')
  const { donnees: banque } = useDonnees<{ matiere: string; classe: string; n: number }[]>('/bon-sens/banque')
  const [creneau, setCreneau] = useState<Creneau | 'tous'>('tous')
  const [choisis, setChoisis] = useState<string[]>([])
  const [langue, setLangue] = useState<MatiereBonSens | null>(null)
  const [n, setN] = useState<number>(8)
  const [envoi, setEnvoi] = useState(false)
  const [echec, setEchec] = useState<string | null>(null)
  const [manque, setManque] = useState<string | null>(null)

  const liste = useMemo(() => (eleves ?? []).filter(e => e.actif && (creneau === 'tous' || lireCreneaux(e.creneau).includes(creneau)))
    .sort((a, b) => CLASSES.indexOf(a.classe as never) - CLASSES.indexOf(b.classe as never) || a.prenom.localeCompare(b.prenom)), [eleves, creneau])
  const total = banque?.reduce((s, x) => s + x.n, 0) ?? 0
  // Ceux qui n'ont pas la langue choisie dans leurs matières : on le dit, le bénévole décide.
  const sansLangue = langue ? (eleves ?? []).filter(e => choisis.includes(e.id) && !e.matieres.includes(langue)) : []
  const basculer = (id: string) => setChoisis(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id])
  const puce = (oui: boolean) => cx('min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold', oui ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 bg-card text-muted')

  async function imprimer() {
    setEnvoi(true); setEchec(null); setManque(null)
    // La fenêtre s'ouvre tout de suite (sinon le téléphone la bloque), le PDF y arrive ensuite.
    const fenetre = window.open('', '_blank')
    try {
      const r = await api.post<{ date: string; paquets: (Paquet & { eleve: { id: string } })[] }>('/bon-sens/planche', { eleve_ids: choisis, n, langue })
      const courts = r.paquets.filter(p => p.cartes.length < n)
      if (courts.length) setManque(`Pas assez de mots dans la banque pour ${courts.map(p => `${p.eleve.prenom} (${p.cartes.length} cartes)`).join(', ')}.${langue && langue !== 'anglais' ? ` Les mots ${langue === 'espagnol' ? 'd’espagnol' : 'd’allemand'} commencent en 5e.` : ''}`)
      if (!r.paquets.some(p => p.cartes.length)) { fenetre?.close(); return }
      const url = URL.createObjectURL(await pdfBonSens(r.paquets.filter(p => p.cartes.length), r.date))
      if (fenetre) fenetre.location.href = url; else window.location.href = url
    } catch (e) { fenetre?.close(); setEchec((e as Error).message) } finally { setEnvoi(false) }
  }

  return (
    <Page>
      <div className="mb-4"><Link to="/quiz" className="inline-flex min-h-[44px] items-center text-body-sm font-semibold text-accent">← Jeux</Link></div>
      <PageHeader section="quiz" title="Le bon sens"
        subtitle="Un mot, trois définitions, une seule est la bonne. Des cartes à découper pour jouer à deux en fin de séance, chacun à son niveau : du vocabulaire d’anglais, d’espagnol et d’allemand." />
      {erreur && <Erreur>{erreur}</Erreur>}
      {!eleves ? <Chargement /> : (
        <>
          <Block title="Qui joue ?" aside={`${choisis.length} élève${choisis.length > 1 ? 's' : ''}`}>
            <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Créneau">
              {(['tous', ...Object.keys(CRENEAUX)] as (Creneau | 'tous')[]).map(c => <button key={c} type="button" aria-pressed={creneau === c} className={puce(creneau === c)} onClick={() => setCreneau(c)}>{c === 'tous' ? 'Tous' : CRENEAUX[c].label}</button>)}
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {liste.map(e => (
                <li key={e.id}>
                  <label className={cx('flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border-2 px-3', choisis.includes(e.id) ? 'border-accent bg-accent/5' : 'border-line/15 bg-card')}>
                    <input type="checkbox" checked={choisis.includes(e.id)} onChange={() => basculer(e.id)} className="h-5 w-5 accent-[rgb(var(--accent))]" />
                    <span className="flex-1 text-body font-semibold text-ink">{nomEleve(e)}</span><ClasseChip classe={e.classe} filiere={e.filiere} />
                  </label>
                </li>
              ))}
            </ul>
            {liste.length > 0 && <button type="button" className="mt-3 min-h-[44px] text-body-sm font-semibold text-accent" onClick={() => setChoisis(l => [...new Set([...l, ...liste.map(e => e.id)])])}>Tout le créneau</button>}
          </Block>
          <Block title="Quelle langue ?">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Langue">
              <button type="button" aria-pressed={!langue} className={puce(!langue)} onClick={() => setLangue(null)}>Celles de chaque élève</button>
              {(Object.keys(MATIERES_BON_SENS) as MatiereBonSens[]).map(l => <button key={l} type="button" aria-pressed={langue === l} className={puce(langue === l)} onClick={() => setLangue(l)}>{MATIERES_BON_SENS[l]}</button>)}
            </div>
            {langue && sansLangue.length > 0 && <p className="mt-3 rounded-lg bg-now/20 px-4 py-3 text-body-sm text-ink">Tu peux créer les cartes, mais l’{langue} n’est pas coché dans les matières de : {sansLangue.map(nomEleve).join(', ')}</p>}
          </Block>
          <Block title="Combien de cartes par élève ?">
            <div className="flex flex-wrap gap-2">{TAILLES.map(t => <button key={t} type="button" aria-pressed={n === t} className={puce(n === t)} onClick={() => setN(t)}>{t} cartes · {t / 8} page{t > 8 ? 's' : ''}</button>)}</div>
          </Block>
          {echec && <Erreur>{echec}</Erreur>}
          {manque && <p className="mb-3 rounded-lg bg-now/20 px-4 py-3 text-body-sm text-ink">{manque}</p>}
          <Button variant="primary" disabled={!choisis.length || envoi} onClick={() => void imprimer()}><Printer size={18} aria-hidden /> {envoi ? 'Préparation…' : 'Créer les cartes à imprimer'}</Button>
          <p className="mt-2 text-body-sm text-muted">Un PDF : les règles, puis les cartes de chaque élève. Le même jour, les mêmes élèves donnent les mêmes cartes ; la fois suivante, d’autres mots. Chaque mot porte sa prononciation, la syllabe forte en majuscules. Avec « Celles de chaque élève », les langues sont celles cochées dans ses matières ; sans langue cochée, c’est l’anglais. La difficulté suit ses notions dans chaque langue, sinon le niveau noté sur sa fiche.</p>
          <p className="mt-6 text-body-sm text-muted">La banque : {total} mots{banque?.length ? ` (${[...new Set(banque.map(b => b.matiere))].map(m => MATIERES_BON_SENS[m as keyof typeof MATIERES_BON_SENS] ?? m).join(', ')})` : ''}.</p>
        </>
      )}
    </Page>
  )
}
