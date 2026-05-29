# LaTeX
## Programmation de Macros

La programmation de macros en LaTeX est une compétence essentielle pour les utilisateurs avancés et les développeurs de packages, permettant d'étendre les fonctionnalités du système de composition et d'automatiser des tâches répétitives. Ce document explore les principes fondamentaux, les techniques avancées et les meilleures pratiques de la création de macros, en s'appuyant sur les mécanismes internes de TeX et les outils fournis par LaTeX.

### Vue d'ensemble

LaTeX, construit sur le moteur de composition TeX de Donald Knuth, offre une flexibilité inégalée pour la création de documents. Au cœur de cette flexibilité se trouve le concept de **macro**, une séquence d'instructions TeX ou LaTeX qui peut être définie une fois et réutilisée plusieurs fois. Les macros permettent de simplifier la syntaxe, d'assurer la cohérence stylistique et de créer des commandes personnalisées adaptées à des besoins spécifiques. Ce guide détaillera comment les macros fonctionnent, comment les créer efficacement et comment éviter les pièges courants.

### Concepts Fondamentaux

La compréhension de la programmation de macros en LaTeX nécessite une familiarisation avec plusieurs concepts clés du moteur TeX sous-jacent:

*   **Codes de Catégorie (Category Codes)**: TeX traite chaque caractère d'un fichier d'entrée en lui assignant un code de catégorie, qui détermine son rôle et son comportement. Il existe 16 codes de catégorie (0 à 15), chacun ayant une signification spécifique (par exemple, 0 pour les caractères d'échappement comme `\`, 11 pour les lettres, 10 pour les espaces) [1]. La modification des codes de catégorie via la commande `\catcode` offre une puissance considérable mais doit être utilisée avec prudence.

    | Code de Catégorie | Description | Exemples Standard |
    | :---------------- | :---------- | :---------------- |
    | 0 | Caractère d'échappement | `\` |
    | 1 | Début de groupe | `{` |
    | 2 | Fin de groupe | `}` |
    | 3 | Bascule en mode mathématique | `$` |
    | 4 | Tabulation d'alignement | `&` |
    | 5 | Fin de ligne | `\r` (ASCII 13) |
    | 6 | Paramètre de macro | `#` |
    | 7 | Exposant | `^` |
    | 8 | Indice | `_` |
    | 9 | Caractère ignoré | `null` (ASCII 0) |
    | 10 | Espaceur | ` ` (espace), `\t` (tabulation) |
    | 11 | Lettre | `A-Z`, `a-z` |
    | 12 | Autre | `0-9`, `,`, `.`, `;`, `?`, `"` |
    | 13 | Caractère actif | `~` |
    | 14 | Caractère de commentaire | `%` |
    | 15 | Caractère invalide | `DEL` (ASCII 127) |

*   **Tokens**: TeX convertit le flux de caractères d'entrée en une séquence de "tokens". Un token est une unité atomique que TeX peut traiter. Il existe deux types principaux de tokens : les tokens de caractère (combinant un code de caractère et son code de catégorie) et les tokens de commande (représentant une commande ou une macro) [2]. La manipulation des tokens est au cœur de la programmation de macros.
*   **Expansion**: Le processus par lequel TeX remplace une macro par son texte de remplacement. L'expansion est un concept crucial pour comprendre comment les macros sont traitées et comment elles interagissent avec d'autres commandes. TeX effectue une expansion récursive jusqu'à ce que tous les tokens soient réduits à des primitives TeX ou à des caractères à composer.
*   **Primitives TeX**: Ce sont les commandes de base, de bas niveau, intégrées directement dans le moteur TeX. Elles ne sont pas définies en termes d'autres commandes et constituent les blocs de construction fondamentaux de toutes les macros LaTeX. Des exemples incluent `\def`, `\catcode`, `\relax`.
*   **Registres TeX**: TeX fournit un ensemble de registres (par exemple, des registres de compteurs, de dimensions, de boîtes) qui peuvent être utilisés pour stocker des valeurs numériques, des longueurs ou du contenu de boîtes. Ils sont essentiels pour la programmation de macros plus complexes.

### Terminologie

| Terme | Définition | Contexte LaTeX |
| :---- | :--------- | :------------- |
| **Macro** | Une séquence d'instructions TeX ou LaTeX définie par l'utilisateur qui peut être invoquée par un nom unique. | Permet de créer des commandes personnalisées et d'automatiser des tâches. |
| **Argument** | Les données passées à une macro lors de son invocation. | Les arguments sont désignés par `#1`, `#2`, etc., dans la définition de la macro. |
| **Paramètre** | Les placeholders (`#1`, `#2`) dans la définition d'une macro qui seront remplacés par les arguments lors de l'expansion. | Le texte de paramètre (`<parameter text>`) définit la signature de la macro. |
| **Délimiteur** | Des tokens arbitraires dans le texte de paramètre d'une macro qui aident TeX à identifier les limites des arguments. | Les délimiteurs ne sont pas composés mais sont utilisés pour la correspondance de motifs [4]. |
| **Commande de contrôle (Control Sequence)** | Un nom de commande TeX ou LaTeX commençant par `\`. Peut être un mot de contrôle (plusieurs lettres) ou un symbole de contrôle (une seule lettre). | `\section`, `\textbf`, `\jobname` sont des exemples de commandes de contrôle. |
| **Fragile** | Une commande qui peut échouer dans certains contextes (par exemple, dans les arguments mobiles comme les titres de section ou les légendes de figures) si elle n'est pas protégée. | Les commandes fragiles doivent souvent être précédées de `\protect` ou définies avec `\DeclareRobustCommand`. |
| **Robuste** | Une commande qui fonctionne de manière fiable dans tous les contextes, y compris les arguments mobiles. | `\textbf` est une commande robuste. `\DeclareRobustCommand` est utilisée pour créer des macros robustes. |

### Architecture de la Programmation de Macros

L'architecture de la programmation de macros en LaTeX est intrinsèquement liée au fonctionnement interne du moteur TeX. TeX opère en plusieurs étapes clés [1, 2, 3]:

1.  **Phase de Lecture (Scanning)**: TeX lit le fichier d'entrée caractère par caractère, assigne des codes de catégorie à chacun et les convertit en tokens.
2.  **Phase d'Expansion**: TeX traite les tokens, en remplaçant les macros par leur texte de remplacement jusqu'à ce que seuls des primitives TeX ou des caractères à composer restent.
3.  **Phase d'Exécution**: Les primitives TeX sont exécutées, ce qui implique la construction de boîtes (horizontales et verticales), l'application de dimensions, l'insertion de pénalités et de "glue" (espaces flexibles).
4.  **Phase de Composition (Typesetting)**: Les boîtes sont arrangées sur la page pour former le document final.

La programmation de macros intervient principalement dans les phases de lecture et d'expansion, où les définitions de macros influencent la manière dont le texte est tokenisé et étendu. Les macros sont essentiellement des listes de tokens stockées en mémoire, qui sont insérées dans le flux d'entrée de TeX lorsqu'elles sont appelées [4].

### Flux de Travail Courants

Les flux de travail courants impliquant la programmation de macros incluent:

*   **Définition de nouvelles commandes**: Créer des raccourcis pour des séquences de texte ou des commandes fréquemment utilisées.
*   **Définition de nouveaux environnements**: Créer des blocs de contenu avec un formatage spécifique (par exemple, des blocs de code, des théorèmes).
*   **Personnalisation de commandes existantes**: Modifier le comportement des commandes LaTeX standard.
*   **Développement de packages**: Regrouper des macros et des fonctionnalités pour une réutilisation facile dans différents documents.
*   **Automatisation de tâches**: Générer du contenu répétitif ou conditionnel.

Chaque flux de travail repose sur une compréhension solide des commandes de définition de macros et de leurs nuances.

### Outils et Packages Majeurs

Plusieurs packages LaTeX sont essentiels pour la programmation de macros, offrant des fonctionnalités étendues et des syntaxes plus conviviales que les primitives TeX pures.

| Package | Description | Utilisation Typique |
| :------ | :---------- | :------------------ |
| **`xparse`** | Fournit une interface moderne et flexible pour la définition de commandes et d'environnements, avec une gestion sophistiquée des arguments (obligatoires, optionnels, étoiles, etc.). | Création de macros avec des signatures d'arguments complexes et robustes. [CTAN: xparse](https://ctan.org/pkg/xparse) |
| **`etoolbox`** | Offre une boîte à outils pour la programmation de macros, y compris des tests conditionnels, des boucles, et des outils pour manipuler les listes de tokens. | Logique conditionnelle, itérations, manipulation de hooks. [CTAN: etoolbox](https://ctan.org/pkg/etoolbox) |
| **`expl3` (LaTeX3)** | Le langage de programmation de bas niveau pour le futur de LaTeX. Il fournit une syntaxe cohérente et des outils puissants pour la manipulation de tokens, de chaînes de caractères, et de listes. | Développement de packages complexes et de nouvelles fonctionnalités LaTeX. [LaTeX3 Project](https://www.latex-project.org/latex3/) |
| **`environ`** | Permet de capturer le contenu d'un environnement comme argument d'une macro, ce qui est utile pour les environnements qui modifient leur contenu. | Création d'environnements personnalisés qui traitent leur contenu avant la composition. [CTAN: environ](https://ctan.org/pkg/environ) |
| **`xspace`** | Gère automatiquement l'espacement après les macros, évitant les problèmes d'espacement indésirables. | Amélioration de l'expérience utilisateur pour les macros sans arguments. [CTAN: xspace](https://ctan.org/pkg/xspace) |

### Commandes Importantes

La programmation de macros repose sur un ensemble de commandes fondamentales, à la fois primitives TeX et commandes LaTeX de haut niveau.

#### Commandes de Définition de Macros

*   `\newcommand{cmd}[num_args][default]{definition}`: La commande LaTeX standard pour définir une nouvelle macro. `cmd` est le nom de la commande, `num_args` (optionnel) spécifie le nombre d'arguments (jusqu'à 9), et `default` (optionnel) fournit une valeur par défaut pour le premier argument optionnel. `definition` est le corps de la macro. LaTeX vérifie si `cmd` existe déjà pour éviter les conflits [3].
    ```latex
    \newcommand{\mycommand}{Ceci est ma première commande.}
    \newcommand{\myargcommand}[1]{Mon argument est : #1.}
    \newcommand{\myoptcommand}[2][Défaut]{Le premier est #1 et le second est #2.}

    \mycommand
    \myargcommand{Valeur}
    \myoptcommand{Obligatoire}
    \myoptcommand[Optionnel]{Obligatoire}
    ```

*   `\renewcommand{cmd}[num_args][default]{definition}`: Similaire à `\newcommand`, mais est utilisée pour redéfinir une commande existante.

*   `\providecommand{cmd}[num_args][default]{definition}`: Définit une commande uniquement si elle n'existe pas déjà.

*   `\newenvironment{name}[num_args][default]{begin_def}{end_def}`: Définit un nouvel environnement. `begin_def` est exécuté au début de l'environnement (`\begin{name}`) et `end_def` à la fin (`\end{name}`).
    ```latex
    \newenvironment{myenv}[1]{\textbf{Début de l'environnement: #1}}{\textbf{Fin de l'environnement.}}

    \begin{myenv}{Titre}
    Ceci est le contenu de mon environnement.
    \end{myenv}
    ```

*   `\renewenvironment{name}[num_args][default]{begin_def}{end_def}`: Redéfinit un environnement existant.

*   `\def\cmd#1#2...{definition}`: La primitive TeX pour définir des macros. Elle est plus puissante mais aussi plus complexe que `\newcommand`, car elle ne vérifie pas les conflits et permet des syntaxes d'arguments plus complexes (par exemple, des délimiteurs arbitraires) [4].
    ```latex
    \def\myprimitivecommand#1 #2!{Le premier est #1 et le second est #2.}

    \myprimitivecommand{Bonjour} Monde!
    ```

*   `\edef`, `\gdef`, `\xdef`: Variantes de `\def` qui contrôlent l'expansion de la définition de la macro. `\edef` (expanded definition) expandit complètement la définition au moment de la création. `\gdef` (global definition) rend la macro globale. `\xdef` (eXpanded global definition) combine les deux [4].

#### Commandes Utilitaires

*   `\catcode` : Permet de modifier le code de catégorie d'un caractère. À utiliser avec une extrême prudence.
*   `\makeatletter`, `\makeatother`: Ces commandes sont utilisées pour changer le code de catégorie du caractère `@` (arobase). `\makeatletter` rend `@` une "lettre" (catcode 11), ce qui permet de l'utiliser dans les noms de commandes internes des packages. `\makeatother` restaure son code de catégorie d'origine (catcode 12). Elles sont essentielles pour interagir avec le code interne de LaTeX.
    ```latex
    \makeatletter
    \newcommand{\my@internalcommand}{Ceci est une commande interne.}
    \makeatother

    % \my@internalcommand % Ceci provoquerait une erreur si \makeatletter n'était pas actif.
    ```

*   `\ensuremath{math_code}`: Assure que son argument est traité en mode mathématique, même s'il est appelé en mode texte. Utile pour les symboles mathématiques dans les macros [3].
    ```latex
    \newcommand{\mysymbol}{\ensuremath{\alpha + \beta}}

    Le symbole est \mysymbol.
    ```

*   `\ignorespaces`, `\ignorespacesafterend`: Utilisées dans les définitions d'environnement pour supprimer les espaces indésirables au début ou à la fin du contenu de l'environnement [3].

*   `\protect`: Utilisée pour rendre une commande fragile robuste dans un contexte spécifique (par exemple, `\protect\footnote` dans un titre de section).

### Options de Configuration

La configuration des macros en LaTeX se fait principalement au niveau du préambule du document ou dans des fichiers de classe (`.cls`) et de package (`.sty`).

*   **Définition dans le préambule**: Pour les macros spécifiques à un document, il est courant de les définir dans le préambule (entre `\documentclass{...}` et `\begin{document}`).
    ```latex
    \documentclass{article}
    \usepackage{amsmath}

    \newcommand{\myTitle}{Mon Document Personnalisé}
    \def\myAuthor{Auteur Anonyme}

    \begin{document}
    \title{\myTitle}
    \author{\myAuthor}
    \maketitle
    ...
    \end{document}
    ```

*   **Fichiers de package (`.sty`)**: Pour les macros destinées à être réutilisées dans plusieurs documents ou partagées, il est préférable de les regrouper dans un fichier `.sty`. Ce fichier peut ensuite être chargé avec `\usepackage{monpackage}`.

*   **Fichiers de classe (`.cls`)**: Pour des modifications plus profondes du comportement du document, les macros peuvent être définies dans un fichier de classe personnalisé.

### Meilleures Pratiques

1.  **Nommage Clair et Cohérent**: Utilisez des noms de macros descriptifs et évitez les noms trop génériques qui pourraient entrer en conflit avec des commandes existantes ou futures. Préfixez vos macros avec un identifiant unique (par exemple, `\my@command` si vous travaillez dans un package, ou `\mycmd` pour des commandes personnelles).
2.  **Modularité**: Décomposez les macros complexes en sous-macros plus petites et gérables. Cela facilite la lecture, la maintenance et le débogage.
3.  **Robustesse**: Utilisez `\DeclareRobustCommand` pour les macros qui peuvent apparaître dans des arguments mobiles (titres, légendes, etc.) afin d'éviter les erreurs de "fragilité". Si vous utilisez `\newcommand`, protégez les commandes fragiles avec `\protect` si elles sont utilisées dans des arguments mobiles.
4.  **Gestion des Espaces**: Soyez conscient de la façon dont TeX gère les espaces après les macros. Utilisez `\xspace` du package `xspace` pour gérer automatiquement les espaces après les macros sans arguments, ou ajoutez un `\ ` explicite si nécessaire.
5.  **Documentation**: Documentez vos macros, surtout si elles sont complexes ou destinées à être partagées. Expliquez leur but, leurs arguments, et tout comportement inattendu. Le package `doc` est excellent pour cela.
6.  **Utilisation de `xparse`**: Pour les nouvelles macros, privilégiez `xparse` pour sa gestion moderne et flexible des arguments, ce qui rend les macros plus robustes et plus faciles à utiliser.
7.  **Éviter les Effets de Bord**: Minimisez les effets de bord inattendus. Une macro devrait idéalement faire ce qu'elle est censée faire et rien de plus.

### Erreurs Courantes

*   **Conflits de Noms**: Définir une nouvelle commande avec `\newcommand` qui a le même nom qu'une commande existante entraînera une erreur. Utilisez `\renewcommand` si vous souhaitez explicitement redéfinir, ou `\providecommand` pour définir uniquement si la commande n'existe pas.
*   **Macros Fragiles**: L'utilisation de macros fragiles dans des contextes où TeX effectue une expansion complète (par exemple, dans les arguments de `\section` ou `\caption`) peut entraîner des erreurs. La solution est d'utiliser `\protect` ou `\DeclareRobustCommand`.
*   **Problèmes d'Espacement**: Un espace manquant ou excessif après une macro peut altérer la composition. Par exemple, `\mycommand text` peut ne pas insérer d'espace si `\mycommand` n'est pas correctement définie pour gérer cela. L'utilisation de `\xspace` ou l'ajout d'un `\ ` explicite peut résoudre ce problème.
*   **Mauvaise Compréhension de l'Expansion**: Ne pas comprendre comment TeX expandit les macros peut conduire à des comportements inattendus, en particulier avec `\def` et ses variantes (`\edef`, `\xdef`).
*   **Abus des Codes de Catégorie**: Modifier les codes de catégorie de manière inappropriée peut avoir des conséquences imprévisibles et rendre le document incompatible avec d'autres packages ou classes. C'est une technique avancée à utiliser avec une grande prudence.
*   **Arguments Manquants ou Excessifs**: Appeler une macro avec un nombre incorrect d'arguments. `xparse` aide à gérer cela plus gracieusement.

### Techniques Avancées

La programmation de macros en LaTeX peut devenir très sophistiquée, permettant de créer des systèmes complexes et des interfaces utilisateur puissantes.

*   **Programmation avec `expl3` (LaTeX3)**: Le projet LaTeX3 vise à moderniser le langage LaTeX en fournissant un ensemble de primitives et d'interfaces de programmation plus robustes et cohérentes. `expl3` est le langage de programmation sous-jacent, offrant des outils pour la manipulation de chaînes de caractères, de listes, de tableaux associatifs, et des structures de contrôle avancées. Il est recommandé pour le développement de packages modernes et pour les tâches de programmation complexes.
    ```latex
    \documentclass{article}
    \usepackage{expl3}

    \ExplSyntaxOn
    \NewDocumentCommand{\mygreeting}{m}{
      Hello, #1!
    }
    \ExplSyntaxOff

    \begin{document}
    \mygreeting{World}
    \end{document}
    ```

*   **Manipulation de Listes de Tokens**: Les macros TeX opèrent sur des listes de tokens. Comprendre comment manipuler ces listes (par exemple, en utilisant `\futurelet`, `\expandafter`) est crucial pour des macros avancées qui inspectent ou modifient leur entrée de manière dynamique.

*   **Programmation Conditionnelle**: Utilisation de `\if`, `\else`, `\fi` (primitives TeX) ou des interfaces fournies par `etoolbox` (par exemple, `\ifundef`, `\ifnum`) pour créer des macros qui se comportent différemment en fonction de certaines conditions.
    ```latex
    \documentclass{article}
    \usepackage{etoolbox}

    \newtoggle{ismyoption}
    \togglefalse{ismyoption}

    \newcommand{\setmyoption}{\toggletrue{ismyoption}}
    \newcommand{\showmyoption}{
      \iftoggle{ismyoption}{Option est activée.}{Option est désactivée.}
    }

    \begin{document}
    \showmyoption
    \setmyoption
    \showmyoption
    \end{document}
    ```

*   **Boucles et Itérations**: Le package `etoolbox` et `expl3` offrent des mécanismes de boucles pour traiter des listes d'éléments ou répéter des actions. Par exemple, `\forcsvlist` d'etoolbox pour les listes séparées par des virgules.

*   **Création de Clés-Valeurs (Key-Value Interfaces)**: Des packages comme `pgfkeys` (utilisé par TikZ) ou les interfaces `keyval` d'expl3 permettent de créer des macros qui acceptent des options sous forme de paires clé-valeur, rendant les interfaces plus flexibles et lisibles.

### Utilisation Réelle

La programmation de macros est omniprésente dans l'écosystème LaTeX. Elle est utilisée pour:

*   **Personnalisation de Documents**: Adapter l'apparence et le comportement des documents pour répondre aux exigences spécifiques des éditeurs, des universités ou des entreprises.
*   **Création de Modèles (Templates)**: Développer des modèles de documents (par exemple, CV, lettres, rapports techniques) qui maintiennent une cohérence visuelle et structurelle.
*   **Développement de Packages et de Classes**: Les auteurs de packages et de classes LaTeX utilisent intensivement la programmation de macros pour fournir de nouvelles fonctionnalités et abstractions aux utilisateurs finaux. Par exemple, le package `amsmath` définit de nombreuses macros pour la composition mathématique avancée.
*   **Automatisation de la Génération de Contenu**: Pour les documents qui contiennent des éléments répétitifs ou générés dynamiquement (par exemple, des listes de figures, des index personnalisés, des rapports de données).

### Recommandations Professionnelles

*   **Commencez Simple**: Pour les débutants, commencez par `\newcommand` et `\newenvironment` pour des tâches simples. Passez à `xparse` et `etoolbox` lorsque vous avez besoin de plus de flexibilité.
*   **Apprenez les Fondamentaux de TeX**: Une compréhension de base des primitives TeX, des codes de catégorie et de l'expansion est inestimable pour déboguer et comprendre le comportement des macros, même si vous utilisez principalement LaTeX.
*   **Utilisez un Système de Contrôle de Version**: Pour le développement de macros complexes ou de packages, utilisez Git ou un autre système de contrôle de version pour suivre les modifications et collaborer.
*   **Testez Rigoureusement**: Testez vos macros avec une variété d'entrées et dans différents contextes pour vous assurer de leur robustesse.
*   **Contribuez à la Communauté**: Partagez vos macros utiles avec la communauté LaTeX via CTAN ou GitHub. Cela aide à améliorer l'écosystème et à obtenir des retours.

### Intégrations d'Écosystème

La programmation de macros est au cœur de l'intégration de LaTeX avec d'autres outils et systèmes:

*   **CTAN (Comprehensive TeX Archive Network)**: La principale source de packages et de classes LaTeX. Tous les packages mentionnés ici sont disponibles sur CTAN. [CTAN](https://ctan.org/)
*   **GitHub/GitLab**: De nombreux développeurs de packages LaTeX hébergent leurs projets sur GitHub ou GitLab, permettant la collaboration et le suivi des problèmes. Recherchez des dépôts pour des exemples de code et des contributions.
*   **Overleaf**: Un éditeur LaTeX en ligne qui facilite la collaboration et l'accès à un environnement LaTeX complet, y compris la compilation de macros personnalisées. [Overleaf](https://www.overleaf.com/)
*   **TUG (TeX Users Group)**: L'organisation principale pour les utilisateurs de TeX et LaTeX, offrant des ressources, des publications et des conférences. [TUG](https://www.tug.org/)

### Références

[1] Overleaf. *How TeX macros actually work: Part 1*. Disponible sur: [https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_1](https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_1)

[2] Overleaf. *How TeX macros actually work: Part 2*. Disponible sur: [https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_2](https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_2)

[3] Wikibooks. *LaTeX/Macros*. Disponible sur: [https://en.wikibooks.org/wiki/LaTeX/Macros](https://en.wikibooks.org/wiki/LaTeX/Macros)

[4] Overleaf. *How TeX macros actually work: Part 4*. Disponible sur: [https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_4](https://www.overleaf.com/learn/latex/How_TeX_macros_actually_work%3A_Part_4)

[5] CTAN. *The Comprehensive TeX Archive Network*. Disponible sur: [https://ctan.org/](https://ctan.org/)

[6] LaTeX-Project. *The LaTeX Project*. Disponible sur: [https://www.latex-project.org/](https://www.latex-project.org/)

[7] TUG. *TeX Users Group*. Disponible sur: [https://www.tug.org/](https://www.tug.org/)

[8] CTAN. *Package xparse*. Disponible sur: [https://ctan.org/pkg/xparse](https://ctan.org/pkg/xparse)

[9] CTAN. *Package etoolbox*. Disponible sur: [https://ctan.org/pkg/etoolbox](https://ctan.org/pkg/etoolbox)

[10] CTAN. *Package environ*. Disponible sur: [https://ctan.org/pkg/environ](https://ctan.org/pkg/environ)

[11] CTAN. *Package xspace*. Disponible sur: [https://ctan.org/pkg/xspace](https://ctan.org/pkg/xspace)
