import { BookOpenText, Gamepad2, Puzzle } from 'lucide-react'
import { Page, PageHeader } from '../components/ui'
import TuileJeu, { type Tuile } from '../components/TuileJeu'

const JEUX: Tuile[] = [
  { to: '/quiz/direct', titre: 'Quiz en direct', detail: 'Tous ensemble, sur téléphone', icone: Gamepad2, teinte: 'quiz' },
  { to: '/quiz/bon-sens', titre: 'Le bon sens', detail: 'À deux, cartes de langues à découper', icone: BookOpenText, teinte: 'sens' },
  { to: '/fiches?tab=demander&type=jeu', titre: 'Mini-jeu', detail: 'Seul, une fiche à imprimer', icone: Puzzle, teinte: 'fiche' },
]

/** Le menu des jeux : une tuile par jeu, rien d'autre. Ce qui sert à gérer un jeu est dans sa page. */
export default function Jeux() {
  return (
    <Page>
      <PageHeader section="quiz" subtitle="Choisis un jeu pour la fin de séance." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {JEUX.map((j, i) => <li key={j.to} className={i === 0 ? 'col-span-2 sm:col-span-1' : undefined}><TuileJeu {...j} /></li>)}
      </ul>
    </Page>
  )
}
