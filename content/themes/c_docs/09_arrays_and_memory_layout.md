# C
## Arrays and Memory Layout

Les tableaux en C offrent un moyen efficace de stocker et de manipuler des collections de données homogènes. Contrairement aux langages de haut niveau qui encapsulent les tableaux dans des objets complexes contenant des métadonnées (comme leur taille), le C traite les tableaux de manière extrêmement minimaliste. En C, un tableau est simplement un bloc contigu de mémoire physique, et sa manipulation est intimement liée à l'arithmétique de pointeurs.

### Organisation Mémoire d'un Tableau Unidimensionnel

Un tableau unidimensionnel est garanti par le standard d'être alloué dans un bloc de mémoire **strictement contigu** [1]. L'adresse du premier élément du tableau correspond à l'adresse de base du tableau.

```c
int arr[5] = {10, 20, 30, 40, 50};
```

Si un type `int` occupe 4 octets et que le tableau commence à l'adresse `0x1000` :

```
Élément :     arr[0]      arr[1]      arr[2]      arr[3]      arr[4]
Valeur :     ┌───────────┬───────────┌───────────┬───────────┬───────────┐
             │    10     │    20     │    30     │    40     │    50     │
             └───────────┴───────────└───────────┴───────────┴───────────┘
Adresse :    0x1000      0x1004      0x1008      0x100C      0x1010
```

#### Accès aux Éléments et Équivalence avec les Pointeurs
En C, le nom d'un tableau dans presque toutes les expressions (sauf lorsqu'il est l'opérande de `sizeof` ou de l'opérateur de référencement `&`) est automatiquement converti (decay) en un pointeur vers son premier élément.

L'expression d'accès `arr[i]` est strictement équivalente à :
$$\text{arr}[i] \equiv *( \text{arr} + i )$$

En raison de la commutativité de l'addition, l'expression suivante est également valide bien que considérée comme une mauvaise pratique :
$$i[\text{arr}] \equiv *( i + \text{arr} ) \equiv \text{arr}[i]$$

### Tableaux Multidimensionnels

Les tableaux multidimensionnels (comme `int matrix[3][4]`) sont également stockés dans un bloc de mémoire contigu unique. Le C utilise un stockage **majeur de ligne** (Row-Major Order) : les éléments de la première ligne sont stockés en premier, suivis des éléments de la deuxième ligne, et ainsi de suite.

```c
int matrix[2][3] = {
    {1, 2, 3},
    {4, 5, 6}
};
```

#### Représentation linéaire en mémoire :
```
Ligne 0 : [1, 2, 3]  ───>  Ligne 1 : [4, 5, 6]
┌───┬───┬───┬───┬───┬───┐
│ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │
└───┴───┴───┴───┴───┴───┘
```

#### Formule de calcul d'adresse pour un tableau `T[M][N]` :
L'adresse de l'élément `T[i][j]` est calculée de la manière suivante par le compilateur :
$$\text{Adresse}(T[i][j]) = \text{Adresse de base} + (i \times N + j) \times \text{sizeof(Type)}$$

Cette formule explique pourquoi, lors du passage d'un tableau multidimensionnel en paramètre de fonction, **la taille de la seconde dimension (et des suivantes) doit obligatoirement être spécifiée** dans la signature de la fonction, afin de permettre au compilateur de calculer correctement les décalages d'adresses.

```c
void process_matrix(int matrix[][3], size_t rows); // Valide
void process_matrix_error(int matrix[][], size_t rows); // Erreur de compilation !
```

### Tableaux de Taille Variable (Variable-Length Arrays - VLA)

Introduits en C99, les **VLA** permettent de déclarer des tableaux dont la taille est déterminée à l'exécution (par exemple `int arr[n];` où `n` est une variable).

#### Le Danger des VLA sur la Pile
Les VLA sont alloués automatiquement sur la **pile** (stack). Si la taille `n` est fournie par l'utilisateur ou est excessivement grande, cela provoque un **dépassement de pile** (Stack Overflow) immédiat et incontrôlable, car le C ne fournit aucun mécanisme pour vérifier s'il reste assez d'espace sur la pile avant d'allouer un VLA.

Pour cette raison, le standard C11 a rendu les VLA **optionnels** pour les implémentations (les compilateurs peuvent définir la macro `__STDC_NO_VLA__` s'ils ne les supportent pas) [2]. 

* **Recommandation de production** : Éviter l'utilisation des VLA. Privilégier l'allocation dynamique sur le tas (`malloc`) pour les données dont la taille n'est connue qu'à l'exécution.

### Impact sur les Performances : Localité et Caches CPU

La disposition contiguë des tableaux en C est un atout majeur pour les performances en raison du fonctionnement de la mémoire cache des processeurs modernes.

#### Cache Lines et Localité Spatiale
Lorsque le CPU accède à une adresse mémoire (par exemple `matrix[0][0]`), il ne charge pas uniquement cette donnée, mais rapatrie une ligne entière de cache (Cache Line, typiquement 64 octets) contenant les données adjacentes dans le cache L1.
* Si le programme parcourt le tableau dans l'ordre de stockage (Row-Major), l'élément suivant (`matrix[0][1]`) se trouve déjà dans le cache L1. C'est un **cache hit** (accès ultra-rapide en ~1 cycle).
* Si le programme parcourt le tableau de manière incorrecte (Column-Major), chaque accès mémoire nécessite de charger une nouvelle ligne de cache depuis la RAM lente. C'est un **cache miss** (pénalité de 100 à 200 cycles).

#### Exemple de comparaison de parcours :

```c
#define SIZE 1024
int arr[SIZE][SIZE];

// PARCOURS OPTIMAL (Row-Major) - Très rapide
for (int i = 0; i < SIZE; i++) {
    for (int j = 0; j < SIZE; j++) {
        arr[i][j] = 0; // Accès séquentiel en mémoire
    }
}

// PARCOURS SOUS-OPTIMAL (Column-Major) - Très lent
for (int j = 0; j < SIZE; j++) {
    for (int i = 0; i < SIZE; i++) {
        arr[i][j] = 0; // Saute de SIZE * sizeof(int) octets à chaque itération
    }
}
```

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.7.6.2 "Array declarators".](https://www.iso.org/standard/74528.html)
2. [ISO/IEC WG14. "C11 Standard Specification", Section 6.10.8.3 "Conditional feature macros".](https://www.iso.org/standard/57853.html)
3. [Drepper, Ulrich. (2007). "What Every Programmer Should Know About Memory". Red Hat.](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf)
