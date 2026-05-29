# C
## Error Handling and Defensive Programming

Le langage C ne disposant pas de mécanisme natif de gestion des exceptions (comme les blocs `try-catch` du C++ ou de Java), la gestion des erreurs repose entièrement sur des conventions de retour de fonctions et sur une discipline de programmation défensive rigoureuse. Une gestion des erreurs négligée est la cause principale de crashs d'applications en production et de failles de sécurité majeures.

### Les Stratégies Standard de Retour d'Erreur

Pour concevoir des interfaces logicielles robustes, les développeurs C utilisent trois conventions principales pour signaler les erreurs :

#### 1. Le Code de Retour Entier (Style POSIX)
La fonction renvoie un entier représentant le statut de l'exécution : `0` en cas de succès, et une valeur négative ou un code d'erreur spécifique (comme défini dans `<errno.h>`) en cas d'échec. Les données de sortie réelles sont retournées via des pointeurs passés en paramètres.

```c
int read_sensor_data(uint32_t sensor_id, double *out_value) {
    if (out_value == NULL) {
        return -EINVAL; // Erreur : Argument invalide
    }
    if (!hardware_is_ready(sensor_id)) {
        return -ENODEV; // Erreur : Périphérique non disponible
    }
    *out_value = query_hardware_register(sensor_id);
    return 0; // Succès
}
```

#### 2. Le Pointeur Nul (`NULL` / `nullptr`)
Les fonctions qui allouent des ressources ou retournent des objets complexes renvoient un pointeur valide en cas de succès, et `NULL` (ou `nullptr` en C23) en cas d'échec.
* **Règle d'or** : Tout pointeur retourné par une telle fonction doit être **systématiquement testé** avant d'être déréférencé.

```c
char *buffer = malloc(1024);
if (buffer == NULL) {
    // Gérer l'échec d'allocation immédiatement
    return;
}
```

---

### Programmation Défensive : Les Assertions (`assert`)

Une assertion est une condition logique que le développeur estime être **toujours vraie** à un point précis du programme. Si la condition s'évalue à faux, cela signifie que le programme est dans un état interne corrompu en raison d'un bug de conception. L'exécution est alors immédiatement interrompue avec un message de diagnostic.

#### 1. Assertions Dynamiques (Runtime Assertions - `<assert.h>`)
La macro `assert(expression)` évalue l'expression à l'exécution. Si elle est fausse, elle affiche le nom du fichier source, le numéro de ligne et l'expression en échec sur `stderr`, puis appelle `abort()`.

```c
#include <assert.h>

void process_transaction(Account *acc, double amount) {
    // Programmation défensive : vérifier les préconditions critiques
    assert(acc != NULL);
    assert(amount > 0.0);
    
    acc->balance += amount;
}
```

##### Désactivation en Production (`NDEBUG`)
Les assertions dynamiques comportent un coût en performance et ne doivent pas être utilisées pour gérer des erreurs d'exécution normales (comme une saisie utilisateur incorrecte ou un fichier manquant). Elles servent uniquement à détecter les bugs de développement.
* Pour désactiver toutes les assertions lors de la compilation finale de production, il suffit de définir la macro `NDEBUG` (via le drapeau `-DNDEBUG` de GCC/Clang). Les macros `assert` se résolvent alors en instructions vides sans aucun coût d'exécution.

#### 2. Assertions Statiques (Compile-time Assertions)
Introduites en C11 sous le nom de `_Static_assert` (et simplifiées sous le mot-clé **`static_assert`** en C23 [1]), elles permettent d'effectuer des vérifications logiques directement lors de la phase de compilation. Si l'expression est fausse, le compilateur s'arrête immédiatement avec une erreur.
* **Avantage** : Aucun coût à l'exécution, sécurité garantie dès la compilation.

```c
// Garantit que la structure de données est parfaitement alignée pour le réseau
static_assert(sizeof(struct NetworkPacket) == 16, "Taille de paquet réseau invalide !");
```

---

### Gestion Propre des Ressources (L'Idiome Goto Cleanup)

L'une des erreurs les plus fréquentes en C est l'**omission de libération de ressources** (fuite de mémoire, descripteurs de fichiers restés ouverts) lorsqu'une erreur survient au milieu d'une fonction complexe nécessitant plusieurs allocations successives.

L'utilisation de l'instruction `goto` pour centraliser la libération des ressources (comme vu dans le Document 6) est la méthode de choix recommandée dans l'industrie pour garantir la robustesse du code.

```c
bool initialize_subsystems(void) {
    if (!init_memory_pool()) {
        return false;
    }
    
    if (!init_network_socket()) {
        goto cleanup_memory;
    }
    
    if (!init_database_connection()) {
        goto cleanup_socket;
    }
    
    return true; // Tout est OK

cleanup_socket:
    close_network_socket();
cleanup_memory:
    destroy_memory_pool();
    return false; // Échec
}
```

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 7.2 "Diagnostics <assert.h>".](https://www.iso-9899.info/wiki/The_Standard)
2. [Pratt, Terrence W., & Zelkowitz, Marvin V. (2000). "Programming Languages: Design and Implementation" (4th ed.). Prentice Hall.](https://archive.org/details/programminglangu0004prat)
3. [Seacord, Robert C. (2013). "Secure Coding in C and C++" (2nd ed.). Chapter 8: "Recommended Practices".](https://www.informit.com/store/secure-coding-in-c-and-c-plus-plus-9780321822130)
