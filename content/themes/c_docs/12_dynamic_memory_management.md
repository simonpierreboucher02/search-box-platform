# C
## Dynamic Memory Management

L'allocation dynamique de mémoire permet à un programme C de demander des blocs de mémoire au système d'exploitation au moment de l'exécution, dont la taille n'est pas connue à la compilation. Contrairement aux langages disposant d'un ramasse-miettes (garbage collector), le C délègue l'intégralité de la responsabilité de la gestion de la mémoire au développeur. Chaque octet alloué doit être explicitement libéré sous peine de provoquer des fuites de mémoire (memory leaks) ou des corruptions graves.

### Les Fonctions d'Allocation de `<stdlib.h>`

La bibliothèque standard C fournit quatre fonctions fondamentales pour interagir avec le tas (heap) :

#### 1. `malloc` (Memory Allocation)
```c
void* malloc(size_t size);
```
Alloue un bloc de mémoire de `size` octets. 
* **Caractéristique critique** : La mémoire retournée n'est **pas initialisée**. Elle contient des données résiduelles "poubellisées" (garbage values). Lire cette mémoire avant d'y avoir écrit est un comportement indéfini (UB).

#### 2. `calloc` (Contiguous Allocation)
```c
void* calloc(size_t num, size_t size);
```
Alloue un bloc de mémoire pour un tableau de `num` éléments, chacun mesurant `size` octets.
* **Caractéristique critique** : La mémoire est **automatiquement initialisée à zéro** (tous les bits sont mis à 0). C'est plus sûr que `malloc`, mais cela comporte un léger coût de performance supplémentaire à l'allocation.

#### 3. `realloc` (Re-allocation)
```c
void* realloc(void *ptr, size_t new_size);
```
Modifie la taille du bloc de mémoire pointé par `ptr` pour qu'il mesure `new_size` octets.
* Si le compilateur trouve de la place contiguë immédiatement après le bloc actuel, il l'agrandit sur place et retourne le même pointeur `ptr`.
* Sinon, il alloue un nouveau bloc ailleurs, y copie le contenu existant, libère l'ancien bloc, et retourne le nouveau pointeur.
* **Danger majeur** : Si `realloc` échoue (par manque de mémoire), il retourne `NULL` mais **l'ancien bloc pointé par `ptr` reste valide et n'est pas libéré**. Écrire `ptr = realloc(ptr, new_size);` provoque une fuite de mémoire immédiate en cas d'échec, car l'adresse de l'ancien bloc est perdue.

#### 4. `free` (De-allocation)
```c
void free(void *ptr);
```
Libère le bloc de mémoire précédemment alloué par `malloc`, `calloc` ou `realloc`.
* Passer un pointeur nul (`NULL` ou `nullptr`) à `free` est une opération sûre et sans effet.
* **Danger** : Tenter de libérer un pointeur déjà libéré (Double Free) ou un pointeur qui n'a pas été retourné par une fonction d'allocation (comme un pointeur vers la pile) provoque une corruption immédiate du tas et un crash.

---

### Workflow d'Allocation Sécurisé

Voici le modèle de conception rigoureux à appliquer systématiquement lors de l'allocation dynamique :

```c
#include <stdlib.h>
#include <stdio.h>

void safe_allocation_example(size_t num_elements) {
    // 1. Allouer la mémoire en vérifiant les risques de débordement de taille
    int *array = malloc(num_elements * sizeof(int));
    
    // 2. TOUJOURS vérifier si le pointeur retourné est NULL
    if (array == NULL) {
        perror("Échec de l'allocation mémoire");
        return; // Gérer l'erreur proprement
    }

    // 3. Utiliser la mémoire
    for (size_t i = 0; i < num_elements; i++) {
        array[i] = (int)i * 2;
    }

    // 4. Libérer la mémoire à la fin de son utilisation
    free(array);

    // 5. TOUJOURS remettre le pointeur à NULL/nullptr pour éviter les pointeurs suspendus (dangling pointers)
    array = NULL; 
}
```

---

### Améliorations Majeures en C23

Le standard C23 introduit de nouvelles fonctions pour optimiser et sécuriser l'allocation de mémoire, inspirées des pratiques des systèmes d'exploitation modernes [1] :

* **`free_sized(void *ptr, size_t size)`** : Permet de libérer un bloc de mémoire en indiquant explicitement sa taille. Cela permet aux allocateurs de mémoire modernes (comme jemalloc ou mimalloc) d'éviter de chercher la taille dans leurs métadonnées, améliorant ainsi considérablement les performances de libération.
* **`free_aligned_sized(void *ptr, size_t alignment, size_t size)`** : Libère de la mémoire allouée avec des contraintes d'alignement spécifiques, tout en fournissant sa taille pour une efficacité maximale.

---

### Erreurs Classiques et Vulnérabilités de Sécurité

La gestion manuelle de la mémoire en C est la cause première de la majorité des failles de sécurité logicielles.

#### 1. Les Fuites de Mémoire (Memory Leaks)
Se produisent lorsque de la mémoire allouée n'est jamais libérée avant que son pointeur ne soit perdu ou écrasé. Sur un serveur à longue durée d'exécution, les fuites de mémoire consomment progressivement toute la RAM disponible, provoquant le crash du système par le mécanisme du *OOM Killer* (Out Of Memory Killer) sous Linux.

#### 2. Les Pointeurs Suspendus (Dangling Pointers)
Se produisent lorsqu'un pointeur continue de pointer vers une adresse mémoire après que celle-ci a été libérée via `free()`.
```c
char *data = malloc(10);
free(data);
// 'data' est maintenant un pointeur suspendu
strcpy(data, "hacked"); // UB: Use-After-Free ! Vulnérabilité de sécurité majeure.
```

#### 3. Les Double Libérations (Double Free)
Se produisent lorsque le programme appelle `free()` deux fois sur la même adresse sans allocation intermédiaire. Cela corrompt les structures de données internes de l'allocateur (comme les *bins* de la glibc), permettant à un attaquant d'exécuter du code arbitraire en exploitant les mécanismes de corruption de tas.

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 7.22.3 "Memory management functions".](https://www.iso-9899.info/wiki/The_Standard)
2. [Seacord, Robert C. (2020). "Effective C: An Introduction to Professional C Programming". No Starch Press.](https://nostarch.com/effective_c)
3. [Valgrind Developers. "Valgrind User Manual: Memcheck: a memory error detector".](https://valgrind.org/docs/manual/mc-manual.html)
