-- Le numéro de feuille d'une photo de fiche, lu dans son QR code (outils/codefiche.mjs) :
-- les photos d'une fiche se rangent dans l'ordre des feuilles, quel que soit l'ordre d'envoi.
ALTER TABLE copies ADD COLUMN page INTEGER;
