-- « Le bon sens » : un mot, trois définitions, une seule bonne (mécanisme de Wordsmithery).
-- La banque se remplit une fois (Claude, ou un bénévole) ; les planches se tirent sans Claude.
CREATE TABLE bon_sens_mots (
  id       TEXT PRIMARY KEY,
  mot      TEXT NOT NULL,
  matiere  TEXT NOT NULL,            -- anglais, espagnol, allemand, francais, maths, histoire, svt, physique
  classe   TEXT NOT NULL,            -- la classe où le mot s'apprend (CLASSES)
  bonne    TEXT NOT NULL,            -- la vraie définition
  fausse1  TEXT NOT NULL,
  fausse2  TEXT NOT NULL,
  exemple  TEXT NOT NULL DEFAULT '', -- une phrase avec le mot (facultative)
  par      TEXT NOT NULL DEFAULT 'Claude',
  cree_le  TEXT NOT NULL,
  UNIQUE (mot, matiere, classe)
);
-- Les mots déjà joués par un élève : une prochaine planche en prend d'autres.
CREATE TABLE bon_sens_joues (eleve_id TEXT NOT NULL, mot_id TEXT NOT NULL, date TEXT NOT NULL, PRIMARY KEY (eleve_id, mot_id));
