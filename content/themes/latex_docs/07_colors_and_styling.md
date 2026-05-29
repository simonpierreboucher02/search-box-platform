# LaTeX
## 7. Colors and Styling

La gestion des couleurs et du style dans LaTeX est une composante essentielle pour la création de documents professionnels, de présentations attrayantes et de graphiques complexes. Bien que le moteur TeX original n'ait pas été conçu avec la prise en charge native des couleurs, l'écosystème LaTeX a évolué pour offrir des outils puissants et flexibles grâce à des paquets dédiés [1] [2].

### Overview

L'intégration des couleurs dans LaTeX repose principalement sur deux paquets fondamentaux : `color` et `xcolor`. Le paquet `color` fournit les fonctionnalités de base pour la gestion des couleurs de premier plan (texte, filets) et d'arrière-plan, en s'appuyant sur les mécanismes de configuration des pilotes de périphériques du paquet `graphics` [3]. Cependant, le paquet `xcolor` est aujourd'hui le standard de facto, car il étend considérablement les capacités de `color` en offrant une flexibilité accrue, la prise en charge d'un plus grand nombre de modèles colorimétriques, et des outils avancés pour le mélange et la conversion des couleurs [1] [4].

### Core Concepts and Terminology

Pour maîtriser l'utilisation des couleurs en LaTeX, il est crucial de comprendre certains concepts clés :

*   **Modèles colorimétriques (Color Models)** : Ils définissent la manière dont une couleur est représentée numériquement. Les modèles les plus courants sont `rgb` (Rouge, Vert, Bleu, valeurs de 0 à 1), `RGB` (valeurs de 0 à 255), `cmyk` (Cyan, Magenta, Jaune, Noir, utilisé pour l'impression), `gray` (niveaux de gris), et `HTML` (codes hexadécimaux) [1] [5].
*   **Couleurs nommées (Named Colors)** : Couleurs prédéfinies accessibles par leur nom (par exemple, `red`, `blue`, `ForestGreen`).
*   **Mélange de couleurs (Color Mixing)** : La capacité de créer de nouvelles couleurs en combinant des couleurs existantes avec des pourcentages spécifiques (par exemple, `red!50!blue`).
*   **Teinte (Tint), Nuance (Shade) et Ton (Tone)** : Respectivement, l'ajout de blanc, de noir ou de gris à une couleur de base [4].

### Architecture and Drivers

L'application des couleurs dans LaTeX dépend historiquement de "pilotes" (drivers) externes. Le moteur TeX insère des instructions spécifiques au pilote via la commande `\special` dans le fichier de sortie (DVI). Le pilote (comme `dvips` ou `dvipdfmx`) interprète ensuite ces instructions pour générer le PostScript ou le PDF final [1]. Aujourd'hui, avec l'utilisation prédominante de moteurs comme pdfTeX, XeTeX ou LuaTeX, la configuration est souvent automatique, mais il reste possible de spécifier un pilote particulier (par exemple, `dvisvgm` pour l'export SVG) lors du chargement du paquet [1].

### Major Tools and Packages

Le tableau suivant résume les principaux paquets utilisés pour la gestion des couleurs :

| Paquet | Description | Options courantes |
| :--- | :--- | :--- |
| `color` | Paquet standard de base pour les couleurs [3]. | `usenames`, `dvipsnames` |
| `xcolor` | Extension puissante de `color`, standard actuel [4]. | `dvipsnames`, `svgnames`, `x11names`, `table` |
| `colortbl` | Inclus dans `xcolor` via l'option `table`, pour colorer les tableaux. | N/A |
| `colorspace` | Prise en charge des couleurs d'accompagnement (spot colors) [5]. | N/A |

### Important Commands

Les commandes de base pour appliquer des couleurs sont similaires dans `color` et `xcolor` :

*   `\textcolor{couleur}{texte}` : Modifie la couleur d'un texte en ligne.
*   `\color{couleur}` : Modifie la couleur du texte à partir de ce point jusqu'à la fin du groupe courant.
*   `\colorbox{couleur}{texte}` : Ajoute une couleur d'arrière-plan au texte.
*   `\fcolorbox{couleur_cadre}{couleur_fond}{texte}` : Crée une boîte avec un fond coloré et un cadre d'une autre couleur [5].
*   `\pagecolor{couleur}` : Modifie la couleur de fond de la page entière [5].

### Configuration Options and Predefined Colors

Le paquet `xcolor` fournit 19 couleurs de base toujours disponibles (comme `black`, `blue`, `red`, `white`) [5]. Pour accéder à des palettes plus étendues, des options doivent être passées lors du chargement du paquet :

*   `dvipsnames` : Charge 68 couleurs nommées (modèle CMYK), telles que `ForestGreen`, `BurntOrange`, `RubineRed` [1] [5].
*   `svgnames` : Charge 151 couleurs nommées (modèle RGB) [1].
*   `x11names` : Charge 317 couleurs nommées (modèle RGB) [1].

Il est important de noter que les noms de couleurs sont sensibles à la casse (par exemple, `OliveGreen` est valide avec `dvipsnames`, mais `olivegreen` produira une erreur) [5].

### Defining Custom Colors

La définition de couleurs personnalisées se fait généralement dans le préambule du document à l'aide de la commande `\definecolor` :

```latex
\definecolor{nom_couleur}{modele}{specifications}
```

Exemples de définitions :

```latex
\definecolor{monorange}{rgb}{1, 0.5, 0}
\definecolor{monbleu}{RGB}{0, 51, 153}
\definecolor{monvert}{HTML}{009933}
\definecolor{mongris}{gray}{0.8}
```

Le paquet `xcolor` introduit également la commande `\colorlet` pour définir une couleur à partir d'une couleur existante ou d'un mélange :

```latex
\colorlet{vertclair}{green!30} % 30% de vert, 70% de blanc
\colorlet{mélange}{blue!20!black!30!green}
```

### Advanced Techniques

#### Color Mixing and Expressions

L'une des fonctionnalités les plus puissantes de `xcolor` est la syntaxe des expressions de couleur. Vous pouvez mélanger des couleurs à la volée sans les définir préalablement. Par exemple, `\color{red!50!blue}` crée un mélange composé à 50% de rouge et 50% de bleu. Vous pouvez également utiliser le signe `-` pour obtenir la couleur complémentaire : `\color{-red}` [4].

#### Table Coloring

Pour colorer les lignes, colonnes ou cellules d'un tableau, l'option `table` doit être passée à `xcolor` (ce qui charge le paquet `colortbl`). La commande `\rowcolors{ligne_depart}{couleur_impaire}{couleur_paire}` permet d'alterner automatiquement les couleurs des lignes d'un tableau, ce qui améliore considérablement la lisibilité des données denses [4].

#### Color Series

`xcolor` permet de définir des séries de couleurs qui évoluent de manière séquentielle (par exemple, un dégradé du rouge au bleu) pour une utilisation dans des graphiques ou des éléments répétitifs [4].

### Common Workflows and Best Practices

1.  **Définition dans le préambule** : Définissez toujours vos couleurs personnalisées dans le préambule. Cela permet de les réutiliser facilement et garantit leur disponibilité pour d'autres paquets (comme `listings` ou `tikz`) [5].
2.  **Utilisation de `xcolor`** : Préférez systématiquement `xcolor` à `color` pour sa robustesse et ses fonctionnalités étendues.
3.  **Ordre de chargement** : Si vous utilisez des paquets graphiques complexes comme TikZ ou PSTricks, chargez `xcolor` avant eux. Dans la classe `beamer`, passez les options de couleur directement à la classe : `\documentclass[usenames,dvipsnames]{beamer}` [5].
4.  **Cohérence colorimétrique** : Pour les documents destinés à l'impression professionnelle, définissez un modèle de couleur cible global (par exemple, `\selectcolormodel{cmyk}`) pour garantir que toutes les couleurs sont converties de manière appropriée [4].

### Common Mistakes

*   **Erreur "Undefined color"** : Souvent causée par un oubli de l'option `dvipsnames` ou par une erreur de casse dans le nom de la couleur (ex: `darkblue` au lieu de `DarkBlue`).
*   **Conflits d'options (Option clash)** : Se produit lorsque `xcolor` est chargé plusieurs fois avec des options différentes par divers paquets. La solution consiste à passer les options globalement via `\documentclass`.
*   **Débordement de couleur** : L'utilisation de `\color` sans délimiter sa portée avec des accolades `{}` entraînera la coloration de tout le texte subséquent.

### Ecosystem Integrations

Les couleurs définies via `xcolor` s'intègrent parfaitement avec le reste de l'écosystème LaTeX. Elles peuvent être utilisées directement dans les environnements graphiques `TikZ` et `pgfplots`, pour la coloration syntaxique du code avec `listings` ou `minted`, et pour la personnalisation des hyperliens avec `hyperref` [4] [5].

### References

[1] [Using colors in LaTeX - Overleaf](https://www.overleaf.com/learn/latex/Using_colors_in_LaTeX)
[2] [LaTeX Color Definitions - latexcolor.com](https://latexcolor.com/)
[3] [Package color - CTAN](https://ctan.org/pkg/color)
[4] [Extending LaTeX's color facilities: the xcolor package - CTAN](https://ctan.math.washington.edu/tex-archive/macros/latex/contrib/xcolor/xcolor.pdf)
[5] [LaTeX/Colors - Wikibooks](https://en.wikibooks.org/wiki/LaTeX/Colors)