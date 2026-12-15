-- Quiz : la notion d'une question de cours (« Fractions », « Passé composé »), pour suivre
-- chaque élève (questions de sa classe) et reprendre ce qu'il a raté.
ALTER TABLE quiz_questions ADD COLUMN notion TEXT NOT NULL DEFAULT '';
