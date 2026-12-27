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

/** Les créneaux du dimanche : chaque élève vient à l'un d'eux. */
export const CRENEAUX = {
  g1: { label: '10 h – 12 h' },
  g2: { label: '13 h – 15 h' },
  g3: { label: '15 h – 17 h' },
} as const
export type Creneau = keyof typeof CRENEAUX
export const estCreneau = (c: unknown): c is Creneau => typeof c === 'string' && c in CRENEAUX
/** Un élève peut venir à plusieurs créneaux : la colonne garde « g1,g3 ». */
export const lireCreneaux = (v: unknown): Creneau[] =>
  (Object.keys(CRENEAUX) as Creneau[]).filter(c => String(v ?? '').split(',').map(x => x.trim()).includes(c))
export const ecrireCreneaux = (l: unknown): string | null => {
  const ok = Array.isArray(l) ? lireCreneaux(l.join(',')) : lireCreneaux(l)
  return ok.length ? ok.join(',') : null
}

/**
 * Les élèves rangés par créneau (dans l'ordre de la journée, « Sans créneau » à la fin), puis
 * par classe comme parCycleEtClasse. Les groupes vides n'apparaissent pas.
 */
export function parCreneauEtClasse<T extends { prenom: string; classe: string; creneau?: string | null }>(eleves: T[]) {
  const rang = (c: string) => CLASSES.indexOf(c as Classe)
  const tries = [...eleves].sort((a, b) => rang(a.classe) - rang(b.classe) || a.prenom.localeCompare(b.prenom, 'fr'))
  return [...(Object.keys(CRENEAUX) as Creneau[]), 'aucun' as const].map(id => {
    // Un élève de plusieurs créneaux est dans chacun.
    const du = tries.filter(e => { const l = lireCreneaux(e.creneau); return id === 'aucun' ? !l.length : l.includes(id) })
    const classes = [...new Set(du.map(e => e.classe))].map(classe => ({ classe, eleves: du.filter(e => e.classe === classe) }))
    return { id, nom: id === 'aucun' ? 'Sans créneau' : `Créneau ${CRENEAUX[id].label}`, total: du.length, eleves: du, classes }
  }).filter(c => c.total)
}

export const CYCLES = { primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' } as const

/**
 * Les élèves rangés par cycle puis par classe, dans l'ordre de l'école (6e avant 3e),
 * les prénoms par ordre alphabétique. Les groupes vides n'apparaissent pas.
 */
export function parCycleEtClasse<T extends { prenom: string; classe: string }>(eleves: T[]) {
  const rang = (c: string) => CLASSES.indexOf(c as Classe)
  const tries = [...eleves].sort((a, b) => rang(a.classe) - rang(b.classe) || a.prenom.localeCompare(b.prenom, 'fr'))
  return (Object.keys(CYCLES) as (keyof typeof CYCLES)[]).map(id => {
    const duCycle = tries.filter(e => cycle(e.classe) === id)
    const classes = [...new Set(duCycle.map(e => e.classe))].map(classe => ({ classe, eleves: duCycle.filter(e => e.classe === classe) }))
    return { id, nom: CYCLES[id], total: duCycle.length, classes }
  }).filter(c => c.total)
}

/**
 * Les voies du lycée. Sans filière : voie générale (ou collège, primaire).
 * La 2de générale et technologique est commune : la filière techno compte dès la 1re.
 */
export const FILIERES = {
  generale: { label: 'Générale',  court: '' },
  STMG:     { label: 'STMG (management, gestion)',            court: 'STMG' },
  STI2D:    { label: 'STI2D (industrie, développement durable)', court: 'STI2D' },
  STL:      { label: 'STL (laboratoire)',                     court: 'STL' },
  ST2S:     { label: 'ST2S (santé, social)',                  court: 'ST2S' },
  STD2A:    { label: 'STD2A (design, arts appliqués)',        court: 'STD2A' },
  STHR:     { label: 'STHR (hôtellerie, restauration)',       court: 'STHR' },
  S2TMD:    { label: 'S2TMD (musique, danse, théâtre)',       court: 'S2TMD' },
  pro:      { label: 'Bac pro',                               court: 'pro' },
  CAP:      { label: 'CAP',                                   court: 'CAP' },
} as const
export type Filiere = keyof typeof FILIERES
export const estFiliere = (f: unknown): f is Filiere => typeof f === 'string' && f in FILIERES
/** « 1re STMG », « 2de pro », « 5e ». */
export const classeComplete = (classe: string, filiere?: string | null) =>
  filiere && estFiliere(filiere) && FILIERES[filiere].court ? `${classe} ${FILIERES[filiere].court}` : classe

/** Où en est l'élève par rapport à sa classe : Claude choisit les ressources en fonction. */
export const NIVEAUX_ELEVE = {
  difficulte: { label: 'En difficulté', aide: 'Reprendre les bases, des marches plus basses, des ressources de soutien.' },
  classe:     { label: 'Au niveau',     aide: 'Le programme de sa classe.' },
  avance:     { label: 'À l’aise',      aide: 'Le pousser plus loin, des exercices d’approfondissement.' },
} as const
export type NiveauEleve = keyof typeof NIVEAUX_ELEVE

export const MATIERES = {
  maths:      'Maths',
  francais:   'Français',
  anglais:    'Anglais',
  espagnol:   'Espagnol',
  allemand:   'Allemand',
  physique:   'Physique-chimie',
  svt:        'SVT',
  histoire:   'Histoire-géo',
  ses:        'SES',
  gestion:    'Gestion, management, droit-éco',
  techno:     'Technologie, ingénierie',
  sante:      'Santé, social',
  philo:      'Philosophie',
  methode:    'Méthode',
  plusieurs:  'Plusieurs matières',
  autre:      'Autre',
} as const
export type Matiere = keyof typeof MATIERES
export const estMatiere = (m: unknown): m is Matiere => typeof m === 'string' && m in MATIERES

export const PRESENCES = {
  present: 'Présent',
  retard:  'Retard',
  absent:  'Absent',
  excuse:  'Excusé',
} as const
export type Presence = keyof typeof PRESENCES

export const COULEURS = {
  vert:   { label: 'Vert',   sens: 'Bonne séance, au travail' },
  orange: { label: 'Orange', sens: 'Agitation ou manque de concentration par moments' },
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
  jeu:        { label: 'Mini-jeu',   aide: 'Un jeu papier pour la fin de séance : il révise ce que l’élève a fait dans l’année (ou la notion choisie). Labyrinthe, mots croisés, code secret…' },
  quiz:       { label: 'Quiz',       aide: 'Des questions rapides pour vérifier ce qui est retenu.' },
  evaluation: { label: 'Évaluation', aide: 'Un contrôle comme en classe sur une notion : des questions de cours, de vrais exercices de contrôle, et un exercice type examen (brevet ou bac) pour finir.' },
  bac_blanc:  { label: 'Bac ou brevet blanc', aide: 'De vrais sujets d’examen (Métropole, Polynésie, Asie, Centres étrangers dont l’Afrique, Amériques…) sur le thème choisi, en temps limité : le brevet en 3e, les épreuves de 1re et de terminale au lycée. La source de chaque exercice est écrite sur la fiche.' },
  melange:    { label: 'Mélange',    aide: 'Quand les devoirs sont finis : un peu de tout à son niveau (calcul, français, histoire, sciences, énigmes), pour le plaisir.' },
  decouverte: { label: 'Découverte', aide: 'Pour faire découvrir un domaine à partir d’une vidéo YouTube (EGO, par exemple) : l’élève regarde les passages choisis par Claude, puis fait des mini-exercices dessus. Choisis un épisode dans la bibliothèque, ou colle un lien.' },
  cours:      { label: 'Cours et méthodes', aide: 'À donner à l’élève pour réviser à la maison : en rouge la leçon à savoir par cœur, en vert les méthodes pour réussir les exercices. Une fiche par chapitre.' },
  // Ces deux-là partent d'une leçon photographiée (page Leçon), pas du formulaire.
  // (Le cours peut aussi partir d'une leçon : il en reprend alors les mots.)
  controle:   { label: 'Contrôle de leçon', aide: 'D’après la photo de la leçon : des questions de cours, de vrais exercices de contrôle, et un exercice type examen pour finir.', lecon: true },
  memo:       { label: 'Mémo',       aide: 'L’essentiel de la leçon sur une page, avec des astuces pour retenir et ce qui a été raté.', lecon: true },
} as const
export type TypeFiche = keyof typeof TYPES_FICHE
/** Les types qu'on demande avec le formulaire (les autres passent par une leçon). */
export const TYPES_FORMULAIRE = (Object.keys(TYPES_FICHE) as TypeFiche[]).filter(t => !('lecon' in TYPES_FICHE[t]))

/**
 * Les étapes d'une fiche en fabrication, dans l'ordre, avec leur part de la barre.
 * Le veilleur les déduit de ce que fait Claude (voir outils/veilleur.mjs).
 */
export const ETAPES = {
  dossier:  { label: 'Claude lit le dossier de l’élève', progres: 10 },
  video:    { label: 'Claude lit ce qui est dit dans la vidéo', progres: 18 },
  lecon:    { label: 'Claude lit la leçon',              progres: 22 },
  sources:  { label: 'Claude choisit les exercices dans la bibliothèque', progres: 26 },
  copie:    { label: 'Claude corrige ses réponses',      progres: 30 },
  ecriture: { label: 'Claude écrit la fiche',            progres: 45 },
  pdf:      { label: 'Mise en page du PDF',              progres: 70 },
  relecture:{ label: 'Claude relit la fiche',            progres: 82 },
  depot:    { label: 'Dépôt sur le site',                progres: 95 },
} as const
export type Etape = keyof typeof ETAPES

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
/**
 * Une date saisie (appel, comportement, copie, travail, leçon) : une vraie date du calendrier,
 * entre le 1er septembre de l'année scolaire d'avant et demain. Refuse « 2099-02-31 ».
 */
export function dateSaisie(d: unknown, maintenant: Date = new Date()): d is string {
  if (!estDate(d)) return false
  const [a, m, j] = d.split('-').map(Number)
  const x = new Date(Date.UTC(a, m - 1, j))
  if (x.getUTCFullYear() !== a || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== j) return false
  const an = maintenant.getMonth() >= 7 ? maintenant.getFullYear() : maintenant.getFullYear() - 1
  const demain = new Date(maintenant.getTime() + 864e5).toISOString().slice(0, 10)
  return d >= `${an - 1}-09-01` && d <= demain
}

/** Les premiers octets d'une vraie image JPEG, PNG ou WebP (pas un fichier déguisé). */
export function estImage(o: Uint8Array): boolean {
  const jpeg = o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff
  const png = o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47
  const webp = o[0] === 0x52 && o[1] === 0x49 && o[2] === 0x46 && o[3] === 0x46 && o[8] === 0x57 && o[9] === 0x45 && o[10] === 0x42 && o[11] === 0x50
  return jpeg || png || webp
}

export const PHOTO_MAX_OCTETS = 1_500_000
/** Taille maximale d'un PDF de fiche. */
export const PDF_MAX_OCTETS = 1_800_000
/** Au-delà de cette durée sans pouls, le Mac est considéré comme éteint. */
export const POULS_MAX_MS = 90_000

/** Durées proposées au bénévole pour « occuper l'élève tant de minutes ». */
export const DUREES_FICHE = [10, 20, 30, 45, 60, 90] as const
export const DUREE_MIN = 5, DUREE_MAX = 120
/** « 45 min », « 1 h », « 1 h 30 » */
export function dureeLisible(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60), m = min % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}
/** Une durée valide en minutes, ou null. */
export function lireDuree(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isInteger(n) && n >= DUREE_MIN && n <= DUREE_MAX ? n : null
}

/** Fiches que le Mac fabrique en même temps (TALEEM_EN_MEME_TEMPS du veilleur, 3 par défaut). */
export const FICHES_EN_MEME_TEMPS = 3
/** Minutes d'attente pour une demande qui a `avant` demandes devant elle (en cours comprises). */
export const attenteMinutes = (avant: number, dureeS = 120, enMemeTemps = FICHES_EN_MEME_TEMPS) =>
  Math.max(1, Math.round(dureeS / 60)) * (Math.floor(avant / enMemeTemps) + 1)

// ── Séances : l'aide aux devoirs a lieu le dimanche ──────────────────────────

/** Jour de la séance (0 = dimanche, comme Date.getDay()). */
export const JOUR_SEANCE = 0
export const NOM_JOUR_SEANCE = 'dimanche'

const midi = (d: string) => new Date(`${d}T12:00:00Z`)
const iso = (x: Date) => x.toISOString().slice(0, 10)
const plusJours = (d: string, n: number) => { const x = midi(d); x.setUTCDate(x.getUTCDate() + n); return iso(x) }

export const estJourDeSeance = (d: string) => midi(d).getUTCDay() === JOUR_SEANCE
// `sans` : les dimanches sans soutien (vacances, fête), notés par les bénévoles sur l'accueil.
/** La séance de ce jour, ou la dernière avant (le lundi : celle de la veille). */
export const derniereSeance = (d: string = aujourdhui(), sans: readonly string[] = []) => {
  let s = plusJours(d, -((midi(d).getUTCDay() - JOUR_SEANCE + 7) % 7))
  while (sans.includes(s)) s = plusJours(s, -7)
  return s
}
/** La séance de ce jour, ou la prochaine. */
export const prochaineSeance = (d: string = aujourdhui(), sans: readonly string[] = []) => {
  let s = plusJours(d, (JOUR_SEANCE - midi(d).getUTCDay() + 7) % 7)
  while (sans.includes(s)) s = plusJours(s, 7)
  return s
}
/** La séance d'avant ou d'après une date (d'un dimanche à l'autre). */
export const seanceVoisine = (d: string, sens: 1 | -1, sans: readonly string[] = []) =>
  sens < 0 ? derniereSeance(plusJours(d, -1), sans) : prochaineSeance(plusJours(d, 1), sans)
/** Les `n` prochains dimanches, avec ou sans soutien (celui du jour compris). */
export const prochainsDimanches = (d: string = aujourdhui(), n = 4) => Array.from({ length: n }, (_, i) => plusJours(prochaineSeance(d), 7 * i))
/** Jours entre deux dates (b - a). */
export const joursEntre = (a: string, b: string) => Math.round((midi(b).getTime() - midi(a).getTime()) / 86_400_000)
