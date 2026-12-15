-- Audit du 15/12/2026 : limitation des essais (connexion, codes de quiz), index pour les
-- requêtes qui grossissaient avec l'historique, classement du quiz gardé au lieu d'être recalculé.
CREATE TABLE freins (
  cle   TEXT PRIMARY KEY,   -- « connexion:<ip> », « jeu:<ip> »
  n     INTEGER NOT NULL,
  debut INTEGER NOT NULL    -- début de la fenêtre (secondes)
);
CREATE INDEX quiz_reponses_eleve ON quiz_reponses (eleve_id);
CREATE INDEX copies_a_lire ON copies (eleve_id) WHERE analyse IS NULL;
ALTER TABLE quiz_sessions ADD COLUMN classement TEXT;
