#!/bin/zsh
# Installe le veilleur comme service du Mac (launchd) : il démarre à l'ouverture de
# session et redémarre s'il s'arrête. `caffeinate -s` empêche la veille tant que le Mac
# est sur secteur (sur batterie, il peut s'endormir : les demandes attendront).
#   ./outils/installer-veilleur.sh            installer ou mettre à jour
#   ./outils/installer-veilleur.sh retirer    arrêter et retirer
set -e
NOM=fr.taleem.veilleur
PLIST=~/Library/LaunchAgents/$NOM.plist
DEPOT=${0:A:h:h}
JOURNAL=~/Library/Logs/taleem-veilleur.log

launchctl bootout gui/$(id -u)/$NOM 2>/dev/null || true
if [[ "$1" == "retirer" ]]; then rm -f $PLIST; echo "Veilleur retiré."; exit 0; fi

[[ -f $DEPOT/.env.agent ]] || { echo "Il manque $DEPOT/.env.agent (TALEEM_URL, TALEEM_AGENT_TOKEN)."; exit 1; }
NODE=$(command -v node) || { echo "node introuvable"; exit 1; }
command -v claude >/dev/null || { echo "claude introuvable"; exit 1; }
command -v tectonic >/dev/null || { echo "tectonic introuvable (brew install tectonic)"; exit 1; }

cat > $PLIST <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$NOM</string>
  <key>ProgramArguments</key><array>
    <string>/usr/bin/caffeinate</string><string>-s</string>
    <string>$NODE</string><string>$DEPOT/outils/veilleur.mjs</string>
  </array>
  <key>WorkingDirectory</key><string>$DEPOT</string>
  <key>EnvironmentVariables</key><dict>
    <key>PATH</key><string>${PATH}</string>
    <key>HOME</key><string>$HOME</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$JOURNAL</string>
  <key>StandardErrorPath</key><string>$JOURNAL</string>
</dict></plist>
PLIST

if launchctl bootstrap gui/$(id -u) $PLIST 2>/dev/null; then
  echo "Veilleur installé et démarré. Journal : $JOURNAL"
else
  # Depuis un terminal « en arrière-plan » (SSH, extension d'éditeur), macOS refuse de
  # démarrer un service de la session : il démarrera à la prochaine ouverture de session.
  echo "Veilleur installé. Il démarrera à la prochaine ouverture de session,"
  echo "ou tout de suite si tu relances ce script depuis l'app Terminal. Journal : $JOURNAL"
fi
