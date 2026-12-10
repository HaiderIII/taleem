-- Statistiques : chaque passage de Claude lancé par le veilleur (fiche demandée, réserve,
-- lecture des copies, index de la bibliothèque, cours repris sans Claude), avec son temps,
-- ses étapes et ce qu'il a consommé. Pas d'élève ici : seulement la fiche produite, que
-- l'effacement d'un élève détache (voir DELETE /eleves/:id).
CREATE TABLE executions (
  id            TEXT PRIMARY KEY,
  genre         TEXT NOT NULL,              -- demande | reserve | copies | index | reprise
  type          TEXT,                       -- type de fiche (exercices, cours…), s'il y en a une
  matiere       TEXT,
  demande_id    TEXT,
  fiche_id      TEXT,
  modele        TEXT,
  ok            INTEGER NOT NULL,           -- 1 : la fiche (ou la lecture) a abouti
  quota         INTEGER NOT NULL DEFAULT 0, -- 1 : arrêté par la limite d'utilisation de Claude
  debut         TEXT NOT NULL,              -- ISO, quand le veilleur a commencé (préparation comprise)
  duree_s       INTEGER NOT NULL,           -- du début à la fin de Claude
  enonce_s      INTEGER,                    -- du début au dépôt de l'énoncé
  corrige_s     INTEGER,                    -- du début au dépôt du corrigé
  etapes        TEXT,                       -- JSON : { "ecriture": 42, "pdf": 95, … } secondes depuis le début
  tours         INTEGER,                    -- allers-retours de Claude
  jetons_entree INTEGER,
  jetons_sortie INTEGER,
  jetons_cache  INTEGER,                    -- lus dans le cache (bien moins chers)
  cout_usd      REAL                        -- équivalent API, indicatif (l'abonnement est forfaitaire)
);
CREATE INDEX executions_debut ON executions (debut);

-- L'heure du corrigé, qui arrive après l'énoncé.
ALTER TABLE fiches ADD COLUMN corrige_le TEXT;
