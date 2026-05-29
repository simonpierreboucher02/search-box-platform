# LaTeX
## Recherche reproductible

### 1. Introduction

#### 1.1. Vue d'ensemble
La **recherche reproductible** (RR) est une approche scientifique qui vise à garantir que les résultats d'une étude peuvent être obtenus de manière cohérente par d'autres chercheurs, en utilisant les mêmes données, méthodes et outils. Dans le contexte de LaTeX, cela implique l'intégration de code, de données et de documentation dans un flux de travail unifié pour produire des documents scientifiques dont les analyses et les résultats peuvent être vérifiés et recréés [1]. L'objectif principal est d'améliorer la transparence, la fiabilité et la crédibilité de la recherche scientifique.

#### 1.2. Concepts fondamentaux
Les concepts clés de la recherche reproductible incluent la **programmation lettrée** (literate programming), la **gestion de versions**, et l'**intégration de code exécutable** directement dans le document. La programmation lettrée, introduite par Donald Knuth, préconise l'écriture de programmes comme des œuvres littéraires, où le code et sa documentation sont entrelacés, facilitant ainsi la compréhension et la maintenance [2]. Dans le cadre de LaTeX, cela se traduit par l'utilisation d'outils qui permettent d'exécuter du code (par exemple, R, Python, Julia) et d'intégrer dynamiquement les résultats (figures, tableaux, statistiques) dans le document final.

#### 1.3. Terminologie
*   **Reproductibilité** : La capacité d'un chercheur à dupliquer les résultats d'une étude en utilisant les mêmes données et le même code que l'étude originale [3].
*   **Réplicabilité** : La capacité d'un chercheur à obtenir des résultats similaires à ceux d'une étude originale en menant une nouvelle étude avec de nouvelles données, mais en utilisant les mêmes méthodes [3].
*   **Programmation lettrée** : Un paradigme de programmation qui met l'accent sur la création de code source et de documentation de haute qualité en les combinant dans un seul fichier source [2].
*   **Compendium de recherche** : Un ensemble organisé de tous les éléments nécessaires pour reproduire une recherche, y compris le code, les données, la documentation et l'environnement logiciel [4].

### 2. Architecture et Flux de Travail

#### 2.1. Architecture
L'architecture d'un projet de recherche reproductible en LaTeX repose souvent sur l'intégration de plusieurs composants : un éditeur LaTeX, un moteur de compilation LaTeX (par exemple, `pdflatex`), et des outils externes pour l'exécution de code. Des packages LaTeX spécifiques ou des préprocesseurs agissent comme des ponts entre ces éléments, permettant d'insérer des blocs de code qui sont exécutés lors de la compilation du document. Les résultats de ces exécutions sont ensuite formatés et inclus dans le PDF final.

#### 2.2. Flux de travail courants
Un flux de travail typique pour la recherche reproductible avec LaTeX implique les étapes suivantes :
1.  **Organisation du projet** : Structurer le répertoire du projet avec des dossiers séparés pour les données brutes, le code d'analyse, les scripts de figures, et le document LaTeX principal.
2.  **Rédaction du document** : Écrire le texte du document en LaTeX, en insérant des blocs de code exécutable aux endroits appropriés.
3.  **Exécution du code** : Lors de la compilation LaTeX, les blocs de code sont extraits, exécutés, et leurs sorties (texte, figures, tableaux) sont capturées.
4.  **Intégration des résultats** : Les sorties du code sont automatiquement insérées dans le document LaTeX.
5.  **Compilation finale** : Le document LaTeX est compilé pour produire le PDF final, contenant le texte, les analyses et les résultats.
6.  **Gestion de versions** : Utiliser un système de contrôle de version (par exemple, Git) pour suivre toutes les modifications apportées au code, aux données et au document.

### 3. Outils et Packages Majeurs

#### 3.1. Présentation des outils et packages
Plusieurs outils et packages facilitent la recherche reproductible avec LaTeX. Les plus notables incluent :

| Outil/Package | Description | Langages supportés | Référence CTAN/GitHub |
| :------------ | :---------- | :----------------- | :-------------------- |
| **Sweave** | Intègre le code R et ses résultats dans des documents LaTeX. Fait partie de l'installation de base de R. | R | [Sweave sur R-project](https://www.r-project.org/nosvn/pandoc/Sweave.pdf) |
| **knitr** | Un moteur de programmation lettrée plus flexible et puissant que Sweave, supportant de nombreux langages. | R, Python, Julia, etc. | [knitr sur CRAN](https://cran.r-project.org/web/packages/knitr/index.html) [Yihui Xie sur GitHub](https://github.com/yihui/knitr) |
| **Pweave** | Un outil de programmation lettrée pour Python, similaire à Sweave et knitr. | Python | [Pweave sur PyPI](https://pypi.org/project/Pweave/) |
| **Jupyter/nbconvert** | Permet de convertir des notebooks Jupyter (contenant du code et du texte) en divers formats, y compris LaTeX et PDF. | Python, R, Julia, etc. | [Jupyter](https://jupyter.org/) [nbconvert sur GitHub](https://github.com/jupyter/nbconvert) |
| **Overleaf** | Plateforme collaborative en ligne pour LaTeX, offrant des fonctionnalités de gestion de versions et d'intégration avec des outils de reproductibilité comme Gigantum [5]. | N/A (environnement LaTeX) | [Overleaf](https://www.overleaf.com/) |
| **runcode** | Un package LaTeX qui permet d'exécuter des codes sources externes et d'inclure les sorties dans le PDF résultant [1]. | R, Julia, MatLab, shell scripts | [runcode sur CTAN](https://ctan.org/pkg/runcode) [Ossifragus/runcode sur GitHub](https://github.com/Ossifragus/runcode) |

#### 3.2. Commandes importantes

##### Avec `knitr` (exemple en R)
Pour utiliser `knitr`, le document principal est généralement un fichier `.Rnw` (R Noweb) ou `.Rmd` (R Markdown). Voici un exemple de structure :

```latex
% document.Rnw
\documentclass{article}
\usepackage{graphicx}
\usepackage{amsmath}

\begin{document}

\section{Introduction}
Ceci est un exemple de document reproductible utilisant \texttt{knitr}.

\subsection{Analyse des données}
Nous allons générer un graphique simple en utilisant R.

<<echo=TRUE, results='asis', fig.height=4, fig.width=6>>=
# Code R pour générer un graphique
plot(cars)
summary(cars)
@

\end{document}
```

Pour compiler ce document, vous utiliseriez d'abord `knitr` pour traiter le fichier `.Rnw` en un fichier `.tex` pur, puis `pdflatex` pour compiler le `.tex` en `.pdf` :

```bash
R -e 
'knitr::knit("document.Rnw")'
pdflatex document.tex
```

##### Avec `runcode`
Le package `runcode` permet d'exécuter des commandes shell ou des scripts dans différents langages. Voici un exemple d'utilisation :

```latex
\documentclass{article}
\usepackage{runcode}

\begin{document}

\section{Exécution de code externe}
Ceci est un exemple d'exécution de code Python et d'inclusion de sa sortie.

\begin{runcode}[language=python, terminal, stdout]
print("Hello from Python!")
a = 10
b = 20
print(f"La somme est : {a+b}")
\end{runcode}

\begin{runcode}[language=R, terminal, stdout]
x <- 1:5
mean(x)
\end{runcode}

\end{document}
```

Pour compiler ce document, il faut activer l'option `--shell-escape` de `pdflatex` :

```bash
pdflatex --shell-escape document.tex
```

#### 3.3. Options de configuration

Les options de configuration varient selon l'outil utilisé. Pour `knitr`, les options sont spécifiées dans les en-têtes des blocs de code (par exemple, `echo=TRUE`, `results='asis'`, `fig.height`, `fig.width`). Pour `runcode`, les options sont passées en arguments à l'environnement `runcode` (par exemple, `language`, `terminal`, `stdout`). Il est crucial de consulter la documentation spécifique de chaque package pour une configuration optimale.

### 4. Bonnes Pratiques et Pièges à Éviter

#### 4.1. Meilleures pratiques
*   **Gestion de versions** : Utilisez Git pour suivre toutes les modifications du code, des données et du document. Hébergez votre projet sur des plateformes comme GitHub ou GitLab pour faciliter la collaboration et l'archivage [4].
*   **Organisation claire** : Structurez votre projet de manière logique avec des dossiers dédiés aux données brutes, aux scripts, aux figures générées, et au document LaTeX.
*   **Documentation exhaustive** : Commentez abondamment votre code et expliquez clairement les étapes de votre analyse. Le document LaTeX lui-même doit servir de documentation principale.
*   **Environnements virtuels/conteneurs** : Utilisez des environnements virtuels (par exemple, `conda`, `venv`) ou des conteneurs (par exemple, Docker) pour garantir que les dépendances logicielles sont figées et que l'environnement d'exécution est reproductible [6].
*   **Chemins relatifs** : Utilisez toujours des chemins relatifs pour les fichiers de données et les scripts afin que le projet puisse être déplacé et exécuté sur différentes machines sans modification.
*   **Séparation des préoccupations** : Séparez le code d'analyse des données de la présentation des résultats. Les scripts doivent être modulaires et réutilisables.

#### 4.2. Erreurs courantes
*   **Chemins absolus** : L'utilisation de chemins absolus rend le projet non portable et difficilement reproductible sur d'autres systèmes.
*   **Dépendances non spécifiées** : Ne pas lister ou figer les versions des packages et bibliothèques logicielles utilisées peut entraîner des erreurs lors de la reproduction.
*   **Données non incluses** : Oublier d'inclure les données brutes ou les scripts de prétraitement des données rend la reproduction impossible.
*   **Manque de documentation** : Un code non commenté ou une analyse mal expliquée rend difficile la compréhension et la reproduction par d'autres.
*   **Sorties pré-calculées** : Inclure des figures ou des tableaux générés manuellement au lieu de les générer dynamiquement à partir du code rompt la chaîne de reproductibilité.

### 5. Techniques Avancées et Applications

#### 5.1. Techniques avancées
*   **Intégration continue (CI)** : Utiliser des services de CI (par exemple, GitHub Actions, GitLab CI) pour automatiser la compilation de votre document LaTeX et l'exécution de vos scripts, garantissant ainsi que le projet reste reproductible à chaque modification.
*   **Cache des résultats** : Pour les analyses longues, les outils comme `knitr` offrent des mécanismes de mise en cache pour éviter de réexécuter le code si les données ou le code n'ont pas changé.
*   **Génération de rapports dynamiques** : Créer des rapports interactifs ou des tableaux de bord à partir de vos analyses, en complément des documents PDF statiques.

#### 5.2. Utilisation dans le monde réel
La recherche reproductible est essentielle dans de nombreux domaines scientifiques, notamment la biostatistique, l'économie, la science des données et la recherche computationnelle. Elle est de plus en plus exigée par les revues scientifiques et les organismes de financement pour garantir la validité et la transparence des résultats [3]. Des plateformes comme Overleaf, combinées à des outils comme Gigantum, offrent des solutions intégrées pour faciliter cette pratique [5].

#### 5.3. Recommandations professionnelles
Il est fortement recommandé aux chercheurs d'adopter les principes de la recherche reproductible dès le début de leurs projets. Cela inclut la planification de la gestion des données, le choix d'outils appropriés et l'intégration de la gestion de versions. La collaboration et le partage des connaissances sur les bonnes pratiques sont également cruciaux pour faire progresser la culture de la reproductibilité.

#### 5.4. Intégrations d'écosystèmes
L'écosystème de la recherche reproductible s'étend au-delà de LaTeX. Des outils comme R Markdown, Jupyter Notebooks, et Quarto permettent de créer des documents dynamiques qui peuvent être convertis en LaTeX, HTML, PDF, et d'autres formats, offrant une grande flexibilité pour la diffusion des résultats [7]. L'intégration avec des plateformes de partage de code et de données (par exemple, Zenodo, Figshare) assure la pérennité et l'accessibilité des artefacts de recherche.

### 6. Références

[1] Bar, H., & Wang, H. (2021). Reproducible Science with LATEX. *Journal of Data Science*, 19(1), 111–125. [https://jds-online.org/journal/JDS/article/103/info](https://jds-online.org/journal/JDS/article/103/info)
[2] Knuth, D. E. (1984). Literate programming. *The Computer Journal*, 27(2), 97–111.
[3] National Academies of Sciences, Engineering, and Medicine. (2019). *Reproducibility and Replicability in Science*. The National Academies Press. [https://www.nationalacademies.org/our-work/reproducibility-and-replicability-in-science](https://www.nationalacademies.org/our-work/reproducibility-and-replicability-in-science)
[4] rOpenSci. (n.d.). *Research Compendium*. [https://ropensci.org/research-compendium/](https://ropensci.org/research-compendium/)
[5] Kleissas, D. (2020). Reproducible research with Overleaf and Gigantum. *Overleaf Blog*. [https://www.overleaf.com/blog/reproducible-research-with-overleaf-and-gigantum](https://www.overleaf.com/blog/reproducible-research-with-overleaf-and-gigantum)
[6] Boettiger, C. (2015). An introduction to Docker for reproducible research. *ACM SIGOPS Operating Systems Review*, 49(1), 71-79. [https://doi.org/10.1145/2723872.2723882](https://doi.org/10.1145/2723872.2723882)
[7] Xie, Y., Allaire, J. J., & Grolemund, G. (2018). *R Markdown: The Definitive Guide*. Chapman and Hall/CRC. [https://bookdown.org/yihui/rmarkdown/](https://bookdown.org/yihui/rmarkdown/)
