% taleem.cls : les fiches papier de Taleem (aide aux devoirs).
% Compiler avec tectonic (XeTeX) : `tectonic fiche.tex`.
%
% Options : primaire | college | lycee  (taille du texte et place pour écrire)
%           corrige                     (en-tête « Corrigé, pour le bénévole »)
%
% En-tête :     \fiche{Prénom}{Classe}{Titre}{Matière}
% Exercices :   \begin{exo}[Titre court]{2} … \end{exo}   (le 2 = difficulté de 1 à 3 étoiles)
% Pour écrire : \lignes{4}  \seyes{3}  \carreaux{5cm}  \cadre{3cm}
% Fin :         \bilan      (l'élève dit comment ça s'est passé)
% Jeux :        \begin{jeu}{Titre}{Règle} … \end{jeu}, et TikZ pour les grilles.
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{taleem}[2026/12/07 Fiches Taleem]

\newif\if@primaire \newif\if@lycee \newif\if@corrige
\DeclareOption{primaire}{\@primairetrue}
\DeclareOption{college}{}
\DeclareOption{lycee}{\@lyceetrue}
\DeclareOption{corrige}{\@corrigetrue}
\ProcessOptions\relax

\if@primaire
  \LoadClass[12pt]{article}
\else
  \LoadClass[11pt]{article}
\fi

\RequirePackage[a4paper, margin=16mm, top=14mm, bottom=16mm]{geometry}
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
\setlength{\parindent}{0pt}
\setlength{\parskip}{4pt}

% Couleurs : imprimées en noir et blanc le plus souvent, donc des gris sûrs.
\definecolor{encre}{RGB}{20,30,56}
\definecolor{stylo}{RGB}{35,72,184}
\definecolor{trait}{gray}{0.55}
\definecolor{fond}{gray}{0.93}
\definecolor{seyes}{RGB}{150,140,200}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyfoot[L]{\footnotesize\color{trait}Taleem · aide aux devoirs}
\fancyfoot[R]{\footnotesize\color{trait}\thepage/\pageref{LastPage}}

% ── En-tête ─────────────────────────────────────────────────────────────────
\newcommand{\fiche}[4]{%
  \thispagestyle{fancy}%
  \begin{tikzpicture}
    \node[anchor=north west, inner sep=0] at (0,0) {%
      \begin{minipage}{\linewidth}
        {\small\color{trait}#4 · #2\hfill Date : \rule{30mm}{0.4pt}}\\[3pt]
        {\Large\bfseries\color{encre}#3}\\[2pt]
        \if@corrige
          {\large\bfseries Corrigé, pour le bénévole}\quad{\small #1}
        \else
          {\large Prénom : \textbf{#1}}
        \fi
      \end{minipage}};
  \end{tikzpicture}\par
  \vspace{2pt}{\color{trait}\rule{\linewidth}{0.6pt}}\par\vspace{6pt}%
}

% ── Exercices ───────────────────────────────────────────────────────────────
\newcounter{exo}
\newcommand{\etoiles}[1]{%
  \foreach \i in {1,...,3}{%
    \ifnum\i>#1\relax\tikz[baseline=-0.6ex]\node[star, star points=5, draw=trait, inner sep=1.6pt]{};%
    \else\tikz[baseline=-0.6ex]\node[star, star points=5, draw=encre, fill=encre, inner sep=1.6pt]{};\fi}}
\NewDocumentEnvironment{exo}{o m}{%
  \needspace{6\baselineskip}%
  \stepcounter{exo}\par\medskip
  {\bfseries\large Exercice \theexo\IfValueT{#1}{ : #1}}\hfill\etoiles{#2}\par\smallskip
}{\par\medskip}

% Listes de questions : a), b), c)
\setlist[enumerate,1]{label=\alph*), leftmargin=*, itemsep=6pt}

% ── Place pour écrire ───────────────────────────────────────────────────────
\newcommand{\lignes}[1]{%
  \par\begin{tikzpicture}
    \foreach \i in {1,...,#1}{\draw[trait, line width=0.3pt] (0,-\i*0.9) -- (\linewidth-1pt,-\i*0.9);}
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

% Une case à remplir dans le texte : \case ou \case[2cm]
\newcommand{\case}[1][12mm]{\tikz[baseline=-0.8ex]\draw[encre, line width=0.5pt] (0,-0.25) rectangle (#1,0.35);}

% Un encadré « Rappel » (court : la fiche n'est pas un cours).
\newcommand{\rappel}[1]{%
  \par\noindent\begin{tikzpicture}
    \node[fill=fond, rounded corners=3pt, inner sep=7pt, text width=\linewidth-14pt, anchor=north west] at (0,0)
      {\textbf{Rappel.} #1};
  \end{tikzpicture}\par\medskip}

% ── Jeux ────────────────────────────────────────────────────────────────────
\NewDocumentEnvironment{jeu}{m m}{%
  \par\medskip{\bfseries\Large #1}\par\smallskip{\itshape #2}\par\medskip
}{\par\medskip}

% ── Bilan ───────────────────────────────────────────────────────────────────
\newcommand{\visage}[1]{% 1 content, 2 moyen, 3 pas content
  \tikz[baseline=-0.6ex, scale=0.32]{
    \draw[encre, line width=0.6pt] (0,0) circle (1);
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
