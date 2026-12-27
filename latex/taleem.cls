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
