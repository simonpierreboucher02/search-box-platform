# Shell
## File and Directory Operations

La manipulation des fichiers et des répertoires est l'une des tâches les plus courantes en administration système Unix. Le Shell fournit un ensemble d'outils robustes pour créer, copier, déplacer et supprimer ces objets du système de fichiers [1].

### Commandes Fondamentales de Manipulation

Les opérations de base reposent sur cinq utilitaires système standards :

1. `touch` : Crée un fichier vide si le fichier spécifié n'existe pas, ou met à jour ses horodatages d'accès et de modification s'il existe déjà [1].
2. `mkdir` : Crée un ou plusieurs répertoires [1].
3. `cp` : Copie des fichiers ou des répertoires [2].
4. `mv` : Déplace ou renomme des fichiers ou des répertoires [2].
5. `rm` : Supprime des fichiers ou des répertoires [1] [2].

### Création Avancée avec mkdir

La commande `mkdir` offre des options puissantes pour créer des structures de répertoires complexes en une seule commande.

```bash
# Créer une arborescence complète de répertoires parents inexistants
mkdir -p /home/ubuntu/project/src/controllers
# L'option -p (parents) crée automatiquement 'project', 'src' et 'controllers' s'ils n'existent pas.
```

### Copie et Déplacement de Fichiers

La copie et le déplacement nécessitent une attention particulière, notamment lors de la manipulation de répertoires entiers.

```bash
# Copier un fichier simple
cp source.txt destination.txt

# Copier un répertoire entier (copie récursive)
cp -r /home/ubuntu/source_dir /home/ubuntu/backup_dir
# L'option -r (recursive) est obligatoire pour copier les répertoires et leur contenu [2].

# Déplacer ou renommer un fichier
mv old_name.txt new_name.txt
# En Unix, renommer un fichier est conceptuellement identique à le déplacer vers un nouveau nom dans le même répertoire.
```

### Suppression Sécurisée

La commande `rm` supprime définitivement les données du système de fichiers sans passer par une corbeille. Son utilisation peut être dangereuse, en particulier avec les privilèges root.

```bash
# Supprimer un fichier simple
rm file.txt

# Supprimer un répertoire et tout son contenu sans confirmation
rm -rf /home/ubuntu/old_project
# -r : récursif (pour les répertoires)
# -f : force la suppression sans demander de confirmation et ignore les fichiers inexistants [2].
```

> **Avertissement de Sécurité** : La commande `rm -rf /` (exécutée en tant que root) supprime l'intégralité du système de fichiers monté. La plupart des distributions Linux modernes intègrent une protection contre cette commande spécifique (via l'option `--no-preserve-root` activée par défaut), mais la prudence reste de mise lors de l'utilisation de variables non définies avec `rm -rf` (ex: `rm -rf $MY_VAR/` qui détruit la racine si `$MY_VAR` est vide) [3].

### Liens Physiques (Hard Links) et Liens Symboliques (Symlinks)

Le système de fichiers Unix permet de créer des références multiples vers un même fichier sur le disque via la commande `ln` [2] :

* **Lien Physique (Hard Link)** : Crée une nouvelle entrée de répertoire pointant vers le même numéro d'**inode** (l'identifiant unique du fichier sur le disque). Un lien physique ne peut pas traverser différents systèmes de fichiers et ne peut pas pointer vers un répertoire. Si le fichier original est supprimé, le contenu reste accessible via le lien physique.
* **Lien Symbolique (Symlink / Soft Link)** : Crée un fichier spécial qui contient simplement un chemin de texte pointant vers le fichier original (semblable à un raccourci). Il peut pointer vers des répertoires et traverser différents disques physiques. Si le fichier original est supprimé, le lien symbolique devient orphelin (broken link).

```bash
# Créer un lien symbolique (recommandé pour la plupart des usages)
ln -s /var/log/nginx/access.log ~/nginx_access.log
```

### Références
* [1] [Directory and File Manipulation Commands - YouTube](https://www.youtube.com/watch?v=jnv0wge-OFo)
* [2] [QRG UNIX File and Directory Commands - DESY](https://www-zeuthen.desy.de/dv/documentation/unixguide/chapter2.html)
* [3] [Shell Scripting Best Practices for Production Systems - OneUptime](https://oneuptime.com/blog/post/2026-02-13-shell-scripting-best-practices/view)
