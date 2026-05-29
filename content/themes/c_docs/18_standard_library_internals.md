# C
## Standard Library Internals

La bibliothèque standard C (`libc`) n'est pas intégrée au compilateur ; c'est une bibliothèque logicielle distincte qui fournit les fonctions d'I/O, d'allocation de mémoire, de manipulation de chaînes et d'interaction avec le système d'exploitation. Comprendre le fonctionnement interne de la `libc`, en particulier la glibc (GNU C Library, standard sous Linux), est essentiel pour écrire du code système performant et diagnostiquer les bugs complexes de bas niveau.

### L'Interface Système : Les System Calls (Appels Système)

La tâche principale de la `libc` est de servir d'**interface portable** entre le code C de l'utilisateur et le noyau du système d'exploitation. Presque toutes les fonctions de la `libc` qui interagissent avec le monde extérieur (comme `printf`, `fopen`, `malloc`) finissent par invoquer un ou plusieurs **appels système** (system calls ou *syscalls*) spécifiques au noyau sous-jacent.

#### Exemple de flux d'un appel `printf` sous Linux :
```
[Code C Utilisateur : printf("Hello")]
         │
         ▼ (libc : formatage du texte et copie dans le tampon de stdout)
[Tampon de stdout plein ou flush]
         │
         ▼ (libc : appel de la fonction système write())
[Instruction d'appel système : syscall / int 0x80]
         │
         ▼ (Changement de mode CPU : Mode Utilisateur ──> Mode Noyau)
[Noyau Linux : Fonction sys_write() ──> Pilote d'affichage / TTY]
```

Cette transition entre le mode utilisateur (User Space) et le mode noyau (Kernel Space) est une opération matériellement coûteuse (changement de contexte, sauvegarde des registres, invalidation partielle des caches TLB). C'est pourquoi la `libc` s'efforce de minimiser ces appels grâce au tamponnage interne (buffering).

---

### Anatomie d'un Allocateur de Mémoire (`malloc` Internals)

L'allocateur de mémoire de la glibc (connu sous le nom de **ptmalloc**, dérivé de dlmalloc de Doug Lea) gère le tas (heap) du processus. Il doit répondre à deux contraintes contradictoires : allouer/libérer de la mémoire le plus rapidement possible, et minimiser la fragmentation de la mémoire.

#### 1. Les primitives système d'allocation
Pour obtenir de la mémoire brute auprès du noyau Linux, l'allocateur de la `libc` utilise deux appels système distincts selon la taille du bloc demandé :
* **`brk` / `sbrk`** : Pour les petites allocations (généralement inférieures à 128 Ko). Ce syscall déplace la limite supérieure du segment de données (le *break*) du processus vers le haut pour agrandir le tas de manière linéaire.
* **`mmap`** : Pour les grandes allocations. Ce syscall demande au noyau de créer une zone de mémoire virtuelle indépendante (un *memory mapping*) n'importe où dans l'espace d'adressage du processus. Libérer cette mémoire via `free` la restitue immédiatement au système d'exploitation via `munmap`.

#### 2. L'organisation interne de ptmalloc (Chunks et Bins)
Pour éviter de solliciter le noyau à chaque petit `malloc`, ptmalloc gère la mémoire libérée par l'utilisateur en la conservant dans des listes chaînées appelées **bins** (bacs) pour pouvoir la réutiliser ultérieurement.
* **Chunks** : Chaque bloc de mémoire alloué ou libre est encapsulé dans une structure de *chunk*. Cette structure contient des métadonnées (en-tête) stockées juste avant l'adresse mémoire retournée à l'utilisateur. Ces métadonnées indiquent la taille du chunk et si le chunk précédent est libre.
* **Fastbins / Unsortedbins** : Listes chaînées simples ou doubles classées par taille de blocs. Lors d'un appel à `free()`, le bloc n'est pas rendu au système d'exploitation, mais placé dans un *fastbin* pour pouvoir être réalloué instantanément lors d'un futur `malloc` de même taille.

---

### Le Danger de la Manipulation des Métadonnées du Tas

Puisque les métadonnées de l'allocateur (taille du chunk, pointeurs de liste chaînée) sont stockées de manière contiguë avec les données utilisateur dans le tas, tout dépassement de tampon dans le tas (Heap Buffer Overflow) écrase ces métadonnées.

```
Chunk Alloué :
┌────────────────────────┬────────────────────────┐
│ Taille du Chunk (4 oct)│ Indicateurs (Flags)    │ <── Métadonnées de l'allocateur
├────────────────────────┴────────────────────────┤
│ Données Utilisateur (Pointeur retourné par malloc)
│ ...                                             │
└─────────────────────────────────────────────────┘
```
Si un programme écrit au-delà de la taille allouée, il corrompt l'en-tête du chunk suivant. Lors du prochain appel à `malloc` ou `free`, l'allocateur lira ces données corrompues, ce qui provoquera un crash immédiat (généralement accompagné du message `double free or corruption` ou `malloc(): memory corruption`) ou, pire, permettra à un attaquant de détourner le flux d'exécution.

---

### La Variable Globale `errno`

La majorité des fonctions de la `libc` et des appels système renvoient une valeur spéciale (comme `-1` ou `NULL`) en cas d'erreur. Pour connaître la cause exacte de l'échec, la bibliothèque standard définit une variable globale spéciale nommée **`errno`** (définie dans `<errno.h>`).

#### Comportement dans un Environnement Multithread
Historiquement, `errno` était une simple variable globale de type `int`. Dans un programme multithread, si deux threads provoquaient des erreurs simultanément, ils écrasaient mutuellement la valeur de `errno`.
* **Implémentation Moderne** : Dans toutes les `libc` modernes conformes à POSIX, `errno` n'est plus une variable globale classique, mais une macro qui se résout en un appel de fonction retournant un pointeur vers une zone de stockage locale au thread (Thread-Local Storage - TLS). Chaque thread possède ainsi sa propre copie privée de `errno`, garantissant la sécurité d'accès (Thread-Safety).

```c
#define errno (*__errno_location())
```

### Références

1. [GNU Project. "The GNU C Library Reference Manual".](https://www.gnu.org/software/libc/manual/)
2. [Lea, Doug. "A Memory Allocator" (dlmalloc internals).](https://gee.cs.oswego.edu/dl/html/malloc.html)
3. [Kerrisk, Michael. (2010). "The Linux Programming Interface", Chapter 3: "System Programming Concepts".](https://man7.org/tlpi/)
