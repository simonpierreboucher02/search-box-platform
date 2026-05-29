# Shell
## Cron and Task Scheduling

En production, l'automatisation des tâches récurrentes (sauvegardes nocturnes, rotation des journaux système, nettoyage des caches, rapports d'activité) est gérée par le démon de planification horaire **cron** [1].

### Le Démon crond et la Table crontab

Le démon `crond` s'exécute en arrière-plan et se réveille chaque minute pour vérifier si des tâches sont planifiées pour exécution dans la table des tâches appelée **crontab** (cron table) [1].

Pour gérer sa propre table crontab utilisateur, on utilise la commande `crontab` [1] :
* `crontab -l` : Liste les tâches planifiées de l'utilisateur actuel [1].
* `crontab -e` : Ouvre la table crontab dans l'éditeur de texte par défaut pour modification [1].
* `crontab -r` : Supprime définitivement l'intégralité de la table crontab de l'utilisateur [1].

### Syntaxe d'une Ligne Crontab

Chaque ligne d'un fichier crontab respecte une syntaxe stricte composée de 5 champs de temps suivis de la commande à exécuter [1] :

```
* * * * * /chemin/absolu/vers/la/commande
| | | | |
| | | | +----- Jour de la semaine (0 - 7) (Dimanche = 0 ou 7)
| | | +------- Mois (1 - 12)
| | +--------- Jour du mois (1 - 31)
| +----------- Heure (0 - 23)
+------------- Minute (0 - 59)
```

Le tableau suivant présente les caractères spéciaux utilisables pour définir des fréquences complexes :

| Caractère | Rôle | Exemple | Signification |
| :---: | :--- | :--- | :--- |
| `*` | Joker (toutes les valeurs possibles) [1]. | `* * * * *` | Exécution toutes les minutes. |
| `,` | Liste de valeurs distinctes [1]. | `0 8,12,18 * * *` | Exécution à 8h00, 12h00 et 18h00 tous les jours. |
| `-` | Plage de valeurs consécutives [1]. | `0 9-17 * * 1-5` | Exécution toutes les heures de 9h à 17h, du lundi au vendredi. |
| `/` | Pas d'incrémentation (fréquence) [1]. | `*/15 * * * *` | Exécution toutes les 15 minutes. |

### Exemples de Planification Courants

```bash
# 1. Exécuter une sauvegarde tous les jours à 2h30 du matin
30 2 * * * /usr/local/bin/backup.sh

# 2. Exécuter un nettoyage de cache le 1er de chaque mois à minuit
0 0 1 * * /usr/local/bin/clear_cache.sh

# 3. Raccourci pratique pour exécuter au démarrage du serveur
@reboot /usr/local/bin/startup_check.sh
```

### Le Piège de l'Environnement Restreint de Cron

L'erreur la plus fréquente commise par les administrateurs débutants est de planifier une tâche qui fonctionne parfaitement lorsqu'elle est lancée manuellement dans le terminal, mais qui échoue silencieusement lorsqu'elle est exécutée par `cron` [1].

**Explication** : `cron` ne charge pas l'environnement de connexion de l'utilisateur (les fichiers `.bashrc` ou `.profile` ne sont pas lus) [1]. Il s'exécute avec une variable `PATH` extrêmement restreinte (souvent limitée à `/usr/bin:/bin`) [1].

**Solutions** :
1. Utiliser systématiquement des chemins absolus pour tous les exécutables et fichiers au sein des scripts planifiés [1].
2. Définir explicitement la variable `PATH` au tout début du fichier crontab [1].

```bash
# Recommandé au début de tout fichier crontab
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
MAILTO=admin@example.com

# La tâche peut maintenant s'exécuter en toute sécurité
30 2 * * * backup.sh >> /var/log/backup.log 2>&1
```

### Références
* [1] [cron and crontab: The Complete Guide to Task Scheduling - LinuxBlog](https://linuxblog.io/cron-crontab-task-scheduling-linux/)
