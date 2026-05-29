# LaTeX
## 4. Typographie

### 1. Vue d'ensemble

La **typographie en LaTeX** est un élément crucial pour la production de documents de haute qualité professionnelle et esthétiquement irréprochables. Contrairement aux éditeurs de texte de type WYSIWYG (What You See Is What You Get), LaTeX adopte une approche déclarative, où l'utilisateur définit la structure logique du contenu, laissant à LaTeX le soin d'appliquer les règles typographiques pour une composition optimale. La police par défaut de LaTeX est la famille **Computer Modern**, conçue par Donald Knuth, reconnue pour sa clarté et son excellence, particulièrement dans la composition mathématique [1].

Ce document explore en profondeur les concepts fondamentaux de la typographie LaTeX, les outils et packages essentiels, les commandes clés, les options de configuration, les meilleures pratiques, les erreurs courantes, les techniques avancées, ainsi que des recommandations professionnelles pour maîtriser l'apparence textuelle de vos créations.

### 2. Concepts fondamentaux et terminologie

La typographie LaTeX repose sur une compréhension de plusieurs concepts interdépendants :

*   **Familles de polices (Font Families)** : Un ensemble de caractères partageant un design visuel commun. Les trois catégories principales sont :
    *   **Serif (Roman)** : Caractérisées par des empattements (petites extensions aux extrémités des caractères), comme Times New Roman ou Computer Modern Roman. C'est la police par défaut pour le corps du texte en LaTeX. Commandes associées : `\rmfamily` ou `\textrm{}`.
    *   **Sans Serif** : Polices dépourvues d'empattements, telles que Helvetica ou Computer Modern Sans Serif. Commandes associées : `\sffamily` ou `\textsf{}`.
    *   **Monospaced (Typewriter)** : Polices où chaque caractère occupe la même largeur, à l'instar de Courier ou Computer Modern Typewriter. Elles sont fréquemment utilisées pour la présentation de code ou d'exemples de texte. Commandes associées : `\ttfamily` ou `\texttt{}`.

*   **Styles de polices (Font Shapes)** : Décrivent l'inclinaison ou la forme spécifique des caractères :
    *   **Upright (Droit)** : La forme standard et non inclinée des caractères. Commande : `\textup{}`.
    *   **Italic (Italique)** : Caractères inclinés, couramment employés pour l'emphase ou les titres d'œuvres. Commande : `\textit{}`.
    *   **Slanted (Penché)** : Similaire à l'italique, mais avec une inclinaison généralement plus uniforme et moins cursive. Commande : `\textsl{}`.
    *   **Small Caps (Petites capitales)** : Les lettres minuscules sont rendues comme des capitales de taille réduite. Commande : `\textsc{}`.

*   **Poids de polices (Font Weights)** : Se réfèrent à l'épaisseur des traits des caractères :
    *   **Medium (Moyen)** : Le poids standard de la police. Commande : `\textmd{}`.
    *   **Bold (Gras)** : Caractères plus épais, utilisés pour une emphase prononcée. Commande : `\textbf{}`.
    *   **Light (Léger)** : Caractères plus fins que le poids normal, moins universellement disponibles et dépendants de la police. Commande : `\textlf{}`.

*   **Tailles de polices (Font Sizes)** : LaTeX propose une gamme de commandes prédéfinies pour ajuster la taille du texte, allant de `\tiny` à `\Huge`. Ces tailles sont relatives à la taille de base spécifiée dans la déclaration de la classe de document (par exemple, `\documentclass[12pt]{article}`) [2].

*   **Encodage de polices (Font Encoding)** : L'encodage détermine la manière dont les caractères sont stockés et interprétés. Historiquement, LaTeX utilisait l'encodage **OT1**, limité aux caractères ASCII. L'encodage **T1** (également connu sous le nom d'encodage Cork) est devenu la norme pour les langues européennes, offrant un support étendu pour les caractères accentués et les ligatures. Pour un support Unicode complet et l'intégration de polices système, les moteurs de compilation modernes tels que XeLaTeX et LuaLaTeX sont indispensables [3].

### 3. Architecture et flux de travail courants

L'architecture typographique de LaTeX est gérée par le **New Font Selection Scheme (NFSS)**, un système sophistiqué qui permet de sélectionner des polices en fonction de cinq attributs clés : encodage, famille, série (poids et largeur), forme (italique, penché, petites capitales) et taille. Le flux de travail typique pour la gestion des polices en LaTeX se déroule comme suit :

1.  **Déclaration de la classe de document** : La taille de police de base est définie ici (par exemple, `\documentclass[11pt]{article}`).
2.  **Chargement des packages d'encodage** : L'utilisation de `\usepackage[T1]{fontenc}` est recommandée pour un support amélioré des caractères européens lors de la compilation avec pdfLaTeX.
3.  **Chargement des packages de polices** : L'inclusion de packages tels que `\usepackage{lmodern}` fournit une version améliorée de Computer Modern avec un support T1 complet, tandis que d'autres packages sont utilisés pour des polices spécifiques (voir section 5).
4.  **Utilisation de moteurs de compilation modernes** : Pour un contrôle typographique avancé et l'accès aux polices installées sur le système, `xelatex` ou `lualatex` sont privilégiés, souvent en conjonction avec le package `fontspec`.

### 4. Outils et packages majeurs

Plusieurs packages sont fondamentaux pour une gestion typographique efficace et sophistiquée en LaTeX :

| Package | Description | Utilisation typique |
| :------ | :---------- | :------------------ |
| `fontenc` | Définit l'encodage des polices de sortie. `[T1]` est fortement recommandé pour les langues européennes afin d'assurer une coupure de mots correcte et un affichage précis des caractères accentués. | `\usepackage[T1]{fontenc}` |
| `inputenc` | Définit l'encodage des caractères du fichier source. `[utf8]` est la norme moderne et universellement acceptée pour les documents LaTeX. | `\usepackage[utf8]{inputenc}` |
| `lmodern` | Fournit la famille de polices Latin Modern, une version vectorielle améliorée de Computer Modern, offrant un support T1 complet et une meilleure qualité à toutes les tailles. | `\usepackage{lmodern}` |
| `fontspec` | Indispensable pour utiliser des polices système (TrueType, OpenType) avec les moteurs de compilation XeLaTeX et LuaLaTeX, offrant un contrôle étendu sur les fonctionnalités typographiques avancées. | `\usepackage{fontspec}` (avec XeLaTeX/LuaLaTeX) |
| `microtype` | Améliore significativement la microtypographie (protrusion, expansion de police, ajustement de l'espacement entre les lettres et les mots) pour une justification de texte supérieure et un aspect plus professionnel. | `\usepackage{microtype}` |
| `xurl` | Permet des sauts de ligne intelligents et corrects dans les URL longues, évitant ainsi les dépassements de marge et améliorant la lisibilité des références web. | `\usepackage{xurl}` |
| `ulem` | Offre des commandes d'underline (`\uline`) et de barré (`\sout`) plus robustes et flexibles que les commandes LaTeX de base, avec des options pour personnaliser leur comportement. | `\usepackage[normalem]{ulem}` |
| `mathptmx` | Configure la police Times pour le texte et une police mathématique compatible, souvent utilisée pour les documents scientifiques nécessitant une esthétique spécifique. | `\usepackage{mathptmx}` |
| `palatino` | Utilise la police Palatino pour le texte, offrant une alternative élégante et lisible à Computer Modern. | `\usepackage{palatino}` |

### 5. Commandes importantes

Voici une liste des commandes LaTeX les plus courantes et essentielles pour manipuler la typographie :

| Commande | Description | Exemple | Résultat |
| :------- | :---------- | :------ | :------- |
| `\emph{texte}` | Applique une emphase sémantique au texte, qui est généralement rendue en italique. LaTeX adapte le style si le texte est déjà emphatisé. | `\emph{important}` | _important_ |
| `\textbf{texte}` | Met le texte en gras, idéal pour attirer l'attention sur des mots ou phrases clés. | `\textbf{gras}` | **gras** |
| `\textit{texte}` | Met le texte en italique. À utiliser pour un style visuel direct plutôt que pour une emphase sémantique. | `\textit{italique}` | _italique_ |
| `\textsf{texte}` | Compose le texte en police sans-serif. | `\textsf{sans-serif}` | sans-serif |
| `\texttt{texte}` | Compose le texte en police à chasse fixe (machine à écrire), souvent utilisée pour le code, les noms de fichiers ou les entrées utilisateur. | `\texttt{code}` | `code` |
| `\textsc{texte}` | Compose le texte en petites capitales. | `\textsc{petites capitales}` | petites capitales |
| `\tiny` à `\Huge` | Une série de commandes pour changer la taille de la police de manière relative à la taille de base du document. | `{ \Large Grand texte }` | Grand texte |
| `\fontsize{taille}{interligne}\selectfont` | Permet de définir une taille de police et un interligne arbitraires et précis. | `\fontsize{14pt}{16pt}\selectfont` | Texte de 14pt |
| `\selectfont` | Applique les changements de police définis par les commandes `\fontfamily`, `\fontseries`, `\fontshape`, etc. | `\fontfamily{qcr}\selectfont` | (change la police) |
| `\url{adresse}` | Formate une URL de manière appropriée, gérant les caractères spéciaux et les sauts de ligne. Nécessite le package `url` ou `xurl`. | `\url{https://ctan.org}` | https://ctan.org |

### 6. Options de configuration

La flexibilité de LaTeX en matière de typographie est renforcée par diverses options de configuration :

*   **Taille de police de base** : Définie lors de la déclaration de la classe de document. Par exemple, `\documentclass[12pt]{article}` établit la taille de base du texte à 12 points [2].
*   **Famille de police par défaut** : Peut être modifiée globalement pour l'ensemble du document à l'aide de `\renewcommand{\familydefault}{<famille>}`. Par exemple, `\renewcommand{\familydefault}{\sfdefault}` pour définir le sans-serif comme police par défaut.
*   **Options de package** : De nombreux packages de polices offrent des options pour affiner leur comportement. Par exemple, `\usepackage[scaled=0.9]{helvet}` permet d'ajuster la taille de la police Helvetica, ou `\usepackage[normalem]{ulem}` est utilisé pour empêcher le package `ulem` de modifier le comportement par défaut de `\emph` (qui est de mettre en italique).

### 7. Meilleures pratiques

Pour garantir une typographie de qualité supérieure et une lisibilité optimale, il est conseillé de suivre ces meilleures pratiques :

1.  **Utiliser l'encodage T1** : Toujours inclure `\usepackage[T1]{fontenc}`. Cela assure un meilleur rendu des caractères accentués et une coupure de mots plus précise, particulièrement pour les langues autres que l'anglais.
2.  **Préférer les commandes sémantiques** : Utiliser `\emph{}` pour l'emphase plutôt que `\textit{}`. LaTeX peut ainsi adapter intelligemment le rendu de l'emphase en fonction du contexte (par exemple, un texte déjà en italique sera remis en romain si `\emph{}` est utilisé à l'intérieur) [2].
3.  **Éviter l'abus d'emphase** : Le gras et l'italique doivent être employés avec parcimonie pour ne pas nuire à la lisibilité et à l'impact visuel. Le soulignement est généralement déconseillé en typographie moderne, sauf pour des usages très spécifiques (par exemple, pour indiquer des modifications ou des corrections) [2].
4.  **Choisir des polices cohérentes** : Maintenir une cohérence typographique rigoureuse à travers tout le document. Des packages comme `lmodern` ou des combinaisons éprouvées (par exemple, Times pour le texte, Computer Modern pour les mathématiques) sont d'excellents points de départ.
5.  **Utiliser XeLaTeX ou LuaLaTeX pour les polices système** : Si l'intégration de polices OpenType ou TrueType installées sur votre système (comme Arial, Calibri) est nécessaire, la compilation avec `xelatex` ou `lualatex` et l'utilisation du package `fontspec` sont les approches recommandées.
6.  **Activer la microtypographie** : Le package `microtype` est un atout majeur pour améliorer l'espacement, la protrusion et l'expansion des polices, contribuant à une justification de texte de niveau professionnel.
7.  **Gérer les sauts de ligne des URL** : L'utilisation du package `xurl` est essentielle pour permettre des sauts de ligne corrects et esthétiques dans les URL longues, prévenant ainsi les dépassements de marge.

### 8. Erreurs courantes

Certaines erreurs typographiques sont fréquemment rencontrées par les utilisateurs de LaTeX :

*   **Omission de `\usepackage[T1]{fontenc}`** : Cette négligence peut entraîner des problèmes d'affichage des caractères accentués et une mauvaise gestion de la césure des mots.
*   **Problèmes de mise à l'échelle des polices avec pdfLaTeX** : L'utilisation de `\fontsize` avec des tailles arbitraires peut générer des avertissements si les polices ne sont pas disponibles dans ces tailles spécifiques. XeLaTeX et LuaLaTeX gèrent cette situation de manière plus robuste [2].
*   **Utilisation incorrecte du soulignement** : La commande `\underline{}` de LaTeX ne gère pas correctement les sauts de ligne. Il est préférable d'utiliser `\uline{}` du package `ulem` pour un comportement plus fiable.
*   **Mélange excessif de polices** : L'intégration d'un trop grand nombre de familles ou de styles de polices différents peut rendre le document désordonné, difficile à lire et peu professionnel.

### 9. Techniques avancées

Pour les utilisateurs souhaitant un contrôle typographique plus poussé, plusieurs techniques avancées sont disponibles :

*   **`fontspec` avec XeLaTeX/LuaLaTeX** : Ce package offre un contrôle granulaire sur les fonctionnalités OpenType (ligatures, petites capitales, chiffres de style ancien, etc.) des polices système. Il permet de charger des polices par leur nom, par exemple :

    ```latex
    \usepackage{fontspec}
    \setmainfont{Arial}
    \setsansfont{Calibri}
    \setmonofont{Consolas}
    ```

*   **Microtypographie avancée** : Le package `microtype` peut être configuré pour des ajustements très fins de l'espacement, de la protrusion et de l'expansion des polices, améliorant ainsi la qualité typographique à un niveau professionnel inégalé.
*   **Polices mathématiques** : Pour une typographie mathématique avancée et une harmonisation parfaite avec le texte, des packages comme `mathpazo`, `fourier`, `newtxtext`, `newtxmath`, ou `unicode-math` (avec XeLaTeX/LuaLaTeX) sont couramment utilisés.

### 10. Utilisation dans le monde réel et recommandations professionnelles

Dans les contextes académiques et professionnels, une typographie impeccable est essentielle pour la lisibilité, la crédibilité et l'impact d'un document. Pour les thèses, articles scientifiques, rapports techniques ou présentations, les recommandations suivantes sont de mise :

*   **Adopter une police lisible** : Latin Modern est un excellent choix par défaut. Pour un style plus classique, Times (via `mathptmx`) ou Palatino (via `palatino`) sont des options populaires. Pour une esthétique plus contemporaine, des polices sans-serif comme Fira Sans ou Lato peuvent être intégrées avec XeLaTeX/LuaLaTeX.
*   **Maintenir la cohérence** : Assurer une harmonie visuelle entre les polices utilisées pour les titres, le corps du texte, les légendes, les codes et les expressions mathématiques.
*   **Prioriser la lisibilité** : Éviter les polices excessivement décoratives ou les tailles de police trop petites qui pourraient fatiguer le lecteur et nuire à la compréhension.
*   **Utiliser des outils modernes** : Privilégier les moteurs de compilation XeLaTeX ou LuaLaTeX pour tirer pleinement parti des polices OpenType et des fonctionnalités typographiques avancées.

### 11. Intégrations de l'écosystème

L'écosystème LaTeX offre de nombreuses ressources pour la gestion typographique :

*   **CTAN (Comprehensive TeX Archive Network)** : La source principale et officielle de packages, de polices et de documentation LaTeX. Tous les packages mentionnés sont disponibles sur CTAN [4].
*   **Overleaf** : Un environnement d'édition LaTeX collaboratif en ligne qui simplifie l'accès à une vaste bibliothèque de packages et de modèles, facilitant la production de documents de qualité [5].
*   **TUG (TeX Users Group)** : L'organisation mondiale des utilisateurs de TeX et LaTeX, offrant un support, des ressources, de la documentation et organisant des conférences [1].
*   **GitHub** : De nombreux développeurs et chercheurs partagent des modèles LaTeX, des packages personnalisés et des exemples de configuration typographique sur GitHub. Des dépôts comme [linoferreira/latex-font-survey](https://github.com/linoferreira/latex-font-survey) [6] ou [latex3/fontspec](https://github.com/latex3/fontspec) [7] sont des exemples pertinents.

### 12. Références

[1] The LaTeX Font Catalogue. (n.d.). TUG. [https://tug.org/FontCatalogue/](https://tug.org/FontCatalogue/)
[2] Font typefaces. (n.d.). Overleaf. [https://www.overleaf.com/learn/latex/Font_typefaces](https://www.overleaf.com/learn/latex/Font_typefaces)
[3] LaTeX/Fonts. (n.d.). Wikibooks. [https://en.wikibooks.org/wiki/LaTeX/Fonts](https://en.wikibooks.org/wiki/LaTeX/Fonts)
[4] Package latex-fonts. (n.d.). CTAN. [https://ctan.org/pkg/latex-fonts?lang=en](https://ctan.org/pkg/latex-fonts?lang=en)
[5] What's in a Name: A Guide to the Many Flavours of TeX. (n.d.). Overleaf. [https://www.overleaf.com/learn/latex/Articles/What%27s_in_a_Name%3A_A_Guide_to_the_Many_Flavours_of_TeX](https://www.overleaf.com/learn/latex/Articles/What%27s_in_a_Name%3A_A_Guide_to_the_Many_Flavours_of_TeX)
[6] linoferreira/latex-font-survey. (n.d.). GitHub. [https://github.com/linoferreira/latex-font-survey](https://github.com/linoferreira/latex-font-survey)
[7] latex3/fontspec. (n.d.). GitHub. [https://github.com/latex3/fontspec](https://github.com/latex3/fontspec)
