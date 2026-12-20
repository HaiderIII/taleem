/** Les remarques des bénévoles sur le site : ce qu'on signale, ce que Claude en pense, ce que Faiz décide. */
export const GENRES_REMARQUE = { bug: 'Un bug', idee: 'Une idée' } as const
export type GenreRemarque = keyof typeof GENRES_REMARQUE

export const PERTINENCES = {
  pertinent: 'Pertinent',
  a_preciser: 'À préciser',
  deja_possible: 'Déjà possible',
  non_retenu: 'Pas prioritaire',
} as const
export type Pertinence = keyof typeof PERTINENCES

export const DECISIONS = { a_faire: 'On le fait', refuse: 'On ne le fait pas' } as const
export type Decision = keyof typeof DECISIONS

/** Le libellé d'une question du quiz : une matière scolaire, ou un thème hors école. */
export const LABELS_HORS_ECOLE = { culture: 'Non scolaire : culture générale', sport: 'Non scolaire : sport', islam: 'Culture de l’islam' } as const
