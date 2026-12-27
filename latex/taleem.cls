% taleem.cls : les fiches papier de Taleem (aide aux devoirs).
% Compiler avec tectonic (XeTeX) : `tectonic fiche.tex`.
%
% Options : primaire | college | lycee  (taille du texte et place pour écrire)
%           corrige                     (en-tête « Corrigé, pour le bénévole »)
%           paysage                     (feuille couchée : une seule page, en \begin{colonnes})
%           aeree                       (gros caractères, plus d'espace : élève qui en a besoin)
%           maths | francais | histoire | sciences | langues | gestion
%                                       (la couleur de la fiche ; sinon indigo)
%
% Peu d'encre : des contours et des titres de couleur, pas d'aplats derrière le texte (seuls
% les dessins ont une teinte). Tout reste lisible imprimé en noir et blanc.
%
% En-tête :     \fiche{Prénom}{Classe}{Titre}{Matière}
% Exercices :   \begin{exo}[Titre court]{2} … \end{exo}   (le 2 = difficulté de 1 à 3 étoiles)
% Pour écrire : \lignes{4}  \seyes{3}  \carreaux{5cm}  \cadre{3cm}
% Fin :         \bilan      (l'élève dit comment ça s'est passé)
% Jeux :        \begin{jeu}{Titre}{Règle} … \end{jeu}, et TikZ pour les grilles.
% Cours :       \legende, \begin{lecon}[Titre] … \end{lecon} (rouge, par cœur),
%               \begin{methode}[Titre] … \end{methode} (vert), \begin{etapes} \item …, \exemple{…}
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{taleem}[2026/12/07 Fiches Taleem]

\newif\if@primaire \newif\if@lycee \newif\if@corrige \newif\if@aeree \newif\if@paysage
\DeclareOption{primaire}{\@primairetrue}
\DeclareOption{college}{}
\DeclareOption{lycee}{\@lyceetrue}
\DeclareOption{corrige}{\@corrigetrue}
\DeclareOption{aeree}{\@aereetrue}
\DeclareOption{paysage}{\@paysagetrue\PassOptionsToPackage{landscape}{geometry}}
% Couleur de la matière : teinte forte (titres) et teinte pâle (aplats).
\def\taleem@fort{67,56,202}\def\taleem@pale{232,234,253}
\DeclareOption{maths}{\def\taleem@fort{29,78,216}\def\taleem@pale{224,236,253}}
\DeclareOption{francais}{\def\taleem@fort{190,24,93}\def\taleem@pale{252,233,243}}
\DeclareOption{histoire}{\def\taleem@fort{168,82,10}\def\taleem@pale{253,240,214}}
\DeclareOption{sciences}{\def\taleem@fort{21,128,61}\def\taleem@pale{223,247,231}}
\DeclareOption{langues}{\def\taleem@fort{109,40,217}\def\taleem@pale{238,233,253}}
\DeclareOption{gestion}{\def\taleem@fort{15,118,110}\def\taleem@pale{216,245,240}}
\ProcessOptions\relax

\if@primaire
  \LoadClass[12pt]{article}
\else
  \LoadClass[11pt]{article}
\fi

% Marge du haut de 21 mm : à partir de la feuille 2, le QR code de la feuille va en haut à
% droite (outils/codefiche.mjs) ; sur la feuille 1, il est dans le cadre d'en-tête.
\RequirePackage[a4paper, margin=16mm, top=21mm, bottom=16mm]{geometry}
\RequirePackage{fontspec}
\RequirePackage{polyglossia}
\setdefaultlanguage{french}
\RequirePackage{amsmath, amssymb}
\RequirePackage{xcolor}
\RequirePackage{tikz}
\usetikzlibrary{calc, positioning, shapes.geometric, patterns}
\RequirePackage{enumitem}
\RequirePackage{tabularx}
\RequirePackage{array}
\RequirePackage{multicol}
\RequirePackage{fancyhdr}
\RequirePackage{lastpage}
\RequirePackage{needspace}
\RequirePackage{siunitx}
\sisetup{locale = FR}

% Texte en TeX Gyre Heros (lisible, sans empattements) ; maths en Latin Modern.
\setmainfont{texgyreheros}[Extension=.otf, UprightFont=*-regular, BoldFont=*-bold, ItalicFont=*-italic, BoldItalicFont=*-bolditalic]
\if@primaire
  \renewcommand{\normalsize}{\fontsize{14}{20}\selectfont}
  \normalsize
\fi
% Fiche aérée : un cran plus gros, plus d'interligne, plus de place pour écrire.
\newcommand{\taleem@pas}{0.9}
\newcommand{\taleem@titre}{\large}
\if@aeree
  \if@primaire
    \renewcommand{\normalsize}{\fontsize{16}{24}\selectfont}
  \else
    \renewcommand{\normalsize}{\fontsize{13.5}{20}\selectfont}
  \fi
  \normalsize
  \renewcommand{\taleem@pas}{1.15}
  \renewcommand{\taleem@titre}{\Large}
\fi
\setlength{\parindent}{0pt}
\setlength{\parskip}{4pt}

% Couleurs : l'encre et les traits restent foncés ; la matière colore titres et aplats.
\definecolor{encre}{RGB}{20,30,56}
\definecolor{stylo}{RGB}{35,72,184}
\definecolor{trait}{gray}{0.55}
\definecolor{fond}{gray}{0.93}
\definecolor{seyes}{RGB}{150,140,200}
\definecolor{fort}{RGB}{\taleem@fort}
\definecolor{pale}{RGB}{\taleem@pale}
\definecolor{etoile}{RGB}{245,166,35}
\definecolor{vertdoux}{RGB}{187,232,200}
\definecolor{orangedoux}{RGB}{253,215,170}
\definecolor{rougedoux}{RGB}{250,200,200}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyfoot[L]{\footnotesize\color{trait}Taleem · aide aux devoirs \quad \thepage/\pageref{LastPage}}
\fancyfoot[R]{} % le code de la fiche y est apposé à la publication (outils/codefiche.mjs)

% ── En-tête ─────────────────────────────────────────────────────────────────
\newcommand{\fiche}[4]{%
  \thispagestyle{fancy}%
  \noindent\begin{tikzpicture}
    % À droite du cadre, une place blanche de 22 mm reçoit le QR code de la fiche, apposé à la
    % publication (outils/codefiche.mjs) : ne rien y mettre.
    \node[anchor=north west, inner xsep=10pt, inner ysep=8pt,
          text width=\linewidth-20pt-26mm, minimum height=28mm] (t) at (0,0) {%
        {\small\bfseries\color{fort}#4 · #2\hfill\mdseries\color{encre}Date : \rule{30mm}{0.4pt}}\\[4pt]
        {\Large\bfseries\color{encre}#3}\\[3pt]
        \if@corrige
          {\large\bfseries\color{fort}Corrigé, pour le bénévole}\quad{\small #1}
        \else
          {\large Prénom : \textbf{#1}}
        \fi};
    \draw[fort!55, line width=.8pt, rounded corners=6pt] (t.north west) rectangle ($(t.south east)+(26mm,0)$);
    \fill[fort] ([yshift=-5pt]t.north west) rectangle ([xshift=3pt, yshift=5pt]t.south west);
  \end{tikzpicture}\par\vspace{8pt}%
}

% ── Exercices ───────────────────────────────────────────────────────────────
\newcounter{exo}
\newcommand{\etoiles}[1]{%
  \foreach \i in {1,...,3}{%
    \ifnum\i>#1\relax\tikz[baseline=-0.6ex]\node[star, star points=5, draw=trait, inner sep=2.1pt]{};%
    \else\tikz[baseline=-0.6ex]\node[star, star points=5, draw=encre!80!etoile, fill=etoile, inner sep=2.1pt]{};\fi}}
% Le numéro dans une pastille de couleur, le titre à côté, les étoiles à droite.
\newcommand{\pastille}[1]{\tikz[baseline=(p.base)]\node[fill=fort, text=white, rounded corners=3pt, inner xsep=5pt, inner ysep=2.5pt, font=\bfseries\taleem@titre] (p) {#1};}
\NewDocumentEnvironment{exo}{o m}{%
  \needspace{6\baselineskip}%
  \stepcounter{exo}\par\medskip
  \pastille{Exercice \theexo}\IfValueT{#1}{\enspace{\bfseries\taleem@titre\color{fort}#1}}\hfill\etoiles{#2}\par\smallskip
}{\par\medskip}

% Listes de questions : a), b), c)
\setlist[enumerate,1]{label=\alph*), leftmargin=*, itemsep=6pt}

% ── Place pour écrire ───────────────────────────────────────────────────────
\newcommand{\lignes}[1]{%
  \par\begin{tikzpicture}
    \foreach \i in {1,...,#1}{\draw[trait, line width=0.3pt] (0,-\i*\taleem@pas) -- (\linewidth-1pt,-\i*\taleem@pas);}
  \end{tikzpicture}\par}

% Lignes Seyès simplifiées (primaire) : une ligne forte et trois fines par interligne.
\newcommand{\seyes}[1]{%
  \par\begin{tikzpicture}
    \foreach \i in {1,...,#1}{
      \foreach \j in {1,2,3}{\draw[seyes!60, line width=0.2pt] (0,-\i*1.0+\j*0.25) -- (\linewidth-1pt,-\i*1.0+\j*0.25);}
      \draw[seyes, line width=0.5pt] (0,-\i*1.0) -- (\linewidth-1pt,-\i*1.0);}
  \end{tikzpicture}\par}

\newcommand{\carreaux}[1]{%
  \par\begin{tikzpicture}
    \draw[step=5mm, trait!50, line width=0.2pt] (0,0) grid (\linewidth-1pt,#1);
  \end{tikzpicture}\par}

\newcommand{\cadre}[1]{\par\noindent\tikz\draw[trait, rounded corners=2pt] (0,0) rectangle (\linewidth-1pt,#1);\par}

% Un blanc à compléter, de largeur fixe, dans une phrase ou un calcul : \trou ou \trou[5cm].
% (\dotfill au milieu d'une ligne ne prend que la place qui reste, souvent rien.)
\DeclareRobustCommand{\trou}[1][3cm]{\text{\makebox[#1]{\color{trait}\dotfill}}}

% Une case à remplir dans le texte : \case ou \case[2cm]
\newcommand{\case}[1][12mm]{\tikz[baseline=-0.8ex]\draw[encre, line width=0.5pt] (0,-0.25) rectangle (#1,0.35);}

% Un encadré « Rappel » (court : la fiche n'est pas un cours).
\newcommand{\rappel}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[inner xsep=10pt, inner ysep=4pt, text width=\linewidth-20pt, anchor=north west] (r) at (0,0)
      {{\bfseries\color{fort}Rappel.} #1};
    \fill[fort] (r.north west) rectangle ([xshift=2.5pt]r.south west);
  \end{tikzpicture}\par\medskip}

% Fiche Découverte : \minute{2:10} (sans l'espace français avant « : », jamais coupé), et
% l'encadré de la vidéo, \regarde{Titre}{Chaîne}{youtu.be/…}{les passages}.
\newcommand{\minute}[1]{\mbox{\XeTeXinterchartokenstate=0 #1}}
\newcommand{\regarde}[4]{%
  \par\noindent\begin{tikzpicture}
    \node[inner xsep=10pt, inner ysep=4pt, text width=\linewidth-20pt, anchor=north west] (r) at (0,0)
      {{\bfseries\color{fort}Regarde d'abord} «~#1~», de la chaîne #2\\[2pt]
       {\bfseries Passages :} #4\\[2pt]
       {\bfseries Lien :} \mbox{#3}};
    \fill[fort] (r.north west) rectangle ([xshift=2.5pt]r.south west);
  \end{tikzpicture}\par\medskip}

% L'histoire de la fiche, dans son cadre : \histoire{…} ou \histoire[Le dénouement]{…}. Contour
% en tirets, sans fond : on la distingue des consignes, même imprimée en noir et blanc.
\newcommand{\histoire}[2][L'histoire]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=fort, dashed, line width=0.8pt, rounded corners=4pt, inner xsep=10pt, inner ysep=7pt, text width=\linewidth-21pt, anchor=north west] at (0,0)
      {{\bfseries\color{fort}#1.} \itshape #2};
  \end{tikzpicture}\par\medskip}

% ── Les dessins (toutes les fiches) ─────────────────────────────────────────
% Des dessins prêts, tous dans un carré de 2 × 2 centré en (0,0), trait foncé et teinte de la
% matière : \pic {planete}; \pic[scale=.6] at (2,1) {etoile}; Le personnage prend une humeur :
% \pic {perso=pense}; (neutre, content, etonne, pense, montre, dort). Planche : latex/exemples/dessins.tex.
\usetikzlibrary{decorations.pathmorphing, arrows.meta}
\tikzset{
  % Un dessin garde ses proportions, même dans un schéma qui a sa propre échelle (x=…, y=…).
  every pic/.append style={transform shape, sharp corners, solid, pics/setup code={\pgfsetxvec{\pgfpoint{1cm}{0cm}}\pgfsetyvec{\pgfpoint{0cm}{1cm}}}},
  tr/.style={draw=encre, line width=1pt, line cap=round, line join=round},
  fin/.style={draw=encre, line width=0.6pt, line cap=round, line join=round},
  teinte/.style={fill=pale}, plein/.style={fill=fort!55}, noir/.style={fill=encre},
  % Le personnage : tête, corps, et une humeur.
  perso/.pic={
    \draw[tr] (0,.12) -- (0,-.42) (0,-.42) -- (-.26,-.98) (0,-.42) -- (.26,-.98);
    \draw[tr, fill=white] (0,.52) circle (.4);
    \begin{scope}[shift={(0,.52)}]\taleem@humeur{#1}\end{scope}
  },
  perso/.default=neutre,
  planete/.pic={
    \draw[tr, teinte] (0,0) circle (.6);
    \begin{scope}\clip (0,0) circle (.6);
      \fill[fort!30] (-.7,.12) .. controls (-.2,.3) and (.2,0) .. (.7,.2) -- (.7,.36) .. controls (.2,.18) and (-.2,.46) .. (-.7,.28) -- cycle;
      \fill[fort!30] (-.7,-.3) .. controls (-.2,-.12) and (.2,-.42) .. (.7,-.22) -- (.7,-.1) .. controls (.2,-.28) and (-.2,0) .. (-.7,-.18) -- cycle;
    \end{scope}
    \draw[tr] (0,0) circle (.6);
    \draw[tr, rotate=-18] (-.59,.192) arc[start angle=127, end angle=413, x radius=.98, y radius=.24];
  },
  terre/.pic={
    \draw[tr, teinte] (0,0) circle (.8);
    \begin{scope}\clip (0,0) circle (.8);
      \fill[fort!45] (-.62,.5) .. controls (-.2,.7) and (0,.45) .. (-.12,.2) .. controls (-.2,0) and (-.5,.15) .. (-.52,-.08) .. controls (-.75,0) and (-.8,.3) .. cycle;
      \fill[fort!45] (-.3,-.15) .. controls (0,-.15) and (0,-.4) .. (-.15,-.72) .. controls (-.35,-.6) and (-.42,-.3) .. cycle;
      \fill[fort!45] (.22,.55) .. controls (.6,.6) and (.8,.3) .. (.72,-.05) .. controls (.55,-.5) and (.4,-.45) .. (.36,-.1) .. controls (.1,.05) and (.1,.35) .. cycle;
    \end{scope}
    \draw[tr] (0,0) circle (.8);
  },
  etoile/.pic={\node[star, star points=5, star point ratio=2.3, draw=encre, line width=1pt, fill=etoile!60, minimum size=1.5cm, inner sep=0pt, rounded corners=.6pt] at (0,0) {};},
  soleil/.pic={
    \foreach \a in {0,30,...,330} \draw[tr] (\a:.66) -- (\a:.92);
    \draw[tr, fill=etoile!55] (0,0) circle (.5);
  },
  trounoir/.pic={
    \draw[tr, fill=fort!20] (0,0) ellipse (.98 and .34);
    \draw[fin] (0,0) ellipse (.76 and .23);
    \fill[encre] (0,0) circle (.38);
    \draw[tr, fill=fort!20] (-.76,-.06) .. controls (-.5,-.32) and (.5,-.32) .. (.76,-.06) .. controls (.5,-.14) and (.36,-.15) .. (.3,-.15) .. controls (.1,-.17) and (-.1,-.17) .. (-.3,-.15) .. controls (-.36,-.15) and (-.5,-.14) .. cycle;
  },
  fusee/.pic={
    \draw[tr, plein] (-.27,-.3) -- (-.56,-.72) -- (-.24,-.6) (.27,-.3) -- (.56,-.72) -- (.24,-.6);
    \draw[tr, fill=white] (0,.95) .. controls (.4,.55) and (.36,-.1) .. (.24,-.6) -- (-.24,-.6) .. controls (-.36,-.1) and (-.4,.55) .. cycle;
    \draw[tr, teinte] (0,.22) circle (.15);
    \draw[tr, fill=etoile!60] (-.15,-.6) .. controls (-.2,-.8) .. (0,-.99) .. controls (.2,-.8) .. (.15,-.6);
  },
  telescope/.pic={
    \draw[tr] (0,-.05) -- (-.42,-.95) (0,-.05) -- (.42,-.95) (0,-.05) -- (0,-.95);
    \begin{scope}[rotate=32]
      \draw[tr, teinte] (-.5,-.14) rectangle (.45,.18);
      \draw[tr, fill=white] (.45,-.2) rectangle (.86,.24);
      \draw[tr, plein] (-.72,-.08) rectangle (-.5,.12);
    \end{scope}
  },
  loupe/.pic={
    \draw[tr, line width=3pt] (.32,-.32) -- (.82,-.82);
    \draw[tr, teinte] (-.12,.12) circle (.6);
    \draw[fin] (-.5,.2) arc[start angle=170, end angle=110, radius=.4];
  },
  atome/.pic={
    \foreach \r in {0,60,120} \draw[tr, rotate=\r] (0,0) ellipse (.92 and .32);
    \fill[fort] (0,0) circle (.15);
    \fill[encre] (.92,0) circle (.08) (120:.92) circle (.08) (240:.92) circle (.08);
  },
  cellule/.pic={
    \draw[tr, teinte] plot[smooth cycle, tension=.8] coordinates {(-.9,.05) (-.55,.68) (.2,.74) (.88,.32) (.8,-.42) (.1,-.76) (-.65,-.6)};
    \draw[tr, plein] (.08,.05) circle (.28);
    \fill[encre] (.14,.1) circle (.08);
    \draw[fin, fill=white, rotate around={35:(-.5,-.2)}] (-.5,-.2) ellipse (.18 and .09);
    \draw[fin, fill=white, rotate around={-30:(.5,-.35)}] (.5,-.35) ellipse (.17 and .08);
    \draw[fin, fill=white] (-.38,.38) circle (.09);
  },
  adn/.pic={
    \foreach \y in {-.8,-.6,...,.81} \draw[fin] ({.34*cos(\y*225)},\y) -- ({-.34*cos(\y*225)},\y);
    \draw[tr, domain=-.95:.95, samples=60, variable=\y] plot ({.34*cos(\y*225)},\y);
    \draw[tr, draw=fort, domain=-.95:.95, samples=60, variable=\y] plot ({-.34*cos(\y*225)},\y);
  },
  onde/.pic={
    \draw[fin, -{Stealth[length=4pt]}] (-.98,0) -- (.98,0);
    \draw[tr, draw=fort, domain=-.9:.8, samples=80, variable=\x] plot (\x,{.5*sin(\x*420)});
  },
  robot/.pic={
    \draw[tr] (0,.72) -- (0,.9); \fill[fort] (0,.93) circle (.07);
    \draw[tr, teinte, rounded corners=2pt] (-.42,.16) rectangle (.42,.72);
    \fill[encre] (-.18,.48) circle (.075) (.18,.48) circle (.075); \draw[tr] (-.16,.3) -- (.16,.3);
    \draw[tr, fill=white, rounded corners=2pt] (-.36,-.6) rectangle (.36,.08);
    \draw[tr] (-.36,-.08) -- (-.68,-.34) (.36,-.08) -- (.68,-.34) (-.18,-.6) -- (-.18,-.95) (.18,-.6) -- (.18,-.95) (-.18,-.95) -- (-.34,-.95) (.18,-.95) -- (.34,-.95);
    \draw[fin, plein] (-.18,-.36) rectangle (.18,-.16);
  },
  ordinateur/.pic={
    \draw[tr, fill=white, rounded corners=2pt] (-.85,-.32) rectangle (.85,.75);
    \draw[fin, teinte] (-.72,-.2) rectangle (.72,.62);
    \draw[tr] (-.14,-.32) -- (-.2,-.62) (.14,-.32) -- (.2,-.62) (-.45,-.62) -- (.45,-.62);
    \draw[tr, draw=fort] (-.52,.36) -- (-.3,.2) -- (-.52,.04) (-.18,.04) -- (.14,.04);
  },
  de/.pic={
    \draw[tr, fill=white, rounded corners=1pt] (-.7,-.8) rectangle (.35,.25);
    \draw[tr, teinte] (-.7,.25) -- (-.32,.72) -- (.73,.72) -- (.35,.25) -- cycle;
    \draw[tr, plein] (.35,.25) -- (.73,.72) -- (.73,-.33) -- (.35,-.8) -- cycle;
    \fill[encre] (-.45,0) circle (.075) (-.175,-.275) circle (.075) (.1,-.55) circle (.075) (.1,0) circle (.075) (-.45,-.55) circle (.075);
  },
  balance/.pic={
    \draw[tr] (0,.75) -- (0,-.8) (-.4,-.8) -- (.4,-.8) (-.75,.55) -- (.75,.55);
    \fill[fort] (0,.75) circle (.09);
    \foreach \s in {-1,1} {\draw[fin] (\s*.75,.55) -- (\s*.75-.25,-.05) (\s*.75,.55) -- (\s*.75+.25,-.05); \draw[tr, teinte] (\s*.75-.27,-.05) arc[start angle=180, end angle=360, x radius=.27, y radius=.2] -- cycle;}
  },
  ampoule/.pic={
    \draw[tr, fill=etoile!45] (-.2,-.38) .. controls (-.2,-.1) and (-.55,0) .. (-.55,.38) arc[start angle=180, end angle=0, radius=.55] .. controls (.55,0) and (.2,-.1) .. (.2,-.38) -- cycle;
    \draw[tr] (-.18,-.52) -- (.18,-.52) (-.16,-.66) -- (.16,-.66) (-.08,-.8) -- (.08,-.8);
    \draw[fin] (-.1,-.38) -- (-.18,.2) -- (0,.06) -- (.18,.2) -- (.1,-.38);
  },
  arbre/.pic={
    \draw[tr, fill=white] (-.12,-.95) -- (-.09,-.1) -- (.09,-.1) -- (.12,-.95) -- cycle;
    \draw[tr, teinte] plot[smooth cycle, tension=.9] coordinates {(-.72,.02) (-.66,.5) (-.25,.9) (.3,.88) (.7,.48) (.68,0) (.2,-.18) (-.3,-.18)};
  },
  oiseau/.pic={
    \draw[tr, fill=etoile!60] (.62,.36) -- (.92,.27) -- (.6,.18);
    \draw[tr, teinte] (-.95,.1) .. controls (-.5,.05) and (-.3,.05) .. (0,.22) .. controls (.05,.62) and (.6,.62) .. (.63,.27) .. controls (.62,-.25) and (.2,-.5) .. (-.15,-.45) .. controls (-.5,-.4) and (-.7,-.2) .. cycle;
    \draw[tr, plein] (-.42,0) .. controls (-.1,.1) and (.15,0) .. (.2,-.15) .. controls (0,-.3) and (-.3,-.25) .. cycle;
    \fill[encre] (.38,.34) circle (.05);
    \draw[tr] (-.05,-.46) -- (-.05,-.8) (.17,-.42) -- (.17,-.8) (-.05,-.8) -- (.07,-.8) (.17,-.8) -- (.29,-.8);
  },
  fourmi/.pic={
    \draw[tr] (-.02,-.05) -- (-.32,-.5) (.05,-.07) -- (.05,-.52) (.12,-.05) -- (.42,-.5);
    \draw[tr] (.6,.18) .. controls (.7,.45) .. (.88,.48) (.54,.2) .. controls (.56,.5) .. (.68,.62);
    \draw[tr, plein] (-.52,.02) ellipse (.36 and .24);
    \draw[tr, teinte] (.05,.02) ellipse (.22 and .14);
    \draw[tr, plein] (.5,.05) circle (.2);
    \fill[white] (.56,.1) circle (.045);
  },
  poisson/.pic={
    \draw[tr, plein] (-.48,0) -- (-.92,.36) -- (-.8,0) -- (-.92,-.36) -- cycle;
    \draw[tr, teinte] (-.52,0) .. controls (-.1,.58) and (.6,.46) .. (.88,0) .. controls (.6,-.46) and (-.1,-.58) .. cycle;
    \fill[encre] (.55,.1) circle (.055); \draw[fin] (.32,.28) .. controls (.2,.1) and (.2,-.1) .. (.32,-.28);
  },
  livre/.pic={
    \draw[tr, plein] (-.92,-.55) -- (-.92,.52) -- (.92,.52) -- (.92,-.55) -- cycle;
    \draw[tr, fill=white] (0,.42) .. controls (-.25,.62) and (-.6,.6) .. (-.8,.56) -- (-.8,-.44) .. controls (-.6,-.4) and (-.25,-.38) .. (0,-.58) .. controls (.25,-.38) and (.6,-.4) .. (.8,-.44) -- (.8,.56) .. controls (.6,.6) and (.25,.62) .. (0,.42) -- (0,-.58);
    \foreach \y in {.3,.1,-.1} \draw[fin] (-.64,\y) -- (-.2,\y-.04) (.64,\y) -- (.2,\y-.04);
  },
  horloge/.pic={
    \draw[tr, fill=white] (0,0) circle (.82);
    \foreach \a in {0,30,...,330} \draw[fin] (\a:.68) -- (\a:.76);
    \draw[tr] (0,0) -- (0,.5) (0,0) -- (.34,.2); \fill[fort] (0,0) circle (.07);
  },
  montagne/.pic={
    \draw[tr, teinte] (-.98,-.6) -- (-.28,.68) -- (.12,-.02) -- (.4,.38) -- (.98,-.6) -- cycle;
    \draw[tr, fill=white] (-.28,.68) -- (-.5,.28) -- (-.36,.36) -- (-.26,.22) -- (-.16,.34) -- (-.08,.33) -- cycle;
  },
  % Maths et géométrie
  regle/.pic={\begin{scope}[rotate=20]\draw[tr, teinte] (-.95,-.2) rectangle (.95,.2);
    \foreach \i in {0,...,8} {\pgfmathsetmacro{\h}{mod(\i,4)==0?.2:.11}\draw[fin] (-.8+.2*\i,.2) -- (-.8+.2*\i,.2-\h);}\end{scope}},
  equerre/.pic={\draw[tr, teinte] (-.75,-.7) -- (.85,-.7) -- (-.75,.8) -- cycle; \draw[tr, fill=white] (-.5,-.45) -- (.2,-.45) -- (-.5,.2) -- cycle;},
  compas/.pic={\draw[tr, line width=1.6pt] (0,.6) -- (-.42,-.55) (0,.6) -- (.36,-.4); \draw[tr] (-.42,-.55) -- (-.52,-.85); \draw[tr, plein] (0,.68) circle (.15); \draw[tr, line width=1.6pt] (0,.84) -- (0,.96);
    \draw[tr, fill=etoile!60] (.27,-.34) -- (.45,-.41) -- (.55,-.85) -- cycle; \draw[tr] (-.24,-.05) -- (.24,-.05);},
  rapporteur/.pic={\draw[tr, teinte] (-.9,-.4) arc[start angle=180, end angle=0, radius=.9] -- cycle; \draw[tr, fill=white] (-.45,-.4) arc[start angle=180, end angle=0, radius=.45] -- cycle;
    \foreach \a in {15,30,...,165} \draw[fin] ($(0,-.4)+(\a:.9)$) -- ($(0,-.4)+(\a:.78)$); \fill[encre] (0,-.4) circle (.04);},
  calculatrice/.pic={\draw[tr, teinte, rounded corners=3pt] (-.55,-.9) rectangle (.55,.9); \draw[fin, fill=white] (-.4,.4) rectangle (.4,.74);
    \foreach \x in {-.28,0,.28} \foreach \y in {.14,-.14,-.42,-.7} \draw[fin, fill=white, rounded corners=.8pt] (\x-.1,\y-.09) rectangle (\x+.1,\y+.09);},
  cube/.pic={\draw[tr, fill=white] (-.75,-.8) rectangle (.3,.25); \draw[tr, teinte] (-.75,.25) -- (-.3,.7) -- (.75,.7) -- (.3,.25) -- cycle; \draw[tr, plein] (.3,.25) -- (.75,.7) -- (.75,-.35) -- (.3,-.8) -- cycle;},
  cylindre/.pic={\draw[tr, teinte] (-.55,.6) -- (-.55,-.6) arc[start angle=180, end angle=360, x radius=.55, y radius=.2] -- (.55,.6); \draw[tr, fill=white] (0,.6) ellipse (.55 and .2); \draw[fin, dashed] (-.55,-.6) arc[start angle=180, end angle=0, x radius=.55, y radius=.2];},
  cone/.pic={\draw[tr, teinte] (0,.85) -- (-.6,-.55) arc[start angle=180, end angle=360, x radius=.6, y radius=.2] -- cycle; \draw[fin, dashed] (-.6,-.55) arc[start angle=180, end angle=0, x radius=.6, y radius=.2];},
  pizza/.pic={\draw[tr, fill=etoile!45] (0,0) circle (.85); \draw[fin] (0,0) circle (.7); \foreach \a in {0,45,90,135} \draw[fin] (\a:.85) -- (\a+180:.85);
    \foreach \a in {22,112,157,247,292} \draw[fin, plein] (\a:.42) circle (.1);},
  % Français et langues
  plume/.pic={\draw[tr, teinte] (.8,.9) .. controls (0,.75) and (-.4,.2) .. (-.42,-.38) .. controls (.2,-.3) and (.75,.1) .. cycle; \draw[tr] (.8,.9) .. controls (.2,.4) .. (-.72,-.85); \draw[fin] (.05,.05) -- (.05,.38) (-.12,-.12) -- (.3,-.08);},
  lettre/.pic={\draw[tr, fill=white] (-.85,-.55) rectangle (.85,.55); \draw[tr, teinte] (-.85,.55) -- (0,-.08) -- (.85,.55) -- cycle; \draw[fin] (-.85,-.55) -- (-.22,.08) (.85,-.55) -- (.22,.08);},
  parchemin/.pic={\draw[tr, fill=etoile!25] (-.6,-.62) rectangle (.6,.62); \draw[tr, fill=etoile!50, rounded corners=3pt] (-.75,.52) rectangle (.75,.8) (-.75,-.8) rectangle (.75,-.52); \foreach \y in {.3,.1,-.1} \draw[fin] (-.42,\y) -- (.42,\y); \draw[fin] (-.42,-.3) -- (.1,-.3);},
  crayon/.pic={\begin{scope}[rotate=-45]\draw[tr, fill=etoile!55] (-.14,-.45) rectangle (.14,.62); \draw[tr, plein] (-.14,.62) rectangle (.14,.86); \draw[tr, fill=white] (-.14,-.45) -- (0,-.88) -- (.14,-.45) -- cycle; \fill[encre] (-.045,-.74) -- (0,-.88) -- (.045,-.74) -- cycle;\end{scope}},
  masque/.pic={\draw[tr, teinte] (-.65,.65) .. controls (-.2,.52) and (.2,.52) .. (.65,.65) .. controls (.75,-.2) and (.4,-.85) .. (0,-.9) .. controls (-.4,-.85) and (-.75,-.2) .. cycle;
    \draw[tr, fill=white] (-.42,.2) arc[start angle=180, end angle=0, radius=.14] -- cycle (.14,.2) arc[start angle=180, end angle=0, radius=.14] -- cycle; \draw[tr, fill=white] (-.34,-.22) .. controls (-.15,-.36) and (.15,-.36) .. (.34,-.22) .. controls (.22,-.66) and (-.22,-.66) .. cycle;},
  dialogue/.pic={\draw[tr, teinte, rounded corners=4pt] (-.9,.1) rectangle (.25,.8); \draw[tr, teinte] (-.62,.115) -- (-.7,-.18) -- (-.34,.115); \fill[pale] (-.63,.08) rectangle (-.33,.17);
    \draw[tr, fill=white, rounded corners=4pt] (-.2,-.7) rectangle (.9,-.05); \draw[tr, fill=white] (.38,-.685) -- (.68,-.95) -- (.66,-.685); \fill[white] (.39,-.74) rectangle (.65,-.64); \foreach \x in {.1,.35,.6} \fill[encre] (\x,-.38) circle (.05);},
  avion/.pic={\begin{scope}[rotate=18]\draw[tr, plein] (-.02,.05) -- (-.3,.75) -- (-.12,.75) -- (.36,.05) -- cycle; \draw[tr, fill=white] (-.85,.02) .. controls (-.5,-.16) and (.5,-.18) .. (.92,0) .. controls (.7,.2) and (-.3,.18) .. (-.85,.12) -- cycle; \draw[tr, plein] (-.85,.1) -- (-.98,.42) -- (-.82,.42) -- (-.6,.13) -- cycle; \draw[tr, plein] (.02,-.04) -- (-.35,-.62) -- (-.17,-.62) -- (.38,-.05) -- cycle;\end{scope}},
  valise/.pic={\draw[tr] (-.24,.4) -- (-.24,.68) -- (.24,.68) -- (.24,.4); \draw[tr, teinte, rounded corners=3pt] (-.8,-.65) rectangle (.8,.42); \draw[fin] (-.48,-.65) -- (-.48,.42) (.48,-.65) -- (.48,.42);},
  % Histoire et géographie
  chateau/.pic={\draw[tr, teinte] (-.45,-.8) rectangle (.45,.12); \foreach \s in {-1,1} {\draw[tr, fill=white] (\s*.62-.24,-.8) rectangle (\s*.62+.24,.42); \draw[tr, plein] (\s*.62-.3,.42) -- (\s*.62,.92) -- (\s*.62+.3,.42) -- cycle; \fill[encre] (\s*.62-.05,-.02) rectangle (\s*.62+.05,.18);}
    \draw[tr, fill=white] (-.38,.12) -- (-.38,.28) -- (-.2,.28) -- (-.2,.12) (-.09,.12) -- (-.09,.28) -- (.09,.28) -- (.09,.12) (.2,.12) -- (.2,.28) -- (.38,.28) -- (.38,.12); \draw[tr, plein] (-.17,-.8) -- (-.17,-.45) arc[start angle=180, end angle=0, radius=.17] -- (.17,-.8) -- cycle;},
  temple/.pic={\draw[tr, plein] (-.92,.32) -- (0,.85) -- (.92,.32) -- cycle; \draw[tr, fill=white] (-.85,.14) rectangle (.85,.32); \foreach \x in {-.66,-.22,.22,.66} \draw[tr, teinte] (\x-.1,-.58) rectangle (\x+.1,.14); \draw[tr, fill=white] (-.85,-.74) rectangle (.85,-.58) (-.95,-.9) rectangle (.95,-.74);},
  pyramide/.pic={\draw[tr, teinte] (-.95,-.6) -- (0,.75) -- (.3,-.6) -- cycle; \draw[tr, plein] (0,.75) -- (.95,-.45) -- (.3,-.6) -- cycle; \draw[fin] (-.62,-.13) -- (.2,-.13) (-.32,.3) -- (.1,.3);},
  couronne/.pic={\draw[tr, fill=etoile!55] (-.75,-.5) -- (-.88,.45) -- (-.42,.02) -- (0,.65) -- (.42,.02) -- (.88,.45) -- (.75,-.5) -- cycle; \draw[tr] (-.72,-.26) -- (.72,-.26); \foreach \p in {(-.88,.5),(0,.7),(.88,.5)} \fill[fort] \p circle (.08);},
  bateau/.pic={\draw[tr, plein] (-.85,-.35) -- (.85,-.35) -- (.6,-.75) -- (-.6,-.75) -- cycle; \draw[tr] (0,-.35) -- (0,.92); \draw[tr, teinte] (.06,.85) -- (.72,-.2) -- (.06,-.2) -- cycle; \draw[tr, fill=white] (-.06,.65) -- (-.58,-.2) -- (-.06,-.2) -- cycle; \draw[fin, draw=fort] (-.95,-.88) sin (-.75,-.82) cos (-.55,-.88) sin (-.35,-.94) cos (-.15,-.88) sin (.05,-.82) cos (.25,-.88) sin (.45,-.94) cos (.65,-.88) sin (.85,-.82);},
  boussole/.pic={\draw[tr, fill=white] (0,0) circle (.85); \draw[fin] (0,0) circle (.72); \draw[tr, plein] (0,.6) -- (.14,0) -- (-.14,0) -- cycle; \draw[tr, fill=white] (0,-.6) -- (.14,0) -- (-.14,0) -- cycle; \fill[encre] (0,0) circle (.045); \foreach \a in {0,90,180,270} \draw[tr] (\a:.72) -- (\a:.85);},
  carte/.pic={\draw[tr, teinte] (-.9,.5) -- (-.3,.7) -- (.3,.5) -- (.9,.7) -- (.9,-.5) -- (.3,-.7) -- (-.3,-.5) -- (-.9,-.7) -- cycle; \draw[fin] (-.3,.7) -- (-.3,-.5) (.3,.5) -- (.3,-.7); \draw[tr, draw=fort, dashed] (-.65,-.35) .. controls (-.4,.2) and (.1,-.4) .. (.55,.2); \draw[tr] (.47,.12) -- (.63,.28) (.47,.28) -- (.63,.12);},
  drapeau/.pic={\draw[tr] (-.6,-.92) -- (-.6,.85); \draw[tr, plein] (-.6,.8) .. controls (-.2,1) and (.2,.55) .. (.8,.78) -- (.8,.02) .. controls (.2,-.2) and (-.2,.24) .. (-.6,.04) -- cycle;},
  % Physique-chimie
  erlenmeyer/.pic={\draw[tr, plein] (-.5,-.42) -- (.5,-.42) -- (.7,-.82) -- (-.7,-.82) -- cycle; \draw[tr] (-.2,.85) -- (-.2,.25) -- (-.72,-.78) .. controls (-.75,-.88) .. (-.62,-.88) -- (.62,-.88) .. controls (.75,-.88) .. (.72,-.78) -- (.2,.25) -- (.2,.85) (-.28,.85) -- (.28,.85); \draw[fin, fill=white] (-.12,-.62) circle (.07) (.22,-.68) circle (.05) (.05,-.15) circle (.05);},
  becher/.pic={\draw[tr, plein] (-.55,-.02) rectangle (.55,-.8); \draw[tr] (-.68,.75) -- (-.55,.65) -- (-.55,-.85) -- (.55,-.85) -- (.55,.75); \foreach \y in {-.55,-.3,.2,.45} \draw[fin] (.3,\y) -- (.55,\y);},
  aimant/.pic={\draw[tr, plein] (-.7,-.35) -- (-.7,.1) arc[start angle=180, end angle=0, radius=.7] -- (.7,-.35) -- (.28,-.35) -- (.28,.1) arc[start angle=0, end angle=180, radius=.28] -- (-.28,-.35) -- cycle; \draw[tr, fill=white] (-.7,-.7) rectangle (-.28,-.35) (.28,-.7) rectangle (.7,-.35);},
  pile/.pic={\draw[tr, teinte] (-.85,-.35) rectangle (.25,.35); \draw[tr, plein] (.25,-.35) rectangle (.72,.35); \draw[tr, fill=white] (.72,-.14) rectangle (.86,.14); \draw[tr] (.38,0) -- (.6,0) (.49,-.11) -- (.49,.11) (-.65,0) -- (-.43,0);},
  engrenage/.pic={\foreach \a in {0,45,...,315} \draw[tr, plein, rotate=\a] (-.15,.55) rectangle (.15,.88); \draw[tr, plein] (0,0) circle (.62); \draw[tr, fill=white] (0,0) circle (.26);},
  % Sciences de la vie et de la Terre
  feuille/.pic={\draw[tr, teinte] (-.75,-.65) .. controls (-.95,.35) and (-.05,.95) .. (.85,.8) .. controls (.9,-.1) and (.25,-.9) .. cycle; \draw[tr] (-.95,-.88) -- (.5,.5); \draw[fin] (-.35,-.3) -- (-.45,.25) (0,.02) -- (-.05,.55) (-.35,-.3) -- (.2,-.4) (0,.02) -- (.52,-.02);},
  fleur/.pic={\draw[tr] (0,-.05) -- (0,-.95); \draw[tr, teinte] (0,-.75) .. controls (.2,-.45) .. (.55,-.42) .. controls (.45,-.72) .. cycle; \foreach \a in {0,60,...,300} \draw[tr, plein] ($(0,.32)+(\a:.34)$) circle (.2); \draw[tr, fill=etoile!70] (0,.32) circle (.2);},
  coeur/.pic={\draw[tr, plein] (0,-.8) .. controls (-1.3,.1) and (-.75,.95) .. (0,.4) .. controls (.75,.95) and (1.3,.1) .. cycle;},
  volcan/.pic={\draw[tr, fill=etoile!55] (-.2,.3) .. controls (-.25,.6) and (-.5,.7) .. (-.42,.92) .. controls (-.2,.75) and (-.1,1) .. (.05,.85) .. controls (.2,1) and (.45,.9) .. (.38,.7) .. controls (.25,.6) .. (.2,.3); \draw[tr, teinte] (-.95,-.75) -- (-.28,.3) -- (.28,.3) -- (.95,-.75) -- cycle; \draw[tr, plein] (-.28,.3) -- (-.12,-.05) -- (0,.12) -- (.1,-.2) -- (.28,.3) -- cycle;},
  goutte/.pic={\draw[tr, plein] (0,.9) .. controls (-.2,.4) and (-.6,.05) .. (-.6,-.28) arc[start angle=180, end angle=360, radius=.6] .. controls (.6,.05) and (.2,.4) .. cycle; \draw[tr, draw=white] (-.36,-.3) arc[start angle=180, end angle=250, radius=.36];},
  nuage/.pic={\draw[tr, fill=white] (-.6,-.35) arc[start angle=270, end angle=95, radius=.3] arc[start angle=170, end angle=40, radius=.42] arc[start angle=110, end angle=-20, radius=.32] arc[start angle=70, end angle=-90, radius=.24] -- cycle; \foreach \x in {-.4,0,.4} \draw[tr, draw=fort] (\x,-.52) -- (\x-.12,-.82);},
  papillon/.pic={\foreach \s in {-1,1} {\draw[tr, plein] (0,.1) .. controls (\s*.3,.9) and (\s*1.1,.8) .. (\s*.85,.15) .. controls (\s*.7,-.05) .. (0,0) -- cycle; \draw[tr, teinte] (0,-.02) .. controls (\s*.6,-.05) and (\s*.85,-.4) .. (\s*.5,-.7) .. controls (\s*.25,-.8) .. (0,-.3) -- cycle; \draw[fin] (0,.35) .. controls (\s*.05,.6) .. (\s*.2,.72);} \draw[tr, noir] (0,-.05) ellipse (.05 and .4);},
  tortue/.pic={\draw[tr, fill=white] (.66,-.02) ellipse (.24 and .17); \fill[encre] (.74,.03) circle (.035); \draw[tr, fill=white] (-.5,-.3) rectangle (-.28,-.58) (.22,-.3) rectangle (.44,-.58); \draw[tr, plein] (-.75,-.3) arc[start angle=180, end angle=0, x radius=.65, y radius=.75] -- cycle; \draw[fin] (-.42,-.3) -- (-.28,.1) -- (.08,.1) -- (.22,-.3) (-.28,.1) -- (-.4,.33) (.08,.1) -- (.2,.33);},
  % Vie quotidienne, économie
  ballon/.pic={\draw[tr, fill=white] (0,0) circle (.82); \fill[encre] (90:.3) -- (162:.3) -- (234:.3) -- (306:.3) -- (18:.3) -- cycle; \foreach \a in {18,90,...,306} {\draw[tr] (\a:.3) -- (\a:.58); \fill[encre] (\a:.58) -- (\a+19:.7) -- (\a+14:.815) -- (\a-14:.815) -- (\a-19:.7) -- cycle; \draw[fin] (\a+19:.7) -- (\a+53:.7);}},
  velo/.pic={\foreach \x in {-.55,.55} {\draw[tr, fill=white] (\x,-.35) circle (.38); \fill[encre] (\x,-.35) circle (.04);} \draw[tr, draw=fort, line width=1.4pt] (-.55,-.35) -- (-.22,.25) -- (.36,.25) -- (-.02,-.35) -- cycle (-.22,.25) -- (-.02,-.35) (.55,-.35) -- (.3,.45); \draw[tr] (-.22,.25) -- (-.26,.4) (-.42,.4) -- (-.1,.4) (.3,.45) -- (.52,.5);},
  voiture/.pic={\draw[tr, teinte] (-.5,-.02) .. controls (-.38,.42) .. (-.2,.42) -- (.22,.42) .. controls (.38,.4) .. (.56,-.02); \draw[tr, plein, rounded corners=2pt] (-.92,-.42) rectangle (.92,.02); \draw[tr] (.02,.42) -- (.02,.02); \foreach \x in {-.52,.52} {\draw[tr, fill=white] (\x,-.44) circle (.2); \fill[encre] (\x,-.44) circle (.05);}},
  maison/.pic={\draw[tr, fill=white] (-.62,-.8) rectangle (.62,.12); \draw[tr, plein] (-.85,.1) -- (0,.85) -- (.85,.1) -- cycle; \draw[tr, teinte] (-.42,-.8) rectangle (-.08,-.18) (.15,-.42) rectangle (.45,-.12); \fill[encre] (-.15,-.5) circle (.03);},
  gateau/.pic={\draw[tr, teinte] (-.75,-.7) rectangle (.75,.05); \draw[tr, plein] (-.75,.05) -- (-.75,-.18) arc[start angle=180, end angle=360, radius=.15] arc[start angle=180, end angle=360, radius=.15] arc[start angle=180, end angle=360, radius=.15] arc[start angle=180, end angle=360, radius=.15] arc[start angle=180, end angle=360, radius=.15] -- (.75,.05) -- cycle; \foreach \x in {-.4,0,.4} {\draw[tr, fill=white] (\x-.05,.05) rectangle (\x+.05,.45); \draw[fin, fill=etoile] (\x,.78) .. controls (\x-.13,.6) .. (\x,.5) .. controls (\x+.13,.6) .. cycle;} \draw[tr] (-.95,-.72) -- (.95,-.72);},
  pomme/.pic={\draw[tr, plein] (0,.35) .. controls (-.35,.6) and (-.85,.35) .. (-.75,-.2) .. controls (-.65,-.8) and (-.25,-.95) .. (0,-.75) .. controls (.25,-.95) and (.65,-.8) .. (.75,-.2) .. controls (.85,.35) and (.35,.6) .. cycle; \draw[tr] (0,.35) .. controls (0,.6) .. (.12,.8); \draw[tr, teinte] (.1,.62) .. controls (.3,.9) .. (.62,.82) .. controls (.45,.55) .. cycle;},
  piece/.pic={\draw[tr, fill=etoile!55] (0,0) circle (.75); \draw[fin] (0,0) circle (.6); \draw[tr] (.24,.3) arc[start angle=50, end angle=310, radius=.38] (-.38,.09) -- (.08,.09) (-.38,-.09) -- (.04,-.09);},
  boutique/.pic={\draw[tr, fill=white] (-.72,-.8) rectangle (.72,.3); \foreach \i in {0,...,4} {\pgfmathparse{mod(\i,2)?"white":"fort!55"}\edef\coul{\pgfmathresult}\draw[tr, fill=\coul] (-.85+.34*\i,.72) -- (-.85+.34*\i,.22) arc[start angle=180, end angle=360, radius=.17] -- (-.85+.34*\i+.34,.72) -- cycle;} \draw[tr, teinte] (-.55,-.5) rectangle (.05,-.08) (.22,-.8) rectangle (.55,-.08);},
  graphique/.pic={\draw[tr, -{Stealth[length=4pt]}] (-.8,-.75) -- (-.8,.9); \draw[tr, -{Stealth[length=4pt]}] (-.8,-.75) -- (.92,-.75); \foreach \x/\h in {-.58/.4,-.2/.75,.18/.6,.56/1.2} \draw[tr, plein] (\x-.12,-.75) rectangle (\x+.12,-.75+\h);},
  % Aventure et récompenses
  coupe/.pic={\draw[tr] (-.45,.6) .. controls (-.95,.6) and (-.85,0) .. (-.32,-.02) (.45,.6) .. controls (.95,.6) and (.85,0) .. (.32,-.02); \draw[tr, fill=etoile!60] (-.48,.78) -- (.48,.78) .. controls (.48,.1) and (.25,-.2) .. (0,-.22) .. controls (-.25,-.2) and (-.48,.1) .. cycle; \draw[tr] (0,-.22) -- (0,-.55); \draw[tr, plein] (-.36,-.82) rectangle (.36,-.55);},
  medaille/.pic={\draw[tr, plein] (-.42,.92) -- (-.1,.92) -- (.12,.3) -- (-.14,.24) -- cycle (.42,.92) -- (.1,.92) -- (-.12,.3) -- (.14,.24) -- cycle; \draw[tr, fill=etoile!60] (0,-.25) circle (.55); \draw[fin] (0,-.25) circle (.42); \node[font=\bfseries\large, inner sep=0pt] at (0,-.25) {1};},
  coffre/.pic={\draw[tr, plein] (-.8,.05) .. controls (-.8,.65) .. (-.4,.65) -- (.4,.65) .. controls (.8,.65) .. (.8,.05) -- cycle; \draw[tr, teinte] (-.8,-.7) rectangle (.8,.05); \draw[tr, fill=etoile!60] (-.15,-.25) rectangle (.15,.15); \fill[encre] (0,0) circle (.045) (-.02,-.14) rectangle (.02,0);},
  cle/.pic={\draw[tr, fill=etoile!60] (-.5,.0) circle (.36); \draw[tr, fill=white] (-.5,0) circle (.15); \draw[tr, fill=etoile!60] (-.15,-.08) rectangle (.9,.08) (.5,-.08) rectangle (.62,-.34) (.74,-.08) rectangle (.86,-.28);},
  cadenas/.pic={\draw[tr, line width=2pt] (-.34,.05) -- (-.34,.4) arc[start angle=180, end angle=0, radius=.34] -- (.34,.05); \draw[tr, plein, rounded corners=2pt] (-.58,-.8) rectangle (.58,.08); \fill[encre] (0,-.3) circle (.09) (-.04,-.55) rectangle (.04,-.3);},
  cible/.pic={\draw[tr, plein] (0,0) circle (.85); \draw[tr, fill=white] (0,0) circle (.6); \draw[tr, plein] (0,0) circle (.35); \fill[encre] (0,0) circle (.1);},
  foule/.pic={
    \foreach \x/\y in {-.62/.28,0/.34,.62/.28,-.32/-.12,.32/-.12} {
      \draw[tr, teinte] (\x-.26,\y-.55) .. controls (\x-.26,\y-.16) and (\x+.26,\y-.16) .. (\x+.26,\y-.55) -- cycle;
      \draw[tr, fill=white] (\x,\y) circle (.18);}
  },
}
% Les humeurs du personnage (dessinées dans la tête et autour).
\newcommand{\taleem@yeux}{\fill[encre] (-.14,.06) circle (.045) (.14,.06) circle (.045);}
\newcommand{\taleem@bras}{\draw[tr] (0,-.52) -- (-.34,-.76) (0,-.52) -- (.34,-.76);}
\newcommand{\taleem@humeur}[1]{\csname taleem@humeur@#1\endcsname}
\newcommand{\taleem@humeur@neutre}{\taleem@yeux\taleem@bras\draw[fin] (-.1,-.14) -- (.1,-.14);}
\newcommand{\taleem@humeur@content}{\taleem@yeux\draw[fin] (-.16,-.09) arc[start angle=200, end angle=340, radius=.17];
  \draw[tr] (0,-.52) -- (-.46,-.46) -- (-.6,-.1) (0,-.52) -- (.46,-.46) -- (.6,-.1);}
\newcommand{\taleem@humeur@etonne}{\draw[fin, fill=white] (-.14,.08) circle (.08) (.14,.08) circle (.08); \fill[encre] (-.14,.08) circle (.03) (.14,.08) circle (.03);
  \draw[fin, fill=encre] (0,-.17) ellipse (.055 and .08); \draw[tr] (0,-.52) -- (-.44,-.4) (0,-.52) -- (.44,-.4);
  \draw[tr] (-.36,.46) -- (-.44,.58) (0,.5) -- (0,.66) (.36,.46) -- (.44,.58);}
\newcommand{\taleem@humeur@pense}{\fill[encre] (-.1,.12) circle (.045) (.18,.12) circle (.045); \draw[fin] (-.04,-.16) -- (.12,-.13);
  \draw[tr] (0,-.52) -- (-.3,-.78) (0,-.52) -- (.32,-.62) -- (.2,-.3); \node[font=\bfseries\large, text=fort, inner sep=0pt] at (.62,.34) {?};}
\newcommand{\taleem@humeur@montre}{\taleem@yeux\draw[fin] (-.13,-.1) arc[start angle=205, end angle=335, radius=.14];
  \draw[tr] (0,-.52) -- (-.3,-.78) (0,-.52) -- (.72,-.34);}
\newcommand{\taleem@humeur@dort}{\draw[fin] (-.21,.05) -- (-.07,.05) (.07,.05) -- (.21,.05) (-.06,-.14) -- (.06,-.14);\taleem@bras
  \node[font=\bfseries\small, text=fort, inner sep=0pt] at (.5,.3) {z}; \node[font=\bfseries, text=fort, inner sep=0pt] at (.68,.5) {z};}

% ── Les schémas réglables ───────────────────────────────────────────────────
% Une fraction en disque ou en barre : \disque{3}{8}, \barre{3}{8} (3 parts coloriées sur 8 ;
% \disque{0}{8} : à colorier). Option : rayon du disque, longueur de la barre.
\newcommand{\disque}[3][1cm]{\begin{tikzpicture}[baseline={([yshift=-.5ex]current bounding box.center)}]
  \pgfmathsetmacro{\taleem@part}{360/#3}
  \ifnum#2>0 \foreach \taleem@i in {1,...,#2} \fill[fort!45] (0,0) -- ({90-(\taleem@i-1)*\taleem@part}:#1) arc[start angle={90-(\taleem@i-1)*\taleem@part}, end angle={90-\taleem@i*\taleem@part}, radius=#1] -- cycle;\fi
  \ifnum#3>1 \foreach \taleem@i in {1,...,#3} \draw[encre, line width=.7pt] (0,0) -- ({90-\taleem@i*\taleem@part}:#1);\fi
  \draw[encre, line width=1pt] (0,0) circle (#1);\end{tikzpicture}}
\newcommand{\barre}[3][6cm]{\begin{tikzpicture}[baseline={([yshift=-.5ex]current bounding box.center)}, x={#1/#3}, y=.7cm]
  \ifnum#2>0 \fill[fort!45] (0,0) rectangle (#2,1);\fi
  \foreach \taleem@i in {1,...,#3} \draw[encre, line width=.7pt] (\taleem@i-1,0) rectangle (\taleem@i,1);
  \draw[encre, line width=1pt] (0,0) rectangle (#3,1);\end{tikzpicture}}
% Une réponse centrée sous son dessin : \sous{\disque{3}{4}}{\fracvide} ; \fracvide : une fraction à écrire.
\newcommand{\sous}[2]{\begin{tabular}[t]{@{}c@{}}#1\\\noalign{\vskip 8pt}#2\end{tabular}}
\newcommand{\fracvide}{\begin{tikzpicture}[baseline=-.6ex]\draw[encre, line width=.6pt] (-.35,.08) rectangle (.35,.6) (-.35,-.6) rectangle (.35,-.08); \draw[encre, line width=1pt] (-.42,0) -- (.42,0);\end{tikzpicture}}
% Une droite graduée de a à b : \droite{-3}{5}. Option : du TikZ en plus, une unité = 1 en x,
% \droite[{\fill (2,0) circle (2pt) node[above=3pt] {$A$};}]{0}{8} (accolades dans les crochets)
\newcommand{\droite}[3][]{\par\noindent\begin{center}\begin{tikzpicture}[x={.86\linewidth/(#3-(#2)+1)}, y=1cm]
  \draw[encre, line width=1pt, -{Stealth[length=6pt]}] (#2-.5,0) -- (#3+.6,0);
  \foreach \taleem@i in {#2,...,#3} \draw[encre, line width=.8pt] (\taleem@i,.12) -- (\taleem@i,-.12) node[below=2pt] {$\taleem@i$};
  #1\end{tikzpicture}\end{center}}
% Une frise : \frise{1780}{1820}{10}{1789/Révolution, 1804/Napoléon empereur}. Un intitulé vide
% laisse un trait à légender. Les intitulés alternent dessus, dessous.
\newcommand{\frise}[4]{\par\noindent\begin{center}\begin{tikzpicture}[x={.9\linewidth/(#2-(#1))}, y=1cm]
  \pgfmathtruncatemacro{\taleem@long}{#2-(#1)}\pgfmathtruncatemacro{\taleem@pasfrise}{#1+#3}
  \draw[fill=pale, draw=encre, line width=1pt] (0,-.22) -- (\taleem@long,-.22) -- ([xshift=9pt]\taleem@long,0) -- (\taleem@long,.22) -- (0,.22) -- cycle;
  \foreach \taleem@i in {#1,\taleem@pasfrise,...,#2} \draw[encre, line width=.7pt] ({\taleem@i-(#1)},.22) -- ({\taleem@i-(#1)},-.22) node[below=0pt, font=\footnotesize] {\taleem@i};
  \foreach \taleem@d/\taleem@t [count=\taleem@n] in {#4} {\pgfmathsetmacro{\taleem@h}{isodd(\taleem@n)?1.35:.8}
    \draw[fort, line width=1pt] ({\taleem@d-(#1)},.22) -- ({\taleem@d-(#1)},\taleem@h); \fill[fort] ({\taleem@d-(#1)},0) circle (2.2pt);
    \node[above, font=\small, align=center, inner sep=2pt] at ({\taleem@d-(#1)},\taleem@h) {\taleem@t};}
  \end{tikzpicture}\end{center}}
% Un repère quadrillé : \repere{-3}{5}{-2}{4}{TikZ en plus : \draw[fort, thick] (0,1) -- (4,3);}
% Un carreau = 7 mm ; option pour une autre taille : \repere[5mm]{…}
\newcommand{\repere}[6][7mm]{\begin{center}\begin{tikzpicture}[x=#1, y=#1]
  \draw[step=1, trait!55, line width=.3pt] (#2,#4) grid (#3,#5);
  \draw[encre, line width=1pt, -{Stealth[length=6pt]}] (#2-.3,0) -- (#3+.6,0); \draw[encre, line width=1pt, -{Stealth[length=6pt]}] (0,#4-.3) -- (0,#5+.6);
  \node[below left, font=\small] at (0,0) {$0$}; \node[below, font=\small] at (1,0) {$1$}; \node[left, font=\small] at (0,1) {$1$};
  #6\end{tikzpicture}\end{center}}
% Un thermomètre gradué : \thermometre{-10}{30}{12} (de -10 à 30, il marque 12 degrés).
\newcommand{\thermometre}[3]{\begin{tikzpicture}[baseline={([yshift=-.5ex]current bounding box.center)}]
  \pgfmathsetmacro{\taleem@u}{4/(#2-(#1))}\pgfmathsetmacro{\taleem@niveau}{(#3-(#1))*\taleem@u}
  \draw[encre, line width=1pt, rounded corners=4pt, fill=white] (-.16,-.2) rectangle (.16,4.25);
  \fill[fort!70] (-.08,-.2) rectangle (.08,\taleem@niveau); \draw[encre, line width=1pt, fill=fort!70] (0,-.35) circle (.27);
  \pgfmathtruncatemacro{\taleem@pasth}{#1+10}
  \foreach \taleem@i in {#1,\taleem@pasth,...,#2} \draw[encre, line width=.8pt] (.16,{(\taleem@i-(#1))*\taleem@u}) -- (.34,{(\taleem@i-(#1))*\taleem@u}) node[right, font=\small] {$\taleem@i$};
  \end{tikzpicture}}

% Une vignette : le texte à gauche, le dessin de l'objet dont il parle à droite.
% \vignette{\pic {velo};}{Lina roule à 15 km/h…}
\newcommand{\vignette}[2]{\par\noindent\begin{minipage}[c]{\dimexpr\linewidth-2.5cm\relax}\setlength{\parskip}{4pt}#2\end{minipage}\hfill
  \begin{minipage}[c]{2.2cm}\centering\begin{tikzpicture}#1\end{tikzpicture}\end{minipage}\par\smallskip}

% Une scène : un cadre d'histoire avec un dessin à gauche. \scene[Titre]{\pic {perso=pense};}{Texte}
% Le dessin tient dans un carré de 2,4 cm ; plusieurs \pic se placent avec at (x,y) et scale.
\newcommand{\scene}[3][L'histoire]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=fort, dashed, line width=0.8pt, rounded corners=4pt, inner xsep=10pt, inner ysep=7pt, anchor=north west] at (0,0)
      {\begin{minipage}{2.6cm}\centering\tikz[baseline=(current bounding box.center)]{#2}\end{minipage}\hspace{10pt}%
       \begin{minipage}{\dimexpr\linewidth-2.6cm-31pt\relax}\raggedright{\bfseries\color{fort}#1.} \itshape #3\end{minipage}};
  \end{tikzpicture}\par\medskip}

% Une réplique : le personnage et sa bulle. \bulle[etonne]{Texte court}
\newcommand{\bulle}[2][montre]{%
  \par\noindent\begin{tikzpicture}
    \pic[scale=.8] at (.7,-.85) {perso=#1};
    \node[draw=encre, line width=.8pt, rounded corners=6pt, fill=white, inner xsep=9pt, inner ysep=6pt, text width=\linewidth-2.9cm, anchor=west] (b) at (1.9,-.55) {#2};
    \fill[white] ([yshift=3pt]b.west) -- ++(-.32,-.12) -- ([yshift=-5pt]b.west) -- ++(.04,0) -- ([xshift=.04cm,yshift=3pt]b.west) -- cycle;
    \draw[encre, line width=.8pt] ([yshift=3pt]b.west) -- ++(-.32,-.12) -- ([yshift=-5pt]b.west);
  \end{tikzpicture}\par\medskip}

% Quelqu'un parle : n'importe quel dessin, son nom, sa bulle. À droite avec [d], pour un dialogue.
% \replique{robot}{Guy}{Texte court} \replique[d]{ordinateur}{Guy 2}{La réponse}
\newcommand{\replique}[4][g]{%
  \par\noindent\begin{tikzpicture}
    \path (0,0) -- (\linewidth-1pt,0);
    \ifx#1d%
      \node[draw=encre, line width=.8pt, rounded corners=6pt, inner xsep=9pt, inner ysep=6pt, text width=\linewidth-3.4cm, anchor=north east] (b) at (\linewidth-2.2cm,0) {#4};
      \pic[scale=.62] at (\linewidth-.95cm,-.62) {#2}; \node[font=\small\bfseries, text=fort] at (\linewidth-.95cm,-1.45) {#3};
      \fill[white] ([yshift=-9pt]b.north east) ++(-.04,0) -- ++(.34,-.1) -- ++(-.34,-.12) -- cycle;
      \draw[encre, line width=.8pt] ([yshift=-9pt]b.north east) -- ++(.32,-.1) -- ++(-.32,-.12);
    \else
      \node[draw=encre, line width=.8pt, rounded corners=6pt, inner xsep=9pt, inner ysep=6pt, text width=\linewidth-3.4cm, anchor=north west] (b) at (2.2,0) {#4};
      \pic[scale=.62] at (.95,-.62) {#2}; \node[font=\small\bfseries, text=fort] at (.95,-1.45) {#3};
      \fill[white] ([yshift=-9pt]b.north west) ++(.04,0) -- ++(-.34,-.1) -- ++(.34,-.12) -- cycle;
      \draw[encre, line width=.8pt] ([yshift=-9pt]b.north west) -- ++(-.32,-.1) -- ++(.32,-.12);
    \fi
  \end{tikzpicture}\par\smallskip}

% Un message à décoder : chaque code au-dessus d'une case vide, « / » entre deux mots.
% La ligne se fabrique avec outils/coder.mjs, jamais de tête : \decoder{31,23,/,45,43}
\def\taleem@barre{/}
\newcommand{\decoder}[1]{\par\smallskip{\centering\foreach \taleem@c in {#1}{%
    \ifx\taleem@c\taleem@barre\hspace{5mm plus 2mm}\allowbreak\else
    \begin{tikzpicture}[baseline=0pt]\draw[encre, line width=.7pt, rounded corners=1pt] (0,-.75) rectangle (.78,-.05); \node[font=\small\ttfamily\bfseries, inner sep=1pt] at (.39,.2) {\taleem@c};\end{tikzpicture}\hspace{.6mm}\fi}\par}\medskip}

% Le lien avec la classe : \programme{Maths, 2de : image et antécédent}{C'est ce qui ouvre le message.}
\newcommand{\programme}[2]{\par\noindent\begin{tikzpicture}
    \pic[scale=.36] at (.42,0) {livre};
    \node[anchor=west, text width=\linewidth-1.4cm, inner sep=2pt] at (1,0) {{\bfseries\color{fort}Tu l'apprends en classe.} \textbf{#1.} #2};
  \end{tikzpicture}\par\smallskip}

% L'élève dessine : un cadre avec sa consigne et, si utile, un début de dessin (TikZ, origine au
% centre). \adessiner[\pic {terre};]{5cm}{Dessine l'ombre de la Terre.}
% Jamais moins de 4 cm : en dessous, on ne dessine pas.
\newlength{\taleem@haut}
\newcommand{\adessiner}[3][]{%
  \setlength{\taleem@haut}{#2}\ifdim\taleem@haut<4cm\setlength{\taleem@haut}{4cm}\fi
  \par\noindent\begin{tikzpicture}
    \draw[trait, line width=.8pt, rounded corners=4pt] (0,0) rectangle (\linewidth-1pt,-\taleem@haut);
    \node[anchor=north west, inner sep=6pt, text width=\linewidth-14pt, text=encre] at (0,0) {#3};
    \begin{scope}[shift={(.5\linewidth,-.5\taleem@haut-.2cm)}]#1\end{scope}
  \end{tikzpicture}\par\medskip}

% Une réponse à cocher, jamais coupée de sa case : \coche{Vrai} \coche{Faux}
\newcommand{\coche}[1]{\mbox{\tikz[baseline=.4ex]\draw[encre, line width=.8pt, rounded corners=1pt] (0,0) rectangle (.34,.34);\hspace{.35em}#1}\hspace{1.4em plus 1em}\allowbreak}

% Deux colonnes (paysage surtout) : réponses courtes, petits schémas. \begin{colonnes} … \end{colonnes}
\setlength{\columnsep}{11mm}
\newenvironment{colonnes}[1][2]{\setlength{\columnseprule}{.3pt}\def\columnseprulecolor{\color{trait}}\raggedcolumns\setlength{\multicolsep}{0pt}\begin{multicols}{#1}}{\end{multicols}}
% Un texte ou un schéma à gauche, ses questions à droite : \cote[.45]{gauche}{droite} (part de gauche).
\newcommand{\cote}[3][.5]{\par\noindent\begin{minipage}[t]{#1\linewidth}\setlength{\parskip}{4pt}\vspace{0pt}#2\end{minipage}\hfill
  \begin{minipage}[t]{\dimexpr\linewidth-#1\linewidth-7mm\relax}\setlength{\parskip}{4pt}\vspace{0pt}#3\end{minipage}\par\medskip}

% Ce qui doit rester sur la même page : une question et son schéma.
\newenvironment{bloc}{\par\noindent\begin{minipage}{\linewidth}\setlength{\parskip}{4pt}}{\end{minipage}\par\medskip}

% Un encadré « À retenir » (mémo) et un « Astuce » (moyen de retenir), mêmes couleurs.
\newcommand{\retenir}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=fort, line width=0.8pt, rounded corners=4pt, inner sep=8pt, text width=\linewidth-18pt, anchor=north west] at (0,0)
      {{\bfseries\color{fort}À retenir.} #1};
  \end{tikzpicture}\par\medskip}
\newcommand{\astuce}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=etoile, line width=.8pt, rounded corners=4pt, inner sep=8pt, text width=\linewidth-16pt, anchor=north west] at (0,0)
      {{\bfseries\color{encre}Astuce.} #1};
  \end{tikzpicture}\par\medskip}

% ── Fiche de cours (l'élève la garde pour réviser) ──────────────────────────
% Cadre rouge « Par cœur » : la leçon à savoir par cœur (définitions, règles, formules).
% Cadre vert « Méthode » : comment faire, étape par étape, pour réussir les exercices.
% Les cadres sont numérotés (Par cœur 1, Méthode 2…) : les fiches d'exercices y renvoient.
% Le mot du titre dit ce qu'est le cadre : la fiche reste claire imprimée en noir et blanc.
\RequirePackage[most]{tcolorbox}
\definecolor{rougecours}{RGB}{196,30,42}
\definecolor{rougepale}{RGB}{253,236,236}
\definecolor{vertcours}{RGB}{21,128,61}
\definecolor{vertpale}{RGB}{229,246,235}
\tcbset{taleemcours/.style={enhanced, breakable, arc=3pt, boxrule=.8pt, leftrule=4pt, left=8pt, right=8pt,
  top=2pt, bottom=6pt, fonttitle=\bfseries\taleem@titre, colbacktitle=white, titlerule=0pt, coltext=encre,
  before skip=10pt, after skip=10pt, toptitle=5pt, bottomtitle=0pt}}
\DeclareTColorBox[auto counter]{lecon}{o}{taleemcours, colframe=rougecours, coltitle=rougecours, colback=white,
  title={Par cœur \thetcbcounter\IfValueT{#1}{\enspace·\enspace #1}}}
\DeclareTColorBox[auto counter]{methode}{o}{taleemcours, colframe=vertcours, coltitle=vertcours, colback=white,
  title={Méthode \thetcbcounter\IfValueT{#1}{\enspace·\enspace #1}}}
% Un exemple résolu, dans une méthode : \exemple{…}
\newcommand{\exemple}[1]{%
  \par\smallskip\noindent\begin{tcolorbox}[enhanced, colback=white, colframe=vertcours!70, boxrule=0.6pt,
    borderline={0.6pt}{0pt}{vertcours!70, dashed}, frame hidden, arc=3pt, left=6pt, right=6pt, top=4pt, bottom=4pt]
    {\bfseries\color{vertcours}Exemple.} #1
  \end{tcolorbox}}
% Les étapes d'une méthode : \begin{etapes} \item … \end{etapes}
\newlist{etapes}{enumerate}{1}
\newcommand{\taleemetape}[1]{{\fboxsep=1.6pt\fcolorbox{vertcours}{white}{\makebox[1.1em]{\color{vertcours}\small\bfseries #1}}}}
\setlist[etapes]{label={\taleemetape{\arabic*}}, leftmargin=*, itemsep=4pt, topsep=4pt}
% En haut de la fiche de cours : à quoi servent les couleurs.
\newcommand{\legende}{%
  \par\noindent{\small
  \tikz[baseline=-0.6ex]\draw[rougecours, line width=1.2pt, rounded corners=1.5pt] (0,-0.17) rectangle (0.5,0.17);~\textbf{Par cœur} : la leçon, à savoir par cœur.\hfill
  \tikz[baseline=-0.6ex]\draw[vertcours, line width=1.2pt, rounded corners=1.5pt] (0,-0.17) rectangle (0.5,0.17);~\textbf{Méthode} : comment faire les exercices.}\par\medskip}

% ── Jeux ────────────────────────────────────────────────────────────────────
\NewDocumentEnvironment{jeu}{m m}{%
  \par\medskip\noindent{\bfseries\Large\color{fort}#1}\enspace\tikz[baseline=-.6ex]\draw[fort, line width=1pt] (0,0) -- (1.6,0);
  \par\smallskip{\itshape #2}\par\medskip
}{\par\medskip}

% ── Bilan ───────────────────────────────────────────────────────────────────
\newcommand{\visage}[1]{% 1 content, 2 moyen, 3 pas content
  \tikz[baseline=-0.6ex, scale=0.32]{
    \draw[encre, line width=0.6pt, fill=\ifcase#1\or vertdoux\or orangedoux\or rougedoux\fi] (0,0) circle (1);
    \fill[encre] (-0.35,0.3) circle (0.1) (0.35,0.3) circle (0.1);
    \ifcase#1\or \draw[encre, line width=0.6pt] (-0.45,-0.25) .. controls (0,-0.7) .. (0.45,-0.25);
    \or \draw[encre, line width=0.6pt] (-0.4,-0.4) -- (0.4,-0.4);
    \or \draw[encre, line width=0.6pt] (-0.45,-0.55) .. controls (0,-0.15) .. (0.45,-0.55);\fi}}
\newcommand{\bilan}{%
  \if@corrige\else
  \if@paysage % une seule ligne : la fiche couchée tient sur une page
  \par\vfill\noindent{\small\textbf{Comment ça s'est passé ?}\enspace Entoure.\hfill\visage{1}~J'ai réussi seul\hfill\visage{2}~Avec un peu d'aide\hfill\visage{3}~C'était difficile}\par
  \else
  \par\vfill\needspace{4\baselineskip}
  {\color{trait}\rule{\linewidth}{0.4pt}}\par
  \textbf{Comment ça s'est passé ?}\quad Entoure.\par\smallskip
  \visage{1}~J'ai réussi seul\hfill\visage{2}~Avec un peu d'aide\hfill\visage{3}~C'était difficile\par
  \fi\fi}
\endinput
