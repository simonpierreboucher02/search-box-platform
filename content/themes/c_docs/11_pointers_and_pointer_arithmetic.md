# C
## Pointers and Pointer Arithmetic

Les pointeurs sont sans conteste la fonctionnalité la plus puissante, la plus distinctive et la plus redoutée du langage C. Un pointeur est une variable dont la valeur est l'adresse mémoire d'une autre variable ou d'un objet. La maîtrise absolue des pointeurs, de leur arithmétique et des règles de typage est indispensable pour programmer efficacement au niveau système, concevoir des structures de données dynamiques et interagir directement avec le matériel.

### Représentation Physique d'un Pointeur

Au niveau matériel, la mémoire vive (RAM) d'un ordinateur est vue comme un gigantesque tableau d'octets indexé par des adresses linéaires. Un pointeur n'est rien d'autre qu'un entier non signé stockant l'une de ces adresses.
* Sur une architecture **32 bits**, les adresses mémoire sont codées sur 32 bits. Un pointeur occupe donc **4 octets** en mémoire et l'espace d'adressage virtuel maximal est de $4\text{ Go}$.
* Sur une architecture **64 bits** (comme x86_64 ou ARM64), les adresses mémoire sont codées sur 64 bits (bien que les processeurs actuels n'utilisent souvent que 48 ou 52 bits physiques pour l'adressage). Un pointeur occupe **8 octets** en mémoire.

```c
int x = 42;
int *p = &x;
```

Si la variable `x` est stockée à l'adresse `0x1000` et le pointeur `p` à l'adresse `0x2000` :

```
Adresse :     0x1000                  0x2000
Mémoire :    ┌──────────────────────┐┌──────────────────────┐
             │ 42                   ││ 0x1000               │
             └──────────────────────┘└──────────────────────┘
Variable :   x                       p (pointe vers x)
```

### Opérateurs de Base et Déréférencement

* **L'opérateur d'adresse `&` (Référencement)** : Utilisé pour obtenir l'adresse mémoire d'une variable existante.
* **L'opérateur de contenu `*` (Déréférencement)** : Appliqué à un pointeur, il permet d'accéder directement à la valeur stockée à l'adresse pointée, soit pour la lire, soit pour la modifier.

```c
int val = *p; // Lit la valeur à l'adresse p (val devient 42)
*p = 99;      // Modifie la valeur à l'adresse p (x devient 99)
```

#### Le Pointeur Nul (`NULL` et `nullptr`)
Un pointeur nul est un pointeur qui ne pointe vers aucune adresse valide. Tenter de déréférencer un pointeur nul provoque immédiatement un **comportement indéfini** (UB), se traduisant généralement par un plantage de l'application (Segmentation Fault) sous le contrôle du système d'exploitation.
* **Historique (`NULL`)** : En C d'origine, `NULL` est une macro définie comme `((void*)0)` ou simplement `0`. Cela pouvait poser des problèmes de sécurité ou de surcharge de type lors d'analyses statiques.
* **C23 (`nullptr`)** : Le standard C23 introduit le mot-clé **`nullptr`** [1] de type dédié `nullptr_t`. Il s'aligne sur le C++ pour offrir une alternative de typage forte, garantissant qu'un pointeur nul ne peut pas être confondu avec l'entier `0` par le compilateur.

### Arithmétique de Pointeurs

L'arithmétique de pointeurs permet d'ajouter ou de soustraire des entiers à un pointeur, ou de soustraire deux pointeurs entre eux. Contrairement à l'arithmétique entière classique, **l'arithmétique de pointeurs est automatiquement mise à l'échelle en fonction de la taille du type pointé** [2].

#### Formule de Décalage d'Adresse :
Soit un pointeur `p` de type `T*` pointant vers l'adresse $A$. L'expression `p + n` calcule l'adresse finale de la manière suivante :

$$\text{Adresse}(p + n) = A + (n \times \text{sizeof}(T))$$

#### Exemple d'illustration :
```c
int arr[5] = {10, 20, 30, 40, 50};
int *p = arr; // p pointe vers arr[0] (disons adresse 0x1000)
```
Si `sizeof(int)` vaut 4 octets :
* `p + 1` pointe vers l'adresse $0x1000 + (1 \times 4) = 0x1004$ (qui est l'adresse de `arr[1]`).
* `p + 3` pointe vers l'adresse $0x1000 + (3 \times 4) = 0x100C$ (qui est l'adresse de `arr[3]`).

#### Soustraction de deux pointeurs
La soustraction de deux pointeurs pointant vers des éléments du même tableau renvoie la **distance en nombre d'éléments** entre ces deux pointeurs (et non la distance en octets). Le type du résultat est `ptrdiff_t` (un entier signé défini dans `<stddef.h>`).

```c
ptrdiff_t dist = (p + 3) - p; // Renvoie 3
```

### Pointeurs Génériques (`void*`)

Le type `void*` représente un pointeur vers un type inconnu. C'est le type de retour standard pour les fonctions d'allocation dynamique comme `malloc()`.
* Un pointeur de n'importe quel type peut être converti implicitement vers un `void*` (et inversement) sans transtypage (cast) explicite.
* **Contrainte stricte** : Il est strictement interdit d'effectuer de l'arithmétique de pointeur sur un `void*` ou de le déréférencer, car le compilateur ne connaît pas la taille du type pointé (`sizeof(void)` n'est pas défini). 
  * *Note* : GCC propose une extension non standard qui traite `sizeof(void)` comme égal à 1, mais cela doit être évité pour des raisons de portabilité.

### Pointeurs Multiples (Pointeurs de Pointeurs)

Le C permet de déclarer des pointeurs pointant vers d'autres pointeurs (par exemple `int **pp`). Ce mécanisme est couramment utilisé pour :
* Modifier un pointeur passé en paramètre de fonction (passage par référence d'un pointeur).
* Gérer des tableaux dynamiques à deux dimensions (tableaux de pointeurs).

```c
void allocate_buffer(char **buffer, size_t size) {
    *buffer = malloc(size); // Modifie le pointeur de l'appelant
}
```

### Le Danger de l'Aliasing de Pointeurs et le mot-clé `restrict`

L'**aliasing** de pointeurs se produit lorsque deux pointeurs différents pointent vers la même zone mémoire. Cela limite considérablement les optimisations que le compilateur peut effectuer.

```c
void add_arrays(int *a, int *b, int *result, int n) {
    for (int i = 0; i < n; i++) {
        result[i] = a[i] + b[i];
    }
}
```
Si `result` pointe vers la même zone mémoire que `a`, chaque écriture dans `result[i]` peut modifier les valeurs de `a` lues lors des itérations suivantes. Le compilateur est donc obligé de recharger les valeurs de `a` depuis la mémoire à chaque itération, ce qui nuit aux performances.

#### Le mot-clé `restrict` (C99)
Le qualificateur `restrict` appliqué à un pointeur est une promesse faite au compilateur que l'objet pointé par ce pointeur ne sera accédé que par l'intermédiaire de ce pointeur (ou de pointeurs dérivés) pendant toute la durée de vie de la portée.

```c
void add_arrays_optimized(int * restrict a, int * restrict b, int * restrict result, int n);
```
Grâce à `restrict`, le compilateur peut vectoriser la boucle et charger plusieurs éléments de `a` et `b` simultanément dans les registres vectoriels du CPU (SSE/AVX), multipliant les performances par un facteur important.

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.5.16.1 "Null pointer".](https://www.iso-9899.info/wiki/The_Standard)
2. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.5.6 "Additive operators".](https://www.iso.org/standard/74528.html)
3. [Regehr, John. (2010). "A Guide to Undefined Behavior in C and C++".](https://blog.regehr.org/archives/213)
