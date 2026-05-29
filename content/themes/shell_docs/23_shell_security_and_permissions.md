# Shell
## Shell Security and Permissions

La sécurité est un aspect critique souvent négligé lors de l'écriture de scripts Shell. Parce que les scripts orchestrent des opérations système et manipulent fréquemment des privilèges élevés (via `sudo`), une faille de sécurité dans un script peut permettre à un attaquant de compromettre l'intégralité du serveur [1].

### La Menace Majeure : L'Injection de Commande (Command Injection)

L'**injection de commande** survient lorsqu'un script accepte des entrées provenant d'une source non approuvée (arguments de ligne de commande, variables d'environnement, saisie utilisateur, fichiers de logs) et les passe à un interpréteur ou à une commande sans les valider ni les entourer de guillemets appropriés [1] [2].

Considérons le script vulnérable suivant :

```bash
# SCRIPT VULNÉRABLE
#!/bin/bash
read -p "Entrez le nom du fichier à analyser : " FILENAME
eval "ls -l $FILENAME"
# Si l'utilisateur saisit : "fichier.txt; rm -rf /"
# Le Shell exécute : ls -l fichier.txt; rm -rf /
# L'attaquant vient d'injecter une commande destructrice [1] [2].
```

### Bonnes Pratiques de Sécurité pour les Scripts

Pour protéger les scripts de production contre les attaques et les bugs de comportement, plusieurs règles de sécurité strictes doivent être appliquées :

#### 1. Proscrire l'usage de eval

La commande `eval` force le Shell à analyser et exécuter une chaîne de caractères comme du code Shell. Elle ne doit jamais être utilisée avec des variables contenant des entrées utilisateur [2] [3].

#### 2. Entourer systématiquement les variables de guillemets doubles

L'absence de guillemets doubles permet au Shell d'effectuer le découpage en mots (word splitting) et le globbing sur le contenu de la variable, ce qui peut détourner le comportement de la commande [2] [3].

```bash
# SÉCURISÉ : La variable est protégée par des guillemets doubles
filename=$1
if [ -f "$filename" ]; then
    cp "$filename" /tmp/backup/
fi
```

#### 3. Assainir et valider toutes les entrées (Input Validation)

Le script doit valider la structure, le type et le contenu de chaque argument reçu avant de l'utiliser [3].

```bash
# Valider que le paramètre reçu respecte le format d'une adresse IP
ip_address=$1
if ! echo "$ip_address" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
    echo "Erreur : Format d'adresse IP invalide." >&2
    exit 1
fi
```

#### 4. Gérer les fichiers temporaires de manière sécurisée

Créer des fichiers temporaires avec des noms prévisibles (comme `/tmp/mon_script.tmp`) expose le système à des attaques par lien symbolique (symlink attacks). Un attaquant peut créer un lien symbolique pointant de `/tmp/mon_script.tmp` vers `/etc/passwd`, et lorsque le script s'exécute en tant que root et écrit dans son fichier temporaire, il écrase le fichier système [1] [3].

**Solution** : Utiliser systématiquement l'utilitaire `mktemp` pour générer des répertoires temporaires uniques et imprévisibles, combiné avec un masque de création restrictif (`umask 077`) [1] [3].

```bash
# Créer un répertoire temporaire sécurisé (accessible uniquement par le propriétaire)
umask 077
secure_tmp_dir=$(mktemp -d)
trap 'rm -rf "$secure_tmp_dir"' EXIT
# Le piège (trap) garantit la suppression automatique du dossier à la fin du script [3].
```

### Références
* [1] [Shell Script Security - Apple Developer Archive](https://developer.apple.com/library/archive/documentation/OpenSource/Conceptual/ShellScripting/ShellScriptSecurity/ShellScriptSecurity.html)
* [2] [4 essentials to prevent OS command injection attacks - Red Hat](https://developers.redhat.com/articles/2023/03/29/4-essentials-prevent-os-command-injection-attacks)
* [3] [Shell Scripting Best Practices for Production Systems - OneUptime](https://oneuptime.com/blog/post/2026-02-13-shell-scripting-best-practices/view)
