# LaTeX
## 28. LuaLaTeX Development

## 1. Vue d'ensemble

LuaLaTeX est un système de composition basé sur TeX qui intègre le langage de script Lua. Il a été conçu comme une extension de pdfTeX, offrant des capacités de script avancées et un support natif pour Unicode et les polices OpenType/TrueType [1] [2]. Le projet LuaTeX vise à fournir une version de TeX où toutes les fonctionnalités internes sont accessibles via Lua, permettant aux utilisateurs et aux développeurs de packages de créer leurs propres extensions et de personnaliser le processus de composition de manière très flexible [2].

L'intégration de Lua transforme LuaTeX en un système de construction et d'ingénierie de documents extrêmement polyvalent, capable de gérer des solutions de composition complexes bien au-delà des capacités traditionnelles de LaTeX [3]. Il est particulièrement adapté aux besoins modernes de l'édition, y compris la production de documents PDF commerciaux et l'intégration dans des flux de travail basés sur XML [3].

## 2. Concepts fondamentaux

### 2.1. Moteur LuaTeX
Le cœur de LuaLaTeX est le moteur LuaTeX, qui est une évolution de pdfTeX avec un interpréteur Lua intégré. Cela signifie que le code Lua peut être exécuté directement pendant le processus de compilation TeX, permettant une interaction dynamique avec les structures internes de TeX. Contrairement à d'autres moteurs TeX qui peuvent nécessiter des outils externes pour des tâches complexes, LuaTeX permet d'écrire des scripts Lua pour manipuler les nœuds de la liste de pages, les attributs de police, la microtypographie, et bien plus encore [2] [3].

### 2.2. Langage de script Lua
Lua est un langage de script léger, puissant et portable, conçu pour être intégré dans des applications. Son inclusion dans LuaTeX offre aux utilisateurs la possibilité d'écrire des programmes pour contrôler le comportement de la composition. Lua est particulièrement apprécié pour sa simplicité, sa rapidité et sa flexibilité, ce qui en fait un choix idéal pour étendre les fonctionnalités de TeX [4].

### 2.3. `\directlua`
La commande `\directlua` est la passerelle principale pour exécuter du code Lua directement dans un document TeX. Elle permet d'intégrer des fragments de code Lua qui sont interprétés et exécutés par le moteur LuaTeX. Le code Lua peut être utilisé pour des calculs, des manipulations de données, ou pour interagir avec l'API Lua de LuaTeX afin de modifier le processus de composition. Il est crucial de comprendre comment `\directlua` interagit avec le mécanisme d'expansion de TeX et les codes de catégorie pour éviter les conflits entre les deux langages [4].

### 2.4. Support Unicode et OpenType
LuaLaTeX offre un support natif et étendu pour Unicode, ce qui facilite la gestion de textes multilingues et de caractères spéciaux sans avoir recours à des packages externes complexes. De plus, il prend en charge les polices OpenType et TrueType, permettant l'utilisation de fonctionnalités typographiques avancées telles que les ligatures, les petites capitales, les chiffres anciens et les variantes stylistiques directement via le package `fontspec` [2] [3].

### 2.5. API Lua de LuaTeX
LuaTeX expose une vaste API (Application Programming Interface) Lua qui permet aux scripts Lua d'accéder et de manipuler les structures de données internes de TeX. Cela inclut la modification des listes de nœuds (représentant le contenu de la page), la gestion des polices, l'accès aux paramètres de configuration et l'interaction avec le système de fichiers. Cette API est la clé pour développer des extensions puissantes et des solutions de composition personnalisées [2] [3].

## 3. Terminologie

| Terme | Définition |
| :--- | :--- |
| **LuaTeX** | Le moteur de composition sous-jacent qui intègre l'interpréteur Lua et étend les capacités de pdfTeX. |
| **LuaLaTeX** | Le format LaTeX compilé avec le moteur LuaTeX, offrant les fonctionnalités de LaTeX combinées à la puissance de Lua. |
| **Nœud (Node)** | L'unité de base de la représentation interne de TeX pour le contenu de la page (caractères, espaces, boîtes, pénalités, etc.). LuaTeX permet de manipuler ces nœuds via Lua. |
| **Token** | La représentation interne d'un caractère ou d'une commande lue par TeX, combinant le code du caractère et son code de catégorie. |
| **Code de catégorie (Catcode)** | Une valeur numérique attribuée à chaque caractère qui détermine comment TeX l'interprète (par exemple, lettre, espace, caractère d'échappement). |
| **Expansion** | Le processus par lequel TeX remplace les macros par leur définition jusqu'à ce qu'il ne reste que des primitives ou des caractères non expansibles. |
| **Callback** | Une fonction Lua qui est appelée par le moteur LuaTeX à des moments spécifiques du processus de composition, permettant d'intercepter et de modifier le comportement par défaut. |

## 4. Architecture

L'architecture de LuaLaTeX repose sur l'intégration étroite entre le moteur TeX traditionnel et l'interpréteur Lua. Contrairement aux approches précédentes où TeX communiquait avec des programmes externes via des fichiers temporaires ou des appels système, LuaTeX intègre Lua directement dans son exécutable.

1.  **Le moteur TeX :** Il gère la lecture du fichier source, l'expansion des macros, la construction des paragraphes et la mise en page globale, en s'appuyant sur les algorithmes éprouvés de TeX.
2.  **L'interpréteur Lua :** Il exécute le code Lua intégré dans le document ou chargé depuis des fichiers externes. Il a accès à l'état interne de TeX via l'API LuaTeX.
3.  **L'API LuaTeX :** Elle sert de pont entre les deux environnements. Elle permet au code Lua de lire et de modifier les structures de données de TeX (comme les listes de nœuds), d'enregistrer des callbacks pour intervenir à différentes étapes du traitement, et d'accéder aux fonctionnalités du système d'exploitation (fichiers, réseau, etc.).
4.  **Le moteur de rendu des polices :** LuaTeX intègre des bibliothèques comme HarfBuzz (depuis 2020) pour le rendu correct des scripts complexes et la prise en charge avancée des polices OpenType [2].

Cette architecture permet de déléguer des tâches complexes (comme les calculs mathématiques, le traitement de données externes, ou la manipulation fine de la typographie) à Lua, tout en conservant la puissance de mise en page de TeX.

## 5. Flux de travail courants

Le développement avec LuaLaTeX implique généralement les flux de travail suivants :

*   **Compilation standard :** Le flux de travail le plus simple consiste à utiliser la commande `lualatex` au lieu de `pdflatex` pour compiler un document LaTeX existant. Cela permet de bénéficier immédiatement du support Unicode et des polices OpenType via le package `fontspec`.
*   **Intégration de scripts Lua :** Pour des tâches plus complexes, les développeurs intègrent des scripts Lua directement dans le fichier `.tex` en utilisant `\directlua`, ou chargent des fichiers `.lua` externes. Cela est utile pour générer du contenu dynamiquement, effectuer des calculs ou traiter des données avant la composition.
*   **Développement de packages :** Les créateurs de packages utilisent Lua pour implémenter des fonctionnalités qui seraient difficiles ou impossibles à réaliser avec les macros TeX traditionnelles. Ils utilisent l'API LuaTeX pour manipuler les listes de nœuds, gérer les polices ou interagir avec le système.
*   **Automatisation avec `latexmk` :** Pour gérer les compilations multiples et les dépendances (bibliographie, index), l'outil `latexmk` est souvent configuré pour utiliser LuaLaTeX. Cela garantit que le document est compilé le nombre de fois nécessaire pour résoudre toutes les références.

## 6. Outils et packages majeurs

LuaLaTeX s'appuie sur un ensemble d'outils et de packages pour étendre ses fonctionnalités et faciliter son utilisation. Voici quelques-uns des plus importants :

| Outil/Package | Description | Référence CTAN/GitHub |
| :------------ | :---------- | :-------------------- |
| **`fontspec`** | Permet l'utilisation de polices système OpenType et TrueType avec LuaLaTeX et XeLaTeX, offrant un contrôle typographique avancé. | [CTAN](https://ctan.org/pkg/fontspec) |
| **`luaotfload`** | Gère le chargement des polices OpenType et TrueType pour LuaTeX, souvent utilisé en arrière-plan par `fontspec`. | [CTAN](https://ctan.org/pkg/luaotfload) |
| **`luatexbase`** | Fournit des utilitaires et des fonctions de base pour interagir avec l'API LuaTeX depuis LaTeX. | [CTAN](https://ctan.org/pkg/luatexbase) |
| **`luacode`** | Permet d'inclure des blocs de code Lua directement dans le document LaTeX, qui seront exécutés par LuaTeX. | [CTAN](https://ctan.org/pkg/luacode) |
| **`latexmk`** | Un script Perl qui automatise le processus de compilation des documents LaTeX, y compris ceux utilisant LuaLaTeX, en gérant les dépendances et les compilations multiples. | [CTAN](https://ctan.org/pkg/latexmk) |
| **ConTeXt** | Un système de composition alternatif à LaTeX qui utilise nativement LuaTeX et exploite pleinement ses capacités pour une typographie très fine et un contrôle précis. | [ConTeXt Garden](http://wiki.contextgarden.net/Main_Page) |
| **MPLib (MetaPost Library)** | Un module qui intègre le moteur graphique MetaPost directement dans LuaTeX, permettant la création de graphiques vectoriels complexes. | [TUGboat](https://www.tug.org/TUGboat/tb29-3/tb93hagen-mplib.pdf) [8] |

## 7. Commandes importantes

Voici quelques commandes LaTeX et LuaTeX essentielles pour le développement avec LuaLaTeX :

| Commande | Description | Exemple |
| :------- | :---------- | :------ |
| `\documentclass{...}` | Déclare la classe du document. Pour LuaLaTeX, cela reste le même que LaTeX standard. | `\documentclass{article}` |
| `\usepackage{...}` | Inclut un package LaTeX. | `\usepackage{fontspec}` |
| `\setmainfont{...}` | Définit la police principale du document en utilisant `fontspec`. | `\setmainfont{Latin Modern Roman}` |
| `\directlua{...}` | Exécute le code Lua directement dans le document TeX. | `\directlua{tex.print("Hello from Lua!")}` |
| `\luacode` ... `\endluacode` | Environnement pour des blocs de code Lua plus longs. | `\begin{luacode} print("Lua code here") \end{luacode}` |
| `\usepackage{luacode}` | Nécessaire pour utiliser l'environnement `luacode`. | `\usepackage{luacode}` |
| `lualatex` | Commande de compilation à utiliser dans le terminal. | `lualatex mon_document.tex` |

## 8. Options de configuration

Les options de configuration de LuaLaTeX sont principalement gérées via les packages LaTeX et les scripts Lua. Voici quelques aspects clés :

*   **Configuration des polices :** Le package `fontspec` offre de nombreuses options pour configurer les polices, telles que `Ligatures=TeX`, `Numbers=OldStyle`, `Scale=MatchLowercase`, etc. Ces options sont passées à `\setmainfont`, `\setsansfont`, `\setmonofont`.
*   **Options du moteur LuaTeX :** Il est possible de passer des options directement au moteur LuaTeX via des commandes spécifiques ou des fichiers de configuration. Par exemple, pour ajuster la gestion de la mémoire ou le comportement de certains modules internes.
*   **Callbacks Lua :** Les callbacks sont des fonctions Lua enregistrées qui sont exécutées à des points prédéfinis du processus de composition. Ils permettent une personnalisation très fine du comportement de LuaTeX, par exemple pour modifier la césure, la justification, ou le traitement des nœuds.

## 9. Bonnes pratiques

*   **Utiliser `fontspec` pour les polices :** Toujours utiliser `fontspec` pour gérer les polices avec LuaLaTeX afin de bénéficier pleinement du support OpenType et Unicode.
*   **Séparer le code Lua :** Pour les scripts Lua complexes, il est préférable de les placer dans des fichiers `.lua` séparés et de les charger avec `\directlua{dofile("mon_script.lua")}`. Cela améliore la lisibilité et la maintenabilité du code.
*   **Comprendre les codes de catégorie :** Soyez conscient de l'impact des codes de catégorie TeX lors de l'intégration de code Lua, surtout lorsque vous manipulez des chaînes de caractères qui seront interprétées par TeX.
*   **Utiliser `latexmk` :** Automatisez la compilation avec `latexmk` pour gérer les dépendances et assurer que le document est toujours à jour.
*   **Vérifier les logs :** Les fichiers `.log` générés par LuaLaTeX contiennent des informations précieuses sur le processus de compilation, y compris les erreurs Lua. Il est essentiel de les consulter en cas de problème.
*   **Optimiser les performances :** Les scripts Lua peuvent être gourmands en ressources. Optimisez le code Lua pour éviter les ralentissements excessifs, surtout dans les documents volumineux.

## 10. Erreurs courantes

*   **Conflits de codes de catégorie :** L'une des erreurs les plus fréquentes est due à la mauvaise gestion des codes de catégorie entre Lua et TeX, entraînant des erreurs d'expansion ou des caractères mal interprétés.
*   **Erreurs Lua non gérées :** Un script Lua qui échoue peut arrêter la compilation de LuaLaTeX. Il est important d'inclure des mécanismes de gestion d'erreurs dans le code Lua.
*   **Problèmes de polices :** Des polices non trouvées, des noms de polices incorrects ou des problèmes avec les fonctionnalités OpenType peuvent causer des erreurs de compilation ou un rendu incorrect.
*   **Dépendances manquantes :** Oublier d'inclure des packages LaTeX nécessaires ou des fichiers Lua externes peut entraîner des erreurs.

## 11. Techniques avancées

*   **Manipulation des nœuds :** L'une des fonctionnalités les plus puissantes de LuaTeX est la capacité de manipuler directement la liste de nœuds de TeX via Lua. Cela permet de modifier la structure du document au niveau le plus bas, par exemple pour créer des effets typographiques personnalisés, des annotations complexes ou des ajustements de mise en page dynamiques.
*   **Callbacks LuaTeX :** Utiliser les callbacks pour intercepter et modifier le comportement de LuaTeX à des moments clés du processus de composition (par exemple, avant ou après la césure, la justification, le traitement des paragraphes).
*   **Intégration de données externes :** Lua peut être utilisé pour lire et traiter des données provenant de sources externes (CSV, XML, bases de données) et les intégrer dynamiquement dans le document LaTeX.
*   **Génération de code TeX/LaTeX :** Écrire des scripts Lua qui génèrent du code TeX ou LaTeX à la volée, permettant une automatisation poussée de la création de documents complexes ou répétitifs.

## 12. Utilisation dans le monde réel

LuaLaTeX est utilisé dans une variété de contextes professionnels et académiques :

*   **Édition scientifique et technique :** Pour des documents nécessitant une typographie complexe, un support multilingue avancé et l'intégration de graphiques sophistiqués.
*   **Production de livres et de magazines :** Les éditeurs exploitent LuaLaTeX pour son contrôle précis sur la mise en page et les polices, ainsi que pour son potentiel d'automatisation dans les flux de travail de production.
*   **Génération de rapports dynamiques :** En combinant Lua avec des sources de données externes, il est possible de générer des rapports personnalisés et mis à jour automatiquement.
*   **Création de documents interactifs :** Bien que moins courant, LuaLaTeX peut être utilisé pour créer des documents PDF avec des fonctionnalités interactives via des scripts Lua.

## 13. Recommandations professionnelles

*   **Maîtriser les bases de Lua :** Une bonne compréhension de Lua est essentielle pour exploiter pleinement les capacités de LuaLaTeX.
*   **Se familiariser avec l'API LuaTeX :** Étudier la documentation de l'API LuaTeX pour comprendre comment interagir avec le moteur TeX.
*   **Commencer simple :** Pour les nouveaux projets, commencez par des intégrations Lua simples et augmentez progressivement la complexité.
*   **Communauté et ressources :** Participez aux forums LaTeX (comme TeX Stack Exchange) et consultez les ressources officielles pour obtenir de l'aide et des exemples.

## 14. Intégrations de l'écosystème

LuaLaTeX s'intègre bien dans l'écosystème TeX et au-delà :

*   **TeX Live et MiKTeX :** Les distributions LaTeX les plus courantes incluent LuaLaTeX et ses packages associés.
*   **Éditeurs LaTeX :** La plupart des éditeurs modernes (Overleaf, TeXstudio, VS Code avec l'extension LaTeX Workshop) prennent en charge la compilation avec LuaLaTeX.
*   **Systèmes de contrôle de version :** L'intégration de code Lua dans les documents LaTeX permet une meilleure gestion avec Git ou d'autres systèmes de contrôle de version.
*   **Outils de scripting externes :** LuaLaTeX peut être intégré dans des pipelines de traitement de documents plus larges, où des scripts Python, Perl ou d'autres langages pré-traitent ou post-traitent les fichiers.

## 15. Références à la documentation officielle

*   **Manuel de référence LuaTeX :** Le document officiel décrivant les fonctionnalités et l'API de LuaTeX. [CTAN](https://mirrors.ibiblio.org/CTAN/systems/doc/luatex/luatex.pdf) [5]
*   **Guide de LuaLaTeX (lualatex-doc) :** Un guide complet pour les utilisateurs et les développeurs de packages. [CTAN](https://ctan.org/pkg/lualatex-doc) [1]
*   **Site officiel LuaTeX :** Informations générales et actualités sur le projet. [www.luatex.org](https://www.luatex.org/) [6]
*   **Wiki LuaTeX :** Une ressource communautaire pour des exemples et des discussions. [wiki.luatex.org](https://wiki.luatex.org/index.php/Main_Page) [7]

## 16. Références

[1] Pégourié-Gonnard, Manuel. "A guide to LuaLaTeX." CTAN, 2013. [https://ctan.org/pkg/lualatex-doc](https://ctan.org/pkg/lualatex-doc)
[2] Wikipedia. "LuaTeX." [https://en.wikipedia.org/wiki/LuaTeX](https://en.wikipedia.org/wiki/LuaTeX)
[3] Overleaf. "An Introduction to LuaTeX (Part 1): What is it—and what makes it so different?" [https://www.overleaf.com/learn/latex/Articles/An_Introduction_to_LuaTeX_(Part_1)%3A_What_is_it%E2%80%94and_what_makes_it_so_different%3F](https://www.overleaf.com/learn/latex/Articles/An_Introduction_to_LuaTeX_(Part_1)%3A_What_is_it%E2%80%94and_what_makes_it_so_different%3F)
[4] Overleaf. "An Introduction to LuaTeX (Part 2): Understanding \\directlua." [https://www.overleaf.com/learn/latex/Articles/An_Introduction_to_LuaTeX_(Part_2)%3A_Understanding_%5Cdirectlua](https://www.overleaf.com/learn/latex/Articles/An_Introduction_to_LuaTeX_(Part_2)%3A_Understanding_%5Cdirectlua)
[5] LuaTeX development team. "LuaTEX Reference Manual." CTAN. [https://mirrors.ibiblio.org/CTAN/systems/doc/luatex/luatex.pdf](https://mirrors.ibiblio.org/CTAN/systems/doc/luatex/luatex.pdf)
[6] LuaTeX official site. [https://www.luatex.org/](https://www.luatex.org/)
[7] LuaTeX Wiki. [https://wiki.luatex.org/index.php/Main_Page](https://wiki.luatex.org/index.php/Main_Page)
[8] Hagen, Hans. "The MetaPost library and LuaTEX." TUGboat - TUG 2008 Conference Proceedings, vol. 29, no. 3, 2008, pp. 446–453. [https://www.tug.org/TUGboat/tb29-3/tb93hagen-mplib.pdf](https://www.tug.org/TUGboat/tb29-3/tb93hagen-mplib.pdf)
