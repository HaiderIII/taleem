import { Sun, ClipboardCheck, Smile, Users, Camera, FileText, Library, type LucideIcon } from 'lucide-react'

/** Le plan du site, à un seul endroit : la barre du haut et les en-têtes de page lisent cette liste. */
export type SectionId = 'jour' | 'presences' | 'comportement' | 'eleves' | 'travaux' | 'fiches' | 'ressources'

export interface Section { id: SectionId; to: string; label: string; icon: LucideIcon }

export const SECTIONS: Section[] = [
  { id: 'jour',         to: '/',             label: 'Aujourd’hui',  icon: Sun },
  { id: 'presences',    to: '/presences',    label: 'Présences',    icon: ClipboardCheck },
  { id: 'comportement', to: '/comportement', label: 'Comportement', icon: Smile },
  { id: 'eleves',       to: '/eleves',       label: 'Élèves',       icon: Users },
  { id: 'travaux',      to: '/travaux',      label: 'Travaux',      icon: Camera },
  { id: 'fiches',       to: '/fiches',       label: 'Fiches',       icon: FileText },
  { id: 'ressources',   to: '/ressources',   label: 'Ressources',   icon: Library },
]

export const SECTION = Object.fromEntries(SECTIONS.map(s => [s.id, s])) as Record<SectionId, Section>

export function sectionPour(chemin: string): Section | undefined {
  return [...SECTIONS].reverse().find(s => s.to === '/' ? chemin === '/' : chemin.startsWith(s.to))
}
