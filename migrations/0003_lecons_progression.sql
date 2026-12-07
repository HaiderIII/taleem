-- Leçons à apprendre (photos de la leçon), contrôles et mémos qui s'y rattachent,
-- et l'avancement des demandes (barre de progression).

CREATE TABLE lecons (
  id        TEXT PRIMARY KEY,
  eleve_id  TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  matiere   TEXT NOT NULL,
  titre     TEXT NOT NULL DEFAULT '',
  par       TEXT NOT NULL DEFAULT '',
  cree_le   TEXT NOT NULL
);
CREATE INDEX lecons_eleve ON lecons (eleve_id, date);

CREATE TABLE lecon_photos (
  id        TEXT PRIMARY KEY,
  lecon_id  TEXT NOT NULL REFERENCES lecons(id) ON DELETE CASCADE,
  mime      TEXT NOT NULL,
  taille    INTEGER NOT NULL,
  data      BLOB NOT NULL,
  cree_le   TEXT NOT NULL
);
CREATE INDEX lecon_photos_lecon ON lecon_photos (lecon_id);

ALTER TABLE demandes ADD COLUMN lecon_id TEXT;
ALTER TABLE demandes ADD COLUMN etape TEXT;
ALTER TABLE demandes ADD COLUMN progres INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fiches ADD COLUMN lecon_id TEXT;
CREATE INDEX fiches_lecon ON fiches (lecon_id);
CREATE INDEX demandes_lecon ON demandes (lecon_id);
