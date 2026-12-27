-- Bibliothèque de vidéos : l'épisode choisi (« <id de la vidéo>:<numéro> », shared/videos.json).
-- Gardé sur la demande et sur la fiche : on voit où en est l'élève et on propose la suite.
ALTER TABLE demandes ADD COLUMN episode TEXT;
ALTER TABLE fiches ADD COLUMN episode TEXT;
