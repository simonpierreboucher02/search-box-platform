# LaTeX
## Classes de Documents

### 1. Vue d'ensemble

LaTeX, un système de composition de documents largement utilisé dans les milieux académiques et scientifiques, repose sur le concept de **classes de documents** pour définir la structure globale et l'apparence d'un document [1]. Une classe de document est un ensemble de règles et de styles prédéfinis qui dictent la mise en page, les polices, les en-têtes, les pieds de page, la numérotation des sections, et d'autres éléments visuels. En choisissant la classe de document appropriée, les utilisateurs peuvent adapter leur document à des exigences spécifiques, qu'il s'agisse d'un article scientifique, d'un livre, d'un rapport technique ou d'une présentation.

### 2. Concepts Fondamentaux

Au cœur de la flexibilité de LaTeX se trouve la commande `\documentclass{classe}`. Cette commande, placée au début de tout document LaTeX (dans le préambule), spécifie la classe de document à utiliser. La classe charge un fichier `.cls` correspondant qui contient toutes les définitions de style et de structure. Par exemple, `\documentclass{article}` chargera le fichier `article.cls`.

Les classes de documents standard fournies avec LaTeX sont conçues pour couvrir les besoins les plus courants. Elles sont hautement configurables via des **options de classe**, qui sont passées entre crochets à la commande `\documentclass`. Ces options permettent de modifier des aspects tels que la taille de la police, le format du papier, l'orientation (recto simple ou recto verso), et bien d'autres [2].

### 3. Terminologie Clé

*   **Classe de Document (.cls)**: Un fichier qui définit la structure et le style d'un type de document spécifique (par exemple, `article.cls`, `book.cls`).
*   **Option de Classe**: Des paramètres facultatifs passés à `\documentclass` pour modifier le comportement ou l'apparence de la classe (par exemple, `[12pt]`, `[a4paper]`, `[twoside]`).
*   **Préambule**: La partie du document LaTeX située entre `\documentclass` et `\begin{document}`. C'est là que les classes sont déclarées, les packages sont chargés et les configurations globales sont définies.
*   **Package (.sty)**: Un fichier qui étend les fonctionnalités de LaTeX ou modifie le comportement des classes de documents (par exemple, `geometry.sty`, `amsmath.sty`).

### 4. Flux de Travail Courants

Le choix et l'utilisation d'une classe de document suivent généralement un flux de travail simple :

1.  **Identification du type de document**: Déterminer si le document est un article, un rapport, un livre, une lettre, etc.
2.  **Sélection de la classe de base**: Choisir l'une des classes standard ou une classe spécialisée disponible sur CTAN ou fournie par une institution.
3.  **Configuration des options**: Appliquer les options nécessaires pour ajuster la taille de la police, le format du papier, le mode recto/verso, etc.
4.  **Chargement des packages**: Ajouter des packages pour des fonctionnalités supplémentaires (par exemple, `graphicx` pour les images, `amsmath` pour les mathématiques avancées).

### 5. Outils et Packages Majeurs

LaTeX est livré avec plusieurs classes de documents standard, chacune adaptée à un usage spécifique. De plus, de nombreux packages sont disponibles pour étendre ou modifier le comportement de ces classes.

#### Classes de Documents Standard

| Classe | Description |
| :--- | :--- |
| `article` | Pour les articles de journaux, les présentations courtes, les rapports courts, la documentation de programme, les invitations, etc. |
| `report` | Pour les rapports plus longs contenant plusieurs chapitres, les petits livres, les thèses, etc. |
| `book` | Pour les vrais livres. |
| `letter` | Pour écrire des lettres. |
| `slides` | Pour les diapositives. |
| `proc` | Une classe pour les actes de conférences, basée sur la classe `article`. |
| `minimal` | Une classe minimale, principalement utilisée pour le débogage. |

#### Classes de Documents Avancées et Spécialisées

| Classe | Description |
| :--- | :--- |
| `beamer` | La classe standard de facto pour créer des présentations et des diaporamas professionnels. |
| `memoir` | Une classe très flexible pour la composition de livres, de fictions et de thèses, intégrant les fonctionnalités de nombreux packages. |
| `scrartcl`, `scrbook`, `scrreprt` | Les classes KOMA-Script, qui offrent des alternatives européennes (allemandes) aux classes standard avec une typographie améliorée. |
| `amsart`, `amsbook` | Classes fournies par l'American Mathematical Society (AMS) pour les articles et les livres mathématiques. |
| `elsarticle` | Classe pour la soumission d'articles aux revues d'Elsevier. |
| `IEEEtran` | Classe pour la soumission d'articles aux revues et conférences de l'IEEE. |

### 6. Commandes Importantes

La commande principale pour les classes de documents est `\documentclass`.

```latex
\documentclass[options]{classe}
```

*   `classe`: Nom de la classe de document (par exemple, `article`, `book`, `report`).
*   `options`: Liste d'options séparées par des virgules (par exemple, `10pt`, `a4paper`, `twocolumn`).

### 7. Options de Configuration

Les options de classe permettent de personnaliser l'apparence du document. Voici quelques-unes des options les plus courantes :

| Option | Description |
| :--- | :--- |
| `10pt`, `11pt`, `12pt` | Définit la taille de la police principale du document. La valeur par défaut est généralement `10pt`. |
| `a4paper`, `letterpaper`, etc. | Définit la taille du papier. La valeur par défaut dépend de la distribution TeX, mais est souvent `letterpaper` aux États-Unis et `a4paper` en Europe. |
| `fleqn` | Aligne les équations mathématiques à gauche au lieu de les centrer. |
| `leqno` | Place les numéros d'équation à gauche au lieu de la droite. |
| `titlepage`, `notitlepage` | Spécifie si une nouvelle page doit être commencée après le titre du document. La classe `article` n'en commence pas par défaut, contrairement à `report` et `book`. |
| `twocolumn` | Compose le document en deux colonnes. |
| `twoside`, `oneside` | Spécifie si la sortie doit être formatée pour une impression recto verso ou recto simple. Les classes `article` et `report` sont `oneside` par défaut, tandis que `book` est `twoside` par défaut [2]. |
| `landscape` | Change la mise en page du document pour l'imprimer en mode paysage. |
| `openright`, `openany` | Détermine si les chapitres doivent commencer sur une page de droite (impaire) ou sur la prochaine page disponible. `book` utilise `openright` par défaut, `report` utilise `openany`. |

Exemple d'utilisation d'options multiples :

```latex
\documentclass[12pt, a4paper, twoside, twocolumn]{article}
```

### 8. Bonnes Pratiques

*   **Choisir la bonne classe**: Ne pas utiliser `article` pour un livre ou `book` pour un court article. Le choix de la classe est fondamental pour la structure sémantique du document.
*   **Utiliser les options de classe**: Préférer les options de classe aux commandes manuelles dans le préambule lorsque c'est possible, car elles sont souvent mieux intégrées et gérées par la classe.
*   **Éviter les conflits**: Soyez conscient que certains packages peuvent entrer en conflit avec les options de classe ou d'autres packages. Lisez la documentation des packages pour éviter les problèmes.
*   **Personnalisation via packages**: Pour des personnalisations plus poussées (marges, polices spécifiques), utilisez des packages dédiés comme `geometry`, `fontspec`, etc., plutôt que de modifier directement les fichiers de classe.
*   **Utiliser KOMA-Script ou Memoir pour les projets complexes**: Pour les livres ou les thèses, les classes standard peuvent s'avérer limitées. Les classes KOMA-Script (`scrbook`) ou `memoir` offrent une flexibilité et des options typographiques bien supérieures.

### 9. Erreurs Courantes

*   **Oublier `\documentclass`**: Un document LaTeX doit toujours commencer par la déclaration de la classe.
*   **Placer des commandes après `\begin{document}` qui devraient être dans le préambule**: Les packages et les options de classe doivent être déclarés avant `\begin{document}`.
*   **Utiliser des options incompatibles**: Certaines options de classe peuvent être mutuellement exclusives ou ne pas être prises en charge par toutes les classes (par exemple, la classe `slides` ne supporte pas l'option `twoside` [2]).
*   **Modifier directement les fichiers `.cls` standard**: Il ne faut jamais modifier les fichiers de classe standard du système. Si une modification est nécessaire, il faut créer une copie locale ou écrire un package/une classe dérivée.

### 10. Techniques Avancées

Pour des besoins très spécifiques, il est possible de **créer sa propre classe de document** ou de modifier une classe existante. Cela implique la création d'un fichier `.cls` qui hérite d'une classe de base et ajoute ou modifie des commandes et des environnements. Cette approche est complexe et nécessite une bonne compréhension de la programmation LaTeX [3].

Un fichier de classe personnalisé commence généralement par :

```latex
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{maclasse}[2023/10/27 Ma classe personnalisée]

% Hériter de la classe article
\LoadClass[a4paper, 12pt]{article}

% Définitions personnalisées...
```

### 11. Utilisation dans le Monde Réel

Voici un exemple complet et compilable montrant l'utilisation de la classe `article` avec des options et des packages courants, ainsi que l'utilisation du package `layout` pour visualiser les effets des options de classe sur la mise en page [2] :

```latex
\documentclass[a4paper, 11pt, twoside]{article}

\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage[french]{babel}
\usepackage{layout} % Pour afficher la mise en page
\usepackage{lipsum} % Pour générer du faux texte

\title{Exemple de Classe de Document}
\author{Auteur Anonyme}
\date{\today}

\begin{document}

\maketitle

\begin{abstract}
Ce document illustre l'utilisation de la classe \texttt{article} avec les options \texttt{a4paper}, \texttt{11pt} et \texttt{twoside}.
\end{abstract}

\section{Introduction}
La commande \verb|\layout| ci-dessous générera un diagramme montrant les dimensions de la page résultant des options de classe choisies.

\layout

\section{Texte de remplissage}
\lipsum[1-5]

\end{document}
```

### 12. Recommandations Professionnelles

Pour un travail professionnel, il est conseillé de :

*   **Toujours commencer par une classe standard** ou une classe institutionnelle si disponible.
*   **Utiliser un éditeur LaTeX moderne** (comme Overleaf, TeXstudio) qui offre une compilation rapide et une détection d'erreurs efficace.
*   **Versionner vos documents** avec Git ou un autre système de contrôle de version, surtout pour les projets collaboratifs ou de longue haleine.
*   **Consulter la documentation** des classes et des packages que vous utilisez. Le CTAN est une ressource inestimable.
*   **Privilégier la sémantique à la présentation**: Laissez la classe de document gérer la mise en forme. Concentrez-vous sur la structure logique de votre contenu en utilisant les commandes appropriées (`\section`, `\emph`, etc.) plutôt que de forcer des espacements ou des polices manuellement.

### 13. Intégrations de l'Écosystème

*   **CTAN (Comprehensive TeX Archive Network)**: La principale source de packages et de classes LaTeX. C'est là que vous trouverez la plupart des classes non standard, comme les classes spécifiques aux éditeurs (IEEE, Elsevier, Springer) [4].
*   **Overleaf**: Un éditeur LaTeX en ligne qui facilite la collaboration et offre de nombreux modèles basés sur différentes classes de documents, permettant de démarrer rapidement un projet sans se soucier de la configuration initiale [5].
*   **GitHub**: De nombreux développeurs et institutions hébergent leurs classes de documents personnalisées sur GitHub, souvent avec des exemples et une documentation, facilitant le partage et la maintenance.

### 14. Références

[1] LaTeX Project. *LaTeX2e: An unofficial reference manual*. [https://www.latex-project.org/help/documentation/](https://www.latex-project.org/help/documentation/)
[2] Overleaf. *Single sided and double sided documents*. [https://www.overleaf.com/learn/latex/Single_sided_and_double_sided_documents](https://www.overleaf.com/learn/latex/Single_sided_and_double_sided_documents)
[3] Overleaf. *Writing your own class*. [https://www.overleaf.com/learn/latex/Writing_your_own_class](https://www.overleaf.com/learn/latex/Writing_your_own_class)
[4] CTAN. *Class topic*. [https://ctan.org/topic/class?lang=en](https://ctan.org/topic/class?lang=en)
[5] Overleaf. *Overleaf Templates*. [https://www.overleaf.com/latex/templates](https://www.overleaf.com/latex/templates)
