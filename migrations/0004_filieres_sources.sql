-- Filière au lycée (STMG, STI2D, bac pro, CAP…), rythme de l'élève, fiches aérées,
-- et les ressources d'où viennent les exercices de chaque fiche.
ALTER TABLE eleves ADD COLUMN filiere TEXT;                              -- voir FILIERES (shared/scolaire.ts)
ALTER TABLE eleves ADD COLUMN niveau TEXT NOT NULL DEFAULT 'classe';     -- difficulte | classe | avance
ALTER TABLE eleves ADD COLUMN fiches_aerees INTEGER NOT NULL DEFAULT 0;  -- gros caractères, plus d'espace
ALTER TABLE fiches ADD COLUMN sources TEXT;                              -- JSON : [{ id, titre, url, pages, exercices }]
