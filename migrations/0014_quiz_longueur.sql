-- Quiz : le nombre de questions de la partie, choisi par le bénévole (15, 20 ou 30).
ALTER TABLE quiz_sessions ADD COLUMN nombre INTEGER NOT NULL DEFAULT 15;
