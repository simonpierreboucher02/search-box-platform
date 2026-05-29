# C
## Variables, Data Types, and Memory Representation

La gestion de la mémoire et la représentation physique des données sont au cœur de la puissance et de la dangerosité du langage C. Contrairement aux langages de haut niveau qui masquent l'organisation matérielle, le C offre une correspondance directe entre ses types de données et l'architecture mémoire sous-jacente du processeur. Ce document explore en détail les types de données, leur représentation binaire, l'alignement en mémoire, et les implications matérielles associées.

### Les Types de Données Fondamentaux et Représentation

Le standard C définit des types de données de base, mais il ne spécifie pas de taille fixe en octets pour ces types. Il définit uniquement des contraintes de taille minimale et de relation d'ordre.

#### Contraintes de Taille Spécifiées par le Standard :
$$\text{sizeof(char)} \le \text{sizeof(short)} \le \text{sizeof(int)} \le \text{sizeof(long)} \le \text{sizeof(long long)}$$

Le standard garantit également que le type `char` vaut exactement 1 octet (dont la taille en bits est définie par la macro `CHAR_BIT` dans `<limits.h>`, généralement 8 bits, mais pouvant être supérieure sur certaines architectures DSP spécifiques).

#### Tailles et Représentations Typiques (Modèles LP64 et ILP32)

| Type | Taille (ILP32 - 32-bit) | Taille (LP64 - 64-bit Linux) | Représentation Machine standard | Valeur Minimale / Maximale (LP64) |
| :--- | :--- | :--- | :--- | :--- |
| `char` | 1 octet | 1 octet | Complément à 2 ou Non Signé | -128 à 127 (si signé) |
| `short` | 2 octets | 2 octets | Complément à 2 | -32,768 à 32,767 |
| `int` | 4 octets | 4 octets | Complément à 2 | -2,147,483,648 à 2,147,483,647 |
| `long` | 4 octets | 8 octets | Complément à 2 | $-9.22 \times 10^{18}$ à $9.22 \times 10^{18}$ |
| `long long` | 8 octets | 8 octets | Complément à 2 | $-9.22 \times 10^{18}$ à $9.22 \times 10^{18}$ |
| `float` | 4 octets | 4 octets | IEEE 754 Simple Précision | $\pm 1.2 \times 10^{-38}$ à $\pm 3.4 \times 10^{38}$ |
| `double` | 8 octets | 8 octets | IEEE 754 Double Précision | $\pm 2.3 \times 10^{-308}$ à $\pm 1.7 \times 10^{308}$ |
| `void*` (Pointeur)| 4 octets | 8 octets | Adresse mémoire linéaire | Dépend de l'espace d'adressage |

### Représentation Binaire des Entiers Signés

Jusqu'au standard C17, le langage autorisait trois représentations pour les entiers signés : le complément à un, le signe/grandeur, et le complément à deux. 

**Le standard C23 impose définitivement la représentation en complément à deux** [1]. Cette décision simplifie la conception des compilateurs et élimine les comportements ambigus liés à l'existence d'un "zéro négatif" (`-0`).

#### Mécanisme du Complément à Deux :
Pour un entier signé de $N$ bits, le bit de poids fort (MSB) a une valeur négative de $-2^{N-1}$, tandis que les autres bits conservent leur valeur positive habituelle.
* Exemple pour un `char` signé (8 bits) représentant la valeur `-5` :
  * Représentation positive de `5` : `0000 0101`
  * Inversion des bits (complément à un) : `1111 1010`
  * Ajout de `1` : `1111 1011` (ce qui donne $-128 + 64 + 32 + 16 + 8 + 0 + 2 + 1 = -5$).

### Types d'Entiers de Taille Fixe (`<stdint.h>`)

En raison de la variabilité des types de base selon les architectures, le standard C99 a introduit l'en-tête `<stdint.h>`. Cet en-tête définit des alias de types portables dont la taille est explicitement garantie.

* **Taille exacte** : `int8_t`, `int16_t`, `int32_t`, `int64_t` (et leurs équivalents non signés `uint8_t`, etc.). Ces types ne sont définis que si l'architecture matérielle les supporte nativement.
* **Taille minimale garantie** : `int_least8_t`, `int_least16_t`, etc.
* **Les plus rapides** : `int_fast8_t`, `int_fast16_t`, etc. Le compilateur choisit le type d'entier le plus rapide à traiter par le CPU (par exemple, sur un CPU 64 bits, `int_fast8_t` peut être un registre complet de 64 bits).
* **Capacité pointeur** : `intptr_t` et `uintptr_t`. Entiers signés/non signés garantis d'avoir la même taille qu'un pointeur générique `void*`. Très utiles pour l'arithmétique de pointeurs sécurisée ou le stockage d'adresses sous forme d'entiers.

### Alignement de Mémoire (Memory Alignment)

Les processeurs modernes n'accèdent pas à la mémoire octet par octet, mais par blocs de mots (généralement 4 octets sur les systèmes 32 bits, et 8 octets sur les systèmes 64 bits). Pour maximiser l'efficacité des transferts entre la RAM et les registres du CPU, les données doivent être alignées en mémoire sur des adresses qui sont des multiples de leur taille.

* Un `char` (1 octet) peut être stocké à n'importe quelle adresse.
* Un `short` (2 octets) doit être stocké à une adresse paire (multiple de 2).
* Un `int` (4 octets) doit être stocké à une adresse multiple de 4.
* Un pointeur ou un `double` (8 octets sur architecture 64 bits) doit être stocké à une adresse multiple de 8.

#### Remplissage (Padding) dans les Structures

Pour garantir l'alignement des membres d'une structure, le compilateur insère automatiquement des octets invisibles appelés **padding**.

```c
struct Sample {
    char a;      // 1 octet
                 // 3 octets de padding insérés ici pour aligner 'b' sur une adresse multiple de 4
    int b;       // 4 octets
    char c;      // 1 octet
                 // 3 octets de padding insérés à la fin pour que la taille totale de la structure
                 // soit un multiple de l'alignement maximal (4), garantissant l'alignement dans un tableau.
};
```
La taille de `struct Sample` n'est pas de $1 + 4 + 1 = 6$ octets, mais de **12 octets** à cause du padding.

#### Optimisation de l'alignement (Structure Packing)
Il est possible de minimiser le padding en réorganisant les membres de la structure du plus grand au plus petit :
```c
struct OptimizedSample {
    int b;       // 4 octets
    char a;      // 1 octet
    char c;      // 1 octet
                 // 2 octets de padding à la fin pour aligner sur un multiple de 4
}; // Taille totale : 8 octets.
```

Le standard C11 a introduit les mots-clés `_Alignas` (devenu `alignas` en C23) et `_Alignof` (`alignof` en C23) pour contrôler et interroger l'alignement des types [2].

### Boutisme (Endianness)

Le **boutisme** définit l'ordre dans lequel les octets d'un type multi-octets (comme un `int` ou un `long`) sont stockés en mémoire.

* **Little-Endian** (Petit-boutiste) : L'octet de poids faible (LSB) est stocké à l'adresse mémoire la plus basse. Utilisé par les architectures x86, x86_64, et la majorité des puces ARM modernes.
* **Big-Endian** (Gros-boutiste) : L'octet de poids fort (MSB) est stocké à l'adresse mémoire la plus basse. Utilisé par les protocoles réseau (IP), les anciens processeurs PowerPC, et certains microcontrôleurs.

#### Exemple d'illustration :
Soit l'entier sur 32 bits : `0x12345678` stocké à l'adresse `0x1000`.

| Adresse | Stockage Big-Endian | Stockage Little-Endian |
| :--- | :--- | :--- |
| `0x1000` | `0x12` (MSB) | `0x78` (LSB) |
| `0x1001` | `0x34` | `0x56` |
| `0x1002` | `0x56` | `0x34` |
| `0x1003` | `0x78` (LSB) | `0x12` (MSB) |

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.2.6.2 "Integer types".](https://www.iso-9899.info/wiki/The_Standard)
2. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.2.8 "Alignment of objects".](https://www.iso.org/standard/74528.html)
3. [Bryant, R. E., & O'Hallaron, D. R. (2015). "Computer Systems: A Programmer's Perspective" (3rd ed.). Pearson.](https://csapp.cs.cmu.edu/)
