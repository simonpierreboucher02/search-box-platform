# C
## Modular Programming and Header Files

La programmation modulaire en C consiste à découper un projet logiciel d'envergure en modules indépendants, cohérents et faiblement couplés. En C, un module est constitué de deux entités distinctes : un **fichier d'en-tête** (`.h`), qui définit l'interface publique (le contrat), et un **fichier source** (`.c`), qui implémente cette interface (les détails de réalisation). Ce document détaille l'organisation des fichiers, la gestion des symboles et les meilleures pratiques pour concevoir des architectures C modulaires.

### Structure d'un Module Propre

Pour garantir l'encapsulation et éviter les dépendances circulaires, un module doit respecter une structure stricte.

#### 1. Le Fichier d'En-tête Public (`include/math_utils.h`)
Il ne doit contenir **aucune définition** de variable ou de fonction (qui allouerait de la mémoire). Il ne contient que des déclarations de types, des constantes de compilation, et des prototypes de fonctions.

```c
#ifndef MATH_UTILS_H
#define MY_PROJECT_MATH_UTILS_H

#include <stdint.h>
#include <stdbool.h>

// Déclaration d'un type opaque pour l'encapsulation
typedef struct Vector2D Vector2D;

// Prototypes des fonctions publiques
Vector2D* vector_create(double x, double y);
void vector_destroy(Vector2D *v);
double vector_dot_product(const Vector2D *v1, const Vector2D *v2);

#endif /* MATH_UTILS_H */
```

#### 2. Le Fichier d'Implémentation Privé (`src/math_utils.c`)
Il inclut son propre fichier d'en-tête pour valider la cohérence des prototypes, définit la structure réelle (rendant le type opaque à l'extérieur) et implémente les fonctions.

```c
#include "math_utils.h"
#include <stdlib.h>

// Définition de la structure (cachée à l'utilisateur du module)
struct Vector2D {
    double x;
    double y;
};

// Fonction publique
Vector2D* vector_create(double x, double y) {
    Vector2D *v = malloc(sizeof(struct Vector2D));
    if (v) {
        v->x = x;
        v->y = y;
    }
    return v;
}

void vector_destroy(Vector2D *v) {
    free(v);
}

// Fonction privée (Liaison interne via static)
static bool is_zero_vector(const Vector2D *v) {
    return (v->x == 0.0 && v->y == 0.0);
}

double vector_dot_product(const Vector2D *v1, const Vector2D *v2) {
    if (is_zero_vector(v1) || is_zero_vector(v2)) {
        return 0.0;
    }
    return (v1->x * v2->x) + (v1->y * v2->y);
}
```

---

### Encapsulation par Types Opaques (Opaque Pointers / ADT)

L'**encapsulation** est le principe consistant à masquer les détails d'implémentation d'un composant logiciel derrière une interface publique. En C, la technique de choix pour réaliser l'encapsulation est l'utilisation de **pointeurs opaques** (souvent appelés *Abstract Data Types* - ADT).

#### Mécanisme :
1. Dans le fichier d'en-tête `.h`, on déclare uniquement l'existence de la structure sans la définir : `typedef struct Vector2D Vector2D;`.
2. Les fonctions publiques manipulent cette structure exclusivement via des pointeurs (`Vector2D*`).
3. La définition réelle de `struct Vector2D { ... }` est placée dans le fichier `.c`.

#### Avantages :
* **Sécurité** : Le code utilisateur ne peut pas accéder directement aux membres de la structure (tenter d'écrire `v->x = 5;` provoque une erreur de compilation car le type est incomplet pour l'utilisateur).
* **Flexibilité** : On peut modifier complètement l'implémentation interne de la structure (par exemple remplacer des `double` par des `float` ou ajouter des membres) sans modifier une seule ligne du code utilisateur, et sans nécessiter de recompilation des modules dépendants si l'interface reste identique.

---

### Gestion des Symboles et Liaison (Linkage)

Lorsqu'un projet C comporte plusieurs fichiers sources, la gestion de la visibilité des symboles (fonctions et variables globales) au moment de l'édition de liens est critique.

#### 1. Liaison Interne (`static`)
Toute fonction ou variable globale qui n'a pas vocation à être utilisée en dehors de son fichier d'implémentation doit obligatoirement être déclarée **`static`**. Cela limite sa visibilité à l'unité de traduction courante.
* **Avantage** : Évite les conflits de noms de symboles (collisions) lors de l'édition de liens avec d'autres modules ou des bibliothèques tierces.

#### 2. Liaison Externe (`extern`)
Pour partager une variable globale entre plusieurs modules (pratique à utiliser avec parcimonie en production), on doit :
1. Déclarer la variable avec le mot-clé `extern` dans le fichier d'en-tête `.h`.
2. Définir la variable (allouer la mémoire) dans **un seul** fichier source `.c`.

```c
// config.h
extern int Global_LogLevel; // Déclaration

// config.c
int Global_LogLevel = 2; // Définition réelle
```

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.2.2 "Linkages of identifiers".](https://www.iso.org/standard/74528.html)
2. [Sommerville, Ian. (2015). "Software Engineering" (10th ed.) (for Modular design concepts). Pearson.](https://www.pearson.com/en-us/subject-catalog/p/software-engineering/P200000003253)
3. [Noyau Linux. "Linux Kernel Library API".](https://www.kernel.org/doc/html/latest/core-api/index.html)
