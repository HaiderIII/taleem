/**
 * Les ressources de la page Ressources. Seulement des adresses vérifiées (le 2026-12-07 ;
 * les sites gouv.fr et l'IREM de Lyon refusent les robots : trouvés par recherche web) :
 * ministère (Éduscol, education.gouv.fr), services publics, académies, et quelques
 * associations de professeurs en accès libre, signalées comme telles.
 * Pour Claude : ressources/sources.md et ressources/pdf/ restent ses sources de travail.
 */

export type TypeRessource = 'programmes' | 'fiches' | 'exercices' | 'jeux' | 'examens' | 'evaluations' | 'accompagner' | 'orientation'
export type Niveau = 'primaire' | 'college' | 'lycee'
export type Origine = 'Ministère' | 'Service public' | 'Académie' | 'Lycée public' | 'IREM (université)' | 'Profs, en accès libre' | 'Autre'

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
  fiches:      'Fiches et livrets de profs',
  exercices:   'Exercices et cours',
  jeux:        'Jeux et énigmes',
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

  // ── Fiches et livrets de profs ──
  { titre: 'Lycée Henri-IV : travail et lectures conseillés', url: 'https://lycee-henri4.com/lectures-conseillees/',
    description: 'La page où l’équipe d’Henri-IV publie ses livrets de travail d’été, classe par classe.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public' },
  { titre: 'Henri-IV et Louis-le-Grand : livret de la 3e à la 2de', url: 'https://lycee-henri4.com/wp-content/uploads/2023/06/Livret-3eme-2nde.pdf',
    description: 'Exercices de maths sur une grande partie du programme de 3e, pour entrer en seconde (édition 2023).', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Louis-le-Grand : livret de la 3e à la 2de', url: 'https://www.louislegrand.fr/wp-content/uploads/2021/07/Livret-3eme-2nde.pdf',
    description: 'La même idée, édition 2021 : revoir les savoirs et techniques de 3e avant la seconde.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Henri-IV : livret de la 2de à la 1re', url: 'https://lycee-henri4.com/wp-content/uploads/2024/07/Livret-2nde-1ere-2024-07.pdf',
    description: 'Exercices de maths sur le programme de seconde, pour entrer en première (2024).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Henri-IV : livret de la 1re à la terminale', url: 'https://lycee-henri4.com/wp-content/uploads/2024/07/Livret-1ere-Term-2024-07-.pdf',
    description: 'Exercices de spécialité maths sur le programme de première : calcul, équations, fonctions… (2024).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Louis-le-Grand : du lycée aux classes prépa', url: 'https://www.louislegrand.fr/wp-content/uploads/2022/01/EXOS-TERMINALE3-3-AVECDESSIN.pdf',
    description: 'Exercices de maths de terminale exigeants, pour les élèves qui visent une prépa scientifique.', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Buffon : livrets de maths pour la rentrée', url: 'https://www.lycee-buffon.fr/fr/lycee/livres-conseils-de-lecture-et-travail-pour-les-vacances/livrets-de-mathematiques-pour-la-rentree',
    description: 'La page où l’équipe de maths de Buffon (Paris 15e) publie ses livrets d’entrée en 2de, en 1re et en terminale.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public' },
  { titre: 'Lycée Buffon : livret d’entrée en 2de', url: 'https://www.lycee-buffon.fr/images/pdf/travail/mathematiques-livret-seconde-rentree-2021.pdf',
    description: 'Exercices sur le programme de 3e pour bien commencer la seconde (2021).', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Buffon : révisions de la 2de à la 1re', url: 'https://www.lycee-buffon.fr/images/pdf/travail/20250702_R%C3%A9visions_Seconde___Premi%C3%A8re.pdf',
    description: 'Livret de révision du programme de seconde avant la première (2025).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Buffon : corrigé des révisions de la 2de à la 1re', url: 'https://www.lycee-buffon.fr/images/pdf/travail/20250702_R%C3%A9visions_Seconde___Premi%C3%A8re_-_Corrections.pdf',
    description: 'Les corrections du livret précédent.', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Buffon : révisions de l’année de 1re', url: 'https://www.lycee-buffon.fr/images/pdf/travail/mathematiques-revisions-de-votre-annee-de-premiere.pdf',
    description: '36 exercices pour entrer en terminale : second degré, dérivées, exponentielle, suites, trigonométrie, produit scalaire, probabilités.', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Buffon : corrigé des révisions de 1re', url: 'https://www.lycee-buffon.fr/images/pdf/travail/mathematiques-revisions-de-votre-annee-de-premiere-cor-2.pdf',
    description: 'Les corrections du livret précédent.', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Pasteur (Neuilly) : cahier d’automatismes avant la 2de', url: 'https://web.archive.org/web/20250925215113/https://lyc-pasteur-neuilly.ac-versailles.fr/IMG/pdf/cahier_d_automatismes_pour_bien_preparer_la_2de-pasteur.pdf',
    description: '61 pages d’exercices de 3e classés par thème : relatifs, fractions, puissances, calcul littéral… Retiré du site du lycée en 2025, copie archivée.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Collège Pasteur (Neuilly) : cahier de vacances vers la 6e', url: 'https://web.archive.org/web/20250928074215/https://lyc-pasteur-neuilly.ac-versailles.fr/IMG/pdf/cahier_de_vacances_vers_la_6e_maths.pdf',
    description: '37 pages de maths de CM2 à faire avant la 6e : grands nombres, fractions, calcul, géométrie. Copie archivée.', type: 'fiches', niveaux: ['primaire', 'college'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Pasteur (Neuilly) : préparer l’entrée en prépa', url: 'https://lyc-pasteur-neuilly.ac-versailles.fr/cpge/admissions-et-candidatures/article/conseils-et-exercices-pour-preparer-sa-rentree',
    description: 'Exercices de maths et de physique-chimie pour les terminales qui visent MPSI ou PCSI.', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public' },
  { titre: 'Lycée Chateaubriand : se préparer à la spécialité maths en 1re', url: 'https://lycee-chateaubriand.eu/wp-content/uploads/2026/04/Se-preparer-pour-l_entree-en-specialite-mathematiques-premiere.pdf',
    description: 'Livret de révision de seconde avant la spécialité maths de première (Rennes, 2026).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Chateaubriand : maths du tronc commun en 1re', url: 'https://lycee-chateaubriand.eu/wp-content/uploads/2026/06/Se-preparer-pour-les-mathematiques-premiere-tronc-commun.pdf',
    description: 'La même chose pour les élèves qui ne prennent pas la spécialité (2026).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Jeanne-d’Albret : livret de la 2de à la spécialité maths', url: 'https://lyc-albret-st-germain-laye.ac-versailles.fr/wp-content/uploads/sites/258/2025/06/1_Livret-dexercices-maths-specialite_2nde_1ere_jda_version2025.pdf',
    description: 'Livret d’exercices pour passer de seconde en spécialité maths (2025).', type: 'fiches', niveaux: ['lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Lycée Pissarro : préparer l’entrée en 2de', url: 'https://lyc-pissarro-pontoise.ac-versailles.fr/IMG/pdf/3e_-_preparation_entree_en_2de.pdf',
    description: 'Exercices de 3e à faire avant la seconde, avec renvois vers des corrigés.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Lycée public', format: 'PDF' },
  { titre: 'Livret de révision de 4e en maths', url: 'https://abretagne.loire-atlantique.e-lyco.fr/wp-content/uploads/2021/07/Livret_4e.pdf',
    description: 'Fiches thématiques pour revoir les notions de 4e, chacune en plusieurs rubriques.', type: 'fiches', niveaux: ['college'], origine: 'Académie', format: 'PDF' },
  { titre: 'Calcul mental en 6e (IREM de Lorraine)', url: 'https://irem.univ-lorraine.fr/wp-content/uploads/2025/10/02-calcul-mental-en-classe-de-6e.pdf',
    description: 'Des séries de calcul mental pour la 6e, par un groupe de professeurs et de chercheurs.', type: 'fiches', niveaux: ['college'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Maths et tiques (Yvan Monka)', url: 'https://www.maths-et-tiques.fr',
    description: 'Cours, exercices et vidéos de maths du collège au lycée, par un professeur agrégé.', type: 'fiches', niveaux: ['college', 'lycee'], origine: 'Profs, en accès libre' },
  { titre: 'ChingMath', url: 'https://chingmath.fr',
    description: 'Exercices de maths du lycée classés par chapitre, presque tous corrigés.', type: 'fiches', niveaux: ['lycee'], origine: 'Profs, en accès libre' },
  { titre: 'La classe de Mallory', url: 'https://laclassedemallory.net',
    description: 'Le site d’une enseignante de primaire : fiches et exercices à imprimer.', type: 'fiches', niveaux: ['primaire'], origine: 'Profs, en accès libre' },
  { titre: 'Exercices de français CM1 (La classe de Mallory)', url: 'https://laclassedemallory.net/wp-content/uploads/2025/07/exercices-francais-cm1.pdf',
    description: 'Un fichier d’exercices de français pour le CM1 (2025).', type: 'fiches', niveaux: ['primaire'], origine: 'Profs, en accès libre', format: 'PDF' },
  { titre: 'Lutin Bazar', url: 'https://lutinbazar.fr',
    description: 'Le site d’une enseignante de primaire : outils, poésies et fiches pour la classe.', type: 'fiches', niveaux: ['primaire'], origine: 'Profs, en accès libre' },
  { titre: 'Fichier mémo de français, CE2 au CM2', url: 'https://warlencourt-eaucourt.etab.ac-lille.fr/files/2016/11/fichier-memo-Francais-CE2-CM1-CM2-2023.pdf',
    description: 'Les leçons de français en fiches mémo, d’une école de l’académie de Lille (2023).', type: 'fiches', niveaux: ['primaire'], origine: 'Académie', format: 'PDF' },
  { titre: 'Les fiches de l’école (MAIF)', url: 'https://www.maif.fr/enseignants/solutions-educatives/fiches-de-lecole',
    description: 'Fiches pédagogiques gratuites de la maternelle au CM2, renouvelées tous les deux mois.', type: 'fiches', niveaux: ['primaire'], origine: 'Autre' },
  { titre: 'Repères d’histoire-géo pour le brevet', url: 'https://clg-segonzac-boussy.ac-versailles.fr/IMG/pdf/liste_des_reperes_DNB_Hitoire-geo.pdf',
    description: 'La liste des dates et lieux repères à connaître pour le brevet, d’un collège de l’académie de Versailles.', type: 'fiches', niveaux: ['college'], origine: 'Académie', format: 'PDF' },

  // ── Exercices (suite) ──
  { titre: 'MathsMentales', url: 'https://mathsmentales.net',
    description: 'Calcul mental et automatismes de l’école au lycée, avec des fiches à imprimer.', type: 'exercices', niveaux: TOUS, origine: 'Profs, en accès libre' },
  { titre: 'Mathenpoche (Sésamath)', url: 'https://mathenpoche.sesamath.net',
    description: 'Exercices de maths du collège classés par chapitre.', type: 'exercices', niveaux: ['college'], origine: 'Profs, en accès libre' },
  { titre: 'J’ai compris', url: 'https://jaicompris.com',
    description: 'Cours et exercices de maths corrigés en vidéo, de la seconde à la terminale.', type: 'exercices', niveaux: ['lycee'], origine: 'Profs, en accès libre' },
  { titre: 'Lelivrescolaire.fr', url: 'https://www.lelivrescolaire.fr',
    description: 'Manuels de la 6e à la terminale, consultables gratuitement en ligne.', type: 'exercices', niveaux: ['college', 'lycee'], origine: 'Autre' },
  { titre: 'Français facile', url: 'https://www.francaisfacile.com',
    description: 'Des milliers d’exercices de grammaire, conjugaison et orthographe.', type: 'exercices', niveaux: ['primaire', 'college'], origine: 'Autre' },
  { titre: 'Anglais facile', url: 'https://www.anglaisfacile.com',
    description: 'Cours et exercices d’anglais classés par difficulté.', type: 'exercices', niveaux: ['college', 'lycee'], origine: 'Autre' },
  { titre: 'BBC Learning English', url: 'https://www.bbc.co.uk/learningenglish',
    description: 'Leçons gratuites de la BBC : vocabulaire, grammaire, prononciation.', type: 'exercices', niveaux: ['college', 'lycee'], origine: 'Autre' },

  // ── Jeux et énigmes ──
  { titre: 'Coloriages magiques (Maths et tiques)', url: 'https://maths-et-tiques.fr/telech/coloriages.pdf',
    description: 'Des coloriages magiques de calcul à imprimer.', type: 'jeux', niveaux: ['primaire', 'college'], origine: 'Profs, en accès libre', format: 'PDF' },
  { titre: 'Pixel Art mathématiques (IREM de Lyon)', url: 'https://math.univ-lyon1.fr/IREM/IMG/pdf/Pixel_Art_Mathematiques.pdf',
    description: '59 coloriages magiques pour le CM1 à la 3e, avec des modèles vides à personnaliser.', type: 'jeux', niveaux: ['primaire', 'college'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Énigmes de l’Âne au Zèbre (IREM de Lyon)', url: 'https://math.univ-lyon1.fr/IREM/IMG/pdf/Enigmes_de_Ane_a_Zebre_Enonces.pdf',
    description: 'Plusieurs centaines d’énigmes mathématiques classées de A à Z.', type: 'jeux', niveaux: ['primaire', 'college'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Défis mathémagiques (IREM de Lille)', url: 'https://irem.univ-lille.fr/panoramath/panoramath6/Defis_Mathemagiques.pdf',
    description: 'Des défis à faire en 5e et en 4e.', type: 'jeux', niveaux: ['college'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Ludimaths (IREM de Lille)', url: 'https://irem.univ-lille.fr/panoramath/panoramath5/Ludimaths.pdf',
    description: '10 énigmes ludiques à manipuler.', type: 'jeux', niveaux: ['primaire', 'college'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Rallye mathématique des écoles (IREM de Dijon)', url: 'https://irem.ube.fr/wp-content/uploads/2013/07/2012-brochurerallyeecole.pdf',
    description: 'Les problèmes du rallye des écoles de Côte-d’Or, avec corrigés.', type: 'jeux', niveaux: ['primaire'], origine: 'IREM (université)', format: 'PDF' },
  { titre: 'Énigmes de la semaine des maths (académie de Bordeaux)', url: 'https://ent2d.ac-bordeaux.fr/disciplines/semaine-des-maths/category/enigmes/',
    description: 'Des énigmes et un livret pour les cycles 1 à 3.', type: 'jeux', niveaux: ['primaire'], origine: 'Académie' },
  { titre: 'Rallye mathématique de l’académie de Lyon', url: 'https://rallye-math.univ-lyon1.fr',
    description: 'Les sujets du rallye mathématique, à faire en équipe.', type: 'jeux', niveaux: ['college', 'lycee'], origine: 'IREM (université)' },
  { titre: 'Championnat des jeux mathématiques (FFJM)', url: 'https://www.ffjm.org',
    description: 'Énigmes de logique et de maths, du CE au lycée.', type: 'jeux', niveaux: TOUS, origine: 'Autre' },

  // ── Orientation ──
  { titre: 'Onisep', url: 'https://www.onisep.fr',
    description: 'Le service public d’information sur les métiers et les formations.', type: 'orientation', niveaux: ['college', 'lycee'], origine: 'Service public' },
]
