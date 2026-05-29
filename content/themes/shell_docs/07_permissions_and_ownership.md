# Shell
## Permissions and Ownership

La sécurité du système de fichiers Unix repose sur un modèle d'accès simple et robuste basé sur la propriété des fichiers et des droits d'accès associés. Chaque fichier et répertoire est associé à un utilisateur propriétaire, un groupe propriétaire et un ensemble de permissions [1].

### Les Groupes d'Utilisateurs et les Types d'Accès

Le modèle Unix divise les entités demandant l'accès à un fichier en trois catégories distinctes [1] :
1. **User (u)** : L'utilisateur qui possède le fichier (généralement son créateur).
2. **Group (g)** : Le groupe d'utilisateurs associé au fichier. Tous les membres de ce groupe partagent les mêmes droits.
3. **Others (o)** : Tous les autres utilisateurs du système qui ne sont ni propriétaires ni membres du groupe.

Pour chacune de ces trois catégories, trois types d'accès de base peuvent être accordés ou refusés [1] :
* **Read (r)** : Permet de lire le contenu d'un fichier, ou de lister le contenu d'un répertoire (via `ls`).
* **Write (w)** : Permet de modifier ou supprimer un fichier, ou de créer/supprimer des fichiers à l'intérieur d'un répertoire.
* **Execute (x)** : Permet d'exécuter un fichier binaire ou un script, ou de traverser un répertoire pour accéder à ses sous-dossiers (via `cd`).

### Représentation Octale et Symbolique

La commande `ls -l` affiche les permissions sous forme d'une chaîne de 10 caractères :

```
-rwxr-xr-- 1 ubuntu webgroup 4096 May 29 12:00 index.html
```

Le premier caractère indique le type d'objet (`-` pour un fichier régulier, `d` pour un répertoire, `l` pour un lien symbolique) [1]. Les 9 caractères suivants représentent les permissions regroupées par trois (User, Group, Others) [1].

Ces permissions peuvent être représentées de manière symbolique ou sous forme de valeur numérique octale (base 8) [1] :

| Permission | Valeur Symbolique | Valeur Binaire | Valeur Octale |
| :--- | :---: | :---: | :---: |
| Aucune | `---` | 000 | 0 |
| Exécuter seulement | `--x` | 001 | 1 |
| Écrire seulement | `-w-` | 010 | 2 |
| Écrire et Exécuter | `-wx` | 011 | 3 |
| Lire seulement | `r--` | 100 | 4 |
| Lire et Exécuter | `r-x` | 101 | 5 |
| Lire et Écrire | `rw-` | 110 | 6 |
| Lire, Écrire et Exécuter | `rwx` | 111 | 7 |

Pour obtenir le code octal complet d'un fichier, on additionne les valeurs de chaque groupe. Par exemple, `rwxr-xr--` équivaut à `7` (4+2+1) pour l'utilisateur, `5` (4+1) pour le groupe, et `4` (4) pour les autres, soit le code octal **754** [1].

### Modification des Permissions et Propriétaires

Trois commandes système permettent de modifier ces paramètres de sécurité :

```bash
# 1. Modifier les permissions (chmod)
chmod 755 script.sh       # Donne tous les droits à l'utilisateur, et lecture/exécution aux autres [1].
chmod u+x,g-w file.txt    # Ajoute le droit d'exécution à l'utilisateur et retire l'écriture au groupe [1].

# 2. Modifier le propriétaire et le groupe (chown)
sudo chown ubuntu:webgroup index.html # Change le propriétaire à 'ubuntu' et le groupe à 'webgroup' [1].

# 3. Définir le masque de création par défaut (umask)
umask 022
# Le masque soustrait des droits lors de la création de nouveaux fichiers.
# Un umask de 022 signifie que les nouveaux fichiers auront les permissions 644 (666-022) par défaut [2].
```

### Permissions Spéciales : SUID, SGID et Sticky Bit

En plus des permissions standards, Unix propose trois droits spéciaux pour des cas d'usage avancés [1] :

1. **SUID (Set User ID - octal 4000)** : Appliqué à un fichier exécutable. Le programme s'exécute avec les privilèges de l'utilisateur propriétaire du fichier, et non de l'utilisateur qui le lance [1]. Utilisé par exemple pour la commande `passwd` afin de permettre aux utilisateurs de modifier leur mot de passe dans `/etc/shadow` (propriété de root).
2. **SGID (Set Group ID - octal 2000)** :
   * Sur un fichier : s'exécute avec les privilèges du groupe propriétaire [1].
   * Sur un répertoire : tout nouveau fichier créé dans ce répertoire héritera automatiquement du groupe propriétaire du répertoire, plutôt que du groupe principal du créateur. Très utile pour le travail collaboratif.
3. **Sticky Bit (octal 1000)** : Appliqué à un répertoire (comme `/tmp`). Restreint la suppression des fichiers à l'intérieur de ce répertoire : seul le propriétaire d'un fichier (ou root) peut le supprimer ou le renommer, même si d'autres utilisateurs ont les droits d'écriture sur le répertoire [1].

```bash
# Appliquer le Sticky Bit sur un dossier partagé
chmod +t /shared_directory
```

### Références
* [1] [Classic SysAdmin: Understanding Linux File Permissions - Linux Foundation](https://www.linuxfoundation.org/blog/blog/classic-sysadmin-understanding-linux-file-permissions)
* [2] [Shell Scripting Best Practices for Production Systems - OneUptime](https://oneuptime.com/blog/post/2026-02-13-shell-scripting-best-practices/view)
