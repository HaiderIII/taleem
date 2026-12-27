import type { Couleur, Etape, EtatNotion, Filiere, Matiere, NiveauEleve, Origine, Presence, StatutDemande, StatutFiche, TypeFiche } from '../../shared/scolaire'

export interface Eleve {
  id: string; prenom: string; initiale: string; classe: string; matieres: Matiere[]
  infos: string; profil: string; actif: boolean; cree_le: string
  filiere: Filiere | null; niveau: NiveauEleve; fiches_aerees: boolean; creneau?: string | null
}
export interface EleveListe extends Eleve { reserve: number; derniere_venue: string | null }

export interface LigneSeance {
  id: string; prenom: string; initiale: string; classe: string; filiere?: string | null; creneau?: string | null; matieres: Matiere[]
  presence: Presence | null; couleur: Couleur | null; note: string | null; note_par: string | null
  qualites?: string[]
  precedente: { date: string; couleur: Couleur | null; note: string; par: string } | null
  /** Une note ou un rouge à la dernière séance (la note elle-même : onglet Comportement et fiche de l'élève). */
  note_a_lire: boolean
  reserve: number
}

export interface Notion { matiere: Matiere; notion: string; etat: EtatNotion; commentaire: string; maj_le: string }
export interface Comportement { date: string; couleur: Couleur | null; note: string; par: string }
export interface Copie {
  id: string; date: string; matiere: string; legende: string; fiche_id: string | null; par: string
  travail_id: string | null; note_ecole: string | null; commentaire: string
  taille: number; analyse: string | null; analysee_le: string | null; cree_le: string
}

/** Un travail : l'énoncé (photos) et les copies des élèves qui l'ont fait. */
export interface Travail {
  id: string; date: string; matiere: Matiere | ''; origine: Origine; titre: string; fiche_id: string | null
  par: string; cree_le: string; enonces: string[]
  copies?: {
    id: string; eleve_id: string; prenom: string; initiale: string; classe: string
    note_ecole: string | null; commentaire: string; analyse: string | null; par: string; cree_le: string
  }[]
}
/** D'où viennent les exercices d'une fiche (la bibliothèque de Claude). */
export interface SourceFiche { id?: string; titre: string; url: string; pages: string; exercices: string }
export const sourcesDe = (f: { sources?: string | null }): SourceFiche[] => {
  try { return f.sources ? JSON.parse(f.sources) as SourceFiche[] : [] } catch { return [] }
}

export interface Fiche {
  id: string; code?: string | null; eleve_id?: string; prenom?: string; initiale?: string; classe?: string; filiere?: string | null
  sources?: string | null
  type: TypeFiche; matiere: Matiere; notion: string; titre: string; resume: string; statut: StatutFiche
  cree_le: string; imprimee_le: string | null; imprimee_par: string | null; a_corrige: number
  lecon_id?: string | null; video_url?: string | null; episode?: string | null
  duree_min?: number | null
}
export interface Demande {
  id: string; eleve_id: string; prenom?: string; initiale?: string; classe?: string; filiere?: string | null
  type: TypeFiche; matiere: Matiere; notion: string; consignes: string; urgent: number; duree_min?: number | null; par: string
  statut: StatutDemande; erreur: string | null; fiche_id: string | null; cree_le: string
  lecon_id?: string | null; video_url?: string | null; episode?: string | null
  /** Découverte : la vidéo semble trop difficile (avis de Claude) ; `confirme` : le bénévole la veut quand même. */
  avis?: string | null; confirme?: number
  /** Avancement : l'étape en cours et le pourcentage (0 à 100). */
  etape?: Etape | null; progres?: number; prise_le?: string | null; faite_le?: string | null
  /** En attente : combien de fiches passent avant celle-ci. */
  avant?: number | null
}

/** Une leçon à apprendre, photographiée. */
export interface Lecon {
  id: string; eleve_id: string; date: string; matiere: Matiere; titre: string; par: string; cree_le: string
  photos: string[]
}
/** Une leçon avec son fil : contrôles et mémos, demandes, réponses de l'élève. */
export interface LeconFil extends Lecon {
  prenom: string; initiale: string; classe: string
  fiches: Fiche[]; demandes: Demande[]
  copies: { id: string; fiche_id: string; commentaire: string; analyse: string | null; analysee_le: string | null; par: string; cree_le: string }[]
}

export interface QuizEleve {
  reponses: number; justes: number; au_dessus_justes: number
  par_theme: { cle: string; n: number; justes: number }[]
  ratees: { date: string; theme: string; matiere: string; notion: string; enonce: string; reponse: string }[]
}
export interface Dossier {
  eleve: Eleve
  quiz?: QuizEleve
  notions: Notion[]
  comportements: Comportement[]
  presences: { date: string; statut: Presence }[]
  copies: Copie[]
  fiches: Fiche[]
  demandes: Demande[]
  travaux: Travail[]
  lecons: Lecon[]
}

export const nomEleve = (e: { prenom?: string; initiale?: string }) =>
  `${e.prenom ?? ''}${e.initiale ? ` ${e.initiale}.` : ''}`
