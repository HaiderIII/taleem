-- Points de récompense (shared/points.ts) : ce qui manquait pour les calculer.

-- L'attitude cochée par le bénévole à côté de la couleur : JSON ["perseverance", "entraide"…].
ALTER TABLE comportements ADD COLUMN qualites TEXT NOT NULL DEFAULT '[]';

-- Quand la fiche a été marquée « Faite ».
ALTER TABLE fiches ADD COLUMN faite_le TEXT;

-- Ce que Claude note en lisant une copie, par rapport au niveau de l'élève :
-- JSON { complet, soigne, reussite: bien | en_progres | difficile, corrige, note10 }.
ALTER TABLE copies ADD COLUMN qualite TEXT;

-- L'histoire de la carte des notions : chaque changement d'état, pour voir les progrès.
CREATE TABLE notions_historique (
  eleve_id  TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  matiere   TEXT NOT NULL,
  notion    TEXT NOT NULL,
  avant     TEXT,
  apres     TEXT NOT NULL,
  date      TEXT NOT NULL
);
CREATE INDEX notions_historique_eleve ON notions_historique (eleve_id, date);
