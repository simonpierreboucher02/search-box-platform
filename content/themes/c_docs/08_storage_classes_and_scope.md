# C
## Storage Classes and Scope

La gestion de la visibilité (Scope), de la durée de vie (Lifetime) et de la liaison (Linkage) des variables et des fonctions est l'un des aspects les plus puissants du langage C. Ces concepts déterminent comment et où les données sont stockées en mémoire physique (pile, tas, ou segments de données statiques) et comment les différents fichiers du projet interagissent entre eux.

### Les Trois Concepts Fondamentaux

Pour comprendre le comportement d'un identificateur en C, il faut distinguer trois notions orthogonales :
1. **La Portée (Scope)** : La zone du code source où l'identificateur est visible et peut être utilisé.
2. **La Durée de vie (Lifetime / Storage Duration)** : La période de l'exécution du programme pendant laquelle l'objet en mémoire associé à l'identificateur existe.
3. **La Liaison (Linkage)** : La manière dont un même nom fait référence au même objet dans différentes parties du programme (fichiers sources ou unités de traduction différents).

---

### 1. La Portée (Scope)

Le standard C définit quatre types de portée :

* **Portée de Bloc (Block Scope)** : Un identificateur déclaré à l'intérieur d'un bloc `{ ... }` (comme dans une fonction ou une boucle) n'est visible que dans ce bloc et ses sous-blocs imbriqués.
* **Portée de Fichier (File Scope)** : Un identificateur déclaré en dehors de toute fonction est visible depuis son point de déclaration jusqu'à la fin du fichier source.
* **Portée de Prototype de Fonction (Function Prototype Scope)** : Les noms des paramètres dans un prototype de fonction ne sont visibles que dans la déclaration elle-même (ils sont purement documentaires).
* **Portée de Fonction (Function Scope)** : Concerne uniquement les étiquettes (labels) utilisées par l'instruction `goto`. Elles sont visibles n'importe où dans la fonction où elles sont définies, même avant leur définition.

---

### 2. La Durée de vie (Storage Duration)

Le standard C définit quatre types de durée de vie pour les objets en mémoire :

* **Statique (Static Storage Duration)** : L'objet est alloué au démarrage du programme et persiste jusqu'à sa fin. C'est le cas des variables globales et des variables locales déclarées avec le mot-clé `static`.
* **Automatique (Automatic Storage Duration)** : L'objet est alloué sur la pile (stack) lors de l'entrée dans son bloc de déclaration, et détruit automatiquement à la sortie de ce bloc. C'est le comportement par défaut de toutes les variables locales.
* **Allouée (Allocated Storage Duration)** : La mémoire est allouée dynamiquement sur le tas (heap) via des fonctions comme `malloc()` et persiste jusqu'à sa libération explicite via `free()`.
* **De Thread (Thread Storage Duration - depuis C11)** : L'objet est alloué lors de la création du thread et détruit à la fin de celui-ci. Déclaré via le spécificateur `thread_local` (ou `_Thread_local`).

---

### 3. La Liaison (Linkage)

La liaison détermine si un identificateur fait référence au même objet dans d'autres parties du programme :

* **Aucune Liaison (No Linkage)** : L'identificateur ne peut être référencé que depuis sa portée propre. C'est le cas de toutes les variables locales et des paramètres de fonctions.
* **Liaison Interne (Internal Linkage)** : L'identificateur est visible uniquement dans l'unité de traduction (le fichier source prétraité) courante. Déclaré à l'aide du mot-clé `static` au niveau global (portée de fichier).
* **Liaison Externe (External Linkage)** : L'identificateur est visible et peut être partagé par toutes les unités de traduction du programme. C'est le comportement par défaut de toutes les variables globales et de toutes les fonctions non déclarées `static`. On utilise le mot-clé `extern` pour y faire référence dans d'autres fichiers.

---

### Les Spécificateurs de Classe de Stockage (Storage Class Specifiers)

Le langage C fournit plusieurs mots-clés pour contrôler ces propriétés :

#### 1. `auto`
* **Avant C23** : Spécifie une durée de vie automatique pour une variable locale (comportement par défaut, donc très rarement écrit explicitement).
* **En C23** : Le mot-clé `auto` est redéfini pour permettre l'**inférence de type** [1], similaire au C++. Le compilateur détermine automatiquement le type de la variable à partir de son expression d'initialisation :
  ```c
  auto x = 5.0; // 'x' est automatiquement typé comme 'double'
  ```

#### 2. `register`
Suggère au compilateur de stocker la variable directement dans un registre du CPU plutôt qu'en mémoire RAM pour un accès ultra-rapide.
* **Contrainte stricte** : Il est interdit d'obtenir l'adresse d'une variable `register` via l'opérateur de référencement `&`, car les registres CPU n'ont pas d'adresse mémoire.
* **Usage moderne** : Les compilateurs modernes ignorent généralement cette suggestion car leurs algorithmes d'allocation de registres (basés sur le coloriage de graphes) sont largement supérieurs aux décisions manuelles du programmeur.

#### 3. `static`
Le mot-clé `static` a deux significations totalement différentes selon l'endroit où il est placé :
* **Au niveau local (dans un bloc)** : Il modifie la durée de vie de la variable locale de *automatique* à *statique*. La variable conserve sa valeur entre les appels successifs de la fonction. Elle est initialisée une seule fois (au chargement du programme).
* **Au niveau global (portée de fichier)** : Il modifie la liaison de la variable globale ou de la fonction de *externe* à *interne*. Cela permet d'encapsuler des fonctions ou des variables "privées" à un fichier source, évitant ainsi les conflits de noms lors de l'édition de liens.

```c
// src/database.c
static int connection_count = 0; // Liaison interne (invisible hors de ce fichier)

static void reset_connection(void) { // Fonction privée à ce fichier
    connection_count = 0;
}

void db_connect(void) { // Liaison externe (publique, appelable depuis d'autres fichiers)
    connection_count++;
}
```

#### 4. `extern`
Indique au compilateur que l'identificateur a une liaison externe et que sa définition réelle se trouve dans une autre unité de traduction. L'éditeur de liens résoudra l'adresse finale.

```c
// src/main.c
extern void db_connect(void); // Déclaration d'une fonction externe définie ailleurs

int main(void) {
    db_connect();
    return 0;
}
```

### Organisation de la Mémoire Physique d'un Programme C

Les spécificateurs de stockage dictent l'emplacement physique des données dans l'espace d'adressage virtuel du processus :

```
┌─────────────────────────────────────────────────────────┐
│ Pile (Stack)                                            │ <── Variables locales (automatiques), cadres de pile
├─────────────────────────────────────────────────────────┤
│ ──  Sens de croissance (vers le bas ou le haut) ──      │
├─────────────────────────────────────────────────────────┤
│ Tas (Heap)                                              │ <── Allocations dynamiques (malloc, calloc, realloc)
├─────────────────────────────────────────────────────────┤
│ Segment BSS (.bss)                                      │ <── Variables globales/statiques NON initialisées (mises à 0)
├─────────────────────────────────────────────────────────┤
│ Segment de Données (.data)                              │ <── Variables globales/statiques initialisées
├─────────────────────────────────────────────────────────┤
│ Segment de Texte (.text)                                │ <── Instructions machine binaires (lecture seule)
└─────────────────────────────────────────────────────────┘
```

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.7.1 "Storage-class specifiers".](https://www.iso-9899.info/wiki/The_Standard)
2. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.2.1 "Scopes of identifiers" & 6.2.2 "Linkages of identifiers".](https://www.iso.org/standard/74528.html)
3. [Love, Robert. (2013). "Linux System Programming" (2nd ed.). O'Reilly Media.](https://www.oreilly.com/library/view/linux-system-programming-2nd-edition/9781449341527/)
