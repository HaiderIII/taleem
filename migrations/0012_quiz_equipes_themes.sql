-- Quiz : deux élèves peuvent jouer sur le même téléphone (même jeton), et chaque question a un
-- thème (cours, culture générale, sport, culture de l'islam).
DROP INDEX IF EXISTS quiz_joueurs_jeton;
CREATE INDEX quiz_joueurs_jeton ON quiz_joueurs (jeton);
ALTER TABLE quiz_questions ADD COLUMN theme TEXT NOT NULL DEFAULT 'cours';
