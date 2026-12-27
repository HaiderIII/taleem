-- Fiche « Découverte » : elle part d'une vidéo YouTube choisie par le bénévole. La demande
-- porte le lien, la fiche aussi (bouton « Voir la vidéo »).
ALTER TABLE demandes ADD COLUMN video_url TEXT;
ALTER TABLE fiches ADD COLUMN video_url TEXT;
