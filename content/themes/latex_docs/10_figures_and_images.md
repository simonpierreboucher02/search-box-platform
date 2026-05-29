# LaTeX
## 10. Figures and Images

### Aperçu

L'intégration de figures et d'images constitue une étape fondamentale dans la rédaction de documents techniques et scientifiques avec LaTeX. Bien que LaTeX ait été initialement conçu pour le traitement de texte et la composition typographique, son écosystème s'est considérablement enrichi pour offrir des capacités avancées de gestion graphique. Ce document explore en profondeur les mécanismes, les packages, et les meilleures pratiques pour l'inclusion, le positionnement et la manipulation d'images au sein d'un document LaTeX, garantissant ainsi une présentation visuelle à la hauteur des standards académiques et professionnels.

### Concepts Fondamentaux et Terminologie

Dans l'environnement LaTeX, la gestion des images repose sur plusieurs concepts clés qu'il convient de maîtriser pour garantir un rendu typographique optimal. Le terme **flottant** (ou *float* en anglais) désigne un environnement, tel que `figure` ou `table`, dont la position exacte dans le document final est déterminée dynamiquement par le moteur de compilation LaTeX, plutôt que par son emplacement strict dans le code source [1]. Cette approche permet d'éviter les espaces vides disgracieux en bas de page et d'optimiser la mise en page globale.

La **boîte** (ou *box*) est l'unité fondamentale de composition en LaTeX. Lorsqu'une image est insérée, elle est traitée comme une grande boîte indivisible. Le moteur de rendu calcule les dimensions de cette boîte (hauteur, largeur et profondeur) pour l'intégrer dans le flux de texte ou dans un environnement flottant.

L'**encapsulation** fait référence à la méthode par laquelle les fichiers graphiques externes (tels que PDF, PNG, JPEG ou EPS) sont liés au document compilé. Contrairement aux traitements de texte classiques qui intègrent souvent les images directement dans le fichier de sauvegarde, LaTeX maintient des références vers les fichiers externes, ce qui nécessite une gestion rigoureuse des chemins d'accès et des répertoires de travail [2].

### Architecture et Mécanismes Sous-jacents

L'architecture de gestion des images dans LaTeX repose principalement sur le package `graphicx`, qui sert d'interface standardisée entre le code LaTeX et les pilotes de sortie (tels que `pdftex`, `xetex` ou `luatex`). Historiquement, le package `graphics` fournissait les fonctionnalités de base, mais `graphicx` a introduit une syntaxe basée sur des paires clé-valeur, offrant une flexibilité accrue et devenant ainsi le standard de facto [3].

Lors de la compilation, le moteur LaTeX lit les métadonnées de l'image (comme la résolution et les dimensions physiques) pour réserver l'espace nécessaire sur la page. Le pilote de sortie se charge ensuite d'incorporer les données binaires de l'image dans le fichier final (généralement un PDF). Cette séparation des préoccupations permet à LaTeX de compiler rapidement le texte tout en déléguant le traitement complexe des images au pilote approprié.

### Flux de Travail Courants

Le flux de travail standard pour l'intégration d'images dans un document LaTeX suit généralement une séquence bien définie. Dans un premier temps, l'utilisateur doit préparer les fichiers graphiques dans des formats compatibles. Pour les compilateurs modernes comme pdfLaTeX, LuaLaTeX ou XeLaTeX, les formats privilégiés sont le PDF pour les graphiques vectoriels, et le PNG ou le JPEG pour les images matricielles [4].

Ensuite, le package `graphicx` doit être déclaré dans le préambule du document. L'utilisateur définit souvent un ou plusieurs répertoires par défaut pour les images à l'aide de la commande `\graphicspath`, ce qui simplifie la syntaxe d'inclusion ultérieure.

L'insertion proprement dite s'effectue via la commande `\includegraphics`, généralement encapsulée dans un environnement `figure` pour bénéficier des fonctionnalités de légende (`\caption`) et de référencement croisé (`\label` et `\ref`). Le moteur LaTeX se charge alors de placer le flottant à l'endroit le plus approprié selon les algorithmes de mise en page typographique.

### Outils et Packages Principaux

L'écosystème LaTeX propose une multitude de packages dédiés à la gestion des figures. Le tableau suivant résume les outils les plus incontournables :

| Package | Description | Référence CTAN |
| :--- | :--- | :--- |
| `graphicx` | L'interface standard et moderne pour l'inclusion d'images avec support des options clé-valeur. | [CTAN: graphicx](https://ctan.org/pkg/graphicx) |
| `subcaption` | Permet la création de sous-figures complexes avec leurs propres légendes et références. Remplace les anciens packages `subfigure` et `subfig`. | [CTAN: subcaption](https://ctan.org/pkg/subcaption) |
| `wrapfig` | Offre la possibilité d'habiller une image avec du texte, utile pour les mises en page de type magazine ou les petits graphiques. | [CTAN: wrapfig](https://ctan.org/pkg/wrapfig) |
| `float` | Introduit le spécificateur de placement `[H]` pour forcer l'insertion d'un flottant à l'emplacement exact du code source. | [CTAN: float](https://ctan.org/pkg/float) |
| `adjustbox` | Fournit des macros avancées pour l'alignement, le recadrage et la manipulation de boîtes contenant des images. | [CTAN: adjustbox](https://ctan.org/pkg/adjustbox) |
| `tikz` / `pgf` | Un système de création graphique vectorielle natif extrêmement puissant, permettant de dessiner directement dans le code LaTeX. | [CTAN: pgf](https://ctan.org/pkg/pgf) |

### Commandes Importantes et Options de Configuration

La maîtrise de la commande `\includegraphics` et de ses options est essentielle. Cette commande accepte un argument optionnel sous forme de clés-valeurs pour modifier l'apparence de l'image avant son insertion [5].

Les options de configuration les plus courantes incluent :

*   `width` et `height` : Définissent les dimensions absolues ou relatives de l'image. Il est courant d'utiliser des longueurs relatives telles que `0.8\textwidth` ou `\linewidth` pour garantir que l'image s'adapte dynamiquement aux marges du document.
*   `scale` : Applique un facteur d'échelle proportionnel à l'image d'origine.
*   `angle` : Effectue une rotation de l'image selon un angle spécifié en degrés (dans le sens anti-horaire).
*   `keepaspectratio` : Un booléen qui, lorsqu'il est défini à `true`, garantit que l'image ne sera pas déformée si à la fois `width` et `height` sont spécifiés.
*   `trim` et `clip` : Permettent de rogner l'image. L'option `trim=left bottom right top` définit les marges à couper, et `clip` active effectivement le rognage.

Voici un exemple complet illustrant l'utilisation de ces commandes au sein d'un environnement flottant :

```latex
\documentclass{article}
\usepackage[utf8]{inputenc}
\usepackage{graphicx}
\usepackage{hyperref}

% Définition du chemin par défaut pour les images
\graphicspath{{./images/}{./figures/}}

\begin{document}

\begin{figure}[htbp]
    \centering
    % Inclusion de l'image avec une largeur relative et une rotation
    \includegraphics[width=0.75\textwidth, angle=0]{architecture_diagram.pdf}
    \caption{Diagramme de l'architecture du système. L'image est redimensionnée pour occuper 75\% de la largeur du texte.}
    \label{fig:architecture}
\end{figure}

Comme illustré dans la Figure~\ref{fig:architecture}, le système est composé de trois modules principaux.

\end{document}
```

### Techniques Avancées

Pour les documents nécessitant une mise en page sophistiquée, plusieurs techniques avancées peuvent être employées. La gestion des sous-figures est particulièrement utile pour comparer plusieurs graphiques côte à côte. Le package `subcaption` fournit l'environnement `subfigure`, qui se comporte comme une miniature de l'environnement `figure` classique [6].

```latex
\documentclass{article}
\usepackage{graphicx}
\usepackage{subcaption}

\begin{document}

\begin{figure}[htbp]
    \centering
    \begin{subfigure}[b]{0.45\textwidth}
        \centering
        \includegraphics[width=\textwidth]{result_a.png}
        \caption{Résultats pour la configuration A.}
        \label{fig:res_a}
    \end{subfigure}
    \hfill
    \begin{subfigure}[b]{0.45\textwidth}
        \centering
        \includegraphics[width=\textwidth]{result_b.png}
        \caption{Résultats pour la configuration B.}
        \label{fig:res_b}
    \end{subfigure}
    \caption{Comparaison des performances entre les deux configurations expérimentales.}
    \label{fig:comparison}
\end{figure}

\end{document}
```

Une autre technique avancée concerne l'habillage de texte autour des images à l'aide du package `wrapfig`. L'environnement `wrapfigure` prend des paramètres spécifiques pour définir l'alignement (gauche, droite, intérieur, extérieur) et la largeur allouée à l'image [7].

### Bonnes Pratiques et Recommandations Professionnelles

Pour garantir des documents de haute qualité et une maintenance aisée, les professionnels recommandent de suivre plusieurs bonnes pratiques. Il est fortement conseillé d'utiliser des formats vectoriels (PDF ou EPS) pour les diagrammes, les schémas et les graphiques générés par ordinateur. Ces formats conservent une netteté parfaite quel que soit le niveau de zoom, contrairement aux formats matriciels (PNG, JPEG) qui doivent être réservés aux photographies ou aux captures d'écran complexes [8].

L'organisation des fichiers est également cruciale. Il convient de stocker toutes les images dans un ou plusieurs sous-répertoires dédiés (par exemple, `images/` ou `figures/`) et d'utiliser la commande `\graphicspath` pour indiquer ces emplacements au compilateur. Cela permet de garder le répertoire racine propre et structuré.

En ce qui concerne le placement des flottants, il est préférable de laisser LaTeX gérer la position initiale en utilisant des spécificateurs souples comme `[htbp]` (Here, Top, Bottom, Page). L'utilisation excessive du spécificateur strict `[H]` (fourni par le package `float`) va à l'encontre de la philosophie de LaTeX et conduit souvent à des espaces blancs indésirables et à une mise en page disgracieuse [9].

### Erreurs Courantes

Les utilisateurs, en particulier les débutants, rencontrent fréquemment certaines difficultés lors de la manipulation des images. L'une des erreurs les plus communes est l'oubli de l'inclusion du package `graphicx` dans le préambule, ce qui entraîne une erreur de compilation immédiate lors de l'appel à `\includegraphics`.

Une autre erreur fréquente concerne la gestion des extensions de fichiers. Il est recommandé d'omettre l'extension du fichier dans la commande `\includegraphics` (par exemple, utiliser `\includegraphics{mon_image}` au lieu de `\includegraphics{mon_image.png}`). Cela permet au compilateur de choisir automatiquement le format le plus approprié disponible dans le répertoire, facilitant ainsi la transition entre différents moteurs de compilation (comme le passage de LaTeX produisant du DVI à pdfLaTeX produisant du PDF).

Enfin, les problèmes de chemins d'accès relatifs et absolus sont source de nombreuses frustrations. L'utilisation d'espaces ou de caractères spéciaux dans les noms de fichiers ou les chemins d'accès doit être strictement évitée, car elle perturbe souvent les algorithmes de recherche de fichiers du compilateur TeX.

### Utilisation dans le Monde Réel

Dans le contexte académique et industriel, la gestion des figures s'intègre souvent dans des flux de travail automatisés. Par exemple, les chercheurs utilisent fréquemment des scripts Python (avec Matplotlib) ou R (avec ggplot2) pour générer des graphiques au format PDF, qui sont ensuite directement inclus dans le document LaTeX. Le package `pgfplots` permet même de tracer des graphiques complexes directement à partir de fichiers de données CSV, garantissant une cohérence typographique parfaite entre le texte principal et les annotations des graphiques.

Les systèmes d'intégration continue (CI/CD) sur des plateformes comme GitHub ou GitLab compilent souvent les documents LaTeX automatiquement à chaque modification. Dans ces environnements, une gestion rigoureuse des chemins d'images et l'utilisation de chemins relatifs sont indispensables pour assurer le succès de la compilation sur des serveurs distants. De nombreux modèles professionnels et académiques disponibles sur des dépôts GitHub (par exemple, les templates de thèses ou d'articles IEEE) intègrent des configurations avancées pour la gestion des figures, démontrant l'application de ces bonnes pratiques à grande échelle.

### Intégrations dans l'Écosystème

L'intégration des images en LaTeX bénéficie d'une synergie forte avec d'autres outils de l'écosystème. Les éditeurs modernes comme Overleaf offrent des interfaces visuelles pour télécharger et insérer des images, simplifiant considérablement le processus pour les collaborateurs moins techniques [10].

De plus, des outils externes comme Inkscape proposent des fonctionnalités d'exportation spécifiques pour LaTeX. Il est possible d'exporter un dessin vectoriel où les éléments graphiques sont sauvegardés en PDF, tandis que le texte est exporté dans un fichier `.tex` séparé. Cette méthode permet au texte de l'image d'être compilé par LaTeX, garantissant ainsi que les polices, les tailles et les équations mathématiques au sein de l'image correspondent exactement à celles du document principal.

### Références

[1] Overleaf Documentation, "Positioning images and tables," Overleaf. [En ligne]. Disponible sur : [https://www.overleaf.com/learn/latex/Positioning_images_and_tables](https://www.overleaf.com/learn/latex/Positioning_images_and_tables)
[2] Learn LaTeX, "Including Graphics and positioning," LearnLaTeX.org. [En ligne]. Disponible sur : [https://www.learnlatex.org/en/lesson-07](https://www.learnlatex.org/en/lesson-07)
[3] CTAN, "Package graphicx," Comprehensive TeX Archive Network. [En ligne]. Disponible sur : [https://ctan.org/pkg/graphicx](https://ctan.org/pkg/graphicx)
[4] LaTeX-Tutorial, "Insert an image in LaTeX – Adding a figure or picture," LaTeX-Tutorial.com. [En ligne]. Disponible sur : [https://latex-tutorial.com/tutorials/figures/](https://latex-tutorial.com/tutorials/figures/)
[5] Wikibooks, "LaTeX/Importing Graphics," Wikibooks, The Free Textbook Project. [En ligne]. Disponible sur : [https://en.wikibooks.org/wiki/LaTeX/Importing_Graphics](https://en.wikibooks.org/wiki/LaTeX/Importing_Graphics)
[6] CTAN, "Package subcaption," Comprehensive TeX Archive Network. [En ligne]. Disponible sur : [https://ctan.org/pkg/subcaption](https://ctan.org/pkg/subcaption)
[7] CTAN, "Package wrapfig," Comprehensive TeX Archive Network. [En ligne]. Disponible sur : [https://ctan.org/pkg/wrapfig](https://ctan.org/pkg/wrapfig)
[8] TUG, "TeX Users Group," TUG.org. [En ligne]. Disponible sur : [https://tug.org/](https://tug.org/)
[9] Stack Exchange, "How to use the placement options [t], [h] with figures?," TeX - LaTeX Stack Exchange. [En ligne]. Disponible sur : [https://tex.stackexchange.com/questions/35125/how-to-use-the-placement-options-t-h-with-figures](https://tex.stackexchange.com/questions/35125/how-to-use-the-placement-options-t-h-with-figures)
[10] Overleaf Documentation, "Inserting images," Overleaf. [En ligne]. Disponible sur : [https://docs.overleaf.com/writing-and-editing/inserting-images](https://docs.overleaf.com/writing-and-editing/inserting-images)
