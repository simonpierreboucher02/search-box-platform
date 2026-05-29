# LaTeX
## Lists

Les listes constituent un élément fondamental de la structuration de documents en LaTeX. Elles permettent de présenter des informations de manière claire, concise et hiérarchisée. Contrairement aux traitements de texte WYSIWYG, LaTeX offre un contrôle précis et prévisible sur le formatage, l'espacement et l'imbrication des listes, ce qui est particulièrement apprécié dans la rédaction de documents académiques et techniques [1].

### Concepts Fondamentaux et Terminologie

En LaTeX, une liste est définie par un environnement spécifique qui encadre un ensemble d'éléments. Chaque élément de la liste est introduit par la commande `\item`. LaTeX gère automatiquement l'indentation, l'espacement et la numérotation ou les puces, selon le type de liste choisi.

Il existe trois environnements de base pour créer des listes en LaTeX :
1. **`itemize`** : pour les listes non ordonnées (à puces).
2. **`enumerate`** : pour les listes ordonnées (numérotées).
3. **`description`** : pour les listes de descriptions (termes et définitions).

Ces environnements peuvent être imbriqués les uns dans les autres jusqu'à une profondeur maximale de quatre niveaux par défaut [2].

### Architecture et Fonctionnement

L'architecture des listes en LaTeX repose sur des compteurs et des longueurs (espacements) internes. Pour les listes numérotées, LaTeX utilise des compteurs (`enumi`, `enumii`, `enumiii`, `enumiv`) pour suivre le numéro de l'élément courant à chaque niveau d'imbrication. Les longueurs telles que `\itemsep` (espace entre les éléments), `\parsep` (espace entre les paragraphes au sein d'un élément) et `\topsep` (espace avant et après la liste) contrôlent la mise en page verticale.

### Les Environnements de Base

#### 1. L'environnement `itemize` (Listes à puces)

L'environnement `itemize` est utilisé pour créer des listes où l'ordre des éléments n'a pas d'importance. Par défaut, LaTeX utilise un point noir (bullet) pour le premier niveau, un tiret pour le deuxième, un astérisque pour le troisième et un point centré pour le quatrième [3].

```latex
\begin{itemize}
  \item Premier élément de la liste.
  \item Deuxième élément, qui peut contenir plusieurs phrases.
  \item Troisième élément.
\end{itemize}
```

#### 2. L'environnement `enumerate` (Listes numérotées)

L'environnement `enumerate` génère des listes ordonnées. La numérotation est automatique et s'adapte au niveau d'imbrication : chiffres arabes (1, 2, 3) pour le niveau 1, lettres minuscules (a, b, c) pour le niveau 2, chiffres romains minuscules (i, ii, iii) pour le niveau 3, et lettres majuscules (A, B, C) pour le niveau 4 [3].

```latex
\begin{enumerate}
  \item Première étape du processus.
  \item Deuxième étape.
  \item Troisième étape.
\end{enumerate}
```

#### 3. L'environnement `description` (Listes de descriptions)

L'environnement `description` est idéal pour les glossaires ou l'explication de termes. L'étiquette de chaque élément est spécifiée entre crochets `[]` après la commande `\item`. Le texte de l'étiquette est généralement mis en gras par défaut.

```latex
\begin{description}
  \item[LaTeX] Un système de préparation de documents de haute qualité.
  \item[TeX] Le moteur de composition sous-jacent à LaTeX.
  \item[CTAN] Le réseau complet d'archives TeX.
\end{description}
```

### Personnalisation des Étiquettes

Il est possible de modifier l'étiquette d'un élément spécifique dans les environnements `itemize` et `enumerate` en utilisant l'argument optionnel de la commande `\item` [1].

```latex
\begin{itemize}
  \item[$\star$] Un élément avec une étoile.
  \item[$\rightarrow$] Un élément avec une flèche.
  \item[Attention !] Un élément avec un texte personnalisé.
\end{itemize}
```

Pour modifier globalement les étiquettes par défaut de l'environnement `itemize`, on peut redéfinir les commandes `\labelitemi`, `\labelitemii`, `\labelitemiii` et `\labelitemiv` [3].

```latex
\renewcommand{\labelitemi}{$\ast$}
\renewcommand{\labelitemii}{$\diamond$}
```

### Le Package `enumitem` : L'Outil Incontournable

Bien que les listes standard de LaTeX soient fonctionnelles, leur personnalisation (espacement, format de numérotation, alignement) peut s'avérer complexe. Le package `enumitem` est la solution standard et recommandée pour surmonter ces limitations [4]. Il remplace avantageusement les anciens packages comme `enumerate` ou `mdwlist`.

#### Fonctionnalités principales de `enumitem`

Le package `enumitem` introduit une syntaxe clé-valeur très intuitive pour configurer les listes, soit globalement via `\setlist`, soit localement via l'argument optionnel de l'environnement.

| Option | Description |
| :--- | :--- |
| `label` | Définit le format de l'étiquette (ex: `label=\alph*)`, `label=\arabic*.`). |
| `itemsep` | Contrôle l'espace vertical entre les éléments. |
| `parsep` | Contrôle l'espace vertical entre les paragraphes d'un même élément. |
| `topsep` | Contrôle l'espace vertical avant et après la liste. |
| `leftmargin` | Définit la marge gauche de la liste. |
| `align` | Aligne les étiquettes (`left`, `right`, `parleft`). |
| `resume` | Permet de reprendre la numérotation d'une liste précédente. |
| `noitemsep` | Supprime tout espacement vertical supplémentaire entre les éléments. |

#### Exemples d'utilisation de `enumitem`

**Personnalisation de la numérotation :**

```latex
\usepackage{enumitem}

\begin{enumerate}[label=\Alph*.]
  \item Premier élément (A.)
  \item Deuxième élément (B.)
\end{enumerate}
```

**Listes compactes :**

Pour créer une liste sans espacement vertical supplémentaire, ce qui est très utile pour économiser de l'espace :

```latex
\begin{itemize}[noitemsep]
  \item Élément 1
  \item Élément 2
  \item Élément 3
\end{itemize}
```

**Reprise de la numérotation :**

```latex
\begin{enumerate}
  \item Introduction
  \item Méthodologie
\end{enumerate}
Texte intermédiaire...
\begin{enumerate}[resume]
  \item Résultats
  \item Conclusion
\end{enumerate}
```

**Listes en ligne (inline) :**

`enumitem` permet également de créer des listes intégrées dans un paragraphe grâce à l'option de package `inline` et aux environnements étoilés (`itemize*`, `enumerate*`, `description*`) [2].

```latex
\usepackage[inline]{enumitem}

Voici une liste en ligne : \begin{enumerate*}[label=(\roman*)]
  \item premièrement,
  \item deuxièmement, et
  \item troisièmement.
\end{enumerate*}
```

### Autres Packages Utiles

Outre `enumitem`, d'autres packages offrent des fonctionnalités spécifiques pour les listes :

*   **`easylist`** : Permet de créer des listes avec une syntaxe simplifiée basée sur un caractère de contrôle (comme `&`), très pratique pour les listes profondément imbriquées [2].
*   **`tasks`** : Idéal pour créer des listes disposées horizontalement en colonnes, souvent utilisé pour les questionnaires à choix multiples [2].
*   **`scrextend` (environnement `labeling`)** : Fournit un environnement où l'alignement des étiquettes est basé sur la longueur du mot le plus long fourni en argument [2].

### Bonnes Pratiques et Recommandations Professionnelles

1.  **Utiliser `enumitem` systématiquement** : Pour tout document nécessitant un contrôle précis sur la mise en page, chargez le package `enumitem`. Il offre une interface unifiée et moderne pour la gestion des listes.
2.  **Éviter les listes trop profondes** : Bien que LaTeX autorise jusqu'à quatre niveaux d'imbrication, il est recommandé de ne pas dépasser trois niveaux pour des raisons de lisibilité. Si une structure plus profonde est nécessaire, envisagez de réorganiser le contenu avec des sous-sections.
3.  **Cohérence visuelle** : Utilisez la commande `\setlist` dans le préambule pour définir un style global pour vos listes, garantissant ainsi une cohérence typographique dans tout le document.
4.  **Listes de descriptions pour les glossaires** : Préférez l'environnement `description` avec l'option `align=left` ou `align=right` de `enumitem` pour présenter des définitions de termes de manière élégante.

### Erreurs Communes

*   **Oubli de la commande `\item`** : Chaque élément d'une liste doit obligatoirement commencer par `\item`. L'omission de cette commande entraînera une erreur de compilation (`LaTeX Error: Something's wrong--perhaps a missing \item`).
*   **Dépassement de la profondeur maximale** : Tenter d'imbriquer plus de quatre listes standard sans utiliser de packages spécifiques générera l'erreur `Too deeply nested`.
*   **Conflits de packages** : Évitez de charger simultanément `enumitem` et les anciens packages `enumerate` ou `mdwlist`, car `enumitem` les remplace et des conflits peuvent survenir.

### Références

*   [1] Overleaf, "Lists", *Overleaf Documentation*. Disponible sur : [https://www.overleaf.com/learn/latex/Lists](https://www.overleaf.com/learn/latex/Lists)
*   [2] Wikibooks, "LaTeX/List Structures", *Wikibooks, The Free Textbook Project*. Disponible sur : [https://en.wikibooks.org/wiki/LaTeX/List_Structures](https://en.wikibooks.org/wiki/LaTeX/List_Structures)
*   [3] E. Ramirez, "LaTeX Typesetting – Part 1 (Lists)", *Fedora Magazine*, 2020. Disponible sur : [https://fedoramagazine.org/latex-typesetting-part-1/](https://fedoramagazine.org/latex-typesetting-part-1/)
*   [4] J. Bezos, "Package enumitem", *CTAN*, 2025. Disponible sur : [https://ctan.org/pkg/enumitem](https://ctan.org/pkg/enumitem)