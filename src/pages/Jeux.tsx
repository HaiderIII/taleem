import { Link } from 'react-router-dom'
import { BookOpenText, Gamepad2, History, Puzzle, SquarePlus, Library, Trophy, type LucideIcon } from 'lucide-react'
import { Page, PageHeader, cx } from '../components/ui'

interface Tuile { to: string; titre: string; detail: string; icone: LucideIcon }

/** Une couleur par jeu ; tout ce qui touche au quiz garde le violet du quiz. */
const TEINTES = {
  quiz:  { fond: 'bg-jeu', texte: 'text-jeu' },
  sens:  { fond: 'bg-accent', texte: 'text-accent' },
  fiche: { fond: 'bg-success', texte: 'text-success' },
} as const

const JEUX: (Tuile & { teinte: keyof typeof TEINTES })[] = [
  { to: '/quiz/direct', titre: 'Quiz en direct', detail: 'Tous ensemble, sur téléphone', icone: Gamepad2, teinte: 'quiz' },
  { to: '/quiz/bon-sens', titre: 'Le bon sens', detail: 'À deux, cartes de langues à découper', icone: BookOpenText, teinte: 'sens' },
  { to: '/fiches?tab=demander&type=jeu', titre: 'Mini-jeu', detail: 'Seul, une fiche à imprimer', icone: Puzzle, teinte: 'fiche' },
]
const GERER_QUIZ: Tuile[] = [
  { to: '/quiz/banque/nouvelle', titre: 'Ajouter une question', detail: 'Écrire la tienne', icone: SquarePlus },
  { to: '/quiz/banque', titre: 'Toutes les questions', detail: 'Relire, retirer', icone: Library },
  { to: '/quiz/direct?tab=classement', titre: 'Classement', detail: 'Les points de chacun', icone: Trophy },
  { to: '/quiz/direct?tab=parties', titre: 'Parties', detail: 'Reprendre ou revoir', icone: History },
]

function TuileJeu({ to, titre, detail, icone: Icone, teinte }: Tuile & { teinte: keyof typeof TEINTES }) {
  const t = TEINTES[teinte]
  return (
    <Link to={to} className={cx('flex h-full min-h-[168px] flex-col items-center justify-center gap-1 rounded-2xl p-4 text-center text-white transition-transform duration-court hover:-translate-y-0.5 active:scale-[.98] motion-reduce:transform-none', t.fond)}>
      <span className={cx('mb-2 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white', t.texte)}><Icone size={30} strokeWidth={1.9} aria-hidden /></span>
      <span className="text-body font-semibold leading-tight">{titre}</span>
      <span className="text-micro">{detail}</span>
    </Link>
  )
}

/** Le menu des jeux : une tuile par jeu, puis ce qui sert à gérer le quiz. */
export default function Jeux() {
  return (
    <Page>
      <PageHeader section="quiz" subtitle="Choisis un jeu pour la fin de séance." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {JEUX.map((j, i) => <li key={j.to} className={i === 0 ? 'col-span-2 sm:col-span-1' : undefined}><TuileJeu {...j} /></li>)}
      </ul>
      <h2 className="mb-3 mt-10 text-title font-semibold text-ink">Gérer le quiz</h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {GERER_QUIZ.map(j => <li key={j.to}><TuileJeu {...j} teinte="quiz" /></li>)}
      </ul>
    </Page>
  )
}
