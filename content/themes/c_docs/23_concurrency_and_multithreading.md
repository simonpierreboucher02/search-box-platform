# C
## Concurrency and Multithreading

La programmation concurrente permet à un programme C d'exécuter plusieurs tâches simultanément, tirant ainsi parti des processeurs multi-cœurs modernes. En C, le multithreading s'est historiquement développé via l'API standardisée **POSIX Threads** (`pthread`). Depuis le standard C11, le langage propose également un support natif du multithreading intégré à la bibliothèque standard (`<threads.h>`). Ce document détaille la création de threads, la synchronisation et la prévention des conditions de concurrence (race conditions).

### Comparaison des APIs de Threading en C

| Propriété | POSIX Threads (`<pthread.h>`) | C11/C23 Threads (`<threads.h>`) |
| :--- | :--- | :--- |
| **Standardisation** | Standard de l'industrie Unix (POSIX) | Standard ISO C natif |
| **Portabilité** | Universel sur Unix (Linux, macOS, BSD). Nécessite une couche d'émulation (pthread-win32) sous Windows. | Théoriquement universel sur toutes les plateformes supportant C11 (optionnel pour les compilateurs). |
| **Type de Thread** | `pthread_t` | `thrd_t` |
| **Fonction de Création**| `pthread_create()` | `thrd_create()` |
| **Mécanisme de Verrou** | `pthread_mutex_t` | `mtx_t` |

---

### Création et Cycle de Vie d'un Thread (POSIX)

Un **thread** (ou fil d'exécution) est une unité d'exécution légère au sein d'un processus. Contrairement aux processus créés par `fork()`, tous les threads d'un même processus **partagent le même espace d'adressage virtuel**, les mêmes variables globales, le même tas (heap) et les mêmes descripteurs de fichiers ouverts. Cependant, chaque thread possède sa propre pile d'exécution privée pour stocker ses variables locales.

#### Exemple de Création de Thread avec `pthread`

Le code ci-dessous montre comment créer un thread secondaire, lui passer un argument, et attendre sa terminaison.

```c
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

// Fonction exécutée par le thread secondaire
void* thread_worker(void *arg) {
    int thread_id = *(int*)arg;
    printf("Thread %d en cours d'exécution...\n", thread_id);
    
    // Retourne un résultat dynamique
    int *result = malloc(sizeof(int));
    if (result) {
        *result = thread_id * 100;
    }
    return (void*)result;
}

int main(void) {
    pthread_t thread;
    int id = 1;
    void *retval;

    // 1. Création du thread
    if (pthread_create(&thread, NULL, thread_worker, &id) != 0) {
        perror("Échec de création du thread");
        return 1;
    }

    printf("Thread principal en attente du thread secondaire...\n");

    // 2. Attente de la fin du thread (join)
    if (pthread_join(thread, &retval) != 0) {
        perror("Échec du join");
        return 1;
    }

    if (retval) {
        printf("Le thread a retourné : %d\n", *(int*)retval);
        free(retval); // Libérer la mémoire allouée par le thread
    }

    return 0;
}
```

---

### Synchronisation et Conditions de Concurrence

Puisque tous les threads partagent la même mémoire globale et le même tas, si deux threads tentent de modifier la même variable simultanément sans synchronisation, le comportement est indéfini. C'est ce qu'on appelle une **condition de concurrence** (Race Condition).

#### 1. Les Mutex (Mutual Exclusion)
Un **mutex** est un verrou de synchronisation. Un seul thread peut acquérir le mutex à un instant donné. Tout autre thread tentant d'acquérir le même mutex est mis en sommeil par le noyau jusqu'à ce que le verrou soit libéré.

```c
#include <pthread.h>

int shared_counter = 0;
pthread_mutex_t counter_mutex = PTHREAD_MUTEX_INITIALIZER;

void increment_counter(void) {
    // Entrée en section critique
    pthread_mutex_lock(&counter_mutex);
    
    shared_counter++; // Opération sécurisée
    
    // Sortie de la section critique
    pthread_mutex_unlock(&counter_mutex);
}
```

#### 2. Les Opérations Atomiques (`<stdatomic.h>`)
Introduites en C11, les opérations atomiques permettent de modifier des variables partagées de manière thread-safe **sans utiliser de mutex**, en s'appuyant directement sur des instructions matérielles du processeur (comme *Compare-And-Swap* - CAS).

```c
#include <stdatomic.h>

_Atomic int atomic_counter = 0;

void increment_atomic(void) {
    // Le compilateur génère une instruction CPU atomique (ex: LOCK INC sur x86)
    atomic_counter++; 
}
```
* **Avantage** : Les opérations atomiques sont extrêmement rapides et évitent le coût d'appel système et de mise en sommeil associés aux mutex. Elles sont idéales pour les compteurs et les structures de données sans verrou (lock-free).

---

### Les Dangers du Multithreading : Deadlocks et Faux Partage

#### 1. L'Interblocage (Deadlock)
Un **deadlock** se produit lorsque deux threads ou plus sont bloqués indéfiniment, chacun attendant une ressource détenue par l'autre.
* *Exemple* : Le Thread A détient le Mutex 1 et attend le Mutex 2. Le Thread B détient le Mutex 2 et attend le Mutex 1. Aucun des deux ne peut progresser.
* **Règle de prévention** : Toujours acquérir les verrous dans le même ordre rigoureux à travers tout le programme.

#### 2. Le Faux Partage (False Sharing)
Le faux partage est un problème de performance subtil qui survient dans les architectures multi-cœurs. Il se produit lorsque deux threads s'exécutant sur des cœurs différents modifient des variables distinctes qui sont malheureusement situées sur la **même ligne de cache** de 64 octets.
* Chaque écriture d'un thread invalide la ligne de cache de l'autre cœur, forçant des rechargements RAM incessants et dégradant lourdement les performances.
* **Solution** : Aligner les variables partagées sur des frontières de lignes de cache distinctes (64 octets) à l'aide de `alignas`.

### Références

1. [ISO/IEC WG14. "C11 Standard Specification", Section 7.26 "Threads <threads.h>" & Section 7.17 "Atomics <stdatomic.h>".](https://www.iso.org/standard/57853.html)
2. [Butenhof, David R. (1997). "Programming with POSIX Threads". Addison-Wesley.](https://www.pearson.com/en-us/subject-catalog/p/programming-with-posix-threads/P200000009431)
3. [Herlihy, Maurice, & Shavit, Nir. (2012). "The Art of Multiprocessor Programming". Morgan Kaufmann.](https://www.elsevier.com/books/the-art-of-multiprocessor-programming/herlihy/978-0-12-397337-5)
