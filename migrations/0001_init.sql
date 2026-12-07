-- Taleem : le suivi de l'aide aux devoirs.
-- Les dates de séance sont au format AAAA-MM-JJ (heure de Paris), les horodatages en ISO.

-- Un élève : seulement le prénom et l'initiale du nom (données de mineurs).
CREATE TABLE eleves (
  id        TEXT PRIMARY KEY,
  prenom    TEXT NOT NULL,
  initiale  TEXT NOT NULL DEFAULT '',
  classe    TEXT NOT NULL,                 -- CP … Tle (voir shared/scolaire.ts)
  matieres  TEXT NOT NULL DEFAULT '[]',    -- JSON : ["maths", "francais"]
  infos     TEXT NOT NULL DEFAULT '',      -- écrit par les bénévoles : goûts, besoins, ce qui marche
  profil    TEXT NOT NULL DEFAULT '',      -- tenu par Claude : niveau observé, forces, erreurs récurrentes
  actif     INTEGER NOT NULL DEFAULT 1,
  cree_le   TEXT NOT NULL
);

-- L'appel : une ligne par élève et par séance.
CREATE TABLE presences (
  eleve_id  TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  statut    TEXT NOT NULL CHECK (statut IN ('present', 'absent', 'retard', 'excuse')),
  par       TEXT NOT NULL DEFAULT '',
  maj_le    TEXT NOT NULL,
  PRIMARY KEY (eleve_id, date)
);

-- Le comportement de la séance (code couleur) et la note pour le bénévole suivant.
CREATE TABLE comportements (
  eleve_id  TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  couleur   TEXT CHECK (couleur IN ('vert', 'orange', 'rouge')),
  note      TEXT NOT NULL DEFAULT '',
  par       TEXT NOT NULL DEFAULT '',
  maj_le    TEXT NOT NULL,
  PRIMARY KEY (eleve_id, date)
);

-- La carte des notions, tenue par Claude à partir des copies et des fiches.
CREATE TABLE notions (
  eleve_id    TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  matiere     TEXT NOT NULL,
  notion      TEXT NOT NULL,
  etat        TEXT NOT NULL CHECK (etat IN ('non_vu', 'difficile', 'en_cours', 'acquis')),
  commentaire TEXT NOT NULL DEFAULT '',
  maj_le      TEXT NOT NULL,
  PRIMARY KEY (eleve_id, matiere, notion)
);

-- Les photos des copies, réduites sur le téléphone avant l'envoi (≈ 200 Ko).
CREATE TABLE copies (
  id          TEXT PRIMARY KEY,
  eleve_id    TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  date        TEXT NOT NULL,
  matiere     TEXT NOT NULL DEFAULT '',
  legende     TEXT NOT NULL DEFAULT '',
  fiche_id    TEXT,                        -- la fiche Taleem que l'élève a faite, s'il y en a une
  par         TEXT NOT NULL DEFAULT '',
  mime        TEXT NOT NULL,
  taille      INTEGER NOT NULL,
  data        BLOB NOT NULL,
  analyse     TEXT,                        -- ce que Claude en a tiré
  analysee_le TEXT,
  cree_le     TEXT NOT NULL
);
CREATE INDEX copies_eleve ON copies (eleve_id, date);

-- Les fiches PDF fabriquées par Claude (exercices, mini-jeux, quiz).
CREATE TABLE fiches (
  id          TEXT PRIMARY KEY,
  eleve_id    TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('exercices', 'jeu', 'quiz', 'evaluation')),
  matiere     TEXT NOT NULL,
  notion      TEXT NOT NULL DEFAULT '',
  titre       TEXT NOT NULL,
  resume      TEXT NOT NULL DEFAULT '',    -- pour le bénévole : ce que travaille la fiche, durée
  statut      TEXT NOT NULL DEFAULT 'reserve' CHECK (statut IN ('reserve', 'imprimee', 'faite', 'archivee')),
  enonce      BLOB NOT NULL,
  corrige     BLOB,
  tex         TEXT NOT NULL DEFAULT '',
  demande_id  TEXT,
  cree_le     TEXT NOT NULL,
  imprimee_le TEXT,
  imprimee_par TEXT
);
CREATE INDEX fiches_eleve ON fiches (eleve_id, statut);

-- Les demandes des bénévoles, que le Mac (veilleur) traite avec Claude Code.
CREATE TABLE demandes (
  id         TEXT PRIMARY KEY,
  eleve_id   TEXT NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('exercices', 'jeu', 'quiz', 'evaluation')),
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
CREATE INDEX demandes_statut ON demandes (statut, urgent, cree_le);

-- Petites valeurs d'état (pouls du Mac…).
CREATE TABLE etat (
  cle    TEXT PRIMARY KEY,
  valeur TEXT NOT NULL
);
