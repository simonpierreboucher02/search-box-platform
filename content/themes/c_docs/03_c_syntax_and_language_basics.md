# C
## C Syntax and Language Basics

Le langage C est caractérisé par une syntaxe concise, fortement typée et structurée. Inspiré du langage B et influencé par Algol 60 [1], le C utilise une structure de blocs délimités par des accolades. Ce document détaille les règles syntaxiques fondamentales, la structure lexicale, la structure d'une unité de traduction, et les règles d'évaluation de base de la machine abstraite C.

### Structure Lexicale du Langage

Le code source C est composé de jetons (tokens) qui appartiennent à l'une des six catégories suivantes : identificateurs, mots-clés, constantes, littéraux de chaînes, opérateurs et ponctuateurs.

#### Mots-clés Réservés

Le standard C réserve un ensemble de mots-clés qui ne peuvent pas être utilisés comme identificateurs. L'évolution de ces mots-clés montre la transition vers des syntaxes plus sûres et plus proches du C++.

| Standard | Mots-clés introduits |
| :--- | :--- |
| **C89** | `auto`, `break`, `case`, `char`, `const`, `continue`, `default`, `do`, `double`, `else`, `enum`, `extern`, `float`, `for`, `goto`, `if`, `int`, `long`, `register`, `return`, `short`, `signed`, `sizeof`, `static`, `struct`, `switch`, `typedef`, `union`, `unsigned`, `void`, `volatile`, `while` |
| **C99** | `_Bool`, `_Complex`, `_Imaginary`, `inline`, `restrict` |
| **C11** | `_Alignas`, `_Alignof`, `_Atomic`, `_Generic`, `_Noreturn`, `_Static_assert`, `_Thread_local` |
| **C23** | `alignas`, `alignof`, `bool`, `constexpr`, `false`, `nullptr`, `static_assert`, `thread_local`, `true`, `typeof`, `typeof_unqual` (les formes en `_` majuscule deviennent obsolètes ou de simples alias) [2] |

#### Règles d'Identificateurs
Un identificateur valide en C doit commencer par une lettre (a-z, A-Z) ou un caractère de soulignement (`_`), suivi de lettres, de chiffres (0-9) ou de caractères de soulignement. 
* **Sensibilité à la casse** : `myVar` et `myvar` désignent deux variables distinctes.
* **Identificateurs réservés** : Les identificateurs commençant par un double soulignement `__` ou un soulignement suivi d'une lettre majuscule (par exemple `_Alignas`) sont strictement réservés à l'implémentation (compilateur et bibliothèque standard). Les utiliser dans du code utilisateur provoque un comportement indéfini.

### Structure d'une Unité de Traduction

Une unité de traduction (Translation Unit) est le résultat du traitement d'un fichier source C par le préprocesseur (après inclusion des en-têtes et résolution des macros). Elle est structurée en une séquence de déclarations externes.

```c
#include <stdio.h> // Directive de préprocesseur

#define PI 3.14159 // Définition de macro

// Déclaration externe d'une variable globale
int global_counter = 0;

// Prototype de fonction (déclaration)
void increment_counter(void);

// Définition de la fonction principale (point d'entrée)
int main(void) {
    printf("Valeur initiale : %d\n", global_counter);
    increment_counter();
    printf("Valeur après incrément : %d\n", global_counter);
    return 0;
}

// Définition de la fonction
void increment_counter(void) {
    global_counter++;
}
```

### Déclarations et Définitions

Il est fondamental de distinguer la **déclaration** de la **définition** d'un objet ou d'une fonction :
* Une **déclaration** annonce l'existence, le nom et le type d'un élément au compilateur. Elle ne réserve aucun espace en mémoire.
* Une **définition** crée l'élément et lui alloue de la mémoire (pour une variable) ou fournit le corps de la fonction (pour une fonction).

> "Toute définition est une déclaration, mais toute déclaration n'est pas une définition." [3]

```c
extern int database_port; // Déclaration (indique que la variable existe ailleurs)
int database_port = 3306; // Définition (alloue la mémoire et initialise)

void log_message(const char *msg); // Déclaration (prototype de fonction)
void log_message(const char *msg) { // Définition (corps de la fonction)
    printf("LOG: %s\n", msg);
}
```

### Séquence de Points (Sequence Points)

L'un des aspects les plus critiques de la syntaxe C est la notion de **point de séquence** (Sequence Point). Un point de séquence est un instant dans l'exécution d'un programme où tous les effets secondaires (side effects) des évaluations précédentes doivent être terminés, et aucun effet secondaire des évaluations suivantes ne doit avoir commencé.

#### Effets secondaires courants :
* L'écriture d'une valeur dans une variable (affectation `=`).
* L'incrémentation ou la décrémentation d'une variable (`++`, `--`).

#### Points de séquence définis par le standard :
* À la fin d'une expression complète (terminée par `;`).
* Lors de l'évaluation des opérateurs logiques ET (`&&`) et OU (`||`). L'évaluation se fait de gauche à droite, avec court-circuit.
* Lors de l'évaluation de l'opérateur virgule `,`.
* Lors de l'évaluation de l'opérateur conditionnel `? :` (après l'évaluation de la condition).
* Juste avant l'appel d'une fonction (après l'évaluation de tous ses arguments).

#### Violation des Points de Séquence et Comportement Indéfini

Si une variable est modifiée plus d'une fois, ou lue et modifiée dans la même expression sans point de séquence intermédiaire, le comportement est **strictement indéfini** (UB).

```c
int i = 5;
i = i++; // UB: Modification multiple de 'i' sans point de séquence intermédiaire.
printf("%d\n", i); // Le résultat peut varier selon le compilateur et les optimisations.

int arr[10] = {0};
int x = 0;
arr[x] = x++; // UB: Lecture de 'x' pour l'index et modification de 'x' dans la même expression.
```

### Évolution de la Syntaxe en C23

Le standard C23 apporte des modifications majeures visant à simplifier l'écriture du code et à le rendre plus sûr :
* **Déclarations n'importe où** : Les variables peuvent être déclarées n'importe où dans un bloc de code, y compris après des instructions (déjà introduit en C99, consolidé en C23).
* **Initialisation vide `{}`** : Permet d'initialiser n'importe quel objet (structure, tableau, scalaire) à zéro de manière universelle :
  ```c
  struct Connection conn = {}; // Tous les membres sont initialisés à 0 ou NULL
  ```
* **Suppression des prototypes sans arguments** : En C89, `void foo()` signifiait une fonction acceptant un nombre indéterminé d'arguments. En C23, `void foo()` équivaut strictement à `void foo(void)`, s'alignant sur le comportement du C++.

### Références

1. [Ritchie, D. M. (1980). "The C Programming Language — Reference Manual". Bell Laboratories.](https://bell-labs.com/usr/dmr/www/cman.pdf)
2. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.4 "Lexical elements".](https://www.iso-9899.info/wiki/The_Standard)
3. [Kernighan, B. W., & Ritchie, D. M. (1988). "The C Programming Language" (2nd ed.). Prentice Hall.](https://archive.org/details/TheCProgrammingLanguage2ndEditionByBrianW.KernighanDennisM.Ritchie)
