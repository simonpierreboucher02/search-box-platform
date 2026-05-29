# C
## Preprocessor and Macros

Le préprocesseur C (`cpp`) est un processeur de texte qui transforme le code source avant qu'il ne soit transmis au compilateur proprement dit. Bien que syntaxiquement intégré au langage C, le préprocesseur fonctionne de manière indépendante, sans aucune connaissance de la sémantique ou du système de types du C. C'est un outil extrêmement puissant pour la configuration de build, la portabilité multiplateforme et la métaprogrammation, mais son utilisation abusive peut rendre le code illisible et introduire des bugs indétectables.

### Directives Fondamentales et Inclusion de Fichiers

Toutes les directives du préprocesseur commencent par le caractère `#` en début de ligne.

#### 1. L'Inclusion de Fichiers (`#include`)
* `#include <header.h>` : Demande au préprocesseur de chercher le fichier dans les répertoires système standard du compilateur (par exemple `/usr/include`).
* `#include "header.h"` : Demande de chercher le fichier d'abord dans le répertoire contenant le fichier source courant, puis dans les répertoires système si non trouvé.

#### 2. Les Gardes d'Inclusion (Header Guards)
Pour éviter qu'un fichier d'en-tête ne soit inclus plusieurs fois dans la même unité de traduction (ce qui provoquerait des erreurs de redéclaration de types), on utilise systématiquement des gardes d'inclusion.

```c
#ifndef MY_HEADER_H
#define MY_HEADER_H

// Déclarations de types et prototypes...

#endif /* MY_HEADER_H */
```

##### Alternative Moderne : `#pragma once`
Bien que non standardisée à l'origine, la directive `#pragma once` est supportée par la quasi-totalité des compilateurs modernes (GCC, Clang, MSVC). Elle est plus simple à écrire, évite les collisions de noms de macros, et peut accélérer la compilation car le compilateur évite d'ouvrir physiquement le fichier une seconde fois.

---

### Macros de Substitution et Pièges de Syntaxe

Les macros définies par `#define` effectuent une substitution textuelle brute. Pour éviter des comportements inattendus lors de l'évaluation des expressions, deux règles de sécurité absolues doivent être respectées :

#### Règle 1 : TOUJOURS parenthéser les arguments de la macro dans sa définition.
#### Règle 2 : TOUJOURS parenthéser l'expression complète de la macro.

```c
// MAUVAISE PRATIQUE (Vulnérable)
#define MULTIPLY(a, b) a * b

// BONNE PRATIQUE (Sécurisée)
#define SAFE_MULTIPLY(a, b) ((a) * (b))
```

##### Exemple de bug avec la mauvaise pratique :
```c
int result = MULTIPLY(2 + 3, 4); 
// Se traduit par : 2 + 3 * 4  => Évalué comme 2 + 12 = 14 (Incorrect !)

int safe_result = SAFE_MULTIPLY(2 + 3, 4);
// Se traduit par : ((2 + 3) * (4)) => Évalué comme 5 * 4 = 20 (Correct !)
```

#### Le Piège des Effets Secondaires
Même correctement parenthésée, une macro évaluant plusieurs fois l'un de ses arguments provoquera des bugs si cet argument comporte un effet secondaire (comme l'opérateur `++`).

```c
#define MAX(a, b) ((a) > (b) ? (a) : (b))

int x = 5, y = 10;
int z = MAX(x++, y++); 
// Se traduit par : ((x++) > (y++) ? (x++) : (y++))
// 'y' sera incrémenté DEUX fois ! 'z' vaudra 11 et 'y' vaudra 12.
```
* **Recommandation** : Pour les opérations complexes, privilégier les fonctions `inline` ou l'opérateur générique `_Generic` (C11) qui garantissent une évaluation unique de leurs arguments.

---

### Opérateurs Spéciaux du Préprocesseur

* **L'opérateur de Stringification `#`** : Convertit un argument de macro en une chaîne de caractères littérale.
* **L'opérateur de Concaténation `##` (Token Pasting)** : Fusionne deux jetons pour former un nouvel identificateur unique lors de la phase de prétraitement.

```c
#define PRINT_INT(var) printf(#var " = %d\n", var)
#define MAKE_FUNCTION(name) void func_##name(void) { printf("Fonction " #name "\n"); }

int score = 42;
PRINT_INT(score); // Se traduit par : printf("score" " = %d\n", score);

MAKE_FUNCTION(test) // Génère : void func_test(void) { ... }
```

---

### Améliorations Majeures en C23

Le standard C23 modernise considérablement le préprocesseur en intégrant des fonctionnalités attendues depuis longtemps par la communauté [1] :

#### 1. L'Inclusion de Ressources Binaires (`#embed`)
C'est l'une des nouveautés les plus marquantes de C23. Elle permet d'inclure directement le contenu binaire d'un fichier externe (comme une image, un firmware, ou une clé de chiffrement) sous forme de tableau d'octets lors de la compilation, sans passer par des scripts de conversion externes ou des outils tiers.

```c
const uint8_t certificate_key[] = {
#embed "certs/production_key.bin"
};
```

#### 2. Les Directives de Vérification d'Existence (`__has_include` et `__has_embed`)
Permettent de tester la présence d'un fichier d'en-tête ou d'une ressource binaire avant de tenter de l'inclure, facilitant l'écriture de code hautement portable.

```c
#if __has_include(<unistd.h>)
#  include <unistd.h>
#elif __has_include(<windows.h>)
#  include <windows.h>
#endif
```

#### 3. Les Directives Conditionnelles Simples (`#ifdef` et `#ifndef` simplifiés)
C23 ajoute les directives `#elifdef` et `#elifndef` pour simplifier les structures conditionnelles complexes du préprocesseur.

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.10 "Preprocessing directives".](https://www.iso-9899.info/wiki/The_Standard)
2. [Gustedt, Jens. (2019). "Modern C". Manning Publications.](https://gustedt.gitlabpages.inria.fr/modern-c/)
3. [Free Software Foundation. "The C Preprocessor". GNU Project.](https://gcc.gnu.org/onlinedocs/cpp/)
