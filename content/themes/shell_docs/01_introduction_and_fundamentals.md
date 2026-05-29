# Shell
## Introduction and Fundamentals

Le **Shell Unix** est à la fois un interpréteur de commandes et un langage de programmation puissant qui sert d'interface principale entre l'utilisateur et le système d'exploitation [1]. Conçu à l'origine dans les laboratoires Bell dans les années 1970, le Shell a évolué pour devenir l'épine dorsale de l'administration système, du DevOps et du calcul scientifique. À sa base, le Shell fonctionne comme un processeur de macros qui lit les entrées textuelles, les développe en commandes plus larges, puis les exécute de manière synchrone ou asynchrone [1].

### Qu'est-ce qu'un Shell ?

Le terme "Shell" (littéralement "coquille") fait référence à l'enveloppe externe qui entoure le noyau du système d'exploitation (**Kernel**). Contrairement au noyau, qui gère directement le matériel, la mémoire et les cycles CPU, le Shell interagit avec l'espace utilisateur. Il traduit les commandes textuelles saisies par l'utilisateur en appels système (**syscalls**) compréhensibles par le noyau [2].

Il existe deux modes de fonctionnement principaux pour un Shell :
1. **Mode Interactif** : Le Shell affiche une invite de commande (prompt), attend que l'utilisateur saisisse une commande, l'exécute, puis affiche le résultat avant de présenter une nouvelle invite.
2. **Mode Non-Interactif** : Le Shell lit et exécute des commandes écrites dans un fichier (script Shell). Ce mode est essentiel pour l'automatisation des tâches et les flux de travail planifiés [1].

### Évolution Historique des Shells Unix

L'histoire des Shells est jalonnée d'innovations majeures, passant de simples interpréteurs à des langages de programmation complets. Le tableau suivant retrace les principaux Shells de l'écosystème Unix :

| Shell | Nom Complet | Créateur / Année | Caractéristiques Principales |
| :--- | :--- | :--- | :--- |
| **sh** | Thompson Shell | Ken Thompson (1971) | Premier Shell Unix, très limité, pas de programmation. |
| **sh** | Bourne Shell | Stephen Bourne (1979) | Introduit dans Unix V7. Ajoute le contrôle de flux, variables et redirections [1]. |
| **csh** | C Shell | Bill Joy (1978) | Syntaxe proche du langage C. Introduit l'historique et les alias [3]. |
| **ksh** | Korn Shell | David Korn (1983) | Combine les fonctionnalités de `sh` et `csh`. Très performant [3]. |
| **bash** | Bourne-Again Shell | Brian Fox (1989) | Standard du projet GNU. Améliore `sh` avec l'autocomplétion et l'historique [1] [3]. |
| **zsh** | Z Shell | Paul Falstad (1990) | Extrêmement personnalisable, correction orthographique, autocomplétion avancée [3]. |
| **fish** | Friendly Interactive Shell | Axel Liljencrantz (2005) | Focus sur l'ergonomie, coloration syntaxique par défaut, non conforme POSIX [3]. |

### Concepts Fondamentaux du Shell

Le fonctionnement d'un Shell repose sur une séquence d'opérations strictes à chaque fois qu'une ligne est lue [1] :
1. **Lecture de l'entrée** : Le Shell lit la saisie depuis le terminal ou un fichier.
2. **Analyse lexicale (Tokenization)** : La saisie est divisée en mots (words) et opérateurs (operators) en utilisant des métacaractères comme les espaces ou tabulations [1].
3. **Expansion** : Le Shell développe les alias, les variables, les substitutions de commandes et les chemins de fichiers (globbing) [1].
4. **Redirection** : Les flux d'entrée/sortie (stdin, stdout, stderr) sont configurés [1].
5. **Exécution** : Le Shell recherche la commande (fonction interne, builtin ou exécutable externe) et l'exécute [1].
6. **Statut de sortie** : Le Shell récupère le code de retour de la commande (0 pour succès, 1-255 pour erreur) [1].

> "Le Shell est un outil de composition. Sa force ne réside pas dans ce qu'il peut faire seul, mais dans sa capacité à connecter des programmes indépendants pour accomplir des tâches complexes." [4]

### Références
* [1] [GNU Bash Reference Manual](https://www.gnu.org/s/bash/manual/bash.html)
* [2] [User space and kernel space - Wikipedia](https://en.wikipedia.org/wiki/User_space_and_kernel_space)
* [3] [Evolution of Unix Shells - Substack](https://machaddr.substack.com/p/evolution-of-unix-shells-a-comprehensive)
* [4] [The Shell Scripting Tutorial](https://www.shellscript.sh/)
