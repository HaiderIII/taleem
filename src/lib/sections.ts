import { Sun, ClipboardCheck, Smile, Users, Camera, FileText, Library, ChartColumn, Award, Gamepad2, MessageSquareText, type LucideIcon } from 'lucide-react'

/** Le plan du site, à un seul endroit : la barre du haut et les en-têtes de page lisent cette liste. */
export type SectionId = 'jour' | 'presences' | 'comportement' | 'eleves' | 'travaux' | 'fiches' | 'quiz' | 'points' | 'ressources' | 'stats' | 'remarques'

/**
 * `court` : le nom dans la barre du bas du téléphone (5 places, 14 px minimum).
 * `bas` : dans cette barre ; les autres sont dans « Plus ». `aide` : une ligne dans « Plus ».
 */
export interface Section { id: SectionId; to: string; label: string; court: string; icon: LucideIcon; bas: boolean; aide: string }

export const SECTIONS: Section[] = [
  { id: 'jour',         to: '/',             label: 'Aujourd’hui',  court: 'Accueil', icon: Sun,            bas: true,  aide: 'La séance du jour, les notes à lire' },
  { id: 'presences',    to: '/presences',    label: 'Présences',    court: 'Appel',   icon: ClipboardCheck, bas: true,  aide: 'Faire l’appel, l’assiduité du mois' },
  { id: 'comportement', to: '/comportement', label: 'Comportement', court: 'Comportement', icon: Smile,     bas: false, aide: 'Couleur et note pour le prochain bénévole' },
  { id: 'eleves',       to: '/eleves',       label: 'Élèves',       court: 'Élèves',  icon: Users,          bas: true,  aide: 'Le dossier de chaque élève, ses leçons' },
  { id: 'travaux',      to: '/travaux',      label: 'Travaux',      court: 'Travaux', icon: Camera,         bas: false, aide: 'Les photos de ce qu’ils ont fait en classe' },
  { id: 'fiches',       to: '/fiches',       label: 'Fiches',       court: 'Fiches',  icon: FileText,       bas: true,  aide: 'Les fiches à imprimer, en demander une' },
  { id: 'quiz',         to: '/quiz',         label: 'Jeux',         court: 'Jeux',    icon: Gamepad2,       bas: false, aide: 'Quiz en direct sur les téléphones, et d’autres jeux' },
  { id: 'points',       to: '/points',       label: 'Points',       court: 'Points',  icon: Award,          bas: false, aide: 'Les points de l’année et les mentions (bénévoles)' },
  { id: 'ressources',   to: '/ressources',   label: 'Ressources',   court: 'Ressources', icon: Library,     bas: false, aide: 'Programmes, livrets de lycées, jeux' },
  { id: 'remarques',    to: '/remarques',    label: 'Remarques',    court: 'Remarques', icon: MessageSquareText, bas: false, aide: 'Un bug, une idée pour le site : Claude répond' },
  { id: 'stats',        to: '/stats',        label: 'Stats',        court: 'Stats',   icon: ChartColumn,    bas: false, aide: 'Combien de fiches, en combien de temps' },
]

export const SECTION = Object.fromEntries(SECTIONS.map(s => [s.id, s])) as Record<SectionId, Section>

export function sectionPour(chemin: string): Section | undefined {
  return [...SECTIONS].reverse().find(s => s.to === '/' ? chemin === '/' : chemin.startsWith(s.to))
}
