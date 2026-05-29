# LaTeX
## 15. Scientific Writing

### Overview

LaTeX est un système de préparation de documents de haute qualité, largement reconnu comme la norme de facto pour la communication et la publication de documents scientifiques dans de nombreux domaines académiques, tels que les mathématiques, l'informatique, l'ingénierie, la physique, la chimie, la biologie et l'économie [1] [2]. Développé par Leslie Lamport en 1984, il est basé sur le système de composition TeX de Donald Knuth [2]. Contrairement aux traitements de texte WYSIWYG (What You See Is What You Get), LaTeX est un système de balisage où l'auteur se concentre sur le contenu et la structure logique du document, laissant LaTeX gérer la mise en page et la typographie de manière professionnelle [3].

Les avantages de LaTeX pour la rédaction scientifique sont nombreux. Il offre une **stabilité** et une **réutilisabilité** exceptionnelles des fichiers, permettant de compiler des documents anciens sans problème et de réutiliser des extraits de code [2]. Sa nature **open-source** et sa **compatibilité multiplateforme** (Linux, Windows, macOS) garantissent une accessibilité étendue et évitent les problèmes de formatage rencontrés avec d'autres logiciels [2]. La **qualité typographique** des documents produits est très élevée, ce qui est crucial pour les publications scientifiques [2]. De plus, LaTeX excelle dans la gestion des **hyperliens, des références croisées, des citations et des bibliographies**, avec des outils puissants comme `biblatex` et `cleveref` [2]. Il est également bien adapté au **travail collaboratif** via des systèmes de contrôle de version comme Git, ou des plateformes en ligne comme Overleaf [1] [2].

Cependant, LaTeX présente également des inconvénients. La **courbe d'apprentissage** peut être abrupte pour les novices, en particulier ceux qui ne sont pas familiers avec les langages de balisage ou de programmation [2]. Ce n'est pas un éditeur WYSIWYG, ce qui signifie qu'il faut compiler le code pour visualiser le résultat final, ce qui peut être frustrant pour les documents très graphiques ou les grands documents nécessitant plusieurs compilations [2]. Le **débogage** des erreurs peut être difficile en raison de messages d'erreur cryptiques [2]. Enfin, la gestion des **tableaux et des figures** peut être complexe, bien que des outils externes et des packages dédiés puissent faciliter ces tâches [2].

### Core Concepts

La rédaction scientifique avec LaTeX repose sur plusieurs concepts fondamentaux :

*   **Classes de document (`\documentclass`)** : Elles définissent la structure globale du document (par exemple, `article`, `report`, `book`, `beamer` pour les présentations) et influencent la mise en page par défaut [3]. Des options peuvent être passées entre crochets (par exemple, `[12pt, twocolumn]`) pour personnaliser la taille de la police ou le nombre de colonnes.
*   **Packages (`\usepackage`)** : Les packages étendent les fonctionnalités de LaTeX, ajoutant des commandes et des environnements pour des tâches spécifiques comme la composition mathématique (`amsmath`), l'inclusion d'images (`graphicx`), la gestion des bibliographies (`biblatex`), ou l'amélioration de la typographie (`microtype`) [2] [4]. Ils sont inclus dans le préambule du document.
*   **Environnements (`\begin{environnement}`...`\end{environnement}`)** : Les environnements sont utilisés pour appliquer un formatage ou une structure spécifique à un bloc de texte. Des exemples courants incluent `document`, `abstract`, `figure`, `table`, `itemize`, `enumerate`, `equation` [3].
*   **Commandes** : Les commandes LaTeX commencent par une barre oblique inverse (`\`) et effectuent des actions spécifiques, comme `\section` pour créer une nouvelle section, `\cite` pour insérer une citation, ou `\textbf` pour mettre du texte en gras [3]. Elles peuvent prendre des arguments obligatoires (entre accolades `{}`) et optionnels (entre crochets `[]`).
*   **Préambule** : La partie du document avant `\begin{document}` où sont définies la classe du document, les packages utilisés, et les configurations globales.

### Terminology

| Terme | Description |
| :---- | :---------- |
| **LaTeX** | Système de préparation de documents basé sur TeX, utilisé pour la composition de documents scientifiques et techniques. |
| **TeX** | Langage de composition de texte de bas niveau créé par Donald Knuth, sur lequel LaTeX est construit. |
| **CTAN** | The Comprehensive TeX Archive Network, un vaste dépôt de packages, de classes de documents et d'outils LaTeX. |
| **Overleaf** | Éditeur LaTeX collaboratif en ligne, facilitant la rédaction et la publication de documents scientifiques. |
| **BibTeX/BibLaTeX** | Outils de gestion bibliographique pour LaTeX, permettant de formater automatiquement les citations et les listes de références. BibLaTeX est une version plus moderne et flexible de BibTeX. |
| **PGF/TikZ** | Packages LaTeX pour la création de graphiques vectoriels, de diagrammes et de figures complexes directement dans LaTeX. |
| **WYSIWYG** | Acronyme de "What You See Is What You Get", désignant un éditeur où le rendu visuel correspond exactement à l'impression finale. LaTeX n'est pas un éditeur WYSIWYG. |
| **Typesetting** | Processus de composition du texte et de mise en page pour la publication. |

### Architecture when applicable

L'architecture d'un document LaTeX pour la rédaction scientifique est modulaire et hiérarchique. Un document typique est structuré comme suit :

1.  **Préambule** :
    *   `\documentclass{article}` (ou `report`, `book`, etc.) : Définit le type de document.
    *   `\usepackage{package_name}` : Charge les packages nécessaires (par exemple, `amsmath`, `graphicx`, `biblatex`).
    *   Définitions personnalisées, macros, et configurations globales.
2.  **Corps du document** (`\begin{document}`...`\end{document}`) :
    *   `\title`, `\author`, `\date` : Informations sur le titre, l'auteur et la date.
    *   `\maketitle` : Génère la page de titre.
    *   `\begin{abstract}`...`\end{abstract}` : Contient le résumé du document.
    *   `\tableofcontents` : Génère la table des matières.
    *   **Sections et sous-sections** (`\section`, `\subsection`, `\subsubsection`) : Structure le contenu principal.
    *   **Contenu textuel** : Paragraphes, listes, etc.
    *   **Éléments flottants** (`figure`, `table`) : Contiennent des images et des tableaux, avec des légendes (`\caption`) et des étiquettes (`\label`) pour les références croisées.
    *   **Équations** (`equation`, `align`, etc.) : Pour la composition mathématique.
    *   **Citations** (`\cite`) et **bibliographie** (`\printbibliography` avec `biblatex` ou `\bibliography` avec BibTeX).
    *   **Annexes** (`\appendix`) : Contenu supplémentaire.

Cette structure permet une séparation claire entre le contenu et la présentation, facilitant la gestion de documents complexes et la réutilisation de composants.

### Common Workflows

Le workflow typique pour la rédaction scientifique avec LaTeX implique plusieurs étapes :

1.  **Configuration initiale** :
    *   Choisir un éditeur LaTeX (par exemple, TeXstudio, VS Code avec l'extension LaTeX Workshop, ou Overleaf pour une solution en ligne collaborative).
    *   Installer une distribution TeX (par exemple, TeX Live pour Linux/macOS, MiKTeX pour Windows) si vous travaillez localement.
    *   Créer un fichier `.tex` principal et éventuellement des fichiers séparés pour les chapitres, la bibliographie, etc.
2.  **Rédaction du contenu** :
    *   Écrire le texte en utilisant les commandes LaTeX pour la structure (sections, paragraphes), le formatage (gras, italique), les équations, les listes, etc.
    *   Utiliser des environnements pour les figures, les tableaux et les blocs de code.
3.  **Gestion des références** :
    *   Créer un fichier `.bib` (ou plusieurs) contenant les entrées bibliographiques au format BibTeX ou BibLaTeX.
    *   Citer les références dans le document `.tex` à l'aide de `\cite{key}`.
4.  **Compilation** :
    *   Compiler le document `.tex` en utilisant un moteur LaTeX (par exemple, `pdflatex`, `xelatex`, `lualatex`).
    *   Pour les documents avec bibliographie et références croisées, plusieurs passes de compilation sont souvent nécessaires (par exemple, `pdflatex -> bibtex/biber -> pdflatex -> pdflatex`).
5.  **Visualisation et révision** :
    *   Ouvrir le fichier PDF généré pour vérifier la mise en page et le contenu.
    *   Corriger les erreurs LaTeX et les fautes de frappe.
6.  **Collaboration et contrôle de version** :
    *   Utiliser Git pour le contrôle de version local ou collaboratif.
    *   Utiliser Overleaf pour la collaboration en temps réel.

### Major Tools and Packages

Voici une liste de quelques outils et packages majeurs pour la rédaction scientifique en LaTeX :

| Catégorie | Outil/Package | Description | Référence CTAN/GitHub |
| :-------- | :------------ | :---------- | :-------------------- |
| **Distributions TeX** | TeX Live | Distribution complète pour Unix, macOS, Windows. | [TUG TeX Live](https://www.tug.org/texlive/) |
| | MiKTeX | Distribution pour Windows, macOS, Linux avec installation à la volée des packages. | [MiKTeX](https://miktex.org/) |
| **Éditeurs LaTeX** | Overleaf | Éditeur LaTeX collaboratif en ligne. | [Overleaf](https://www.overleaf.com/) |
| | TeXstudio | IDE LaTeX multiplateforme avec de nombreuses fonctionnalités. | [TeXstudio](https://www.texstudio.org/) |
| | VS Code (avec LaTeX Workshop) | Éditeur de code populaire avec une extension LaTeX puissante. | [LaTeX Workshop](https://marketplace.visualstudio.com/items?itemName=James-Yu.latex-workshop) |
| **Composition mathématique** | `amsmath` | Fournit des environnements et des commandes pour des équations complexes. | [CTAN: amsmath](https://ctan.org/pkg/amsmath) |
| | `mathtools` | Améliorations et extensions d'amsmath. | [CTAN: mathtools](https://ctan.org/pkg/mathtools) |
| **Graphiques et figures** | `graphicx` | Pour inclure des images externes (JPEG, PNG, PDF). | [CTAN: graphicx](https://ctan.org/pkg/graphicx) |
| | `pgfplots` | Pour créer des graphiques 2D et 3D de haute qualité. | [CTAN: pgfplots](https://ctan.org/pkg/pgfplots) |
| | `tikz` | Pour créer des graphiques vectoriels et des diagrammes. | [CTAN: tikz](https://ctan.org/pkg/tikz) |
| **Tables** | `booktabs` | Améliore l'apparence des tableaux avec des règles horizontales professionnelles. | [CTAN: booktabs](https://ctan.org/pkg/booktabs) |
| | `multirow`, `multicol` | Pour les cellules de tableau s'étendant sur plusieurs lignes ou colonnes. | [CTAN: multirow](https://ctan.org/pkg/multirow) |
| **Références et bibliographie** | `biblatex` | Système de gestion bibliographique moderne et flexible. | [CTAN: biblatex](https://ctan.org/pkg/biblatex) |
| | `biber` | Backend recommandé pour `biblatex`. | [CTAN: biber](https://ctan.org/pkg/biber) |
| | `cleveref` | Pour des références croisées intelligentes (par exemple, "voir Figure 1" au lieu de "voir 1"). | [CTAN: cleveref](https://ctan.org/pkg/cleveref) |
| **Mise en page et typographie** | `geometry` | Pour personnaliser les marges et la taille de la page. | [CTAN: geometry](https://ctan.org/pkg/geometry) |
| | `microtype` | Améliore la typographie en ajustant l'espacement des caractères et des mots. | [CTAN: microtype](https://ctan.org/pkg/microtype) |
| | `caption` | Personnalise le formatage des légendes de figures et de tableaux. | [CTAN: caption](https://ctan.org/pkg/caption) |
| **Autres utilitaires** | `siunitx` | Pour la composition correcte des unités SI et des nombres. | [CTAN: siunitx](https://ctan.org/pkg/siunitx) |
| | `hyperref` | Crée des hyperliens dans le document PDF. | [CTAN: hyperref](https://ctan.org/pkg/hyperref) |
| | `enumitem` | Personnalise les listes (`itemize`, `enumerate`). | [CTAN: enumitem](https://ctan.org/pkg/enumitem) |

### Important Commands

Voici quelques commandes LaTeX essentielles pour la rédaction scientifique :

| Commande | Description | Exemple |
| :------- | :---------- | :------ |
| `\documentclass{class}` | Définit la classe du document. | `\documentclass{article}` |
| `\usepackage{package}` | Charge un package. | `\usepackage{amsmath}` |
| `\begin{env}`...`\end{env}` | Délimite un environnement. | `\begin{equation}`...`\end{equation}` |
| `\section{title}` | Crée une section. | `\section{Introduction}` |
| `\label{key}` | Définit une étiquette pour les références croisées. | `\label{sec:intro}` |
| `\ref{key}` | Référence une étiquette (numéro). | `Voir la section \ref{sec:intro}.` |
| `\cref{key}` (avec `cleveref`) | Référence une étiquette avec son type. | `Voir \cref{sec:intro}.` |
| `\cite{key}` | Insère une citation bibliographique. | `Selon Smith \cite{smith2020}.` |
| `\textbf{text}` | Met le texte en gras. | `\textbf{Important}` |
| `\textit{text}` | Met le texte en italique. | `\textit{Emphasis}` |
| `\emph{text}` | Met le texte en emphase (souvent italique). | `\emph{Emphasis}` |
| `\url{url}` | Formate une URL. | `\url{https://www.latex-project.org}` |
| `\includegraphics[options]{file}` | Inclut une image. | `\includegraphics[width=0.8\textwidth]{image.pdf}` |
| `\caption{text}` | Ajoute une légende à une figure ou un tableau. | `\caption{Figure de résultats}` |
| `\chapter{title}` | Crée un chapitre (pour les classes `book` et `report`). | `\chapter{Méthodologie}` |
| `\appendix` | Commence la section des annexes. | `\appendix` |
| `\input{file}` | Inclut le contenu d'un autre fichier `.tex`. | `\input{chapters/introduction.tex}` |
| `\newpage` | Force un saut de page. | `\newpage` |
| `\clearpage` | Force un saut de page et vide toutes les figures et tableaux flottants en attente. | `\clearpage` |

### Configuration Options

Les options de configuration en LaTeX sont généralement spécifiées dans le préambule du document ou lors du chargement des packages. Voici quelques exemples :

*   **Options de classe de document** : `\documentclass[12pt, a4paper, twoside]{article}`. Ici, `12pt` définit la taille de la police de base, `a4paper` le format du papier, et `twoside` une mise en page pour impression recto-verso.
*   **Options de package** : `\usepackage[utf8]{inputenc}` pour l'encodage des caractères, `\usepackage[T1]{fontenc}` pour l'encodage des polices, `\usepackage[french]{babel}` pour la césure et la typographie française, `\usepackage[backend=biber, style=numeric]{biblatex}` pour configurer `biblatex` avec le backend `biber` et un style de citation numérique.
*   **Paramètres personnalisés** : Utilisation de `\setlength` pour ajuster les longueurs (par exemple, `\setlength{\parindent}{0pt}` pour supprimer l'indentation des paragraphes) ou `\renewcommand` pour modifier des commandes existantes.

### Best Practices

1.  **Structure modulaire** : Pour les documents longs, divisez le contenu en plusieurs fichiers `.tex` (un par chapitre, un pour la bibliographie, etc.) et utilisez `\input{filename}` dans le fichier principal. Cela facilite la gestion et la collaboration.
2.  **Utilisation de packages appropriés** : N'hésitez pas à explorer et utiliser des packages pertinents pour vos besoins (voir la section "Major Tools and Packages"). CTAN est une excellente ressource [4].
3.  **Références croisées systématiques** : Utilisez `\label` et `\ref` (ou `\cref`) pour toutes les sections, figures, tableaux et équations. Cela garantit que les numéros sont toujours corrects, même si vous réorganisez le document.
4.  **Gestion bibliographique efficace** : Adoptez `biblatex` avec `biber` pour une gestion flexible et puissante de votre bibliographie. Apprenez à utiliser les différents styles de citation [2].
5.  **Code LaTeX propre et commenté** : Utilisez des commentaires (`%`) pour expliquer les parties complexes de votre code. Indentez votre code pour une meilleure lisibilité.
6.  **Compilation régulière** : Compilez votre document fréquemment pour détecter et corriger les erreurs tôt. Pour les documents avec bibliographie, n'oubliez pas les multiples passes de compilation.
7.  **Utilisation de modèles (templates)** : Pour les soumissions à des revues ou conférences, utilisez les modèles LaTeX officiels fournis. Overleaf propose une vaste collection de modèles [5].
8.  **Accessibilité** : Pensez à l'accessibilité de votre document. Par exemple, utilisez des balises sémantiques et assurez-vous que les figures ont des descriptions alternatives si nécessaire.

### Common Mistakes

1.  **Oublier les passes de compilation** : Ne pas compiler suffisamment de fois, surtout après des modifications de bibliographie ou de références croisées, peut entraîner des `??` ou des numéros incorrects.
2.  **Erreurs de syntaxe** : Fautes de frappe dans les commandes, accolades ou crochets non appariés, ou utilisation incorrecte des environnements. Les messages d'erreur LaTeX peuvent être difficiles à interpréter.
3.  **Conflits de packages** : Charger des packages incompatibles peut provoquer des erreurs. Lisez la documentation des packages pour éviter les conflits.
4.  **Mauvaise gestion des chemins de fichiers** : Les images ou les fichiers `.bib` ne sont pas trouvés car le chemin d'accès est incorrect.
5.  **Formatage manuel excessif** : Tenter de forcer la mise en page avec des sauts de ligne (`\\`) ou des espaces manuels au lieu de laisser LaTeX gérer la typographie. Cela va à l'encontre de la philosophie de LaTeX.
6.  **Ne pas utiliser `\label` et `\ref`** : Référencer manuellement les numéros de sections ou de figures, ce qui devient une source d'erreurs lors des modifications.
7.  **Problèmes d'encodage** : Ne pas spécifier `\usepackage[utf8]{inputenc}` peut entraîner des problèmes d'affichage des caractères spéciaux.

### Advanced Techniques

*   **Macros personnalisées** : Définir vos propres commandes (`\newcommand`) pour simplifier des tâches répétitives ou personnaliser le formatage.
    ```latex
    \newcommand{\mycommand}[1]{Mon texte personnalisé : #1}
    ```
*   **TikZ/PGFplots** : Créer des figures et des graphiques complexes directement en LaTeX, offrant un contrôle total sur l'apparence et une intégration parfaite avec le texte [2].
*   **Programmation avec `expl3`** : Pour les utilisateurs avancés, le langage `expl3` (partie du projet LaTeX3) permet de développer des packages et des fonctionnalités complexes.
*   **Intégration de code externe** : Utiliser des packages comme `listings` ou `minted` pour inclure et formater du code source de différents langages de programmation.
*   **`makeindex` ou `glossaries`** : Générer des index ou des glossaires pour les documents très longs.
*   **`xparse`** : Un package du projet LaTeX3 qui permet de créer des commandes avec des interfaces d'arguments plus flexibles.

### Real-world Usage

LaTeX est omniprésent dans le monde académique et scientifique. Il est utilisé pour :

*   **Articles de recherche** : La plupart des revues scientifiques et des conférences fournissent des modèles LaTeX pour la soumission d'articles [5].
*   **Thèses et mémoires** : Les universités proposent souvent des modèles LaTeX pour la rédaction des thèses, garantissant une mise en page cohérente et professionnelle.
*   **Livres scientifiques et techniques** : De nombreux éditeurs utilisent LaTeX pour la composition de manuels et d'ouvrages spécialisés.
*   **Présentations** : Le package `beamer` permet de créer des présentations de haute qualité avec LaTeX.
*   **Rapports techniques** : Pour la documentation interne ou les rapports de projets.
*   **Curriculum Vitae** : Des modèles LaTeX sont disponibles pour créer des CV élégants et professionnels.

### Professional Recommendations

1.  **Maîtrisez les bases avant d'explorer les fonctionnalités avancées.** Une bonne compréhension des classes de documents, des packages, des environnements et des commandes fondamentales est essentielle.
2.  **Utilisez Overleaf pour la collaboration.** C'est un excellent outil pour travailler en équipe et pour les débutants, car il gère la compilation et offre une interface conviviale [1].
3.  **Apprenez à déboguer.** Comprendre les messages d'erreur LaTeX est une compétence précieuse. Les forums en ligne (par exemple, TeX StackExchange) sont d'excellentes ressources.
4.  **Personnalisez avec parcimonie.** Résistez à la tentation de modifier excessivement la mise en page par défaut de LaTeX, qui est déjà optimisée pour la lisibilité. Concentrez-vous sur le contenu.
5.  **Sauvegardez régulièrement votre travail** et utilisez un système de contrôle de version comme Git, même pour les projets individuels.
6.  **Consultez la documentation.** Le manuel de chaque package et la documentation officielle de LaTeX sont vos meilleurs amis.

### Ecosystem Integrations

L'écosystème LaTeX s'intègre avec divers outils :

*   **Systèmes de contrôle de version** : Git, SVN.
*   **Plateformes de collaboration** : Overleaf.
*   **Générateurs de bibliographie** : JabRef, Zotero, Mendeley (export BibTeX).
*   **Outils de dessin** : Inkscape (pour exporter des figures au format PDF/EPS pour `graphicx`), TikZ/PGFplots (intégration directe).
*   **Langages de programmation** : Python (avec `matplotlib` pour générer des graphiques exportables en LaTeX), R (avec `knitr` ou `Sweave` pour intégrer du code et des résultats).
*   **Convertisseurs** : `pandoc` pour convertir entre Markdown, LaTeX, HTML, DOCX.

### References to Official Documentation

*   **The LaTeX Project** : Le site officiel pour les informations générales, les actualités et les liens vers les distributions [1].
*   **CTAN (Comprehensive TeX Archive Network)** : Le dépôt central pour tous les packages et outils LaTeX [4].
*   **Overleaf Learn** : Tutoriels et guides pour apprendre LaTeX et Overleaf [2].
*   **TUG (TeX Users Group)** : Ressources et support pour la communauté TeX et LaTeX.

### References

[1] The LaTeX Project. *LaTeX – A document preparation system*. [https://www.latex-project.org/](https://www.latex-project.org/)
[2] Salmon, Joseph. *LaTeX for scientific writing?*. [https://josephsalmon.eu/blog/latex/](https://josephsalmon.eu/blog/latex/)
[3] RSI 2015 Staff. *Introduction to LaTeX - Writing papers the right way*. [https://web.mit.edu/rsi/www/pdfs/new-latex.pdf](https://web.mit.edu/rsi/www/pdfs/new-latex.pdf)
[4] Martin Isaksson. *Top 10 LaTeX packages for academic writing*. [https://blog.martisak.se/2020/05/03/top-ten-latex-packages/](https://blog.martisak.se/2020/05/03/top-ten-latex-packages/)
[5] Overleaf. *LaTeX templates — Journal articles*. [https://www.overleaf.com/latex/templates/tagged/academic-journal](https://www.overleaf.com/latex/templates/tagged/academic-journal)
