-- Le quiz en direct : une banque de questions (écrites par Claude d'après la bibliothèque,
-- à la demande), des parties par créneau, les joueurs (élèves) et leurs réponses.
CREATE TABLE quiz_questions (
  id         TEXT PRIMARY KEY,
  classe     TEXT NOT NULL,              -- la classe visée (CLASSES)
  matiere    TEXT NOT NULL,
  enonce     TEXT NOT NULL,
  choix      TEXT NOT NULL,              -- JSON : 2 à 4 réponses
  bonne      INTEGER NOT NULL,           -- l'indice de la bonne réponse
  explication TEXT NOT NULL DEFAULT '',
  source     TEXT NOT NULL DEFAULT '',   -- « <id bibliothèque> p. 12 »
  jouee      INTEGER NOT NULL DEFAULT 0, -- combien de fois posée
  jouee_le   TEXT,
  cree_le    TEXT NOT NULL
);
CREATE INDEX quiz_questions_classe ON quiz_questions (classe);

CREATE TABLE quiz_sessions (
  id         TEXT PRIMARY KEY,
  code       TEXT NOT NULL,              -- 5 chiffres, dans le QR code
  creneau    TEXT,
  statut     TEXT NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente', 'question', 'correction', 'fin')),
  questions  TEXT NOT NULL DEFAULT '[]', -- JSON : ids, dans l'ordre
  rang       INTEGER NOT NULL DEFAULT -1,-- la question en cours
  debut_q    TEXT,                       -- quand la question en cours a commencé
  duree_s    INTEGER NOT NULL DEFAULT 20,
  par        TEXT NOT NULL DEFAULT '',
  cree_le    TEXT NOT NULL
);
CREATE INDEX quiz_sessions_code ON quiz_sessions (code);

CREATE TABLE quiz_joueurs (
  session_id TEXT NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  eleve_id   TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  jeton      TEXT NOT NULL,
  cree_le    TEXT NOT NULL,
  PRIMARY KEY (session_id, eleve_id)
);
CREATE UNIQUE INDEX quiz_joueurs_jeton ON quiz_joueurs (jeton);

CREATE TABLE quiz_reponses (
  session_id  TEXT NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  eleve_id    TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  choix       INTEGER NOT NULL,
  juste       INTEGER NOT NULL,
  ms          INTEGER NOT NULL,
  points      INTEGER NOT NULL,
  PRIMARY KEY (session_id, question_id, eleve_id)
);
