# Shell
## Filesystem Navigation

Le système de fichiers Unix est structuré comme un arbre hiérarchique inversé, dont la racine est représentée par le caractère barre oblique `/` (appelé **root**) [1]. Contrairement à d'autres systèmes d'exploitation, Unix n'utilise pas de lettres de lecteur (comme `C:` ou `D:`) ; tous les périphériques de stockage sont montés sous forme de répertoires dans cette structure unique [1].

### La Structure Standard du Système de Fichiers (FHS)

La norme **Filesystem Hierarchy Standard (FHS)** définit la structure et le contenu des répertoires dans les systèmes Unix-like [2]. Le tableau suivant décrit les répertoires de premier niveau les plus importants :

| Répertoire | Rôle Architectural |
| :--- | :--- |
| `/` | Répertoire racine (root). Point d'entrée unique du système [1]. |
| `/bin` | Binaires de commandes essentiels nécessaires en mode mono-utilisateur (ex: `ls`, `cp`). |
| `/sbin` | Binaires système essentiels pour l'administration (ex: `fdisk`, `reboot`). |
| `/etc` | Fichiers de configuration spécifiques à la machine locale [2]. |
| `/home` | Répertoires personnels des utilisateurs (ex: `/home/ubuntu`) [2]. |
| `/var` | Fichiers de données variables, comme les journaux système (`/var/log`) et les bases de données. |
| `/tmp` | Fichiers temporaires, souvent effacés à chaque démarrage du système. |
| `/usr` | Utilitaires et applications multi-utilisateurs en lecture seule. Contient `/usr/bin` et `/usr/local`. |
| `/dev` | Fichiers de périphériques physiques et virtuels (ex: `/dev/sda`, `/dev/null`) [3]. |
| `/proc` | Système de fichiers virtuel exposant l'état du noyau et des processus actifs [4]. |

### Commandes de Navigation Fondamentales

Pour se déplacer dans cette hiérarchie, trois commandes de base sont constamment utilisées :

1. `pwd` (**Print Working Directory**) : Affiche le chemin absolu du répertoire de travail actuel de l'utilisateur [1].
2. `cd` (**Change Directory**) : Permet de changer de répertoire de travail [1].
3. `ls` (**List**) : Liste le contenu d'un répertoire [1].

### Chemins Absolus vs Chemins Relatifs

La navigation nécessite de spécifier la cible sous forme de chemin d'accès. Il existe deux types de chemins :

* **Chemin Absolu** : Commence toujours par la racine `/` et décrit le chemin complet depuis le sommet de l'arbre, quelle que soit la position actuelle de l'utilisateur [1].
  * Exemple : `cd /var/log/nginx`
* **Chemin Relatif** : Décrit le chemin par rapport au répertoire de travail actuel de l'utilisateur [1]. Il utilise des caractères spéciaux de navigation :
  * `.` : Représente le répertoire courant.
  * `..` : Représente le répertoire parent (un niveau au-dessus) [1].
  * `~` : Raccourci représentant le répertoire personnel de l'utilisateur actif (ex: `/home/ubuntu`) [1].

```bash
# Supposons que l'utilisateur est dans /home/ubuntu
cd ../../var/log
# L'utilisateur monte de deux niveaux (jusqu'à /) puis descend dans var/log.
# Le répertoire de travail devient /var/log.
```

### Bonnes Pratiques de Navigation

Pour optimiser la navigation dans le système de fichiers, il est recommandé d'utiliser l'**autocomplétion** en appuyant sur la touche `Tab`. Une seule pression complète le nom du fichier ou du répertoire s'il est unique ; une double pression affiche toutes les correspondances possibles. Cela évite les fautes de frappe et confirme l'existence du chemin ciblé.

### Références
* [1] [File System Navigation Commands in Linux - GeeksforGeeks](https://www.geeksforgeeks.org/linux-unix/file-system-navigation-commands-in-linux/)
* [2] [Filesystem Hierarchy Standard - Wikipedia](https://en.wikipedia.org/wiki/Filesystem_Hierarchy_Standard)
* [3] [A Guide to the Terminal, Console, and Shell - The Valuable Dev](https://thevaluable.dev/guide-terminal-shell-console/)
* [4] [Mastering Process and System Monitoring in Linux - DevOps.dev](https://blog.devops.dev/process-and-system-monitoring-in-linux-1e65e56c54d5)
