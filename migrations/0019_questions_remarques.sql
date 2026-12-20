-- Questions du quiz ajoutées par les bénévoles : qui l'a ajoutée (traçage), et leurs photos.
ALTER TABLE quiz_questions ADD COLUMN par TEXT NOT NULL DEFAULT 'Claude';
CREATE TABLE quiz_photos (id TEXT PRIMARY KEY, mime TEXT NOT NULL, image BLOB NOT NULL, cree_le TEXT NOT NULL);

-- Remarques des bénévoles sur le site (bug, idée) : Claude répond, Faiz décide.
CREATE TABLE remarques (
  id         TEXT PRIMARY KEY,
  genre      TEXT NOT NULL,            -- 'bug' | 'idee'
  texte      TEXT NOT NULL,
  page       TEXT,                     -- la section concernée, si le bénévole l'a dite
  par        TEXT NOT NULL,
  cree_le    TEXT NOT NULL,
  reponse    TEXT,                     -- la réponse de Claude (markdown léger)
  pertinence TEXT,                     -- 'pertinent' | 'a_preciser' | 'deja_possible' | 'non_retenu'
  repondu_le TEXT,
  decision   TEXT,                     -- 'a_faire' | 'refuse' (Faiz)
  decide_le  TEXT
);
CREATE INDEX remarques_a_lire ON remarques (cree_le) WHERE reponse IS NULL;
