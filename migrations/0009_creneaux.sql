-- Le créneau du dimanche où vient l'élève (shared/scolaire.ts, CRENEAUX) : les listes du site
-- sont rangées par créneau pour retrouver vite les élèves pendant la séance.
ALTER TABLE eleves ADD COLUMN creneau TEXT;
