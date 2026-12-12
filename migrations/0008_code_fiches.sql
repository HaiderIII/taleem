-- Le code imprimé sur chaque fiche à rapporter (en clair et en QR code, outils/codefiche.mjs) :
-- la photo d'une fiche faite retrouve sa fiche et son élève (shared/code.ts).
ALTER TABLE fiches ADD COLUMN code TEXT;
CREATE UNIQUE INDEX fiches_code ON fiches (code) WHERE code IS NOT NULL;
