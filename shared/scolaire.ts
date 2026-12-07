/**
 * Le vocabulaire commun du site et de l'API : classes, matières, états.
 * Une valeur ajoutée ici apparaît partout (formulaires, filtres, contrôles de l'API).
 */

export const CLASSES = [
  'CP', 'CE1', 'CE2', 'CM1', 'CM2',
  '6e', '5e', '4e', '3e',
  '2de', '1re', 'Tle',
] as const
export type Classe = typeof CLASSES[number]

export function cycle(classe: string): 'primaire' | 'college' | 'lycee' {
  const i = CLASSES.indexOf(classe as Classe)
  return i < 5 ? 'primaire' : i < 9 ? 'college' : 'lycee'
}

export const MATIERES = {
  maths:      'Maths',
  francais:   'Français',
  anglais:    'Anglais',
  physique:   'Physique-chimie',
  svt:        'SVT',
  histoire:   'Histoire-géo',
  methode:    'Méthode',
  plusieurs:  'Plusieurs matières',
  autre:      'Autre',
} as const
export type Matiere = keyof typeof MATIERES
export const estMatiere = (m: unknown): m is Matiere => typeof m === 'string' && m in MATIERES

export const PRESENCES = {
  present: 'Présent',
  retard:  'En retard',
  absent:  'Absent',
  excuse:  'Excusé',
} as const
export type Presence = keyof typeof PRESENCES

export const COULEURS = {
  vert:   { label: 'Vert',   sens: 'Bonne séance, concentré' },
  orange: { label: 'Orange', sens: 'Agité ou peu concentré par moments' },
  rouge:  { label: 'Rouge',  sens: 'Séance difficile, à surveiller' },
} as const
export type Couleur = keyof typeof COULEURS

export const ETATS_NOTION = {
  non_vu:    'Pas encore vu',
  difficile: 'Difficile',
  en_cours:  'En cours',
  acquis:    'Acquis',
} as const
export type EtatNotion = keyof typeof ETATS_NOTION

export const TYPES_FICHE = {
  exercices:  { label: 'Exercices',  aide: 'Une fiche d’exercices à son niveau, avec le corrigé à part pour le bénévole.' },
  jeu:        { label: 'Mini-jeu',   aide: 'Un jeu papier sur ce qu’il vient de travailler : labyrinthe, mots croisés, code secret…' },
  quiz:       { label: 'Quiz',       aide: 'Des questions rapides pour vérifier ce qui est retenu.' },
  evaluation: { label: 'Évaluation', aide: 'Un petit bilan pour savoir où il en est sur une notion.' },
  melange:    { label: 'Mélange',    aide: 'Quand il a fini : un peu de tout à son niveau (calcul, français, histoire, sciences, énigmes), pour le plaisir.' },
} as const
export type TypeFiche = keyof typeof TYPES_FICHE

/** D'où vient un travail photographié. */
export const ORIGINES = {
  cours:    'Fait en classe',
  devoirs:  'Devoirs',
  controle: 'Contrôle',
  fiche:    'Fiche Taleem',
  autre:    'Autre',
} as const
export type Origine = keyof typeof ORIGINES

export const STATUTS_FICHE = {
  reserve:  'En réserve',
  imprimee: 'Imprimée',
  faite:    'Faite',
  archivee: 'Archivée',
} as const
export type StatutFiche = keyof typeof STATUTS_FICHE

export const STATUTS_DEMANDE = {
  en_attente: 'En attente',
  en_cours:   'En cours',
  faite:      'Prête',
  erreur:     'Échec',
  annulee:    'Annulée',
} as const
export type StatutDemande = keyof typeof STATUTS_DEMANDE

/** Date du jour à Paris, AAAA-MM-JJ (les séances se comptent à l'heure de Paris). */
export function aujourdhui(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(maintenant)
}

export const estDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)

/** Taille maximale d'une photo de copie, après réduction sur le téléphone. */
export const PHOTO_MAX_OCTETS = 1_500_000
/** Taille maximale d'un PDF de fiche. */
export const PDF_MAX_OCTETS = 1_800_000
/** Au-delà de cette durée sans pouls, le Mac est considéré comme éteint. */
export const POULS_MAX_MS = 90_000
