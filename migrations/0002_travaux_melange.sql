-- Travaux : un exercice fait en classe, en devoirs, un contrôle ou une fiche Taleem.
-- L'énoncé (photos) est commun ; chaque élève qui l'a fait a ses copies (table copies).
-- Fiches et demandes : le type n'est plus contraint en SQL (l'API le vérifie), pour
-- pouvoir ajouter des types (« melange ») sans reconstruire les tables.

PRAGMA defer_foreign_keys = true;

CREATE TABLE travaux (
  id        TEXT PRIMARY KEY,
  date      TEXT NOT NULL,
  matiere   TEXT NOT NULL DEFAULT '',
  origine   TEXT NOT NULL CHECK (origine IN ('cours', 'devoirs', 'controle', 'fiche', 'autre')),
  titre     TEXT NOT NULL DEFAULT '',
  fiche_id  TEXT,
  par       TEXT NOT NULL DEFAULT '',
  cree_le   TEXT NOT NULL
);
CREATE INDEX travaux_date ON travaux (date);

CREATE TABLE enonces (
  id         TEXT PRIMARY KEY,
  travail_id TEXT NOT NULL REFERENCES travaux(id) ON DELETE CASCADE,
  mime       TEXT NOT NULL,
  taille     INTEGER NOT NULL,
  data       BLOB NOT NULL,
  cree_le    TEXT NOT NULL
);
CREATE INDEX enonces_travail ON enonces (travail_id);

ALTER TABLE copies ADD COLUMN travail_id TEXT REFERENCES travaux(id) ON DELETE CASCADE;
ALTER TABLE copies ADD COLUMN note_ecole TEXT;
ALTER TABLE copies ADD COLUMN commentaire TEXT NOT NULL DEFAULT '';
CREATE INDEX copies_travail ON copies (travail_id);

-- Fiches, sans contrainte sur le type.
CREATE TABLE fiches_n (
  id          TEXT PRIMARY KEY,
  eleve_id    TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  matiere     TEXT NOT NULL,
  notion      TEXT NOT NULL DEFAULT '',
  titre       TEXT NOT NULL,
  resume      TEXT NOT NULL DEFAULT '',
  statut      TEXT NOT NULL DEFAULT 'reserve' CHECK (statut IN ('reserve', 'imprimee', 'faite', 'archivee')),
  enonce      BLOB NOT NULL,
  corrige     BLOB,
  tex         TEXT NOT NULL DEFAULT '',
  demande_id  TEXT,
  cree_le     TEXT NOT NULL,
  imprimee_le TEXT,
  imprimee_par TEXT
);
INSERT INTO fiches_n SELECT id, eleve_id, type, matiere, notion, titre, resume, statut, enonce, corrige, tex, demande_id, cree_le, imprimee_le, imprimee_par FROM fiches;
DROP TABLE fiches;
ALTER TABLE fiches_n RENAME TO fiches;
CREATE INDEX fiches_eleve ON fiches (eleve_id, statut);

-- Demandes, sans contrainte sur le type.
CREATE TABLE demandes_n (
  id         TEXT PRIMARY KEY,
  eleve_id   TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  matiere    TEXT NOT NULL,
  notion     TEXT NOT NULL DEFAULT '',
  consignes  TEXT NOT NULL DEFAULT '',
  urgent     INTEGER NOT NULL DEFAULT 0,
  par        TEXT NOT NULL DEFAULT '',
  statut     TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'en_cours', 'faite', 'erreur', 'annulee')),
  erreur     TEXT,
  fiche_id   TEXT,
  cree_le    TEXT NOT NULL,
  prise_le   TEXT,
  faite_le   TEXT
);
INSERT INTO demandes_n SELECT id, eleve_id, type, matiere, notion, consignes, urgent, par, statut, erreur, fiche_id, cree_le, prise_le, faite_le FROM demandes;
DROP TABLE demandes;
ALTER TABLE demandes_n RENAME TO demandes;
CREATE INDEX demandes_statut ON demandes (statut, urgent, cree_le);
