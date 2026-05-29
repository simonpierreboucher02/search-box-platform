# Shell
## Input, Output, and Redirection

La philosophie de conception d'Unix repose sur la création de petits programmes spécialisés effectuant une seule tâche de manière optimale, et capables de communiquer entre eux [1]. Cette communication est rendue possible par un mécanisme fondamental : la redirection des flux d'entrée et de sortie standards [2].

### Les Trois Flux Standards

Lorsqu'un processus est créé par le Shell, le noyau Unix lui associe automatiquement trois canaux de communication de base, identifiés par des descripteurs de fichiers (**File Descriptors - FD**) [2] :

1. **Standard Input (stdin / FD 0)** : Le flux d'entrée où le programme lit ses données (par défaut, le clavier de l'utilisateur) [2].
2. **Standard Output (stdout / FD 1)** : Le flux de sortie où le programme écrit ses résultats normaux (par défaut, l'écran du terminal) [2].
3. **Standard Error (stderr / FD 2)** : Le flux de sortie dédié aux messages d'erreur et de diagnostic, séparé du flux de sortie normal pour éviter de polluer les données utiles (par défaut, l'écran du terminal) [2].

```
                     +----------------------+
                     |      Processus       |
   0 (stdin)  -----> |                      | ----->  1 (stdout)
   [Clavier]         | (ex: grep, sed, ...) |         [Écran / Fichier]
                     +----------------------+
                                |
                                v
                             2 (stderr)
                             [Écran / Log]
```

### Les Opérateurs de Redirection de Sortie

Le Shell permet de détourner ces flux par défaut vers des fichiers sur le disque à l'aide d'opérateurs de redirection [2] :

```bash
# 1. Rediriger stdout vers un fichier (écrase le contenu existant)
echo "Données importantes" > sortie.txt

# 2. Rediriger stdout vers un fichier (ajoute à la fin du fichier)
echo "Nouvelle ligne" >> sortie.txt

# 3. Rediriger stderr spécifiquement vers un fichier d'erreur
ls /dossier/inexistant 2> erreurs.log
# Le descripteur '2' indique explicitement que seul stderr (FD 2) doit être redirigé [2].
```

### Fusion des Flux de Sortie

En production, il est fréquent de vouloir capturer l'intégralité des sorties d'un programme (résultats normaux et erreurs) dans un unique fichier journal. Cela s'effectue en redirigeant le flux d'erreur vers le flux de sortie normal [2] :

```bash
# Rediriger stdout et stderr vers le même fichier log
/usr/local/bin/backup.sh > backup.log 2>&1
# Explication :
# '> backup.log' redirige stdout (FD 1) vers backup.log.
# '2>&1' redirige stderr (FD 2) vers la même destination que stdout (FD 1) [2].
```

> **Note de Syntaxe Moderne** : Les versions récentes de Bash et Zsh permettent d'utiliser le raccourci `&>` pour accomplir la même opération : `/usr/local/bin/backup.sh &> backup.log`. Cependant, la syntaxe classique `> file 2>&1` reste préférable pour garantir la portabilité stricte sur tous les Shells conformes POSIX (comme `sh` de base) [3].

### Redirection d'Entrée et Here-Documents

Le Shell permet également de rediriger l'entrée d'un programme pour qu'il lise depuis un fichier ou directement depuis le script lui-même :

```bash
# Rediriger stdin pour lire depuis un fichier existant
wc -l < liste_utilisateurs.txt
```

Le **Here-Document (heredoc)** est une redirection d'entrée extrêmement puissante utilisée dans les scripts pour passer plusieurs lignes de texte à une commande :

```bash
# Passer un bloc de texte multi-lignes à la commande 'cat' pour créer un fichier
cat << 'EOF' > /etc/nginx/conf.d/site.conf
server {
    listen 80;
    server_name localhost;
}
EOF
# Le mot-clé 'EOF' sert de délimiteur. Le Shell lit tout le texte jusqu'à rencontrer à nouveau 'EOF' seul sur une ligne.
# Entourer 'EOF' de guillemets simples empêche le Shell d'interpréter les variables à l'intérieur du bloc.
```

### Le Périphérique Virtuel /dev/null

Unix fournit un fichier spécial appelé `/dev/null` (la "poubelle" du système). Tout ce qui est écrit dans ce fichier est immédiatement détruit par le noyau [3]. Il est utilisé pour rendre des commandes totalement silencieuses :

```bash
# Ignorer complètement la sortie et les erreurs d'une commande
command_bruyante > /dev/null 2>&1
```

### Références
* [1] [Learn to Process Text in Linux using Grep, sed, and AWK - Linode](https://www.linode.com/docs/guides/differences-between-grep-sed-awk/)
* [2] [Redirections and Read/Write to Files - Seneca Poly](https://pressbooks.senecapolytechnic.ca/uli101/chapter/week-5-redirections-and-read-read-to-files/)
* [3] [cron and crontab: The Complete Guide - LinuxBlog](https://linuxblog.io/cron-crontab-task-scheduling-linux/)
