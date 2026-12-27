% taleem.cls : les fiches papier de Taleem (aide aux devoirs).
% Compiler avec tectonic (XeTeX) : `tectonic fiche.tex`.
%
% Options : primaire | college | lycee  (taille du texte et place pour écrire)
%           corrige                     (en-tête « Corrigé, pour le bénévole »)
%           aeree                       (gros caractères, plus d'espace : élève qui en a besoin)
%           maths | francais | histoire | sciences | langues | gestion
%                                       (la couleur de la fiche ; sinon indigo)
%
% Couleurs douces, choisies pour rester lisibles imprimées en noir et blanc : les aplats
% sont clairs (gris pâle en N&B) et le texte reste foncé.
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

\newif\if@primaire \newif\if@lycee \newif\if@corrige \newif\if@aeree
\DeclareOption{primaire}{\@primairetrue}
\DeclareOption{college}{}
\DeclareOption{lycee}{\@lyceetrue}
\DeclareOption{corrige}{\@corrigetrue}
\DeclareOption{aeree}{\@aereetrue}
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
\usetikzlibrary{calc, shapes.geometric, patterns}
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
    % À droite du cadre, un carré blanc de 22 mm reçoit le QR code de la fiche, apposé à la
    % publication (outils/codefiche.mjs) : ne rien y mettre.
    \node[anchor=north west, fill=pale, rounded corners=6pt, inner xsep=10pt, inner ysep=8pt,
          text width=\linewidth-20pt-26mm, minimum height=28mm] (t) at (0,0) {%
        {\small\bfseries\color{fort}#4 · #2\hfill\mdseries\color{encre}Date : \rule{30mm}{0.4pt}}\\[4pt]
        {\Large\bfseries\color{encre}#3}\\[3pt]
        \if@corrige
          {\large\bfseries\color{fort}Corrigé, pour le bénévole}\quad{\small #1}
        \else
          {\large Prénom : \textbf{#1}}
        \fi};
    \fill[fort] ([yshift=-4pt]t.north west) rectangle ([xshift=4pt, yshift=4pt]t.south west);
    \fill[pale, rounded corners=6pt] ($(t.north east)+(-8pt,0)$) rectangle ($(t.south east)+(26mm,0)$);
    \fill[white, rounded corners=3pt] ($(t.north east)+(1mm,-3mm)$) rectangle ($(t.north east)+(23mm,-25mm)$);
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
    \node[fill=pale, rounded corners=4pt, inner xsep=10pt, inner ysep=7pt, text width=\linewidth-20pt, anchor=north west] (r) at (0,0)
      {{\bfseries\color{fort}Rappel.} #1};
    \fill[fort] ([yshift=-3pt]r.north west) rectangle ([xshift=3pt, yshift=3pt]r.south west);
  \end{tikzpicture}\par\medskip}

% Fiche Découverte : \minute{2:10} (sans l'espace français avant « : », jamais coupé), et
% l'encadré de la vidéo, \regarde{Titre}{Chaîne}{youtu.be/…}{les passages}.
\newcommand{\minute}[1]{\mbox{\XeTeXinterchartokenstate=0 #1}}
\newcommand{\regarde}[4]{%
  \par\noindent\begin{tikzpicture}
    \node[fill=pale, rounded corners=4pt, inner xsep=10pt, inner ysep=7pt, text width=\linewidth-20pt, anchor=north west] (r) at (0,0)
      {{\bfseries\color{fort}Regarde d'abord} «~#1~», de la chaîne #2\\[2pt]
       {\bfseries Passages :} #4\\[2pt]
       {\bfseries Lien :} \mbox{#3}};
    \fill[fort] ([yshift=-3pt]r.north west) rectangle ([xshift=3pt, yshift=3pt]r.south west);
  \end{tikzpicture}\par\medskip}

% L'histoire de la fiche, dans son cadre : \histoire{…} ou \histoire[Le dénouement]{…}. Contour
% en tirets, sans fond : on la distingue des consignes, même imprimée en noir et blanc.
\newcommand{\histoire}[2][L'histoire]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=fort, dashed, line width=0.8pt, rounded corners=4pt, inner xsep=10pt, inner ysep=7pt, text width=\linewidth-21pt, anchor=north west] at (0,0)
      {{\bfseries\color{fort}#1.} \itshape #2};
  \end{tikzpicture}\par\medskip}

% ── Les dessins (fiches Découverte, et toute fiche qui en a besoin) ─────────
% Des dessins prêts, tous dans un carré de 2 × 2 centré en (0,0), trait foncé et teinte de la
% matière : \pic {planete}; \pic[scale=.6] at (2,1) {etoile}; Le personnage prend une humeur :
% \pic {perso=pense}; (neutre, content, etonne, pense, montre, dort). Planche : latex/exemples/dessins.tex.
\usetikzlibrary{decorations.pathmorphing, arrows.meta}
\tikzset{
  every pic/.append style={transform shape},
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

% Ce qui doit rester sur la même page : une question et son schéma.
\newenvironment{bloc}{\par\noindent\begin{minipage}{\linewidth}\setlength{\parskip}{4pt}}{\end{minipage}\par\medskip}

% Un encadré « À retenir » (mémo) et un « Astuce » (moyen de retenir), mêmes couleurs.
\newcommand{\retenir}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[draw=fort, line width=0.8pt, fill=pale!50, rounded corners=4pt, inner sep=8pt, text width=\linewidth-18pt, anchor=north west] at (0,0)
      {{\bfseries\color{fort}À retenir.} #1};
  \end{tikzpicture}\par\medskip}
\newcommand{\astuce}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[fill=etoile!18, rounded corners=4pt, inner sep=8pt, text width=\linewidth-16pt, anchor=north west] at (0,0)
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
\tcbset{taleemcours/.style={enhanced, breakable, arc=4pt, boxrule=1.6pt, left=8pt, right=8pt,
  top=6pt, bottom=6pt, fonttitle=\bfseries\taleem@titre, coltitle=white, coltext=encre,
  before skip=10pt, after skip=10pt, toptitle=2pt, bottomtitle=2pt}}
\DeclareTColorBox[auto counter]{lecon}{o}{taleemcours, colframe=rougecours, colback=rougepale,
  title={Par cœur \thetcbcounter\IfValueT{#1}{\enspace·\enspace #1}}}
\DeclareTColorBox[auto counter]{methode}{o}{taleemcours, colframe=vertcours, colback=vertpale,
  title={Méthode \thetcbcounter\IfValueT{#1}{\enspace·\enspace #1}}}
% Un exemple résolu, dans une méthode : \exemple{…}
\newcommand{\exemple}[1]{%
  \par\smallskip\noindent\begin{tcolorbox}[enhanced, colback=white, colframe=vertcours!70, boxrule=0.6pt,
    borderline={0.6pt}{0pt}{vertcours!70, dashed}, frame hidden, arc=3pt, left=6pt, right=6pt, top=4pt, bottom=4pt]
    {\bfseries\color{vertcours}Exemple.} #1
  \end{tcolorbox}}
% Les étapes d'une méthode : \begin{etapes} \item … \end{etapes}
\newlist{etapes}{enumerate}{1}
\newcommand{\taleemetape}[1]{{\fboxsep=1.6pt\colorbox{vertcours}{\makebox[1.1em]{\color{white}\small\bfseries #1}}}}
\setlist[etapes]{label={\taleemetape{\arabic*}}, leftmargin=*, itemsep=4pt, topsep=4pt}
% En haut de la fiche de cours : à quoi servent les couleurs.
\newcommand{\legende}{%
  \par\noindent{\small
  \tikz[baseline=-0.6ex]\draw[rougecours, fill=rougepale, line width=1.2pt, rounded corners=1.5pt] (0,-0.17) rectangle (0.5,0.17);~\textbf{Par cœur} : la leçon, à savoir par cœur.\hfill
  \tikz[baseline=-0.6ex]\draw[vertcours, fill=vertpale, line width=1.2pt, rounded corners=1.5pt] (0,-0.17) rectangle (0.5,0.17);~\textbf{Méthode} : comment faire les exercices.}\par\medskip}

% ── Jeux ────────────────────────────────────────────────────────────────────
\NewDocumentEnvironment{jeu}{m m}{%
  \par\medskip\noindent\tikz\node[fill=pale, rounded corners=4pt, inner xsep=8pt, inner ysep=5pt, font=\bfseries\Large, text=fort]{#1};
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
  \par\vfill\needspace{4\baselineskip}
  {\color{trait}\rule{\linewidth}{0.4pt}}\par
  \textbf{Comment ça s'est passé ?}\quad Entoure.\par\smallskip
  \visage{1}~J'ai réussi seul\hfill\visage{2}~Avec un peu d'aide\hfill\visage{3}~C'était difficile\par
  \fi}
\endinput
