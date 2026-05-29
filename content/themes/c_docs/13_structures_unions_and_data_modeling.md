# C
## Structures, Unions, and Data Modeling

La modélisation des données en C s'appuie sur deux types composites fondamentaux : les **structures** (`struct`) et les **unions** (`union`). Alors que les structures permettent d'agréger des données de types différents en les disposant de manière contiguë en mémoire, les unions permettent de superposer plusieurs membres à la même adresse mémoire physique pour optimiser l'espace. Ce document détaille le fonctionnement, l'organisation mémoire et les techniques avancées de modélisation de ces types.

### 1. Les Structures (`struct`)

Une structure est un type de données défini par l'utilisateur qui regroupe une collection de variables (membres) sous un seul nom.

```c
struct User {
    uint32_t id;
    char username[32];
    double balance;
};
```

#### Représentation Mémoire et Alignement
Comme vu dans le Document 4, le compilateur dispose les membres d'une structure dans l'ordre de leur déclaration. Cependant, il insère des octets de remplissage (padding) pour respecter les contraintes d'alignement du CPU.

```c
struct Demo {
    char a;      // Offset 0, taille 1. Padding de 3 octets inséré.
    int b;       // Offset 4, taille 4.
    char c;      // Offset 8, taille 1. Padding de 3 octets inséré.
}; // Taille totale : 12 octets.
```

#### Accès aux Membres
* **L'opérateur point `.`** : Utilisé pour accéder aux membres d'une structure directe.
* **L'opérateur flèche `->`** : Utilisé pour accéder aux membres d'une structure via un pointeur. Il s'agit d'un raccourci syntaxique pour le déréférencement suivi de l'accès membre :
  $$\text{ptr}\rightarrow\text{member} \equiv (*\text{ptr}).\text{member}$$

---

### 2. Les Unions (`union`)

Une union est un type de données similaire à une structure, mais **tous ses membres partagent exactement la même adresse mémoire de départ** [1]. La taille totale d'une union est égale à la taille de son plus grand membre.

```c
union Data {
    int i;
    float f;
    char str[20];
};
```
Si on déclare `union Data d;`, la variable `d` occupe 20 octets en mémoire (la taille de `str`). Modifier `d.f` écrase la valeur de `d.i`, car ils partagent le même espace physique.

#### Cas d'Usage Typiques des Unions :
* **Économie de mémoire** : Stocker des données mutuellement exclusives (par exemple, un nœud d'arbre de syntaxe abstraite qui peut être soit un nombre, soit un identificateur, soit un opérateur).
* **Transtypage binaire (Type Punning)** : Accéder aux octets individuels d'un type plus grand.

```c
union FloatParser {
    float value;
    uint32_t raw_bits;
};

union FloatParser parser;
parser.value = 3.14f;
// Permet d'analyser la représentation binaire IEEE 754 du float sans violer les règles d'aliasing strict
printf("Bits bruts : 0x%08X\n", parser.raw_bits); 
```

---

### 3. Techniques Avancées de Modélisation

#### Tableaux de Taille Flexible (Flexible Array Members - FAM)
Introduit en C99, le mécanisme de **Flexible Array Member** permet de déclarer un tableau sans taille spécifiée comme **dernier membre** d'une structure. Cela permet d'allouer dynamiquement la structure et son tableau associé dans un seul bloc contigu de mémoire, évitant ainsi deux allocations distinctes et améliorant la localité du cache.

```c
struct Packet {
    uint16_t length;
    uint8_t type;
    uint8_t payload[]; // Flexible Array Member (doit être le dernier membre)
};

// Allocation dynamique de la structure + 512 octets de payload
struct Packet *p = malloc(sizeof(struct Packet) + 512);
p->length = 512;
p->type = 0x01;
p->payload[0] = 0xAA; // Accès sécurisé
```

#### Champs de Bits (Bit-fields)
Les champs de bits permettent de spécifier explicitement le nombre de bits alloués à un membre d'une structure. C'est une technique essentielle en programmation système pour modéliser des registres matériels ou des en-têtes de protocoles réseau compacts.

```c
struct HardwareRegister {
    uint8_t enable     : 1;  // 1 bit
    uint8_t mode       : 3;  // 3 bits
    uint8_t reserved   : 2;  // 2 bits
    uint8_t error_flag : 1;  // 1 bit
    uint8_t interrupt  : 1;  // 1 bit
}; // Cette structure complète occupe exactement 1 octet (8 bits) en mémoire !
```
* **Contrainte** : On ne peut pas obtenir l'adresse d'un champ de bits avec l'opérateur `&`, car les adresses mémoire en C sont alignées à l'octet et non au bit.

---

### Améliorations en C23

Le standard C23 apporte des simplifications majeures pour la manipulation des structures et unions [2] :
* **Redéclaration de tags compatibles** : C23 autorise la redéclaration de structures ou d'unions compatibles portant le même tag au sein d'une même portée, facilitant l'écriture d'interfaces modulaires.
* **Initialisation vide `{}`** : Permet de garantir que tous les membres d'une structure ou d'une union, y compris les octets de padding invisibles, sont initialisés à zéro, ce qui élimine les risques de fuite d'informations de la pile vers l'extérieur lors d'opérations d'écriture réseau ou fichier.

```c
struct User u = {}; // Garantit que l'intégralité des octets (y compris le padding) vaut 0.
```

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.7.2.1 "Structure and union specifiers".](https://www.iso.org/standard/74528.html)
2. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.7.2.1.](https://www.iso-9899.info/wiki/The_Standard)
3. [Kernighan, B. W., & Ritchie, D. M. (1988). "The C Programming Language" (2nd ed.). Chapter 6 "Structures".](https://archive.org/details/TheCProgrammingLanguage2ndEditionByBrianW.KernighanDennisM.Ritchie)
