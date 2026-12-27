-- La bibliothèque de vidéos des fiches Découverte : une ligne par vidéo indexée par le Mac
-- (outils/indexer-videos.mjs). `nb` = 0 : vidéo écartée (annonce, publicité, actualité), gardée
-- pour ne pas la relire. Aucune donnée d'élève.
CREATE TABLE videos (
  id         TEXT PRIMARY KEY,
  chaine     TEXT NOT NULL,
  titre      TEXT NOT NULL,
  duree_s    INTEGER NOT NULL,
  sujet      TEXT NOT NULL DEFAULT '',
  episodes   TEXT NOT NULL DEFAULT '[]',
  nb         INTEGER NOT NULL DEFAULT 0,
  rang_min   INTEGER NOT NULL DEFAULT 0,   -- la classe la plus basse de ses épisodes (rang dans CLASSES)
  matieres   TEXT NOT NULL DEFAULT ',',    -- « ,maths,physique, »
  recherche  TEXT NOT NULL DEFAULT '',     -- titre, sujet, questions… sans accents
  publiee_le TEXT,
  indexee_le TEXT NOT NULL
);
