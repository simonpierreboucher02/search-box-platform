# LaTeX
## Mise en page et conception

La mise en page et la conception d'un document LaTeX sont des aspects fondamentaux pour garantir la lisibilité, l'esthétique et la conformité aux normes éditoriales. LaTeX offre un contrôle granulaire sur presque tous les éléments de la page, des marges à la taille du texte, en passant par l'en-tête et le pied de page. Ce document explore les concepts clés, les outils majeurs et les meilleures pratiques pour maîtriser la mise en page dans LaTeX.

### 1. Vue d'ensemble et concepts fondamentaux

LaTeX gère la mise en page par défaut de manière intelligente, en s'appuyant sur la classe de document choisie (par exemple, `article`, `book`, `report`). Cependant, pour des besoins spécifiques, il est souvent nécessaire de personnaliser ces réglages. Les **dimensions de la page** sont définies par plusieurs paramètres internes de TeX, qui peuvent être modifiés pour ajuster l'apparence du document [1].

Les concepts clés incluent :

*   **Taille du papier** (`\paperwidth`, `\paperheight`) : Les dimensions physiques de la page.
*   **Zone de texte** (`\textwidth`, `\textheight`) : La largeur et la hauteur de la zone où le texte est affiché.
*   **Marges** (`\oddsidemargin`, `\evensidemargin`, `\topmargin`, `\headheight`, `\headsep`, `\footskip`) : L'espace blanc autour de la zone de texte. LaTeX différencie souvent les marges des pages paires et impaires dans les documents recto-verso.
*   **Décalages** (`\hoffset`, `\voffset`) : Des ajustements globaux pour déplacer la page horizontalement et verticalement.

### 2. Architecture et flux de travail courants

LaTeX calcule la mise en page en fonction de la classe de document et des options passées à `\documentclass`. Pour une personnalisation, le flux de travail typique implique l'utilisation de packages spécialisés qui simplifient la modification de ces paramètres internes.

Le package `geometry` est l'outil le plus recommandé pour ajuster la mise en page, car il offre une interface intuitive et flexible. Pour visualiser la mise en page actuelle et comprendre l'impact des modifications, le package `layouts` est extrêmement utile [3].

### 3. Outils et packages majeurs

#### 3.1. Le package `geometry`

Le package `geometry` [2] est la solution moderne et flexible pour contrôler la mise en page. Il permet de spécifier les marges, la taille du papier et l'orientation de manière simple et cohérente. Il peut être utilisé en passant des options à `\usepackage` ou via la commande `\geometry` dans le préambule.

**Exemple d'utilisation de `geometry` :**

```latex
\documentclass{article}
\usepackage[a4paper, total={170mm, 257mm}, left=20mm, top=20mm]{geometry}
\usepackage{blindtext} % Pour générer du texte factice

\begin{document}
\section*{Introduction}
\blindtext[3]
\end{document}
```

Ce code définit un document A4 avec une zone de texte de 170mm de large et 257mm de haut, avec une marge gauche et supérieure de 20mm. Les marges droite et inférieure sont calculées automatiquement.

**Options courantes de `geometry` :**

| Option | Description | Exemple |
| :----- | :---------- | :------ |
| `paperwidth`, `paperheight` | Définit la largeur et la hauteur du papier. | `paperwidth=5.5in, paperheight=8.5in` |
| `a4paper`, `letterpaper`, etc. | Tailles de papier prédéfinies. | `a4paper` |
| `landscape`, `portrait` | Orientation du papier. | `landscape` |
| `margin` | Définit toutes les marges à une valeur unique. | `margin=1in` |
| `left`, `right`, `top`, `bottom` | Définit les marges individuelles. | `left=1.25in, top=1in` |
| `total={width, height}` | Définit la largeur et la hauteur totales de la zone de texte. | `total={6in, 8in}` |
| `includehead`, `includefoot`, `includeheadfoot` | Inclut l'en-tête/pied de page dans le calcul de `total`. | `includeheadfoot` |
| `headheight`, `headsep` | Hauteur de l'en-tête et séparation avec le texte. | `headheight=12pt, headsep=25pt` |
| `footskip` | Distance entre la ligne de base de la dernière ligne de texte et la ligne de base du pied de page. | `footskip=30pt` |
| `marginparwidth`, `marginparsep` | Largeur et séparation des notes de marge. | `marginparwidth=35pt` |

Pour des ajustements temporaires de la géométrie, `geometry` propose les commandes `\newgeometry` et `\restoregeometry` :

```latex
\newgeometry{margin=0.5in} % Nouvelles marges pour une section
% Contenu avec les nouvelles marges
\restoregeometry % Retour aux marges précédentes
```

#### 3.2. Le package `layouts`

Le package `layouts` [3] est un outil de diagnostic qui permet de visualiser graphiquement la mise en page actuelle d'un document LaTeX. Il est particulièrement utile pour comprendre comment les différents paramètres interagissent et pour déboguer des problèmes de mise en page.

**Exemple d'utilisation de `layouts` :**

```latex
\documentclass{article}
\usepackage{layout}

\begin{document}
\section*{Mise en page par défaut}
Voici la mise en page par défaut :
\vspace{10pt}
\layout

\section*{Modifications des marges}
\setlength{\marginparwidth}{0pt}
\setlength{\marginparsep}{0pt}
\layout*
\end{document}
```

La commande `\layout` (ou `\layout*` pour recalculer les valeurs internes) génère un diagramme détaillé de la page, indiquant les dimensions de chaque élément (marges, corps de texte, en-têtes, pieds de page, etc.).

#### 3.3. Le package `fullpage` (obsolète)

Le package `fullpage` est une approche plus ancienne pour réduire les marges à des valeurs standardisées (environ un pouce). Cependant, il est généralement déconseillé en faveur de `geometry` car il peut créer des lignes de texte excessivement longues, nuisant à la lisibilité [1].

### 4. Commandes importantes

*   `\documentclass[options]{classe}` : Définit la classe du document et des options globales comme la taille du papier (`a4paper`, `letterpaper`) ou le mode recto-verso (`twoside`).
*   `\usepackage[options]{package}` : Charge un package avec des options spécifiques.
*   `\geometry{options}` : Configure la mise en page avec le package `geometry`.
*   `\setlength{commande}{longueur}` : Définit une longueur spécifique pour une commande LaTeX (par exemple, `\setlength{\textwidth}{15cm}`).
*   `\addtolength{commande}{longueur}` : Ajoute une longueur à une commande existante (par exemple, `\addtolength{\voffset}{-5pt}`).
*   `\special{...}` : Permet de passer des commandes spécifiques au pilote de sortie (par exemple, pour forcer la taille du papier dans les flux DVI vers PDF) [1].

### 5. Options de configuration

La configuration de la mise en page peut être adaptée à divers besoins :

*   **Taille du papier** : Bien que LaTeX utilise par défaut le format US Letter, il est crucial de spécifier `a4paper` pour les documents destinés à l'Europe et à la plupart des autres régions du monde. Le package `geometry` facilite cette tâche.
*   **Marges** : Les marges par défaut de LaTeX sont conçues pour une lisibilité optimale (environ 60-70 caractères par ligne). Les modifier excessivement peut nuire à l'expérience de lecture. `geometry` permet un contrôle précis des marges individuelles ou globales.
*   **Orientation** : L'option `landscape` (paysage) peut être activée via `geometry` pour des documents nécessitant une orientation horizontale.
*   **Recto-verso** : L'option `twoside` dans `\documentclass` configure le document pour l'impression recto-verso, ajustant les marges intérieures et extérieures en conséquence.

### 6. Meilleures pratiques

*   **Privilégier `geometry`** : Toujours utiliser le package `geometry` pour les ajustements de mise en page, car il est robuste, flexible et bien documenté. Éviter les modifications manuelles directes des paramètres TeX avec `\setlength` autant que possible, sauf pour des ajustements très fins.
*   **Lisibilité** : Maintenir une longueur de ligne de 60 à 70 caractères pour une lisibilité optimale. Si les marges sont réduites, envisager une mise en page à deux colonnes pour conserver des lignes courtes [1].
*   **Cohérence** : Appliquer une mise en page cohérente à l'ensemble du document, sauf si des sections spécifiques nécessitent délibérément des ajustements (par exemple, des annexes avec des tableaux larges).
*   **Visualisation** : Utiliser le package `layouts` pour visualiser et comprendre l'impact des modifications de mise en page, surtout lors de l'expérimentation.
*   **Documentation officielle** : Toujours consulter la documentation des packages (par exemple, `geometry.pdf` sur CTAN) pour des informations détaillées et les dernières fonctionnalités.

### 7. Erreurs courantes

*   **Taille de papier par défaut** : Oublier de spécifier `a4paper` (ou la taille appropriée) peut entraîner des problèmes d'impression ou d'affichage dans les régions où US Letter n'est pas standard.
*   **Marges excessives** : Réduire drastiquement les marges sans considérer la longueur des lignes peut rendre le texte difficile à lire.
*   **Utilisation de packages obsolètes** : `fullpage` ou `a4wide` sont des exemples de packages qui devraient être remplacés par `geometry` [1].
*   **Problèmes avec `\special`** : L'utilisation incorrecte de `\special` pour la taille du papier peut être complexe et est souvent mieux gérée par `geometry`.

### 8. Techniques avancées

*   **Mise en page par page** : Pour des besoins très spécifiques, `geometry` permet de définir des mises en page différentes pour des pages individuelles ou des sections via `\newgeometry` et `\restoregeometry`.
*   **Classes de document personnalisées** : Pour des projets de grande envergure ou des exigences éditoriales uniques, la création d'une classe de document personnalisée offre le contrôle le plus complet sur la mise en page.

### 9. Utilisation dans le monde réel

La maîtrise de la mise en page est essentielle pour :

*   **Thèses et mémoires** : Respecter les directives strictes des universités concernant les marges, la taille du papier et les en-têtes.
*   **Articles scientifiques** : Se conformer aux formats spécifiques des revues, souvent définis par des classes ou des packages LaTeX dédiés.
*   **Livres et publications** : Créer des designs esthétiques et lisibles pour des publications professionnelles.
*   **Documents techniques** : Assurer une présentation claire et structurée des informations.

### 10. Recommandations professionnelles

Pour une mise en page professionnelle et robuste en LaTeX, il est recommandé de :

1.  **Commencer avec une classe de document appropriée** (`article`, `book`, `report`, ou une classe spécifique à l'éditeur/institution).
2.  **Utiliser le package `geometry`** pour toutes les modifications de taille de papier, marges et orientation.
3.  **Vérifier la lisibilité** en s'assurant que la longueur des lignes de texte reste dans une plage confortable (idéalement 60-70 caractères).
4.  **Utiliser le package `layouts`** pour visualiser et valider la mise en page, surtout lors de modifications complexes.
5.  **Toujours compiler et prévisualiser** fréquemment le document pour s'assurer que les changements de mise en page ont l'effet désiré.

### 11. Intégrations de l'écosystème

Des plateformes comme **Overleaf** [4] offrent un environnement de développement LaTeX en ligne qui simplifie la gestion des packages et la compilation, facilitant ainsi l'expérimentation avec la mise en page. Le **CTAN (Comprehensive TeX Archive Network)** [5] est la source principale pour trouver et télécharger des packages LaTeX, y compris `geometry` et `layouts`.

### 12. Références

[1] LaTeX/Page Layout - Wikibooks, open books for an open world. Disponible sur : [https://en.wikibooks.org/wiki/LaTeX/Page_Layout](https://en.wikibooks.org/wiki/LaTeX/Page_Layout)
[2] Page size and margins - Overleaf, Online LaTeX Editor. Disponible sur : [https://www.overleaf.com/learn/latex/Page_size_and_margins](https://www.overleaf.com/learn/latex/Page_size_and_margins)
[3] The layouts package: User manual - MIT. Disponible sur : [https://web.mit.edu/texsrc/source/latex/layouts/layman.pdf](https://web.mit.edu/texsrc/source/latex/layouts/layman.pdf)
[4] Overleaf. Disponible sur : [https://www.overleaf.com/](https://www.overleaf.com/)
[5] CTAN: Comprehensive TeX Archive Network. Disponible sur : [https://www.ctan.org/](https://www.ctan.org/)
