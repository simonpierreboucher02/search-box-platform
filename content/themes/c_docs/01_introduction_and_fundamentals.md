# C
## Introduction and Fundamentals

Le langage de programmation C, conçu au début des années 1970 par Dennis Ritchie aux Laboratoires Bell d'AT&T [1], demeure le fondement de l'infrastructure logicielle moderne. Conçu initialement pour réécrire le système d'exploitation Unix, le C a été façonné par le besoin d'un langage capable de manipuler directement le matériel tout en offrant une portabilité inter-architectures. Cette double nature — agissant souvent comme un "assembleur portable" tout en supportant des abstractions structurées — explique sa longévité exceptionnelle et son omniprésence dans les systèmes d'exploitation, les compilateurs, les systèmes embarqués et les moteurs de bases de données.

### Évolution des Standards ISO C

L'évolution du langage C est régie par le comité de normalisation ISO/IEC JTC 1/SC 22/WG 14. Comprendre la chronologie de ces standards est crucial pour tout ingénieur système afin de garantir la portabilité et d'éviter les fonctionnalités obsolètes ou dépréciées.

| Standard | Désignation Officielle | Année | Caractéristiques Clés et Évolutions Majeures |
| :--- | :--- | :--- | :--- |
| **K&R C** | - | 1978 | Version initiale décrite par Brian Kernighan et Dennis Ritchie. Syntaxe de fonction implicite sans prototype rigoureux. |
| **C89 / C90** | ISO/IEC 9899:1990 | 1989/1990 | Première standardisation officielle. Introduction des prototypes de fonctions, du type `void`, de `<stdarg.h>`, et de la bibliothèque standard de base. |
| **C99** | ISO/IEC 9899:1999 | 1999 | Introduction des types `long long`, `_Bool`, `complex`, des tableaux de taille variable (VLA), des commentaires sur une ligne (`//`), de l'inlining de fonctions, et de types d'entiers de taille précise (`<stdint.h>`). |
| **C11** | ISO/IEC 9899:2011 | 2011 | Support natif du multithreading (`<threads.h>`), des opérations atomiques (`<stdatomic.h>`), des expressions génériques (`_Generic`), de l'alignement de mémoire, et de l'exclusion des VLA comme fonctionnalité optionnelle. |
| **C17** | ISO/IEC 9899:2018 | 2018 | Version de maintenance technique. Aucune nouvelle fonctionnalité de langage, uniquement des corrections de bugs et des clarifications de spécifications. |
| **C23** | ISO/IEC 9899:2024 | 2024 | Remplacement des trigraphes, intégration de `nullptr`, inférence de type avec `auto`, initialisation vide `{}`, attributs standard `[[]]`, fonctions binaires et fonctions d'octets dans `<stdbit.h>`, suppression définitive des fonctions de style K&R [2]. |

### Philosophie de Conception du C

La philosophie de conception du C repose sur plusieurs principes fondamentaux énoncés par le comité WG14 :
1. **Faire confiance au programmeur** : Le compilateur C assume que le développeur sait exactement ce qu'il fait. Très peu de vérifications de sécurité sont effectuées à l'exécution (pas de vérification des limites de tableaux, pas de ramasse-miettes).
2. **Maintenir le langage petit et simple** : Le C fournit un ensemble minimaliste de mots-clés et d'opérateurs. Les fonctionnalités complexes (I/O, manipulation de chaînes, allocation de mémoire) sont déléguées à la bibliothèque standard (`libc`).
3. **Privilégier la performance et l'accès direct au matériel** : Les constructions du langage se traduisent presque directement en instructions machine, permettant un contrôle fin sur l'utilisation des registres, de la mémoire cache et de l'organisation des octets.
4. **Permettre la portabilité** : Bien que le C permette d'écrire du code hautement dépendant de la machine, le standard s'efforce de définir un comportement abstrait permettant au même code d'être compilé sur un supercalculateur ou un microcontrôleur 8 bits.

### Le Modèle d'Exécution Abstrait

Le standard C définit le comportement du programme en termes d'une **machine abstraite** (Abstract Machine). Le compilateur a pour seule obligation de garantir que le comportement observable de l'exécutable final correspond exactement au comportement spécifié par la machine abstraite. C'est ce qu'on appelle la règle du *as-if* (comme si).

> "Dans la machine abstraite, toutes les expressions sont évaluées selon les spécifications de la sémantique. Un compilateur peut omettre ou réordonner certaines opérations si et seulement s'il peut prouver que le résultat final, en termes d'I/O et d'accès aux variables volatiles, est identique." [3]

Cette liberté accordée au compilateur est la clé de voûte des optimisations modernes, mais elle introduit également la notion complexe de **comportement indéfini** (Undefined Behavior - UB). Si un programme enfreint les règles de la machine abstraite (par exemple, en déréférençant un pointeur nul ou en provoquant un débordement d'entier signé), la machine abstraite n'est plus valide. Le compilateur peut alors optimiser le code en partant du principe que cette situation ne se produit jamais, ce qui conduit à des failles de sécurité majeures ou à des comportements erratiques de l'exécutable.

### Compilation et Cycle de Vie d'un Programme C

La transformation du code source C en un binaire exécutable suit un pipeline rigoureux en quatre étapes distinctes :

```
[Fichier Source .c] 
       │
       ▼ (Préprocesseur: Gestion des macros, inclusions #include, suppression des commentaires)
[Fichier Prétraité .i]
       │
       ▼ (Compilateur: Analyse syntaxique, sémantique, optimisations, génération d'assembleur)
[Code Assembleur .s]
       │
       ▼ (Assembleur: Traduction des instructions d'assemblage en langage machine)
[Fichier Objet .o / .obj]
       │
       ▼ (Éditeur de liens: Résolution des symboles, liaison avec les bibliothèques statiques/dynamiques)
[Fichier Exécutable]
```

#### 1. Le Préprocesseur
Le préprocesseur (`cpp`) effectue des transformations textuelles sur le code source. Il traite les directives commençant par `#` (comme `#include` et `#define`), supprime les commentaires et résout les macros. Le résultat est une unité de traduction pure.

#### 2. Le Compilateur
Le compilateur proprement dit (par exemple, le frontend de GCC ou Clang) traduit le code C prétraité en code assembleur spécifique à l'architecture cible. C'est à cette étape que les analyses sémantiques et les optimisations de code sont appliquées.

#### 3. L'Assembleur
L'assembleur (`as`) convertit le code assembleur en code machine binaire, générant un fichier objet (souvent au format ELF sur Linux ou PE sur Windows). Ce fichier contient le code binaire mais les adresses des fonctions et variables externes ne sont pas encore résolues.

#### 4. L'Éditeur de Liens (Linker)
Le linker (`ld`) assemble les différents fichiers objets et les bibliothèques (comme la `libc`) pour produire l'exécutable final. Il résout les références croisées de symboles et structure les sections de mémoire (`.text`, `.data`, `.bss`).

### Comportement du Compilateur et de l'Exécution au Niveau CPU

Lorsqu'un programme C est exécuté, le système d'exploitation charge le binaire en mémoire virtuelle. Au niveau du CPU, le code C se traduit par :
* **La gestion de la pile (Stack)** : Les appels de fonctions utilisent des cadres de pile (stack frames) gérés par les registres de pointeur de pile (par exemple, `RSP` sur x86_64). Les variables locales y sont allouées et désallouées instantanément par simple déplacement du pointeur.
* **Les registres** : Le compilateur tente de placer les variables fréquemment utilisées directement dans les registres du CPU (comme `RAX`, `RCX` sur x86) pour éviter les accès à la mémoire RAM.
* **La mémoire cache** : L'organisation séquentielle des données en C (comme les tableaux) tire parti de la localité spatiale, maximisant l'efficacité des caches L1/L2/L3 du CPU.

### Pratiques de Production et Portabilité

Pour écrire du code C de qualité industrielle, il convient de respecter les recommandations suivantes :
* **Zéro avertissement** : Toujours compiler avec les drapeaux de diagnostic maximaux (`-Wall -Wextra -Wpedantic`) et traiter les avertissements comme des erreurs (`-Werror`).
* **Spécifier le standard** : Ne jamais laisser le compilateur choisir son standard par défaut. Utiliser explicitement `-std=c11`, `-std=c17` ou `-std=c23`.
* **Éviter les extensions non standard** : Limiter l'usage des extensions spécifiques à GCC ou MSVC à moins qu'elles ne soient isolées dans des fichiers de compatibilité spécifiques.

### Références

1. [Ritchie, D. M. (1993). "The Development of the C Language". ACM SIGPLAN Notices.](https://dl.acm.org/doi/10.1145/155360.155580)
2. [ISO/IEC WG14. "C23 Draft Specification N3220".](https://www.iso-9899.info/wiki/The_Standard)
3. [ISO/IEC 9899:2011. "Programming Languages — C", Section 5.1.2.3 "Program execution".](https://www.iso.org/standard/74528.html)
