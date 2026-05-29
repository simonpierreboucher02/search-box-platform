# Shell
## Unix and Shell Architecture

L'architecture d'un système d'exploitation Unix-like repose sur une séparation stricte des privilèges et des responsabilités. Pour comprendre le fonctionnement du Shell, il est indispensable d'analyser la relation de bas niveau entre le matériel, le noyau (**Kernel**), l'espace utilisateur (**User Space**) et l'interface d'appel système (**Syscalls**) [1].

### Le Modèle en Couches d'Unix

Unix est conçu comme une série de couches concentriques. Le matériel informatique (CPU, RAM, disques, cartes réseau) se trouve au centre. Le noyau entoure directement le matériel et possède un contrôle exclusif sur celui-ci. Le Shell et les applications utilisateur résident dans la couche la plus externe [1] [2].

```
+-------------------------------------------------------+
|                    Espace Utilisateur                 |
|   +-------------------------------------------------+ |
|   |                   Applications                  | |
|   |   +-------------------------------------------+ | |
|   |   |                  Shell                    | | |
|   +---+-------------------------------------------+-+ |
|       | Interface d'Appel Système (Syscalls)      |   |
+-------+-------------------------------------------+---+
|                    Espace Noyau                       |
|   +-------------------------------------------------+ |
|   |                     Noyau                       | |
|   |   +-------------------------------------------+ | |
|   |   |                    Matériel               | | |
+---+---+-------------------------------------------+-+-+
```

### Espace Noyau vs Espace Utilisateur

Le processeur d'un ordinateur Unix fonctionne dans au moins deux modes d'exécution distincts pour garantir la sécurité et la stabilité du système [1] :
* **Kernel Space (Mode Privilégié / Ring 0)** : Le noyau s'exécute ici. Il a un accès illimité au matériel et à toute la mémoire physique. Si un plantage survient dans l'espace noyau, tout le système s'arrête (Kernel Panic) [1].
* **User Space (Mode Non-Privilégié / Ring 3)** : Toutes les applications utilisateur, y compris le Shell, s'exécutent dans cet espace restreint. Elles ne peuvent pas accéder directement au matériel ni à la mémoire d'autres processus [1].

Pour interagir avec le matériel (par exemple, lire un fichier sur le disque ou afficher du texte à l'écran), un programme dans l'espace utilisateur doit demander poliment au noyau de le faire pour lui. Cette transition s'effectue via une **instruction d'appel système (syscall)** [1].

### Le Rôle du Shell dans l'Architecture

Le Shell est un processus utilisateur ordinaire. Il n'a aucun privilège spécial au niveau du processeur. Lorsqu'un utilisateur saisit une commande comme `ls`, le Shell effectue les opérations d'architecture suivantes [3] :

1. **Recherche de la commande** : Le Shell détermine si `ls` est une commande interne (builtin) ou un fichier exécutable situé sur le disque (généralement `/bin/ls`) [3].
2. **Création d'un processus fils (`fork`)** : Le Shell utilise l'appel système `fork()` pour dupliquer son propre processus. Le nouveau processus fils est une copie conforme du Shell [4].
3. **Remplacement du programme (`execve`)** : Le processus fils appelle immédiatement `execve()` pour remplacer son code par celui de `/bin/ls`. Le noyau charge alors le programme `ls` en mémoire et commence son exécution [4].
4. **Attente de la fin (`waitpid`)** : Pendant ce temps, le Shell parent appelle `waitpid()` pour se mettre en sommeil en attendant que le processus fils se termine et retourne son code d'état [4].

### Commandes Internes (Builtins) vs Externes

Il existe une distinction architecturale fondamentale entre les commandes exécutées directement par le Shell et celles qui nécessitent la création d'un nouveau processus :

| Type | Mécanisme d'Exécution | Impact sur le Système | Exemples |
| :--- | :--- | :--- | :--- |
| **Builtin** | Exécuté directement dans le processus du Shell actif. Aucun `fork` n'est requis [3]. | Peut modifier l'état interne du Shell (variables, répertoire courant) [3]. | `cd`, `export`, `exit`, `alias` |
| **Externe** | Nécessite un appel à `fork()` et `execve()` pour charger un binaire depuis le disque [3] [4]. | Ne peut pas modifier l'état du Shell parent. Consomme plus de ressources [3]. | `ls`, `grep`, `awk`, `curl` |

Cette séparation garantit qu'une erreur dans une commande externe (comme un plantage de `grep`) n'affecte pas la stabilité du Shell lui-même.

### Références
* [1] [User space and kernel space - Wikipedia](https://en.wikipedia.org/wiki/User_space_and_kernel_space)
* [2] [Kernel in Operating System - GeeksforGeeks](https://www.geeksforgeeks.org/operating-systems/kernel-in-operating-system/)
* [3] [GNU Bash Reference Manual - Shell Builtins](https://www.gnu.org/s/bash/manual/bash.html#Shell-Builtin-Commands)
* [4] [Linux Fundamentals: User/Kernel Space and Syscalls](https://www.form3.tech/blog/engineering/linux-fundamentals-user-kernel-space)
