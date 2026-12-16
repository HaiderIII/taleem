-- Sessions fermées par « Se déconnecter » (audit TAL-08) : l'empreinte du cookie, jusqu'à
-- son expiration. La tâche du lundi retire celles qui ont expiré.
CREATE TABLE sessions_fermees (empreinte TEXT PRIMARY KEY, jusqua INTEGER NOT NULL);
