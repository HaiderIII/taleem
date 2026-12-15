-- Quiz : une photo par question (Wikimedia Commons, licence libre) et son crédit, affichés
-- au centre de l'écran.
ALTER TABLE quiz_questions ADD COLUMN image_url TEXT;
ALTER TABLE quiz_questions ADD COLUMN image_credit TEXT NOT NULL DEFAULT '';
