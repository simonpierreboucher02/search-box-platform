# Shell
## Environment Variables

Les variables d'environnement sont des objets clés-valeurs dynamiques gérés par le système d'exploitation et partagés avec les processus s'exécutant dans la session de l'utilisateur. Elles jouent un rôle crucial en configurant le comportement des programmes sans nécessiter de modification de leur code source [1].

### Variables de Shell vs Variables d'Environnement

Il existe une distinction technique fondamentale au sein du Shell entre deux types de variables :

1. **Variables de Shell (Locales)** : Elles ne sont accessibles que dans l'instance de Shell active où elles ont été définies. Les scripts fils ou les sous-processus lancés depuis ce Shell ne les verront pas [2].
2. **Variables d'Environnement (Globales)** : Elles ont été marquées pour l'exportation. Elles sont automatiquement copiées dans l'espace mémoire de tout nouveau processus fils créé par le Shell [1] [2].

```bash
# Définir une variable de Shell locale
MA_VAR_LOCALE="Bonjour"

# Définir et exporter une variable d'environnement
export MA_VAR_ENV="Monde"
```

Pour illustrer cette différence avec un sous-processus :

```bash
# Tenter d'accéder aux variables dans un sous-shell
bash -c 'echo "Locale: $MA_VAR_LOCALE | Env: $MA_VAR_ENV"'
# Sortie : Locale:  | Env: Monde
# 'MA_VAR_LOCALE' est vide car elle n'a pas été exportée au processus fils 'bash' [2].
```

### Variables d'Environnement Standards d'Unix

Le système d'exploitation configure automatiquement plusieurs variables pour définir le contexte utilisateur. Le tableau suivant présente les plus courantes :

| Variable | Rôle et Contenu |
| :--- | :--- |
| `PATH` | Liste de répertoires séparés par des deux-points `:` où le Shell recherche les fichiers exécutables lorsqu'une commande est saisie [3]. |
| `HOME` | Chemin absolu du répertoire personnel de l'utilisateur connecté (ex: `/home/ubuntu`) [1]. |
| `USER` | Nom de l'utilisateur actuellement connecté (ex: `ubuntu`) [1]. |
| `SHELL` | Chemin du Shell par défaut de l'utilisateur (ex: `/bin/bash`). |
| `LANG` | Paramètres de localisation, d'encodage des caractères et de langue du système (ex: `fr_FR.UTF-8`). |
| `PWD` | Répertoire de travail actuel (mis à jour automatiquement par le Shell). |

### Gestion de la Variable PATH

La variable `PATH` est essentielle pour la sécurité et l'ergonomie du système. Si l'utilisateur saisit la commande `ls`, le Shell parcourt dans l'ordre les répertoires listés dans `PATH` (ex: `/usr/local/bin`, `/usr/bin`, `/bin`) jusqu'à trouver l'exécutable `/bin/ls` [3].

```bash
# Ajouter un répertoire personnel au début du PATH pour prioriser ses exécutables
export PATH="/home/ubuntu/bin:$PATH"
```

> **Règle de Sécurité** : Ne jamais ajouter le répertoire courant `.` dans le `PATH` (notamment pour l'utilisateur root). Un attaquant pourrait placer un binaire malveillant nommé `ls` dans un dossier public (comme `/tmp`), et si l'administrateur exécute `ls` depuis ce dossier, le programme malveillant s'exécuterait à la place du binaire système [3].

### Persistance des Variables

Les variables définies directement dans le terminal disparaissent à la fermeture de la session. Pour les rendre persistantes, elles doivent être écrites dans les fichiers de configuration de démarrage du Shell [2] :

* **Shell de Connexion (Login Shell - ex: connexion SSH)** : Le Shell lit en premier `/etc/profile` (système), puis cherche dans l'ordre `~/.bash_profile`, `~/.bash_login` ou `~/.profile` (spécifique à l'utilisateur).
* **Shell Interactif Sans Connexion (Non-Login Shell - ex: nouveau terminal graphique)** : Le Shell lit `~/.bashrc` (pour Bash) ou `~/.zshrc` (pour Zsh).

Il est d'usage d'ajouter les définitions de variables d'environnement personnelles à la fin du fichier `~/.bashrc` ou `~/.zshrc`.

### Références
* [1] [Shell Scripting Best Practices for Production Systems - OneUptime](https://oneuptime.com/blog/post/2026-02-13-shell-scripting-best-practices/view)
* [2] [GNU Bash Reference Manual - Shell Parameters](https://www.gnu.org/s/bash/manual/bash.html#Shell-Parameters)
* [3] [Shell Script Security - Apple Developer Archive](https://developer.apple.com/library/archive/documentation/OpenSource/Conceptual/ShellScripting/ShellScriptSecurity/ShellScriptSecurity.html)
