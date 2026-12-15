-- Quiz : l'image de profil d'un téléphone (un animal et un accessoire, shared/avatars.ts),
-- tirée au hasard en rejoignant la partie, que les élèves peuvent changer.
ALTER TABLE quiz_joueurs ADD COLUMN avatar TEXT;
