# Taleem

Le site de suivi de l'aide aux devoirs d'une association (تعلیم, « éducation »). Des
bénévoles, souvent sur leur téléphone pendant la séance : appel, comportement et note
de passation, photos des copies, fiches PDF à imprimer (on limite les écrans). Claude
fabrique les fiches et tient le suivi de chaque élève.

## Personne

Répondre en français, tutoyer. Faiz gère le projet ; les autres bénévoles n'ont pas
Claude et passent par le site. Proposer des choix à comparer plutôt que des questions
ouvertes. Toujours des services gratuits.

## Pile

Comme Rozaana : React 18, Vite, Tailwind 3, React Router, Lucide. Un Worker Cloudflare
(`worker/index.ts`, Hono) sert l'API sous `/api` et le site (`dist/`). Base D1 `taleem`
(`migrations/`) : élèves, présences, comportements, notions, travaux et copies (photos
en BLOB, réduites sur le téléphone), leçons, fiches (PDF en BLOB), demandes, état.
Vocabulaire commun (classes, matières, états) : `shared/scolaire.ts`. Sessions : code commun + prénom,
cookie signé (`shared/session.ts`).

## Claude et le Mac

- `outils/taleem.mjs` : l'outil de Claude pour parler au site (jeton `TALEEM_AGENT_TOKEN`,
  fichier `.env.agent`). `node outils/taleem.mjs` sans argument affiche l'aide.
- `outils/veilleur.mjs` : tourne en fond sur le Mac, en service système depuis le 2026-12-11
  (`/Library/LaunchDaemons/fr.taleem.veilleur.plist`, démarre à l'allumage ; ne plus lancer
  `outils/installer-veilleur.sh`, qui recréerait un doublon en agent utilisateur),
  traite la file de demandes, lit les copies, garde 2 mini-jeux d'avance par élève (fin de
  séance, « Devoirs finis » : ils mélangent au moins 3 matières et révisent son année,
  `annee.txt`, ou le programme ; une fiche
  ouverte compte tant qu'elle n'est pas « Faite », le suivant part seulement après), en
  lançant `claude -p` dans ce dépôt. Jusqu'à 3 demandes à la fois (`TALEEM_EN_MEME_TEMPS`,
  `FICHES_EN_MEME_TEMPS` côté site), jamais deux pour le même élève. Une tâche de fond
  (copies, réserve) prend une place : le pouls l'envoie au site (`fond`), qui la retire des
  places libres. Pendant la séance (`TALEEM_SEANCE`, « 0 10:00 17:00 », trois créneaux le dimanche), pas de tâche de
  fond : les places vont aux fiches demandées. Journal : `~/Library/Logs/taleem-veilleur.log`.
  Quota de la semaine au-delà de 85 % (`TALEEM_SEUIL_SEMAINE`) ou utilisation supplémentaire :
  les tâches de fond attendent sa remise à zéro (lundi soir), lue dans les `rate_limit_event`
  de `claude -p` ; les fiches demandées continuent, le site l'affiche (`economie` du pouls).
  Un second veilleur pour des essais sur un site local : `TALEEM_URL`, `TALEEM_ETAT`.
- Skills : `.claude/skills/taleem-fiche/` (fabriquer une fiche) et
  `.claude/skills/taleem-copies/` (lire les copies, notions, profil).
- LaTeX : `latex/taleem.cls`, exemples dans `latex/exemples/`, idées de jeux dans
  `latex/jeux.md`. Compiler avec `node outils/compiler.mjs travail/<id>/enonce.tex` (vérifie les fichiers appelés, puis `tectonic --untrusted`). Brouillons dans `travail/`
  (ignoré par git).
- Langues vivantes (anglais, espagnol, allemand) : Claude écrit les exercices lui-même, d'après le programme (accord de Faiz du
  2026-12-27 : la bibliothèque n'a que des sujets de bac) ; source `programme-langues`, affichée au bénévole. Pas pour `bac_blanc`.
- Bibliothèque : hors langues et Découverte, les exercices des fiches viennent **uniquement** des PDF de
  `ressources/bibliotheque.json` (catalogue versionné ; PDF et texte sur le Mac, hors git).
  Outil : `node outils/ressources.mjs` (telecharger, liste, chercher, page, ajouter,
  bilan). Chaque fiche publiée porte ses sources (`--sources`), visibles sur le site.
  La nuit (1 h à 6 h), le veilleur fait indexer les chapitres de chaque PDF
  (`ressources/index/`, modèle Haiku).
- Modèles du veilleur : Sonnet pour les fiches, Opus pour lire les copies et corriger
  (mémo), Haiku pour l'index ; à changer dans `.env.agent` (`TALEEM_MODELE_*`).
- Vitesse : le veilleur prépare le dossier avant de lancer Claude (`contexte.json`,
  `deja-fait.txt`, `annee.txt`, `bibliotheque.txt`), Claude publie l'énoncé d'abord puis le corrigé
  (`taleem.mjs corrige`). `deja-fait.txt` liste formats, contextes et pages déjà pris :
  pas de redite d'une fiche à l'autre. Une demande peut porter une durée (`duree_min`).
- Élève : `filiere` au lycée (STMG, STI2D, bac pro, CAP…), `niveau` (en difficulté, au
  niveau, à l'aise) et `fiches_aerees` guident le choix des ressources et la mise en page.
- Annales (bac ou brevet blanc, type `bac_blanc`) : la bibliothèque garde les sujets officiels depuis 2021,
  `type: annale-bac` (1re et terminale, toutes matières à épreuve finale, séries techno par `filieres`) et
  `annale-brevet` (maths), avec leurs corrigés quand ils existent : APMEP pour les maths, sujetdebac.fr pour le
  reste. Scripts de collecte hors git : `travail/annales/` (`collecter.mjs`, `ajouter.sh`). Brevet hors maths :
  un échantillon (13 sujets Éduscol, dont les sujets de référence 2026) sert de modèle ; Éduscol refuse les
  requêtes automatiques sur ses pages de liste, pas sur les liens directs des documents.
- Sources pédagogiques : `ressources/sources.md`. La page Ressources du site lit
  `src/data/ressources.ts` : seulement des adresses vérifiées, avec leur origine.
- Fiches de cours (`cours`) : une par chapitre, que l'élève garde pour réviser chez lui
  (les fiches d'exercices restent à l'association). Cadres rouges « Par cœur » (`lecon`)
  et verts « Méthode » (`methode`, `etapes`, `\exemple`) dans `latex/taleem.cls`. Rangées
  par matière et chapitre (`notion`) dans l'onglet Cours de l'élève ; la réserve en fait
  une quand le chapitre en cours n'a pas la sienne ; les fiches d'exercices y renvoient,
  et une fiche d'exercices demandée lance celle de son chapitre (`taleem.mjs demander`).
  Exemples : `latex/exemples/cours-5e.tex` (maths), `cours-histoire-4e.tex`,
  `cours-ses-2de.tex`. Une fiche de cours sert à toute la classe : le veilleur reprend sans Claude celle d'un
  autre élève (même classe, filière, chapitre et besoin : `jumelle`), sinon Claude part de
  `cours-autres.txt`.
- Dessins, dans toute fiche sauf `bac_blanc` (skill « 1 octies ») : `latex/taleem.cls` garde environ 80 dessins prêts (`\pic {velo}`),
  des schémas réglables (`\disque`, `\barre`, `\droite`, `\repere`, `\frise`, `\thermometre`), `\scene`, `\vignette`, `\bulle` et `\adessiner` ;
  `outils/compiler.mjs` compte les dessins d'un énoncé et prévient s'il en manque (6, ou 4 au lycée) ; Claude imite les fiches modèles de
  `latex/exemples/` : c'est là qu'on règle le style ; planche `latex/exemples/dessins.tex` (à tenir à jour pour tout dessin ajouté).
- Fiche Découverte vivante et utile (demande de Faiz) : `\replique` (les personnages se parlent), `\decoder` (message codé avec une notion de
  la classe, fabriqué par `outils/coder.mjs`, jamais de tête) et `\programme` (le lien écrit avec ce qu'il apprend en classe).
- Format : Claude choisit portrait ou paysage à chaque fiche (skill « 1 nonies ») ; option `paysage`, `colonnes`, `\cote`. Peu d'encre :
  contours, pas d'aplats. `outils/compiler.mjs` mesure pages, vide et encre (`pdftoppm`) et conseille.
- Histoire : toute fiche sauf `bac_blanc` raconte une petite histoire dans des cadres `\histoire{…}` (`latex/taleem.cls`,
  skill « 1 septies »), séparée des consignes : les exercices se comprennent sans elle.
- Fiche Découverte (`decouverte`) : le bénévole colle un lien YouTube (`shared/video.ts`, `video_url` sur la demande
  puis sur la fiche). Le veilleur lit les sous-titres avant de lancer Claude (`outils/video.mjs`, yt-dlp par `uvx`,
  rien n'est téléchargé) et écrit `travail/<id>/video.txt` ; sans sous-titres, échec clair sans consommer Claude.
  Bibliothèque de vidéos : table `videos`, chaque vidéo découpée en épisodes (question, idée, ce que la science permet de
  voir, passage, classe) par `node outils/indexer-videos.mjs @chaine` (Haiku, un passage par vidéo ; reprenable ; s'arrête à
  60 % de la semaine de l'abonnement). Le veilleur en lit 100 par nuit, de 1 h à 6 h, en alternant les chaînes, une à la fois, espacées de
  150 s (YouTube répond 429 sinon : pause de 20 min, trois fois au plus), liste dans
  `ressources/chaines-videos.json` (`TALEEM_VIDEOS_PAR_NUIT` ; `… reste` dit combien il en reste ; sous-titres et copie du découpage hors git dans `travail/videos/`). `nb` = 0 : vidéo
  écartée (annonce, publicité, actualité). Recherche par mot, chaîne, matière et niveau (`GET /videos`). Le bénévole choisit un épisode (`ChoixEpisode`), gardé dans `episode` (« <id>:<n> ») sur la demande et la
  fiche : le site montre ceux déjà eus et propose la suite.
  Trop difficile pour l'élève : `taleem.mjs avis` arrête la demande (`avis`, statut `erreur` sans message) et le site
  demande au bénévole s'il est sûr ; « Oui » la relance avec `confirme`. La fiche raconte une histoire et écrit son domaine (`notion`).
  Ses exercices ne viennent pas de la bibliothèque : ils partent de la vidéo.
- Leçons (`lecons`, `lecon_photos`) : un bénévole photographie la leçon à apprendre,
  Claude fait un contrôle (`controle`), puis corrige les réponses photographiées et fait
  un mémo (`memo`). Les demandes portent `lecon_id`, et les fiches aussi.
- Barre de progression : le veilleur lit la sortie `stream-json` de `claude -p`, en
  déduit l'étape (`etapeDe`, liste `ETAPES` dans `shared/scolaire.ts`) et l'envoie au
  site (`/agent/demandes/:id/progres`). Le site recharge toutes les 4 s pendant ce temps.
- Textes de Claude (point sur l'élève, analyses) : markdown léger, affiché par
  `TexteClaude` (`src/components/ui.tsx`, découpage dans `shared/texte.ts`).

- Statistiques : le veilleur note chaque passage de Claude (`/agent/executions`, table
  `executions` : genre, type, temps jusqu'à l'énoncé et au corrigé, étapes, tours, jetons,
  coût équivalent API, indicatif). Page Stats du site (`/stats`, calcul dans
  `shared/stats.ts`) et `node outils/taleem.mjs stats [--jours 7|30|90|0]`. Aucune donnée
  d'élève dans `executions` : l'effacement d'un élève en détache la fiche et la demande.

- Points de récompense (`shared/points.ts`, page `/points`, bloc dans le Suivi de l'élève) :
  vus seulement par les bénévoles, à partir d'une date choisie sur la page Points (`etat`,
  clé `points_depuis` ; sinon le 1er septembre), recalculés à partir
  de l'appel, du comportement et de l'attitude cochée, des fiches faites, de la qualité des
  copies notée par Claude (`analyse --qualite`, skill `taleem-copies`) et de l'histoire des
  notions (`notions_historique`). Bienveillants : jamais de points retirés, 12 par jour au
  plus, une mention par élève dans son meilleur domaine.

- Dimanches sans soutien (vacances, fête) : notés sur l'accueil (`/sans-seance`, une ligne `etat` `sans_seance:<date>`),
  lus par `useSansSeance()` et passés à `derniereSeance` / `prochaineSeance` / `seanceVoisine`. Refusé si l'appel a commencé ;
  la tâche du lundi n'y note aucun absent.
- Créneaux du dimanche (`eleves.creneau`, `CRENEAUX` dans `shared/scolaire.ts`) : Élèves, Appel,
  Comportement et Points sont rangés par créneau puis par classe (`parCreneauEtClasse`).
- Onglet Jeux (`/quiz`, `src/pages/Jeux.tsx`) : un menu de tuiles, une couleur par jeu. Un nouveau jeu = une entrée
  dans `JEUX`, et rien d'autre dans ce menu : ce qui gère un jeu va dans sa page. Le mini-jeu ouvre la demande de fiche déjà réglée (`/fiches?tab=demander&type=jeu`).
- Quiz en direct (`/quiz/direct`, `shared/quiz.ts`, tables `quiz_*`) : le bénévole lance une partie par
  créneau, les élèves la rejoignent sans compte sur `/jouer/<code>` (routes publiques `/api/jeu/*`) ;
  questions tirées d'une banque selon leurs classes. La banque se remplit seulement à la demande
  (« Préparer des questions » → veilleur → skill `taleem-quiz`). Points : famille « quiz ».
- Questions des bénévoles : « Ajouter une question » dans la banque (`/quiz/banque/nouvelle`, `POST /quiz/questions`) :
  propositions, bonne réponse, label (matière ou hors école : culture, sport, islam), niveau, photo facultative
  (`quiz_photos`, servie par `/api/jeu/photos/<id>`). `quiz_questions.par` garde qui l'a ajoutée (« Claude » pour
  le Mac) ; la banque l'affiche, le jeu jamais.
- Le bon sens (`/quiz/bon-sens`, `shared/bonSens.ts`, tables `bon_sens_*`) : un mot, trois définitions ; cartes à
  découper en PDF, tirées sans Claude selon la classe, le niveau et les langues cochées de l'élève (anglais sinon).
  Niveau par langue : ses notions (au moins deux vues) d'abord, sinon `niveau` ; une classe plus bas ou plus haut.
  Langues seulement (anglais, espagnol, allemand) : la base garde des mots d'autres matières, que le site ignore.
  Le bénévole peut imposer une langue à tous. Prononciation sous le mot : `shared/prononciations.ts`, à compléter pour tout mot ajouté.
  La banque se remplit avec `node outils/taleem.mjs bon-sens <mots.json>`.
- Remarques (onglet Remarques, table `remarques`) : un bénévole signale un bug ou une idée (prénom et date gardés).
  Le veilleur la fait lire à Claude hors séance (`repondreRemarque`, `taleem.mjs remarque`), qui vérifie dans le
  code et répond gentiment mais impartialement, avec une pertinence. Seul Faiz décide (`TALEEM_DECIDEUR`) :
  « On le fait » ou « On ne le fait pas » ; l'implémentation se fait ensuite avec lui.
- Code des fiches : `taleem.mjs publier` appose sur chaque fiche à rapporter (pas les cours ni
  les mémos) un code de 5 caractères : un QR code par feuille (cadre d'en-tête sur la 1re,
  marge du haut ensuite, toujours « TALEEM:<code>:<feuille> » : 21 × 21 carrés, lisible sur une
  photo de la page entière), code en clair en bas à droite ; la
  photo garde son numéro de feuille (`copies.page`) (`outils/codefiche.mjs`,
  `fiches.code`, alphabet dans `shared/code.ts`). La page
  « Photographier une fiche faite » range la photo comme copie de l'élève et passe la fiche
  à « Faite » (`POST /fiches/:id/copies`). `latex/taleem.cls` garde un carré blanc à droite
  du cadre d'en-tête pour le QR code.

Quand Faiz demande une fiche ou envoie des photos dans la conversation, suivre les
mêmes skills et publier sur le site.

## Charte

`docs/charte.md` : règles du site Fineec (`~/Projects/association/site`), couleurs « le
manuscrit ». Jour par défaut, nuit au choix (`BoutonTheme`, `src/lib/theme.ts`), rien sous 14 px, marges 32/80 px, texte justifié dès 768 px,
rien de coupé, Geist servie par le site, pas de surtitre ni de tic d'écriture d'IA,
aucun texte inventé présenté comme vrai.

## Données des élèves

Des mineurs : prénom et initiale seulement, rien de médical ni de familial, accès par
code, effacement complet possible (onglet Modifier de l'élève). Ne jamais mettre de
données d'élève dans git, dans un message de commit ou hors du site.

## Travail

- Vérifier : `npm run verify` (types, tests, build).
- Local : `npm run db:local` une fois, puis `npm run dev` (Worker sur 8787, Vite sur
  5173 ; code `local` dans `.dev.vars`).
- Chaque pull request est vérifiée (`.github/workflows/verifier.yml`).
- Publier : fusionner sur `main`. Cloudflare Workers Builds (branché le 2026-12-10, jeton
  géré par Cloudflare) lance `npm run verify` puis `npx wrangler deploy` : rien ne part si un
  test échoue. Les migrations D1 ne passent pas par là : s'il y en a une, la lancer depuis le
  Mac avec `npm run db:prod` avant de fusionner. À la main si besoin : `npm run deploy`.
- Commits en français, `type(section): ce qui change`, sur une branche.
- Claude peut fusionner dans `main` et déployer une fois `npm run verify` vert (accord de
  Faiz du 2026-12-10). Après la fusion, vérifier que Workers Builds a
  réussi (check Cloudflare sur le commit), sinon `npm run deploy`. Relancer ensuite le
  veilleur, s'il ne prépare pas de fiche : `pkill -f "node .*veilleur.mjs"` (le service le
  relance seul en 30 s, sans sudo).
