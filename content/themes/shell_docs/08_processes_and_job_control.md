# Shell
## Processes and Job Control

Le système d'exploitation Unix est multitâche : il est capable d'exécuter des dizaines de programmes de manière apparemment simultanée. Le noyau gère cette exécution sous la forme de **processus**, et le Shell fournit des outils robustes pour contrôler ces processus directement depuis la ligne de commande, un mécanisme appelé le **Job Control** [1].

### Qu'est-ce qu'un Processus ?

Un processus est une instance d'un programme en cours d'exécution. Chaque processus se voit attribuer par le noyau un identifiant unique appelé **PID** (Process ID) [1] [2]. Les processus sont organisés de manière hiérarchique : chaque processus a un processus parent (identifié par son **PPID**) qui l'a créé via l'appel système `fork()` [2].

### Commandes de Visualisation des Processus

Pour l'administrateur système, la surveillance des processus s'effectue à l'aide de plusieurs utilitaires clés :

* `ps` : Affiche un instantané des processus actifs [1].
  * `ps aux` : Liste tous les processus s'exécutant sur le système avec des détails sur l'utilisateur, l'utilisation du CPU et de la mémoire.
  * `ps -ef` : Affiche la liste complète avec la hiérarchie parent-enfant (PPID).
* `top` / `htop` : Fournissent une vue interactive et en temps réel de l'activité du système, triée par utilisation des ressources [3].

### Le Job Control : Premier Plan et Arrière-Plan

Lorsqu'on exécute une commande dans le terminal, elle s'exécute par défaut au **premier plan** (foreground). Le Shell attend qu'elle se termine avant de redonner la main à l'utilisateur [1].

Le Shell permet d'exécuter des commandes en **arrière-plan** (background) pour continuer à utiliser le terminal immédiatement [1] :

```bash
# Lancer un processus en arrière-plan en ajoutant '&' à la fin
sleep 100 &
# Le Shell affiche : [1] 1246
# [1] est le numéro de tâche (Job ID) spécifique à cette session de Shell.
# 1246 est le PID système attribué par le noyau [1].
```

Si un processus est en cours d'exécution au premier plan et bloque le terminal, l'utilisateur peut modifier son état à l'aide de signaux clavier gérés par le pilote de terminal [1] :
1. **`Ctrl + C`** : Envoie le signal `SIGINT` (Interrupt) pour arrêter immédiatement le processus [1] [2].
2. **`Ctrl + Z`** : Envoie le signal `SIGTSTP` (Terminal Stop) pour suspendre temporairement le processus. Le processus est mis en pause [1] [2].

Une fois suspendu, l'utilisateur peut interagir avec la tâche via les commandes de Job Control [1] :

```bash
# Lister les tâches gérées par la session Shell actuelle
jobs
# Sortie : [1]+  Stopped                 sleep 100

# Reprendre l'exécution de la tâche suspendue en arrière-plan
bg %1

# Ramener la tâche au premier plan
fg %1
```

### Signaux et Terminaison de Processus

Pour communiquer avec un processus en cours d'exécution, le noyau et le Shell utilisent des **signaux** [2]. La commande `kill` permet d'envoyer un signal spécifique à un processus en utilisant son PID ou son numéro de tâche [1] [2].

Le tableau suivant présente les signaux Unix les plus importants :

| Numéro | Nom | Description | Comportement par Défaut |
| :---: | :--- | :--- | :--- |
| **1** | **SIGHUP** | Signal de déconnexion (Hangup). Envoyé aux processus d'un terminal lorsque celui-ci est fermé [2]. | Arrête le processus. |
| **2** | **SIGINT** | Interruption clavier (`Ctrl + C`) [2]. | Arrête proprement le processus. |
| **9** | **SIGKILL** | Arrêt forcé immédiat par le noyau. Ne peut être intercepté ni ignoré par le processus [2]. | Détruit immédiatement le processus. |
| **15** | **SIGTERM** | Signal de terminaison par défaut envoyé par `kill` [2]. Permet au programme de sauvegarder son état avant de s'arrêter. | Arrête proprement le processus. |
| **19** | **SIGSTOP** | Suspend le processus. Ne peut pas être intercepté ni ignoré. | Met le processus en pause. |

```bash
# Envoyer un signal de terminaison propre (recommandé en premier lieu)
kill 1246

# Forcer l'arrêt immédiat d'un processus récalcitrant
kill -9 1246
# Équivaut à : kill -SIGKILL 1246 [2]
```

### Références
* [1] [Learning the shell - Job Control](https://linuxcommand.org/lc3_lts0100.php)
* [2] [Job control (Unix) - Wikipedia](https://en.wikipedia.org/wiki/Job_control_(Unix))
* [3] [Linux Performance Monitoring - Linux Journal](https://www.linuxjournal.com/content/linux-performance-monitoring-using-tools-top-vmstat-and-iostat)
