# C
## Control Flow and Program Logic

Les structures de contrôle de flux en C permettent de diriger le chemin d'exécution du programme en fonction de conditions logiques. Bien que syntaxiquement proches de celles d'autres langages impératifs, les structures de contrôle en C possèdent des spécificités de bas niveau liées à l'optimisation par le compilateur, à la gestion des sauts et à la représentation matérielle au niveau du processeur (branchements et prédiction de branchement).

### Structures Conditionnelles

#### 1. L'instruction `if - else`
L'instruction `if` évalue une expression. En C (avant C23), il n'existait pas de type booléen natif au niveau le plus bas du langage ; toute valeur non nulle est considérée comme **vraie** (`true`), et la valeur nulle (`0` ou `NULL`) est considérée comme **fausse** (`false`). C23 formalise l'usage des mots-clés `bool`, `true` et `false` comme des citoyens de première classe du langage [1].

##### Optimisation CPU et Prédiction de Branchement
Au niveau du processeur, un `if` se traduit par une instruction de comparaison suivie d'un saut conditionnel (par exemple `JZ`, `JNZ` sur x86). Les processeurs modernes utilisent un **prédicteur de branchement** pour anticiper le chemin d'exécution et charger les instructions suivantes dans le pipeline. Un mauvais choix du prédicteur (branch misprediction) vide le pipeline et pénalise lourdement la performance (perte de 10 à 20 cycles d'horloge).

Pour optimiser les chemins critiques, les compilateurs fournissent des extensions permettant d'indiquer la probabilité d'une condition.
* Sous GCC / Clang :
  ```c
  #define likely(x)      __builtin_expect(!!(x), 1)
  #define unlikely(x)    __builtin_expect(!!(x), 0)

  if (unlikely(ptr == NULL)) {
      // Chemin d'erreur, rarement exécuté
      return ERROR_CODE;
  }
  ```
* En C23, l'introduction des attributs standardisés `[[likely]]` et `[[unlikely]]` permet de faire cela de manière portable [1].

#### 2. L'instruction `switch`
L'instruction `switch` permet de réaliser des branchements multiples basés sur la valeur d'une expression entière constante.

##### Le mécanisme de la table de saut (Jump Table)
Pour les `switch` denses (contenant de nombreux cas avec des valeurs proches), le compilateur ne génère pas une suite de comparaisons `if-else` successives, mais une **table de saut** (Jump Table) en mémoire. Il s'agit d'un tableau d'adresses d'instructions. Le processeur calcule l'index directement et effectue un saut indirect immédiat en temps constant $\mathcal{O}(1)$, ce qui est extrêmement performant.

```c
switch (code) {
    case 1: process_one(); break;
    case 2: process_two(); break;
    case 3: process_three(); break;
    default: process_default(); break;
}
```

##### Le danger du Fallthrough (Chute)
Si une instruction `break` est omise à la fin d'un bloc `case`, l'exécution continue dans le `case` suivant. C'est ce qu'on appelle le **fallthrough**. Bien que parfois utilisé intentionnellement (comme dans le célèbre appareil de Duff - *Duff's Device*), c'est une source fréquente de bugs.
* En C23, pour documenter explicitement et autoriser un fallthrough sans déclencher d'avertissement du compilateur (`-Wimplicit-fallthrough`), on utilise l'attribut `[[fallthrough]]` [1] :
  ```c
  switch (device_state) {
      case STATE_INIT:
          initialize_hardware();
          [[fallthrough]]; // Intentionnel
      case STATE_READY:
          start_processing();
          break;
  }
  ```

### Structures Itératives (Boucles)

Le C propose trois types de boucles : `while`, `do - while`, et `for`.

#### 1. La boucle `for`
La boucle `for` est idéale pour les itérations dont le nombre d'étapes est connu à l'avance. Depuis C99, il est possible de déclarer la variable de contrôle directement dans la clause d'initialisation de la boucle, limitant sa portée à la boucle elle-même.

```c
for (int i = 0; i < 10; i++) {
    // 'i' n'est visible qu'ici
}
```

#### 2. La boucle `do - while`
Contrairement à `while`, la boucle `do - while` garantit que le corps de la boucle est exécuté **au moins une fois**, car la condition est évaluée à la fin.

##### Utilisation idiomatique dans les macros
En programmation système, la structure `do { ... } while(0)` est un idiome incontournable pour encapsuler des blocs d'instructions multiples dans des macros préprocesseur afin de garantir leur comportement syntaxique lorsqu'elles sont appelées dans des structures conditionnelles.

```c
#define SAFE_FREE(ptr) \
    do { \
        free(ptr); \
        ptr = NULL; \
    } while(0)
```
Sans le `do-while(0)`, une utilisation comme `if (cond) SAFE_FREE(p); else ...` provoquerait une erreur de syntaxe ou un comportement incorrect.

### Instructions de Saut Inconditionnel

#### 1. `goto` (Saut local)
L'utilisation de `goto` est souvent décriée dans l'enseignement académique, mais elle reste une pratique standard et hautement recommandée en programmation système C (comme dans le code source du noyau Linux) pour la **gestion centralisée des erreurs et la libération des ressources** [2].

```c
int load_system_config(const char *filepath) {
    int status = 0;
    FILE *f = fopen(filepath, "r");
    if (!f) return -1;

    char *buffer = malloc(1024);
    if (!buffer) {
        status = -1;
        goto close_file;
    }

    if (fread(buffer, 1, 1024, f) == 0) {
        status = -1;
        goto free_buffer;
    }

    // Traitement...

free_buffer:
    free(buffer);
close_file:
    fclose(f);
    return status;
}
```
Cet usage du `goto` permet d'éviter la duplication de code de nettoyage et la structure en "pyramide du destin" (imbrications successives de `if`).

#### 2. `setjmp` et `longjmp` (Sauts non locaux)
Définis dans `<setjmp.h>`, ces fonctions permettent de réaliser des sauts inconditionnels en dehors de la fonction courante. Ils sont utilisés pour implémenter des mécanismes rudimentaires de gestion des exceptions ou de multitâche coopératif.
* `setjmp(env)` sauvegarde le contexte d'exécution actuel (registres, pointeur de pile) dans la structure `jmp_buf`.
* `longjmp(env, val)` restaure ce contexte, faisant "revenir" le programme à l'appel de `setjmp` correspondant, comme si ce dernier venait de retourner la valeur `val`.

*Attention* : L'utilisation de `longjmp` contourne la libération normale des variables locales de la pile et peut facilement provoquer des fuites de mémoire ou des corruptions d'état si des ressources (fichiers, mémoire dynamique) étaient allouées entre-temps.

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.8 "Statements and blocks".](https://www.iso-9899.info/wiki/The_Standard)
2. [Torvalds, Linus. "Linux Kernel Coding Style", Chapter 7: "Centralized exiting of functions".](https://www.kernel.org/doc/html/latest/process/coding-style.html)
3. [Dijkstra, E. W. (1968). "Go To Statement Considered Harmful". Communications of the ACM.](https://dl.acm.org/doi/10.1145/362929.362947)
