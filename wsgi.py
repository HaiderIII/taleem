"""Point d'entree WSGI pour l'hebergement (PythonAnywhere, gunicorn, etc.).

PythonAnywhere : dans ton fichier WSGI (Web > onglet Code > WSGI config),
remplace tout le contenu par :

    import sys
    path = "/home/TON_USER/taleem"      # dossier du projet sur le serveur
    if path not in sys.path:
        sys.path.insert(0, path)
    from app.webapp import application   # noqa

(ou simplement : `from wsgi import application` apres avoir ajoute ce dossier
au sys.path). Recharge l'app depuis l'onglet Web.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.webapp import application  # noqa: E402,F401
