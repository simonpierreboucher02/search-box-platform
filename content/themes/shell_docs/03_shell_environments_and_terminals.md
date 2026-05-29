# Shell
## Shell Environments and Terminals

La confusion entre les termes **Terminal**, **Émulateur de Terminal**, **Console** et **Shell** est fréquente chez les utilisateurs d'Unix. Bien qu'ils travaillent de concert pour fournir l'interface textuelle, ils représentent des composants logiciels et matériels distincts de l'architecture système [1].

### Définitions et Distinctions

Pour clarifier l'environnement de ligne de commande, il convient de définir précisément chaque composant :

* **Console** : Historiquement, la console physique était le terminal principal directement connecté à la machine de calcul, utilisé par les administrateurs pour la maintenance de bas niveau. Aujourd'hui, la "console système" fait référence à l'interface texte par défaut accessible directement sur le serveur sans interface graphique [1].
* **Terminal** : À l'origine, un terminal (comme le DEC VT100) était un appareil matériel physique composé d'un écran et d'un clavier, connecté via un câble série à un ordinateur central [2].
* **Émulateur de Terminal** : Il s'agit d'une application logicielle moderne s'exécutant dans un environnement graphique (comme GNOME Terminal, Alacritty ou iTerm2) qui simule le comportement d'un terminal physique historique [2].
* **Shell** : C'est l'interpréteur de commandes textuel (comme `bash` ou `zsh`) qui s'exécute à l'intérieur du terminal et traite les commandes de l'utilisateur [1] [2].

### Le Sous-système TTY et PTY

Le noyau Unix gère la communication textuelle via le sous-système **TTY** (Teletype) [2]. On distingue deux types de périphériques de communication :

1. **TTY (Teletype Virtuel)** : Sous Linux, les consoles virtuelles sont gérées directement par le noyau. On peut y accéder via les raccourcis clavier `Ctrl+Alt+F1` à `F6`. Elles sont représentées par les fichiers de périphériques `/dev/tty1` à `/dev/tty6` [1] [2].
2. **PTY (Pseudo-Teletype)** : Utilisé par les émulateurs de terminal graphiques et les connexions réseau comme SSH. Un PTY fonctionne par paire de fichiers de périphériques :
   * Le **PTY Master** (côté émulateur de terminal ou serveur SSH).
   * Le **PTY Slave** (côté Shell, représenté par `/dev/pts/X`) [2].

Lorsqu'un utilisateur tape un caractère dans un émulateur de terminal, l'émulateur écrit ce caractère dans le PTY Master. Le noyau Unix transmet ce caractère au PTY Slave, où le Shell en cours d'exécution le lit [2].

### Flux de Communication d'un Terminal Moderne

Le diagramme suivant montre comment les données transitent entre l'utilisateur, l'émulateur de terminal, le noyau et le Shell :

```
+-------------+         Événement Clavier          +------------------------+
| Utilisateur | ---------------------------------> | Émulateur de Terminal  |
+-------------+                                    | (ex: GNOME Terminal)   |
       ^                                           +------------------------+
       |                                                       |
       | Sortie Visuelle                                       | Écrit dans Master
       |                                                       v
+-------------+         Transmet les données       +------------------------+
|    Écran    | <--------------------------------- |   Noyau Unix (PTY)     |
+-------------+                                    |  /dev/ptmx <-> /dev/pts|
                                                   +------------------------+
                                                               |
                                                               | Lit depuis Slave
                                                               v
                                                   +------------------------+
                                                   |     Processus Shell    |
                                                   |      (ex: /bin/bash)   |
                                                   +------------------------+
```

### Configuration de l'Environnement TTY

La commande `stty` (Set Teletype) permet de configurer et d'afficher les paramètres du pilote de terminal actif [3]. Elle contrôle des aspects tels que la vitesse de transmission (baud rate), l'écho des caractères et les touches de contrôle spéciales.

```bash
# Afficher les paramètres TTY actuels
stty -a
```

La sortie de `stty -a` révèle les raccourcis clavier fondamentaux du terminal définis au niveau du noyau :
* `intr = ^C` : Envoie le signal d'interruption `SIGINT` pour arrêter le processus actif [4].
* `eof = ^D` : Indique la fin de fichier (End of File), ce qui ferme généralement le Shell interactif [4].
* `susp = ^Z` : Envoie le signal `SIGTSTP` pour suspendre le processus en cours [4].

### Références
* [1] [A Guide to the Terminal, Console, and Shell - The Valuable Dev](https://thevaluable.dev/guide-terminal-shell-console/)
* [2] [Understanding Console, Terminal, TTY, and Shell - Jeffrey Tse](https://jeffreytse.net/computer/2024/07/15/understanding-console-terminal-tty-shell.html)
* [3] [stty(1) - Linux manual page](https://man7.org/linux/man-pages/man1/stty.1.html)
* [4] [Learning the shell - Job Control](https://linuxcommand.org/lc3_lts0100.php)
