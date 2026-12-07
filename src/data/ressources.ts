/**
 * Les ressources de la page Ressources. Seulement des adresses vérifiées (le 2026-12-07) :
 * ministère (Éduscol, education.gouv.fr), services publics, académies, et quelques
 * associations de professeurs en accès libre, signalées comme telles.
 * Pour Claude : ressources/sources.md et ressources/pdf/ restent ses sources de travail.
 */

export type TypeRessource = 'programmes' | 'exercices' | 'examens' | 'evaluations' | 'accompagner' | 'orientation'
export type Niveau = 'primaire' | 'college' | 'lycee'
export type Origine = 'Ministère' | 'Service public' | 'Académie' | 'Profs, en accès libre'

export interface Ressource {
  titre: string
  url: string
  description: string
  type: TypeRessource
  niveaux: Niveau[]
  origine: Origine
  format?: 'PDF'
}

export const TYPES_RESSOURCE: Record<TypeRessource, string> = {
  programmes:  'Programmes',
  exercices:   'Exercices et cours',
  examens:     'Brevet et bac',
  evaluations: 'Évaluations',
  accompagner: 'Accompagner',
  orientation: 'Orientation',
}

export const NIVEAUX: Record<Niveau, string> = { primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' }

const TOUS: Niveau[] = ['primaire', 'college', 'lycee']

export const RESSOURCES: Ressource[] = [
  // ── Programmes ──
  { titre: 'Enseigner au cycle 2 (CP, CE1, CE2)', url: 'https://eduscol.education.gouv.fr/4347/enseigner-au-cycle-2',
    description: 'Les programmes du CP au CE2, classe par classe, et les ressources d’accompagnement.', type: 'programmes', niveaux: ['primaire'], origine: 'Ministère' },
  { titre: 'Enseigner au cycle 3 (CM1, CM2, 6e)', url: 'https://eduscol.education.gouv.fr/4356/enseigner-au-cycle-3',
    description: 'Les programmes du CM1 à la 6e et leurs ressources.', type: 'programmes', niveaux: ['primaire', 'college'], origine: 'Ministère' },
  { titre: 'Enseigner au cycle 4 (5e, 4e, 3e)', url: 'https://eduscol.education.gouv.fr/4362/enseigner-au-cycle-4',
    description: 'Les programmes de la 5e à la 3e, matière par matière.', type: 'programmes', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Enseigner au lycée général et technologique', url: 'https://eduscol.education.gouv.fr/4368/enseigner-au-lycee-generaltechnologique',
    description: 'Les enseignements de seconde, de première et de terminale.', type: 'programmes', niveaux: ['lycee'], origine: 'Ministère' },
  { titre: 'Repères annuels et attendus de fin d’année', url: 'https://eduscol.education.gouv.fr/6910/reperes-annuels-de-progression-et-attendus-de-fin-d-annee-du-cp-la-troisieme',
    description: 'Ce qu’un élève doit savoir faire à la fin de chaque année, du CP à la 3e. Utile pour situer un élève par rapport à sa classe.', type: 'programmes', niveaux: ['primaire', 'college'], origine: 'Ministère' },
  { titre: 'Les programmes du collège', url: 'https://www.education.gouv.fr/les-programmes-du-college-470408',
    description: 'La présentation des programmes du collège, avec les changements en cours.', type: 'programmes', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Français sur Éduscol', url: 'https://eduscol.education.gouv.fr/4503/francais',
    description: 'Programmes et ressources de français, de l’école au lycée.', type: 'programmes', niveaux: TOUS, origine: 'Ministère' },
  { titre: 'Mathématiques sur Éduscol', url: 'https://eduscol.education.gouv.fr/4509/mathematiques',
    description: 'Programmes, ressources et automatismes en mathématiques, de l’école au lycée.', type: 'programmes', niveaux: TOUS, origine: 'Ministère' },
  { titre: 'Sciences de la vie et de la Terre sur Éduscol', url: 'https://eduscol.education.gouv.fr/4542/sciences-de-la-vie-et-de-la-terre',
    description: 'Programmes et ressources de SVT.', type: 'programmes', niveaux: ['college', 'lycee'], origine: 'Ministère' },
  { titre: 'Physique-chimie au cycle 4 : ressources', url: 'https://eduscol.education.gouv.fr/5739/ressources-d-accompagnement-du-programme-de-physique-chimie-au-cycle-4',
    description: 'Documents d’accompagnement par thème et repères de progression sur les trois années.', type: 'programmes', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Langues vivantes sur Éduscol', url: 'https://eduscol.education.gouv.fr/4494/langues-vivantes-etrangeres-et-regionales',
    description: 'Programmes et attendus en anglais et dans les autres langues.', type: 'programmes', niveaux: TOUS, origine: 'Ministère' },

  // ── Accompagner ──
  { titre: 'Devoirs faits, côté ministère', url: 'https://www.education.gouv.fr/devoirs-faits-un-temps-d-etude-accompagnee-pour-realiser-les-devoirs-7337',
    description: 'Le temps d’étude accompagnée des collèges : à quoi il sert et comment il fonctionne.', type: 'accompagner', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Devoirs faits sur Éduscol', url: 'https://eduscol.education.gouv.fr/5511/devoirs-faits-un-temps-dedie-pour-accompagner-les-collegiens-dans-la-realisation-de-leurs-devoirs',
    description: 'Les ressources pour accompagner les collégiens dans leurs devoirs.', type: 'accompagner', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Vademecum Devoirs faits', url: 'https://eduscol.education.gouv.fr/sites/default/files/document/vademecum-devoirs-faits-tome-1-tout-savoir-sur-devoirs-faits-67734.pdf',
    description: 'Le guide du dispositif. Écrit pour les collèges, mais plein de repères pour aider aux devoirs.', type: 'accompagner', niveaux: ['college'], origine: 'Ministère', format: 'PDF' },
  { titre: 'Réseau Canopé', url: 'https://www.reseau-canope.fr',
    description: 'Le réseau public de ressources pédagogiques du ministère : formations, ressources, jeux.', type: 'accompagner', niveaux: TOUS, origine: 'Service public' },
  { titre: 'La main à la pâte', url: 'https://fondation-lamap.org',
    description: 'Activités de sciences pour apprendre en manipulant, à l’école et au collège.', type: 'accompagner', niveaux: ['primaire', 'college'], origine: 'Service public' },

  // ── Exercices et cours ──
  { titre: 'Lumni primaire', url: 'https://www.lumni.fr/primaire',
    description: 'Vidéos et jeux par matière et par classe (France Télévisions avec l’Éducation nationale).', type: 'exercices', niveaux: ['primaire'], origine: 'Service public' },
  { titre: 'Lumni collège', url: 'https://www.lumni.fr/college',
    description: 'Vidéos courtes pour revoir une notion du collège.', type: 'exercices', niveaux: ['college'], origine: 'Service public' },
  { titre: 'Lumni lycée', url: 'https://www.lumni.fr/lycee',
    description: 'Vidéos pour revoir une notion du lycée.', type: 'exercices', niveaux: ['lycee'], origine: 'Service public' },
  { titre: 'Calcul@TICE', url: 'https://calculatice.ac-lille.fr',
    description: 'Exercices de calcul mental en ligne, du CP à la 5e (académie de Lille).', type: 'exercices', niveaux: ['primaire', 'college'], origine: 'Académie' },
  { titre: 'MathALÉA (Coopmaths)', url: 'https://coopmaths.fr/alea/',
    description: 'Fiches d’exercices de maths aux données renouvelées, avec corrigés, à imprimer.', type: 'exercices', niveaux: TOUS, origine: 'Profs, en accès libre' },
  { titre: 'Manuels Sésamath', url: 'https://manuel.sesamath.net',
    description: 'Manuels de maths libres, avec exercices corrigés.', type: 'exercices', niveaux: ['college', 'lycee'], origine: 'Profs, en accès libre' },
  { titre: 'Pix', url: 'https://pix.fr',
    description: 'Le service public pour évaluer et développer ses compétences numériques.', type: 'exercices', niveaux: ['college', 'lycee'], origine: 'Service public' },

  // ── Brevet et bac ──
  { titre: 'Préparer le brevet avec les annales', url: 'https://eduscol.education.gouv.fr/5202/preparer-le-diplome-national-du-brevet-dnb-avec-les-sujets-des-annales',
    description: 'Sujets des sessions passées, dont des versions en gros caractères.', type: 'examens', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Les épreuves du brevet', url: 'https://eduscol.education.gouv.fr/5607/les-epreuves-du-dnb',
    description: 'Ce que contient chaque épreuve et les sujets de référence.', type: 'examens', niveaux: ['college'], origine: 'Ministère' },
  { titre: 'Brevet, bac et CAP : les sujets 2026', url: 'https://www.education.gouv.fr/brevet-bac-et-cap-les-sujets-des-examens-2026-504911',
    description: 'Les sujets officiels de la session 2026.', type: 'examens', niveaux: ['college', 'lycee'], origine: 'Ministère' },
  { titre: 'Annales du brevet en maths (APMEP)', url: 'https://www.apmep.fr/Annales-du-Brevet-des-colleges',
    description: 'Tous les sujets de maths du brevet, corrigés par l’association des professeurs de mathématiques.', type: 'examens', niveaux: ['college'], origine: 'Profs, en accès libre' },
  { titre: 'Annales du bac en maths (APMEP)', url: 'https://www.apmep.fr/Annales-Terminale-Generale',
    description: 'Les sujets de maths de terminale générale, corrigés.', type: 'examens', niveaux: ['lycee'], origine: 'Profs, en accès libre' },
  { titre: 'Labolycée', url: 'https://www.labolycee.org',
    description: 'Exercices de bac de physique-chimie classés par thème, avec corrigés.', type: 'examens', niveaux: ['lycee'], origine: 'Profs, en accès libre' },

  // ── Évaluations ──
  { titre: 'L’évaluation des acquis, du CP au lycée', url: 'https://www.education.gouv.fr/l-evaluation-des-acquis-des-eleves-du-cp-au-lycee-12089',
    description: 'Les évaluations nationales de chaque année : ce qu’elles mesurent et quand elles ont lieu.', type: 'evaluations', niveaux: TOUS, origine: 'Ministère' },

  // ── Orientation ──
  { titre: 'Onisep', url: 'https://www.onisep.fr',
    description: 'Le service public d’information sur les métiers et les formations.', type: 'orientation', niveaux: ['college', 'lycee'], origine: 'Service public' },
]
