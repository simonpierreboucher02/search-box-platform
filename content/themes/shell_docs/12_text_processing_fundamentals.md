# Shell
## Text Processing Fundamentals

Sous Unix, presque toutes les données de configuration, les journaux système et les flux de communication sont représentés sous forme de texte brut. La maîtrise du traitement de texte en ligne de commande est donc une compétence fondamentale pour tout administrateur système ou ingénieur DevOps [1].

### La Philosophie "Tout est Texte"

L'utilisation de fichiers texte brut garantit l'interopérabilité et la pérennité des données. N'importe quel outil standard peut lire, filtrer et modifier ces informations sans dépendre d'un format propriétaire ou binaire. Pour manipuler ces flux de données, Unix fournit un ensemble de petits utilitaires hautement spécialisés [1].

### Outils de Traitement de Texte de Base

Le tableau suivant présente les utilitaires standards indispensables pour analyser et manipuler le texte :

| Commande | Rôle Principal | Exemple d'Usage |
| :--- | :--- | :--- |
| `cat` | Concatène et affiche le contenu complet de fichiers [1]. | `cat /etc/hostname` |
| `head` | Affiche les premières lignes d'un fichier (par défaut, les 10 premières) [1]. | `head -n 5 /var/log/syslog` |
| `tail` | Affiche les dernières lignes d'un fichier [1]. | `tail -n 20 /var/log/syslog` |
| `less` | Permet de naviguer de manière interactive dans un long fichier (défilement, recherche) [1]. | `less /var/log/nginx/error.log` |
| `wc` | Compte le nombre de lignes (`-l`), de mots (`-w`) ou d'octets (`-c`) [1]. | `wc -l /etc/passwd` |
| `sort` | Trie les lignes de texte par ordre alphabétique ou numérique (`-n`) [1]. | `sort -n â“k3 /etc/passwd` |
| `uniq` | Élimine ou identifie les lignes doublons consécutives. Souvent combiné avec `sort` [1]. | `sort fichier.txt \| uniq -c` |
| `cut` | Extrait des sections ou des colonnes spécifiques de chaque ligne [1]. | `cut -d':' -f1 /etc/passwd` |

### Surveillance en Temps Réel avec tail

L'option `-f` (follow) de la commande `tail` est l'un des outils de diagnostic les plus utilisés. Elle maintient le fichier ouvert et affiche en temps réel les nouvelles lignes écrites à la fin du fichier par d'autres processus (comme un serveur web écrivant dans ses logs) [1].

```bash
# Surveiller en direct les requêtes arrivant sur le serveur web
tail -f /var/log/nginx/access.log
```

### Extraction Précise avec cut

La commande `cut` permet d'isoler rapidement des données structurées en colonnes, par exemple des fichiers CSV ou des fichiers système délimités par des caractères spécifiques [1].

```bash
# Extraire uniquement les noms d'utilisateurs (colonne 1) du fichier /etc/passwd
cut -d':' -f1 /etc/passwd
# '-d' spécifie le délimiteur (ici, deux-points ':')
# '-f1' indique que l'on souhaite récupérer le premier champ (field 1) [1].
```

### Références
* [1] [Day 17: Intro to awk, sed, cut, and grep - AWS in Plain English](https://aws.plainenglish.io/day-17-intro-to-awk-sed-cut-and-grep-f672d2cc5bbf)
