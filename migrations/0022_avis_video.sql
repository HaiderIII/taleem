-- Fiche Découverte : Claude juge la vidéo trop difficile pour l'élève (`avis`). La demande
-- s'arrête (statut « erreur », sans message d'erreur) jusqu'à ce que le bénévole confirme.
ALTER TABLE demandes ADD COLUMN avis TEXT;
ALTER TABLE demandes ADD COLUMN confirme INTEGER NOT NULL DEFAULT 0;
