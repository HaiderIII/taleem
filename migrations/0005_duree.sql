-- Le bénévole peut demander une fiche qui occupe l'élève un temps donné (en minutes).
ALTER TABLE demandes ADD COLUMN duree_min INTEGER;
ALTER TABLE fiches ADD COLUMN duree_min INTEGER;
