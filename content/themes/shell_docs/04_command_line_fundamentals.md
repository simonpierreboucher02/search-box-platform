# Shell
## Command-Line Fundamentals

La maîtrise de la ligne de commande Unix commence par la compréhension de la structure syntaxique d'une commande et des mécanismes de base fournis par le Shell pour naviguer dans l'historique et éditer le texte efficacement [1].

### Structure d'une Commande Unix

Une commande saisie dans le terminal respecte presque toujours la structure syntaxique standard suivante :

```bash
commande [options] [arguments]
```

1. **Commande** : Le nom du programme à exécuter ou de la fonction interne du Shell [2].
2. **Options (ou Drapeaux / Switches)** : Modifient le comportement par défaut de la commande. Elles commencent généralement par un tiret simple `-` pour les options courtes d'une seule lettre (ex: `-l`) ou un double tiret `--` pour les options longues (ex: `--long`) [2].
3. **Arguments** : Les cibles sur lesquelles la commande doit agir, comme des chemins de fichiers, des adresses IP ou des chaînes de caractères [2].

```bash
# Exemple de structure
ls -la /var/log
# 'ls' est la commande
# '-la' regroupe deux options courtes : '-l' (format long) et '-a' (tous les fichiers)
# '/var/log' est l'argument spécifiant le répertoire cible
```

### Raccourcis d'Édition en Ligne de Commande

La plupart des Shells modernes (comme Bash et Zsh) utilisent la bibliothèque **GNU Readline** pour gérer l'édition de texte à l'invite de commande [1]. Par défaut, Readline utilise les raccourcis clavier d'**Emacs**, bien qu'il puisse être configuré pour utiliser ceux de **Vi**.

Le tableau suivant présente les raccourcis d'édition indispensables pour optimiser la vitesse de travail :

| Raccourci Clavier | Action dans le Terminal |
| :--- | :--- |
| `Ctrl + A` | Déplace le curseur au début de la ligne. |
| `Ctrl + E` | Déplace le curseur à la fin de la ligne. |
| `Ctrl + U` | Efface tout le texte depuis le curseur jusqu'au début de la ligne. |
| `Ctrl + K` | Efface tout le texte depuis le curseur jusqu'à la fin de la ligne. |
| `Ctrl + W` | Efface le mot situé juste avant le curseur. |
| `Ctrl + Y` | Colle le texte précédemment effacé (Yank). |
| `Ctrl + L` | Efface l'écran du terminal (équivalent à la commande `clear`). |

### Gestion de l'Historique des Commandes

Le Shell enregistre automatiquement les commandes exécutées dans un fichier d'historique (généralement `~/.bash_history` ou `~/.zsh_history`) [1]. Cela permet de réutiliser rapidement des commandes complexes.

* **Recherche incrémentale (`Ctrl + R`)** : Permet de rechercher une commande passée en tapant ses premières lettres. Appuyer à nouveau sur `Ctrl + R` fait défiler les correspondances plus anciennes.
* **La commande `history`** : Affiche la liste numérotée des commandes récentes.
* **Les raccourcis d'expansion de l'historique** :
  * `!!` : Exécute à nouveau la toute dernière commande (très utile sous la forme `sudo !!` si l'on a oublié les privilèges root).
  * `!n` : Exécute la commande numéro `n` de l'historique.
  * `!string` : Exécute la commande la plus récente commençant par `string`.
  * `!$` : Représente le dernier argument de la commande précédente.

```bash
# Exemple d'utilisation de !$
mkdir /var/www/my_new_project
cd !$
# Équivaut à : cd /var/www/my_new_project
```

### Références
* [1] [GNU Bash Reference Manual - Command Line Editing](https://www.gnu.org/s/bash/manual/bash.html#Command-Line-Editing)
* [2] [Introducing the Unix Command Line - Illinois Open Publishing](https://iopn.library.illinois.edu/pressbooks/demystifyingtechnology/back-matter/introducing-the-unix-command-line/)
