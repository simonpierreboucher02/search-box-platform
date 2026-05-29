# LaTeX
## 6. Headers and Footers

### Overview
Les en-têtes et pieds de page (headers and footers) sont des éléments essentiels de la mise en page d'un document LaTeX. Ils permettent d'afficher des informations récurrentes telles que le numéro de page, le titre du document, le nom du chapitre ou de la section en cours, ainsi que le nom de l'auteur. La gestion de ces éléments en LaTeX repose sur le concept de style de page (`pagestyle`), qui définit le contenu et la disposition des en-têtes et pieds de page pour l'ensemble du document ou pour des pages spécifiques.

### Core Concepts
Le système de mise en page de LaTeX distingue le corps du texte des zones réservées aux en-têtes et pieds de page. La commande `\pagestyle{style}` permet de définir le style global du document, tandis que `\thispagestyle{style}` modifie uniquement le style de la page courante. Les styles de page standard incluent `empty`, `plain`, `headings` et `myheadings`.

#### Exemples de styles de page de base

Voici des exemples d'utilisation des styles de page par défaut de LaTeX:

```latex
\documentclass{article}
\usepackage{lipsum} % Pour générer du texte factice

\begin{document}

\pagestyle{plain}
\section*{Page Style: Plain}
\lipsum[1-2]

\clearpage
\pagestyle{empty}
\section*{Page Style: Empty}
\lipsum[3-4]

\clearpage
\pagestyle{headings}
\section*{Page Style: Headings}
\lipsum[5-6]

\clearpage
\pagestyle{myheadings}
\markright{Mon titre personnalisé}
\section*{Page Style: Myheadings}
\lipsum[7-8]

\end{document}
```

### Terminology
Dans le contexte de LaTeX, plusieurs termes clés sont essentiels pour comprendre la gestion des en-têtes et pieds de page. L'**en-tête** (Header) désigne la zone supérieure de la page, située au-dessus du corps du texte, tandis que le **pied de page** (Footer) est la zone inférieure, en dessous du contenu principal. Le **style de page** (Page Style) représente la configuration globale qui détermine le contenu et l'apparence de ces éléments pour l'ensemble du document ou pour des pages spécifiques. Enfin, les **marques** (Marks) sont des variables internes utilisées par LaTeX pour stocker dynamiquement des informations telles que les titres de chapitres ou de sections, permettant leur affichage automatique dans les en-têtes et pieds de page.

### Common Workflows
La configuration des en-têtes et pieds de page en LaTeX suit un flux de travail structuré, qui varie en fonction du niveau de personnalisation souhaité. Pour des documents simples, les styles de page intégrés à LaTeX (`empty`, `plain`, `headings`, `myheadings`) peuvent être suffisants et sont activés via la commande `\pagestyle{style}` dans le préambule ou `\thispagestyle{style}` pour une page spécifique.

Pour une personnalisation plus poussée, l'utilisation de packages spécialisés est indispensable. Le flux de travail typique avec `fancyhdr` [1] [3] comprend les étapes suivantes :

1.  **Chargement du package** : Inclure `\usepackage{fancyhdr}` dans le préambule du document.
2.  **Définition du style de page** : Appliquer le style `fancy` avec `\pagestyle{fancy}`.
3.  **Initialisation** : Effacer les configurations par défaut avec `\fancyhf{}` pour partir d'une base propre.
4.  **Configuration des en-têtes et pieds de page** : Utiliser les commandes `\fancyhead` et `\fancyfoot` avec les spécificateurs de position (L, C, R pour gauche, centre, droite ; E, O pour pages paires, impaires) pour définir le contenu des différentes zones.
5.  **Ajustement des règles** : Définir l'épaisseur des lignes de séparation (règles) sous l'en-tête et au-dessus du pied de page avec `\renewcommand{\headrulewidth}{...}` et `\renewcommand{\footrulewidth}{...}`.
6.  **Gestion de la hauteur de l'en-tête** : Ajuster `\headheight` si le contenu de l'en-tête dépasse la hauteur par défaut, afin d'éviter les avertissements de compilation et les problèmes de mise en page.

Ce processus permet de créer des en-têtes et pieds de page sophistiqués, adaptés aux exigences spécifiques de chaque document.

### Major Tools and Packages
L'écosystème LaTeX propose plusieurs packages pour étendre les fonctionnalités de base concernant les en-têtes et pieds de page. Le choix du package dépend souvent de la classe de document utilisée et de la complexité des personnalisations requises.

| Package | Description | Cas d'usage recommandé |
| :--- | :--- | :--- |
| **fancyhdr** | Le package le plus populaire et polyvalent. Il offre un contrôle fin sur le contenu, les lignes de séparation et la gestion des pages paires/impaires. | Documents standards (`article`, `report`, `book`) nécessitant une personnalisation avancée. |
| **scrlayer-scrpage** | Une alternative moderne et puissante, conçue pour s'intégrer parfaitement avec les classes KOMA-Script. | Documents utilisant les classes KOMA-Script (`scrartcl`, `scrreprt`, `scrbook`). |
| **titleps** | Un package offrant une approche en une seule étape pour la gestion des marques et des styles de page. | Souvent utilisé en conjonction avec le package `titlesec` pour une gestion unifiée des titres et des en-têtes. |

### Important Commands
La manipulation des en-têtes et pieds de page repose sur un ensemble de commandes fondamentales, qu'elles soient natives à LaTeX ou fournies par des packages spécifiques comme `fancyhdr`.

| Commande | Description |
| :--- | :--- |
| `\pagestyle{style}` | Définit le style de page pour le document entier à partir de la page courante. |
| `\thispagestyle{style}` | Définit le style de page pour la page courante uniquement, souvent utilisé pour les pages de titre ou de début de chapitre. |
| `\pagenumbering{style}` | Définit le style de numérotation des pages (ex: `arabic`, `roman`, `Roman`, `alph`, `Alph`). |
| `\fancyhead[positions]{content}` | Définit le contenu de l'en-tête avec le package `fancyhdr`, en spécifiant les positions souhaitées. |
| `\fancyfoot[positions]{content}` | Définit le contenu du pied de page avec le package `fancyhdr`, en spécifiant les positions souhaitées. |
| `\fancyhf{}` | Efface tous les en-têtes et pieds de page existants, une étape recommandée avant de définir de nouvelles configurations avec `fancyhdr`. |

#### Exemple d'utilisation de `fancyhdr`

Voici un exemple de configuration avancée des en-têtes et pieds de page avec le package `fancyhdr` [1] [3].

```latex
\documentclass{article}
\usepackage{fancyhdr}
\usepackage{lipsum} % Pour générer du texte factice

% Configuration de fancyhdr
\pagestyle{fancy}
\fancyhf{} % Efface tous les en-têtes et pieds de page par défaut
\fancyhead[L]{Mon Document LaTeX} % En-tête gauche
\fancyhead[R]{\thesection. \leftmark} % En-tête droit: numéro de section et titre
\fancyfoot[C]{Page \thepage} % Pied de page centré avec numéro de page
\renewcommand{\headrulewidth}{0.4pt} % Épaisseur de la ligne d'en-tête
\renewcommand{\footrulewidth}{0.4pt} % Épaisseur de la ligne de pied de page

% Ajustement de la hauteur de l'en-tête si nécessaire
\setlength{\headheight}{14.5pt}

\begin{document}

\section{Introduction}
\lipsum[1-2]

\section{Méthodologie}
\lipsum[3-4]

\subsection{Collecte de données}
\lipsum[5-6]

\end{document}
```

### Configuration Options
Les options de configuration varient selon le package utilisé. Avec `fancyhdr`, le positionnement du contenu s'effectue via un système de coordonnées basé sur des lettres. Ces lettres peuvent être combinées pour cibler des zones spécifiques, par exemple `RO,LE` pour la droite sur les pages impaires et la gauche sur les pages paires.

| Code | Signification | Description |
| :--- | :--- | :--- |
| **E** | Even | Cible les pages paires (généralement les pages de gauche dans un document recto-verso). |
| **O** | Odd | Cible les pages impaires (généralement les pages de droite dans un document recto-verso). |
| **L** | Left | Positionne le contenu dans la zone gauche de l'en-tête ou du pied de page. |
| **C** | Center | Positionne le contenu dans la zone centrale de l'en-tête ou du pied de page. |
| **R** | Right | Positionne le contenu dans la zone droite de l'en-tête ou du pied de page. |
| **H** | Header | Spécifie que la configuration s'applique à l'en-tête. |
| **F** | Footer | Spécifie que la configuration s'applique au pied de page. |

### Best Practices
Pour garantir une mise en page professionnelle et éviter les problèmes de compilation, plusieurs bonnes pratiques doivent être observées. Il est fortement recommandé de toujours effacer les configurations par défaut en utilisant la commande `\fancyhf{}` avant de définir de nouveaux en-têtes et pieds de page. De plus, l'utilisation de `\thispagestyle{empty}` ou `\thispagestyle{plain}` sur les pages de titre ou les débuts de chapitre permet d'éviter l'affichage d'en-têtes redondants ou inesthétiques.

La cohérence visuelle est également cruciale. Elle peut être assurée en ajustant l'épaisseur des lignes de séparation via les commandes `\headrulewidth` et `\footrulewidth`. Enfin, il est impératif de gérer correctement la hauteur de l'en-tête en ajustant la longueur `\headheight` pour éviter les avertissements de compilation et les chevauchements de texte, particulièrement lorsque l'en-tête contient plusieurs lignes ou des images.

### Common Mistakes
Plusieurs erreurs courantes peuvent compromettre la qualité de la mise en page. L'une des plus fréquentes est l'oubli d'augmenter la valeur de `\headheight` lors de l'utilisation d'en-têtes sur plusieurs lignes ou contenant des images. Cette omission provoque des avertissements LaTeX et des chevauchements inesthétiques entre l'en-tête et le corps du texte.

Une autre erreur classique consiste à ne pas prendre en compte la différence entre les pages paires et impaires dans les documents configurés en recto-verso (option `twoside`). Cela peut conduire à des numéros de page ou des titres mal positionnés par rapport à la reliure. Enfin, la redéfinition des marques (telles que `\chaptermark` ou `\sectionmark`) avant d'avoir appelé la commande `\pagestyle{fancy}` est une erreur subtile qui empêche la prise en compte correcte des personnalisations.

### Advanced Techniques
Pour les documents complexes, des techniques avancées permettent un contrôle encore plus fin. La création d'en-têtes conditionnels est possible grâce à des commandes telles que `\iftopfloat` ou `\iffloatpage` (fournies par les versions récentes de `fancyhdr`), qui permettent de modifier ou de supprimer les en-têtes sur les pages contenant uniquement des figures ou des tableaux (float pages).

La gestion de marques multiples est une autre technique puissante, facilitée par le package `extramarks`. Ce dernier permet de gérer des marques supplémentaires, ce qui s'avère particulièrement utile pour les documents de type dictionnaire ou annuaire nécessitant l'affichage de la première et de la dernière section présentes sur une même page. Enfin, la création de styles de page personnalisés via la commande `\fancypagestyle{nom}{configuration}` offre la flexibilité d'appliquer des configurations spécifiques à certaines parties du document, indépendamment du style global.

### Real-world Usage
Dans la rédaction de thèses, de rapports techniques ou de livres, les en-têtes sont souvent configurés pour afficher le titre du chapitre sur les pages paires (à gauche) et le titre de la section sur les pages impaires (à droite, avec le numéro de page positionné vers l'extérieur. Les pieds de page peuvent contenir des informations de version, des mentions de confidentialité ou le nom de l'auteur.

### Professional Recommendations
Pour les documents professionnels, la sobriété est de mise. Évitez de surcharger les en-têtes et pieds de page avec trop d'informations. Privilégiez une typographie distincte (par exemple, petites capitales ou italique) pour différencier les éléments de navigation du corps du texte. Si vous utilisez les classes KOMA-Script, préférez `scrlayer-scrpage` à `fancyhdr` pour une meilleure intégration.

### Ecosystem Integrations
Les packages de gestion des en-têtes s'intègrent étroitement avec les classes de documents (standard, KOMA-Script, memoir) et les packages de structuration (`titlesec`, `tocloft`). Le package `geometry` est souvent utilisé conjointement pour ajuster les marges et l'espace alloué aux en-têtes (`headheight`, `headsep`).

### References
[1] Overleaf, "Headers and footers", https://www.overleaf.com/learn/latex/Headers_and_footers
[2] Wikibooks, "LaTeX/Customizing Page Headers and Footers", https://en.wikibooks.org/wiki/LaTeX/Customizing_Page_Headers_and_Footers
[3] Pieter van Oostrum, "The fancyhdr and extramarks packages", CTAN, https://ctan.org/pkg/fancyhdr