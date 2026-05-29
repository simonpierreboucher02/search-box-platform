# C
## Process Management and System Calls

La programmation système en C sous les systèmes d'exploitation de type Unix (Linux, BSD, macOS) s'appuie sur la spécification standard **POSIX** (Portable Operating System Interface). POSIX définit l'API système permettant de créer, d'orchestrer et de faire communiquer des processus. Contrairement à la bibliothèque standard C qui offre des abstractions de haut niveau, l'API POSIX expose directement les mécanismes fondamentaux du noyau du système d'exploitation.

### Le Concept de Processus sous POSIX

Un **processus** est une instance d'un programme en cours d'exécution. Il possède son propre espace d'adressage virtuel isolé, sa propre pile, son propre tas, ses propres descripteurs de fichiers ouverts et son propre contexte de registres CPU.

#### Identification d'un Processus
Chaque processus est identifié de manière unique par un entier positif appelé **PID** (Process ID). Le processus parent d'un processus est identifié par le **PPID** (Parent Process ID).
* Le type standardisé pour stocker un PID est `pid_t` (défini dans `<sys/types.h>`).
* Les fonctions `getpid()` et `getppid()` permettent d'obtenir ces identifiants.

---

### Création de Processus : Le Cycle `fork - exec - wait`

Sous Unix, la création d'un nouveau processus ne s'effectue pas en chargeant directement un exécutable, mais en clonant un processus existant à l'aide de l'appel système `fork()`.

#### 1. Le Clonage par `fork()`
L'appel système `fork()` crée un processus fils qui est une **copie conforme et quasi-exacte** du processus parent (mêmes variables, mêmes descripteurs de fichiers ouverts, même état de la mémoire).
* **Mécanisme d'optimisation Copy-On-Write (COW)** : Pour éviter de dupliquer inutilement la RAM physique lors d'un `fork()`, le noyau Linux utilise la technique de *copie sur écriture*. Les pages de mémoire physique sont partagées en lecture seule entre le parent et le fils. Une page n'est réellement dupliquée en RAM que lorsqu'un des deux processus tente d'y écrire.
* **Comportement du retour de `fork()`** : C'est l'une des fonctions les plus singulières de l'API POSIX, car elle est appelée une fois mais **retourne deux fois** (une fois dans le parent, une fois dans le fils) :
  * Dans le **processus parent**, `fork()` retourne le PID du fils nouvellement créé.
  * Dans le **processus fils**, `fork()` retourne `0`.
  * En cas d'échec, elle retourne `-1`.

```c
#include <unistd.h>
#include <sys/types.h>
#include <stdio.h>

void fork_example(void) {
    pid_t pid = fork();

    if (pid < 0) {
        perror("Échec du fork");
    } else if (pid == 0) {
        // Code exécuté uniquement par le processus fils
        printf("Je suis le fils, mon PID est %d\n", getpid());
    } else {
        // Code exécuté uniquement par le processus parent
        printf("Je suis le parent, mon PID est %d, celui de mon fils est %d\n", getpid(), pid);
    }
}
```

#### 2. Le Remplacement d'Image par `exec()`
Pour exécuter un programme différent dans le processus fils, on utilise l'une des fonctions de la famille `exec()` (comme `execl`, `execv`, `execvp`). Ces fonctions **remplacent intégralement l'espace d'adressage virtuel** du processus courant par le code et les données du nouvel exécutable spécifié.
* Si l'appel à `exec()` réussit, la fonction ne retourne jamais, car le code d'origine a cessé d'exister dans ce processus. Elle ne retourne (`-1`) qu'en cas d'erreur d'ouverture de l'exécutable.

#### 3. La Synchronisation par `wait()` et `waitpid()`
Lorsqu'un processus fils se termine (via `exit()`), il ne disparaît pas immédiatement de la table des processus du noyau. Il entre dans l'état de **processus zombie**. Le noyau conserve ses informations de terminaison (code de retour) jusqu'à ce que son parent les lise explicitement.
* Le processus parent doit appeler `wait()` ou `waitpid()` pour récupérer le code de retour du fils et permettre au noyau de libérer définitivement l'entrée de la table des processus.
* Si le parent se termine avant le fils, le fils est adopté par le processus d'initialisation du système (`init` ou `systemd`, PID 1), qui se chargera d'appeler `wait()` à sa terminaison pour éviter qu'il ne reste zombie.

---

### Gestion des Signaux POSIX

Un **signal** est une notification asynchrone envoyée par le noyau à un processus pour l'informer d'un événement matériel (comme une division par zéro `SIGFPE` ou un accès mémoire invalide `SIGSEGV`) ou d'une requête utilisateur (comme une demande d'interruption `SIGINT` via `Ctrl+C`).

#### Enregistrement d'un Gestionnaire de Signal (Signal Handler)
Pour intercepter un signal et exécuter un code personnalisé, on utilise l'appel système standard POSIX **`sigaction()`** (la fonction historique `signal()` est aujourd'hui dépréciée car son comportement n'est pas portable d'un Unix à un autre).

```c
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

void sigint_handler(int signum) {
    // ATTENTION : Seules les fonctions dites "async-signal-safe" peuvent être appelées ici !
    // printf n'est théoriquement pas sûre dans un handler, mais tolérée pour l'exemple.
    const char msg[] = "Signal SIGINT intercepté proprement !\n";
    write(STDOUT_FILENO, msg, sizeof(msg) - 1);
}

void setup_signals(void) {
    struct sigaction sa;
    sa.sa_handler = sigint_handler;
    sigemptyset(&sa.sa_mask);
    sa.sa_flags = 0;

    sigaction(SIGINT, &sa, NULL); // Intercepte Ctrl+C
}
```

#### Sécurité dans les Gestionnaires de Signaux (Async-Signal Safety)
Un gestionnaire de signal peut interrompre le programme principal à n'importe quel instant, y compris au milieu de l'exécution d'une fonction de la `libc` (comme `malloc` ou `printf`). 
* **Règle de sécurité absolue** : Il est strictement interdit d'appeler des fonctions non réentrantes (comme `malloc`, `free`, `printf`, ou toute fonction utilisant des verrous ou des variables statiques internes) à l'intérieur d'un gestionnaire de signal. On ne doit y utiliser que des fonctions réentrantes certifiées par POSIX (comme `write`, `_exit`).
* La pratique standard consiste à simplement modifier une variable globale de type `volatile sig_atomic_t` dans le gestionnaire, puis à tester cette variable régulièrement dans la boucle principale du programme.

### Références

1. [IEEE Std 1003.1-2017. "POSIX.1-2017 Base Specifications". The Open Group.](https://pubs.opengroup.org/onlinepubs/9699919799/)
2. [Kerrisk, Michael. (2010). "The Linux Programming Interface", Chapters 24-26 (Process Creation and Termination) & Chapters 20-22 (Signals).](https://man7.org/tlpi/)
3. [Stevens, W. Richard, & Rago, Stephen A. (2013). "Advanced Programming in the UNIX Environment" (3rd ed.). Addison-Wesley.](https://www.pearson.com/en-us/subject-catalog/p/advanced-programming-in-the-unix-environment/P200000009405)
