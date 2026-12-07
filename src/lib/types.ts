import type { Couleur, EtatNotion, Matiere, Presence, StatutDemande, StatutFiche, TypeFiche } from '../../shared/scolaire'

export interface Eleve {
  id: string; prenom: string; initiale: string; classe: string; matieres: Matiere[]
  infos: string; profil: string; actif: boolean; cree_le: string
}
export interface EleveListe extends Eleve { reserve: number; derniere_venue: string | null }

export interface LigneSeance {
  id: string; prenom: string; initiale: string; classe: string; matieres: Matiere[]
  presence: Presence | null; couleur: Couleur | null; note: string | null; note_par: string | null
  precedente: { date: string; couleur: Couleur | null; note: string; par: string } | null
  reserve: number
}

export interface Notion { matiere: Matiere; notion: string; etat: EtatNotion; commentaire: string; maj_le: string }
export interface Comportement { date: string; couleur: Couleur | null; note: string; par: string }
export interface Copie {
  id: string; date: string; matiere: string; legende: string; fiche_id: string | null; par: string
  taille: number; analyse: string | null; analysee_le: string | null; cree_le: string
}
export interface Fiche {
  id: string; eleve_id?: string; prenom?: string; initiale?: string; classe?: string
  type: TypeFiche; matiere: Matiere; notion: string; titre: string; resume: string; statut: StatutFiche
  cree_le: string; imprimee_le: string | null; imprimee_par: string | null; a_corrige: number
}
export interface Demande {
  id: string; eleve_id: string; prenom?: string; initiale?: string; classe?: string
  type: TypeFiche; matiere: Matiere; notion: string; consignes: string; urgent: number; par: string
  statut: StatutDemande; erreur: string | null; fiche_id: string | null; cree_le: string
}

export interface Dossier {
  eleve: Eleve
  notions: Notion[]
  comportements: Comportement[]
  presences: { date: string; statut: Presence }[]
  copies: Copie[]
  fiches: Fiche[]
  demandes: Demande[]
}

export const nomEleve = (e: { prenom?: string; initiale?: string }) =>
  `${e.prenom ?? ''}${e.initiale ? ` ${e.initiale}.` : ''}`
