# LaTeX
## 24. Automation and Build Systems

### 1. Overview

L'automatisation et les systèmes de construction (build systems) sont des composants cruciaux dans le flux de travail LaTeX, particulièrement pour les documents complexes ou les projets collaboratifs. Ils permettent de gérer les dépendances, d'exécuter les compilations multiples nécessaires (pour les références croisées, la bibliographie, l'index, etc.) et d'intégrer d'autres outils (génération de graphiques, conversion d'images) de manière transparente. L'objectif principal est de simplifier le processus de compilation, de réduire les erreurs manuelles et d'assurer la reproductibilité des résultats [1].

### 2. Core Concepts

La compilation d'un document LaTeX implique souvent plusieurs passes du compilateur (par exemple, `pdflatex`), ainsi que l'exécution d'outils auxiliaires comme `BibTeX` ou `Biber` pour la bibliographie, et `MakeIndex` pour les index. Un système de construction automatise cette séquence d'opérations en détectant les dépendances entre les fichiers et en exécutant les commandes nécessaires dans le bon ordre et le nombre de fois requis. Cela garantit que toutes les références, citations et index sont correctement résolus [2].

**Dépendances:** Les fichiers LaTeX ont de nombreuses dépendances. Par exemple, un fichier `.aux` est généré lors de la première passe et lu lors des passes suivantes pour résoudre les références croisées. Les fichiers `.bbl` (bibliographie) dépendent des fichiers `.bib` et sont générés par `BibTeX`/`Biber`. Les systèmes de construction suivent ces dépendances pour déterminer quelles commandes exécuter et quand.

**Compilation Multi-passes:** LaTeX est un système multi-passes. Une seule exécution de `pdflatex` ne suffit généralement pas pour un document contenant des références croisées, une bibliographie ou un index. Le compilateur doit être exécuté plusieurs fois jusqu'à ce que toutes les informations soient stables. Les outils d'automatisation gèrent cela en exécutant le compilateur jusqu'à ce que le fichier `.log` indique qu'aucune autre passe n'est nécessaire [3].

### 3. Terminology

*   **Build System:** Un ensemble d'outils et de scripts qui gèrent le processus de compilation d'un projet, y compris la résolution des dépendances et l'exécution des commandes. Pour LaTeX, cela signifie orchestrer les compilations `latex`, `bibtex`, `makeindex`, etc.
*   **Compiler Driver:** Un programme qui encapsule la logique de compilation multi-passes. `latexmk` et `arara` sont des exemples de drivers de compilation LaTeX.
*   **Directives:** Des instructions intégrées directement dans le fichier source LaTeX (par exemple, des commentaires spéciaux) que les outils d'automatisation comme `arara` interprètent pour exécuter des commandes spécifiques.
*   **Watch Mode (Mode de surveillance):** Une fonctionnalité où le système de construction surveille les fichiers sources pour détecter les modifications et déclenche automatiquement une recompilation lorsque des changements sont détectés. Utile pour un flux de travail interactif [1].

### 4. Architecture when applicable

L'architecture d'un système de construction LaTeX repose sur la détection des modifications de fichiers et l'analyse des fichiers journaux (`.log`) pour déterminer les actions nécessaires. Les outils comme `latexmk` maintiennent un fichier de base de données (`.fdb_latexmk`) pour suivre l'état des fichiers sources et des fichiers générés. `arara`, en revanche, utilise des directives intégrées dans le document source lui-même, ce qui rend la configuration plus déclarative et portable [4].

### 5. Common Workflows

Le flux de travail typique avec un système d'automatisation LaTeX est le suivant :

1.  **Écriture du document:** L'utilisateur rédige le fichier `.tex` et les fichiers auxiliaires (par exemple, `.bib`, fichiers d'images).
2.  **Exécution de l'outil d'automatisation:** L'utilisateur exécute une seule commande (par exemple, `latexmk` ou `arara mon_document.tex`).
3.  **Compilation automatique:** L'outil d'automatisation détecte les dépendances, exécute `pdflatex` (ou `xelatex`, `lualatex`), `bibtex`/`biber`, `makeindex` autant de fois que nécessaire.
4.  **Génération du PDF final:** Un fichier PDF à jour est généré.
5.  **Nettoyage (optionnel):** L'outil peut également supprimer les fichiers auxiliaires générés pour maintenir le répertoire propre.
6.  **Mode de surveillance (optionnel):** Pour un développement continu, l'outil peut rester actif, surveiller les modifications et recompiler automatiquement, mettant à jour un aperçu en temps réel [1].

### 6. Major Tools and Packages

Les deux outils les plus importants pour l'automatisation de la compilation LaTeX sont `latexmk` et `arara`.

#### 6.1. Latexmk

`latexmk` est un script Perl qui automatise entièrement le processus de génération d'un document LaTeX. Il est largement utilisé et souvent préinstallé avec les distributions TeX (TeX Live, MiKTeX). Il analyse les fichiers `.log` et les dépendances pour déterminer la séquence et le nombre de compilations nécessaires [1, 2].

**Caractéristiques clés:**

*   **Détection automatique des dépendances:** Gère les compilations multiples pour les références croisées, la bibliographie, les index, etc.
*   **Support de divers compilateurs:** `pdflatex`, `xelatex`, `lualatex`, `latex`.
*   **Mode de prévisualisation continue (`-pvc`):** Surveille les fichiers sources et recompile automatiquement lors des modifications, mettant à jour le visualiseur PDF [1].
*   **Nettoyage des fichiers auxiliaires:** Options pour supprimer les fichiers temporaires (`-c`) ou tous les fichiers générés (`-C`) [1].
*   **Hautement configurable:** Via des fichiers de configuration (`.latexmkrc`) pour définir des visionneuses, des options de compilateur, et des dépendances personnalisées [1].

#### 6.2. Arara

`arara` est un outil d'automatisation TeX basé sur des règles et des directives. Contrairement à `latexmk` qui s'appuie sur l'analyse des fichiers `.log`, `arara` utilise des commentaires spéciaux (directives) intégrés directement dans le fichier source LaTeX pour définir les actions à exécuter. Cela rend la configuration du processus de compilation explicite et portable au sein du document lui-même [4, 5].

**Caractéristiques clés:**

*   **Directives intégrées:** Les instructions de compilation sont définies dans le fichier `.tex` via des commentaires `% arara: <commande>` [5].
*   **Basé sur des règles:** `arara` utilise un ensemble de règles prédéfinies (par exemple, `pdflatex`, `bibtex`) ou personnalisées pour exécuter des commandes spécifiques.
*   **Portable:** La configuration de compilation est contenue dans le document, ce qui facilite le partage de projets.
*   **Extensible:** Les utilisateurs peuvent écrire leurs propres règles pour des besoins d'automatisation spécifiques [5].
*   **Nécessite Java:** `arara` est écrit en Kotlin et nécessite une machine virtuelle Java (JRE) pour fonctionner [5].

### 7. Important Commands

Voici une comparaison des commandes importantes pour `latexmk` et `arara`:

| Fonctionnalité | `latexmk` Commande | `arara` Directive (exemple) |
| :------------- | :----------------- | :------------------------- |
| Compilation PDF | `latexmk -pdf` | `% arara: pdflatex` |
| Compilation continue | `latexmk -pvc` | `% arara: pdflatex: { shell: yes, interaction: nonstopmode }` (via règle personnalisée) |
| Nettoyage (auxiliaires) | `latexmk -c` | `% arara: clean` (via règle personnalisée) |
| Nettoyage (tout) | `latexmk -C` | `% arara: clean: { files: [ 'main.pdf', 'main.log' ] }` (via règle personnalisée) |
| Spécifier fichier principal | `latexmk myfile.tex` | `% arara: main: { file: 'myfile.tex' }` (via règle personnalisée) |
| Utiliser BibTeX | (automatique) | `% arara: bibtex` |
| Utiliser Biber | (automatique) | `% arara: biber` |

### 8. Configuration Options

#### 8.1. Latexmk Configuration

`latexmk` peut être configuré via des fichiers `.latexmkrc` (globalement dans `$HOME/.latexmkrc` ou localement dans le répertoire du projet). Ces fichiers utilisent la syntaxe Perl pour définir des variables. [1]

**Exemples de configuration dans `.latexmkrc`:**

```perl
# Spécifier le mode de sortie PDF
$pdf_mode = 1; # tex -> pdf

# Définir le visualiseur PDF pour macOS (Skim)
$pdf_previewer = 'open -a Skim';

# Options pour pdflatex (par exemple, shell-escape)
$pdflatex = 'pdflatex -synctex=1 -interaction=nonstopmode -shell-escape';

# Fichiers principaux (si plusieurs .tex dans le répertoire)
@default_files = ( 'main.tex', 'appendix.tex' );

# Extensions à nettoyer en plus des standards
$clean_ext = 'bbl nav out snm';
```

#### 8.2. Arara Configuration

`arara` est configuré via des directives dans le document LaTeX lui-même. Les règles sont définies dans des fichiers `.yaml` ou `.json` et peuvent être personnalisées. [5]

**Exemple de directives `arara` dans un fichier `.tex`:**

```latex
% arara: pdflatex: { shell: yes, interaction: nonstopmode }
% arara: bibtex
% arara: pdflatex: { synctex: yes }
% arara: pdflatex: { synctex: yes }
\documentclass{article}
\usepackage{lipsum}
\usepackage{filecontents}

\begin{filecontents*}{references.bib}
@book{knuth79, author = {Donald Knuth}, title = {TeX and Metafont}, year = {1979}}
\end{filecontents*}

\begin{document}
Hello, world! \cite{knuth79}
\lipsum[1]
\printbibliography
\end{document}
```

### 9. Best Practices

*   **Utiliser un système de contrôle de version:** Intégrer `latexmk` ou `arara` avec Git ou un autre VCS pour suivre les modifications et collaborer efficacement.
*   **Nettoyer régulièrement:** Utiliser les options de nettoyage (`latexmk -c` ou directives `arara` de nettoyage) pour éviter l'encombrement du répertoire de travail.
*   **Mode de surveillance pour le développement:** Utiliser `latexmk -pvc` pour une expérience de développement fluide avec mise à jour automatique du PDF.
*   **Centraliser la configuration:** Pour `latexmk`, utiliser un fichier `.latexmkrc` global et/ou des fichiers locaux pour des projets spécifiques. Pour `arara`, définir des règles personnalisées si les règles par défaut ne suffisent pas.
*   **Comprendre les dépendances:** Savoir quels outils sont nécessaires (par exemple, `BibTeX` vs `Biber`) et comment ils interagissent avec le compilateur principal.
*   **Documentation des directives:** Si vous utilisez `arara`, documentez clairement les directives utilisées dans votre fichier LaTeX pour les autres collaborateurs.

### 10. Common Mistakes

*   **Oublier de recompiler:** Ne pas exécuter suffisamment de passes, ce qui entraîne des références croisées ou une bibliographie incorrectes. Les outils d'automatisation résolvent ce problème.
*   **Ne pas nettoyer les fichiers auxiliaires:** Laisser des fichiers temporaires s'accumuler, ce qui peut causer des problèmes inattendus ou des compilations plus lentes.
*   **Problèmes de chemin:** Les chemins d'accès aux fichiers sources ou aux outils externes peuvent être mal configurés, surtout dans des environnements différents.
*   **Conflits de configuration:** Des configurations globales et locales contradictoires peuvent entraîner un comportement inattendu des outils d'automatisation.

### 11. Advanced Techniques

*   **Dépendances personnalisées avec `latexmk`:** Définir des règles pour des types de fichiers non standard ou des processus de génération spécifiques (par exemple, conversion d'EPS en PDF) [1].
*   **Règles `arara` personnalisées:** Créer des règles `arara` pour des flux de travail complexes, comme l'exécution de scripts Python pour générer des données ou des graphiques avant la compilation LaTeX [5].
*   **Intégration avec des Makefiles:** Bien que `latexmk` et `arara` soient des alternatives à `make`, ils peuvent être intégrés dans des Makefiles plus larges pour des projets multi-langages ou multi-composants.
*   **Intégration CI/CD:** Utiliser `latexmk` ou `arara` dans des pipelines d'intégration continue/déploiement continu (CI/CD) pour automatiser la génération de documents dans des environnements de serveur.

### 12. Real-world Usage

Les systèmes d'automatisation LaTeX sont largement utilisés dans le monde académique, l'édition technique et la production de rapports. Ils sont essentiels pour :

*   **Thèses et dissertations:** Assurer que toutes les références, tables des matières et index sont à jour.
*   **Articles scientifiques:** Maintenir la cohérence et la reproductibilité des documents soumis à des revues.
*   **Manuels techniques:** Gérer la compilation de documents volumineux avec de nombreuses figures et références.
*   **Rapports financiers ou juridiques:** Garantir que les données et les références sont toujours exactes après les mises à jour.

### 13. Professional Recommendations

Pour tout projet LaTeX au-delà d'un simple document d'une page, l'adoption d'un système d'automatisation est fortement recommandée. `latexmk` est un excellent point de départ en raison de sa simplicité d'utilisation et de sa robustesse. Pour les projets nécessitant une configuration de compilation plus explicite et portable, `arara` offre une approche élégante basée sur des directives. Le choix dépendra de la préférence personnelle et des exigences spécifiques du projet. Il est également conseillé de toujours utiliser un système de contrôle de version en parallèle pour une gestion de projet optimale.

### 14. Ecosystem Integrations

Les outils d'automatisation LaTeX s'intègrent bien avec d'autres composants de l'écosystème de développement :

*   **Éditeurs LaTeX:** De nombreux éditeurs (TeXstudio, VS Code avec l'extension LaTeX Workshop) ont un support intégré pour `latexmk` et `arara`.
*   **Systèmes de contrôle de version:** Git, SVN.
*   **Environnements de développement intégrés (IDE):** Peuvent être configurés pour appeler `latexmk` ou `arara` comme commande de construction externe.
*   **Systèmes CI/CD:** Jenkins, GitLab CI, GitHub Actions peuvent exécuter ces outils pour générer des PDFs automatiquement lors des commits.

### 15. References to Official Documentation

Voici des références pour une documentation plus approfondie sur `latexmk` et `arara`:

### References

[1] John Collins. (n.d.). *Using Latexmk*. [https://mgeier.github.io/latexmk.html](https://mgeier.github.io/latexmk.html)
[2] CTAN. (n.d.). *Package latexmk*. [https://ctan.org/pkg/latexmk?lang=en](https://ctan.org/pkg/latexmk?lang=en)
[3] Texdoc. (n.d.). *LATEXMK(1) General Commands Manual*. [https://texdoc.org/serve/latexmk/0](https://texdoc.org/serve/latexmk/0)
[4] CTAN. (n.d.). *Package arara*. [https://ctan.org/pkg/arara?lang=en](https://ctan.org/pkg/arara?lang=en)
[5] Island of TeX. (n.d.). *arara: a TeX automation tool based on rules and directives*. [https://github.com/islandoftex/arara](https://github.com/islandoftex/arara)
