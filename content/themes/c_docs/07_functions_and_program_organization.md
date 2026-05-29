# C
## Functions and Program Organization

Les fonctions constituent les briques de construction fondamentales et l'unité d'abstraction principale en C. Une conception rigoureuse des fonctions, la compréhension de la gestion des cadres de pile (stack frames) par le processeur, et la maîtrise des conventions d'appel sont indispensables pour concevoir des logiciels performants, sécurisés et maintenables.

### Déclaration, Prototype et Définition

Un **prototype de fonction** déclare la signature de la fonction (son nom, son type de retour, et le type de ses paramètres) au compilateur. Il permet au compilateur d'effectuer des vérifications de type statiques lors des appels de fonction.

```c
// Déclaration / Prototype
int calculate_checksum(const uint8_t *data, size_t length);

// Définition
int calculate_checksum(const uint8_t *data, size_t length) {
    int checksum = 0;
    for (size_t i = 0; i < length; i++) {
        checksum ^= data[i];
    }
    return checksum;
}
```

#### Évolution Historique et Fin du Style K&R en C23
* **K&R C (Style obsolète)** : Les types des paramètres étaient déclarés en dehors de la liste des paramètres. De plus, une fonction déclarée sans liste de paramètres (ex: `int foo();`) signifiait qu'elle acceptait n'importe quel nombre d'arguments de n'importe quel type.
* **C89 / C99 / C11** : Introduction des prototypes modernes (style ANSI). Pour déclarer une fonction sans paramètres, il fallait obligatoirement utiliser `void` (ex: `int foo(void);`).
* **C23** : **Suppression définitive des déclarations de style K&R** [1]. Désormais, `int foo()` équivaut strictement à `int foo(void)`.

### Passage des Paramètres : Uniquement par Valeur

En C, **tous les arguments sont passés exclusivement par valeur** [2]. Cela signifie que la fonction reçoit une copie locale de la valeur de l'argument passé. Toute modification de ce paramètre à l'intérieur de la fonction n'affecte pas la variable d'origine dans la fonction appelante.

#### Simuler le passage par référence
Pour permettre à une fonction de modifier la valeur d'une variable de la fonction appelante, on doit passer l'adresse de cette variable (un pointeur) **par valeur**. La fonction reçoit une copie de l'adresse, mais peut déréférencer cette copie pour modifier la variable d'origine.

```c
void swap(int *x, int *y) {
    int temp = *x;
    *x = *y;
    *y = temp;
}
```

### Mécanisme d'Appel de Fonction et Pile (Stack)

Au niveau du processeur, chaque appel de fonction entraîne la création d'un **cadre de pile** (Stack Frame) sur la pile d'exécution (Call Stack).

```
┌─────────────────────────────────────────────────────────┐
│                   Cadre de Pile Précédent               │
├─────────────────────────────────────────────────────────┤
│ Arguments de fonction (si non passés par registres)     │
├─────────────────────────────────────────────────────────┤
│ Adresse de retour (Adresse de l'instruction suivante)   │ <── Sauvegardée par l'instruction CALL
├─────────────────────────────────────────────────────────┤
│ Ancien pointeur de cadre (Frame Pointer - RBP)          │ <── Optionnel (permet le débogage)
├─────────────────────────────────────────────────────────┤
│ Variables locales de la fonction                        │
│                                                         │ <── Pointé par le pointeur de pile (RSP)
└─────────────────────────────────────────────────────────┘
```

#### Conventions d'Appel (Calling Conventions)
La convention d'appel définit la manière dont les arguments sont passés à la fonction (via les registres du CPU ou via la pile) et qui nettoie la pile à la fin de l'appel (l'appelant ou l'appelé).
* **System V AMD64 ABI (Linux, macOS sur x86_64)** : Les 6 premiers arguments entiers ou pointeurs sont passés dans les registres du CPU (`RDI`, `RSI`, `RDX`, `RCX`, `R8`, `R9`). Les arguments supplémentaires sont empilés. Le résultat est retourné dans `RAX`.
* **Microsoft x64 Calling Convention (Windows)** : Les 4 premiers arguments sont passés dans `RCX`, `RDX`, `R8`, `R9`. Un espace d'ombre (shadow space) de 32 octets doit être réservé sur la pile par l'appelant.

### Inlining de Fonctions

Le mot-clé `inline` (introduit en C99) est une suggestion faite au compilateur d'intégrer directement le code de la fonction au point d'appel, évitant ainsi le coût de création et de destruction du cadre de pile (sauvegarde des registres, saut d'adresse).

```c
inline int max(int a, int b) {
    return (a > b) ? a : b;
}
```
* **Comportement du compilateur** : Les compilateurs modernes ignorent souvent le mot-clé `inline` pour prendre leurs propres décisions d'inlining basées sur des analyses de coût-bénéfice heuristiques. Pour forcer l'inlining, certains compilateurs fournissent des attributs spécifiques (ex: `__attribute__((always_inline))` sous GCC/Clang).

### Récursivité et Récursivité Terminale (Tail Call Optimization)

Le C supporte la récursivité (une fonction s'appelant elle-même). Cependant, chaque appel récursif consomme un nouveau cadre de pile. Si la profondeur de récursion est trop importante, cela provoque un **dépassement de pile** (Stack Overflow), provoquant un crash immédiat du programme (Segmentation Fault).

#### Optimisation d'appel terminal (Tail Call Optimization - TCO)
Si l'appel récursif est la toute dernière opération effectuée par la fonction avant de retourner, un compilateur optimisateur peut transformer cet appel en un simple saut (`jmp`), réutilisant le cadre de pile actuel au lieu d'en créer un nouveau.

```c
// Récursion terminale (optimisable par le compilateur en boucle simple)
unsigned long factorial_tail(unsigned int n, unsigned long accumulator) {
    if (n == 0) return accumulator;
    return factorial_tail(n - 1, n * accumulator);
}
```

### Pointeurs de Fonctions

En C, le code d'une fonction réside dans la section `.text` de la mémoire. On peut obtenir l'adresse d'une fonction et la stocker dans un **pointeur de fonction**. Cela permet d'implémenter des fonctions de rappel (callbacks) ou des mécanismes de polymorphisme (comme des tables de fonctions virtuelles).

#### Syntaxe et Exemple de Callback
```c
#include <stdio.h>

// Définition d'un alias de type pour un pointeur de fonction
typedef int (*compare_func_t)(int, int);

int ascending(int a, int b) { return a - b; }
int descending(int a, int b) { return b - a; }

// Fonction triant un tableau en utilisant un callback de comparaison
void bubble_sort(int *array, size_t size, compare_func_t compare) {
    for (size_t i = 0; i < size - 1; i++) {
        for (size_t j = 0; j < size - i - 1; j++) {
            if (compare(array[j], array[j + 1]) > 0) {
                int temp = array[j];
                array[j] = array[j + 1];
                array[j + 1] = temp;
            }
        }
    }
}
```

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.7.6.3 "Function declarators".](https://www.iso-9899.info/wiki/The_Standard)
2. [Kernighan, B. W., & Ritchie, D. M. (1988). "The C Programming Language" (2nd ed.). Section 1.8 "Arguments - Call by Value".](https://archive.org/details/TheCProgrammingLanguage2ndEditionByBrianW.KernighanDennisM.Ritchie)
3. [System V Application Binary Interface: AMD64 Architecture Processor Supplement.](https://gitlab.com/x86-psABIs/x86-64-ABI)
