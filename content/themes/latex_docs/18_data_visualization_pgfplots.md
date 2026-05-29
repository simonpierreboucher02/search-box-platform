# LaTeX
## 18. Data Visualization (PGFPlots)

### Aperçu
La visualisation de données constitue une composante essentielle de la communication scientifique, technique et académique. Dans l'écosystème LaTeX, le package `pgfplots` s'impose comme la solution de référence pour générer des graphiques de haute qualité directement à partir de données brutes ou de fonctions mathématiques [1]. Basé sur le puissant moteur graphique PGF/TikZ, `pgfplots` permet de créer des tracés en deux et trois dimensions qui s'intègrent parfaitement à la typographie du document, garantissant ainsi une cohérence visuelle inégalée avec le texte environnant. Contrairement aux images importées depuis des logiciels externes, les graphiques générés par `pgfplots` utilisent les mêmes polices et tailles de caractères que le document principal, offrant un rendu professionnel et homogène.

### Concepts Fondamentaux et Terminologie
Le fonctionnement de `pgfplots` repose sur plusieurs concepts clés qu'il est indispensable de maîtriser pour exploiter pleinement ses capacités. L'environnement `axis` est le conteneur principal qui définit le système de coordonnées, gère les échelles, les étiquettes des axes, les légendes et les grilles. Il existe plusieurs variantes de cet environnement, telles que `semilogxaxis` ou `polaraxis`, adaptées à des types de données spécifiques. La commande `\addplot` constitue le cœur de la création de graphiques ; elle est responsable de l'ajout de données ou de fonctions mathématiques au sein de l'environnement `axis`. Les données peuvent être fournies en ligne, lues à partir de fichiers externes ou générées par l'évaluation d'expressions mathématiques. Enfin, le concept de *colormap* (carte de couleurs) est fréquemment utilisé pour représenter une troisième dimension, généralement la valeur z, dans les graphiques de surface ou de contour, en associant des valeurs numériques à un gradient de couleurs.

### Architecture
L'architecture de `pgfplots` est structurée en couches superposées, offrant différents niveaux d'abstraction. Au niveau le plus bas se trouve le moteur PGF (Portable Graphics Format), qui interagit directement avec les pilotes de sortie de LaTeX (comme pdfTeX ou LuaTeX) pour dessiner des primitives graphiques. Au-dessus de PGF se situe TikZ, qui fournit une syntaxe déclarative plus conviviale pour la création de graphiques vectoriels. `pgfplots` est construit au-dessus de TikZ, spécialisant ses capacités pour la visualisation de données quantitatives. Cette architecture modulaire permet à `pgfplots` d'hériter de toutes les fonctionnalités de dessin de TikZ, permettant aux utilisateurs d'annoter facilement leurs graphiques avec des nœuds, des flèches et des formes géométriques personnalisées [2].

### Flux de Travail Courants
Le flux de travail typique pour créer un graphique avec `pgfplots` suit une séquence logique et structurée. La première étape consiste à charger le package `pgfplots` dans le préambule du document et à définir la version de compatibilité via la commande `\pgfplotsset{compat=1.18}`. Ensuite, dans le corps du document, l'utilisateur ouvre un environnement `tikzpicture`, suivi d'un environnement `axis` configuré avec les options souhaitées (titre, étiquettes, limites). À l'intérieur de cet environnement, une ou plusieurs commandes `\addplot` sont invoquées pour tracer les séries de données. Enfin, des légendes peuvent être ajoutées à l'aide de la commande `\addlegendentry` pour identifier chaque série. Ce processus itératif permet d'affiner progressivement l'apparence du graphique en ajustant les paramètres de l'axe et du tracé.

### Outils et Packages Majeurs
Bien que `pgfplots` soit le package central pour la visualisation de données, il est souvent utilisé conjointement avec d'autres outils pour étendre ses fonctionnalités et optimiser le traitement des données. Le tableau suivant résume les packages les plus pertinents dans ce domaine.

| Package | Description | Cas d'usage principal |
|---|---|---|
| `pgfplots` | Le package principal pour la visualisation de données. | Création de graphiques 2D et 3D, tracés de fonctions mathématiques. |
| `tikz` | Le moteur graphique sous-jacent à `pgfplots`. | Dessin de formes personnalisées, annotations complexes sur les graphiques. |
| `pgfplotstable` | Outil de manipulation et de formatage de données tabulaires. | Lecture de fichiers CSV, formatage de tableaux de données, calculs de colonnes [3]. |
| `gnuplot` | Logiciel externe de tracé de courbes et de surfaces. | Calcul de fonctions mathématiques complexes ou de contours avant le tracé par `pgfplots`. |

### Commandes Importantes et Options de Configuration
La flexibilité de `pgfplots` repose sur une vaste gamme de commandes et d'options de configuration. L'environnement `axis` accepte de nombreux paramètres sous forme de paires clé-valeur pour personnaliser l'apparence globale du graphique. Les options `xlabel`, `ylabel` et `zlabel` définissent les étiquettes des axes, tandis que `xmin`, `xmax`, `ymin` et `ymax` restreignent la plage d'affichage. Les graduations peuvent être contrôlées précisément avec `xtick` et `ytick`, et l'affichage d'une grille en arrière-plan est activé via `grid=major` ou `grid=both`. La position de la légende est gérée par l'option `legend pos`, qui accepte des valeurs telles que `north west` ou `outer north east`.

La commande `\addplot` dispose également de ses propres options pour définir le style du tracé. Les utilisateurs peuvent spécifier la couleur (`color`), le type de marqueur (`mark`), l'épaisseur de la ligne (`line width`), ou le style de trait (`dashed`, `dotted`). Pour les graphiques en trois dimensions, des options spécifiques comme `surf` ou `mesh` sont utilisées pour définir le type de rendu de la surface.

### Bonnes Pratiques et Recommandations Professionnelles
Pour garantir des résultats optimaux, maintenir un code LaTeX propre et assurer la pérennité des documents, plusieurs bonnes pratiques professionnelles doivent être rigoureusement observées.
Premièrement, il est impératif de toujours définir la version de compatibilité dans le préambule à l'aide de `\pgfplotsset{compat=1.18}` (ou la version la plus récente disponible). Cette pratique garantit que les graphiques seront compilés de manière cohérente, en préservant l'espacement et le positionnement, même si le document est ultérieurement compilé sur un système doté d'une version plus récente de `pgfplots` [1].
Deuxièmement, pour les documents contenant de nombreux graphiques ou des surfaces 3D complexes nécessitant un grand nombre d'échantillons, l'utilisation de l'externalisation est fortement recommandée. La bibliothèque `external` de TikZ permet de compiler chaque graphique une seule fois et d'inclure le fichier PDF résultant lors des compilations ultérieures, réduisant ainsi drastiquement le temps de compilation global.
Troisièmement, il convient de séparer les données brutes du code de présentation. Pour les grands ensembles de données, il est préférable de stocker les informations dans des fichiers externes (par exemple, `.csv` ou `.tsv`) et d'utiliser la commande `\addplot table` plutôt que d'inclure les coordonnées directement dans le fichier source LaTeX. Cette approche améliore considérablement la lisibilité du code et facilite la mise à jour des données sans risquer d'altérer la structure du document.
Enfin, pour assurer une cohérence visuelle à l'échelle du document, il est conseillé de définir des styles globaux à l'aide de la commande `\pgfplotsset`. Cela permet de centraliser la configuration des palettes de couleurs, de l'épaisseur des lignes et des polices, garantissant ainsi une apparence uniforme pour tous les graphiques.

### Erreurs Courantes
Les utilisateurs de `pgfplots`, qu'ils soient novices ou expérimentés, rencontrent fréquemment certaines difficultés liées à la syntaxe ou à la gestion des ressources du compilateur. L'erreur la plus courante est le dépassement de la capacité de mémoire de TeX (*TeX capacity exceeded*). Cette situation survient généralement lors du tracé de fonctions avec un nombre excessivement élevé d'échantillons (`samples`) ou lors de la lecture de fichiers de données massifs contenant des dizaines de milliers de lignes. Pour pallier ce problème, les solutions incluent l'utilisation de l'externalisation, la réduction du nombre d'échantillons, le pré-traitement des données pour réduire leur volume, ou l'adoption du moteur LuaLaTeX, qui alloue la mémoire de manière dynamique et repousse les limites traditionnelles de TeX.
Une autre erreur fréquente réside dans l'oubli du point-virgule final. La syntaxe de TikZ et de `pgfplots` exige que chaque commande de tracé, telle que `\addplot`, se termine impérativement par un point-virgule (`;`). L'omission de ce caractère provoque des erreurs de compilation souvent cryptiques et difficiles à déboguer.
Enfin, la mauvaise gestion des coordonnées logarithmiques constitue une source d'erreur classique. Lors de l'utilisation d'axes logarithmiques (`semilogxaxis`, `loglogaxis`), il est crucial de s'assurer qu'aucune valeur de donnée n'est nulle ou négative, car le logarithme de telles valeurs n'est pas défini dans le domaine des nombres réels, ce qui entraîne inévitablement une erreur mathématique lors de la compilation.

### Techniques Avancées
Le package `pgfplots` offre un éventail de fonctionnalités avancées permettant de répondre aux exigences de visualisation les plus complexes et spécifiques.

#### Graphiques en Trois Dimensions
La création de graphiques 3D s'effectue naturellement via l'environnement `axis`, qui gère automatiquement la projection tridimensionnelle dès lors que des coordonnées z sont fournies, et des options spécifiques associées à la commande `\addplot3`. Les types de tracés disponibles incluent les surfaces pleines (`surf`), les maillages filaires (`mesh`), et les graphiques de contour (`contour gnuplot`), qui nécessitent souvent l'appel à un programme externe comme Gnuplot pour le calcul des lignes de niveau.

```latex
\documentclass{article}
\usepackage{pgfplots}
\pgfplotsset{compat=1.18}

\begin{document}
\begin{tikzpicture}
\begin{axis}[
    title={Exemple de surface 3D avec colormap},
    xlabel=$x$, ylabel=$y$, zlabel=$z$,
    colormap/viridis,
    view={45}{45}
]
\addplot3[
    surf,
    domain=-2:2,
    domain y=-2:2,
    samples=30
] {exp(-x^2-y^2)};
\end{axis}
\end{tikzpicture}
\end{document}
```

#### Graphiques Multiples (Groupplots)
La bibliothèque spécialisée `groupplots` permet d'aligner plusieurs graphiques au sein d'une grille structurée, en offrant la possibilité de partager des axes ou des légendes entre les différents sous-graphiques. Cette technique est particulièrement pertinente pour comparer différents ensembles de données ou pour présenter des résultats paramétriques de manière compacte et lisible.

```latex
\documentclass{article}
\usepackage{pgfplots}
\usepgfplotslibrary{groupplots}
\pgfplotsset{compat=1.18}

\begin{document}
\begin{tikzpicture}
\begin{groupplot}[
    group style={
        group size=2 by 1,
        horizontal sep=2cm,
        y descriptions at=edge left
    },
    width=6cm, height=5cm,
    xlabel=$x$, ylabel=$y$
]
\nextgroupplot[title={Fonction Quadratique}]
\addplot[blue, thick, samples=50, domain=-3:3] {x^2};

\nextgroupplot[title={Fonction Cubique}]
\addplot[red, thick, samples=50, domain=-3:3] {x^3};
\end{groupplot}
\end{tikzpicture}
\end{document}
```

### Utilisation dans le Monde Réel
Dans le contexte académique et industriel, `pgfplots` est massivement utilisé pour la rédaction de thèses, d'articles scientifiques et de rapports techniques. Les chercheurs en ingénierie, en physique et en mathématiques l'emploient pour tracer des résultats de simulation, des données expérimentales ou des fonctions analytiques complexes. Sa capacité à produire des graphiques vectoriels garantit que les figures restent parfaitement nettes quel que soit le niveau de zoom, une exigence fondamentale pour les publications de haute qualité. De plus, la possibilité d'automatiser la génération de graphiques à partir de fichiers de données mis à jour dynamiquement en fait un outil précieux pour les flux de travail reproductibles.

### Intégrations dans l'Écosystème
L'écosystème de `pgfplots` ne se limite pas à LaTeX ; il s'intègre de manière transparente avec d'autres outils majeurs de l'analyse de données scientifique. Par exemple, des bibliothèques Python telles que `tikzplotlib` (anciennement `matplotlib2tikz`) permettent d'exporter des graphiques générés avec Matplotlib directement au format TikZ/pgfplots [4]. De manière similaire, des packages R comme `tikzDevice` offrent la même fonctionnalité pour les utilisateurs du langage R. Ces intégrations permettent de combiner la puissance de calcul, de traitement de données et d'analyse statistique de Python ou R avec la qualité typographique inégalée de LaTeX, offrant ainsi le meilleur des deux mondes aux scientifiques et aux ingénieurs.

### Références
[1] C. Feuersänger, "Manual for Package pgfplots," CTAN, 2021. [En ligne]. Disponible sur : [https://ctan.org/pkg/pgfplots](https://ctan.org/pkg/pgfplots)
[2] T. Tantau, "The TikZ and PGF Packages," CTAN, 2023. [En ligne]. Disponible sur : [https://ctan.org/pkg/pgf](https://ctan.org/pkg/pgf)
[3] C. Feuersänger, "Manual for Package pgfplotstable," CTAN, 2021. [En ligne]. Disponible sur : [https://ctan.org/pkg/pgfplotstable](https://ctan.org/pkg/pgfplotstable)
[4] N. Schlömer, "tikzplotlib: Convert matplotlib figures into TikZ/PGFplots," GitHub. [En ligne]. Disponible sur : [https://github.com/tikzplotlib/tikzplotlib](https://github.com/tikzplotlib/tikzplotlib)