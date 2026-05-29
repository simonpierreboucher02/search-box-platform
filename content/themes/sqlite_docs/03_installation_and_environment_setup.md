# SQLite
## Installation and Environment Setup

### Overview
L'un des avantages majeurs de SQLite est son absence de processus serveur, ce qui élimine le besoin d'installer ou de configurer un service d'arrière-plan. L'installation consiste simplement à intégrer la bibliothèque C dans un projet de développement ou à utiliser l'outil d'interface en ligne de commande (CLI) pour manipuler des fichiers de base de données [1].

### Core Concepts and Terminology
* **Amalgamation (Amalgame)** : Une distribution officielle de SQLite regroupant l'ensemble du code source du moteur de base de données en seulement deux fichiers C (`sqlite3.c` et `sqlite3.h`) [1] [2]. C'est la méthode d'intégration recommandée pour les projets C/C++.
* **Command-Line Interface (CLI)** : L'exécutable autonome `sqlite3` (ou `sqlite3.exe` sous Windows) qui permet d'interagir directement avec une base de données en tapant des commandes SQL ou des méta-commandes (commençant par un point, comme `.headers on` ou `.mode column`) [1].
* **Precompiled Binaries (Binaires précompilés)** : Versions prêtes à l'emploi fournies par l'équipe de SQLite pour différents systèmes d'exploitation (Windows, macOS, Linux, Android) [2].

### Installation Methods and Environment Setup

#### 1. Utilisation de l'outil en ligne de commande (CLI)
L'outil CLI est indispensable pour administrer, inspecter et tester rapidement des bases de données.

* **Sous Debian/Ubuntu (Linux)** :
  ```bash
  sudo apt update
  sudo apt install sqlite3 libsqlite3-dev
  ```
* **Sous macOS** (généralement préinstallé, mais pour obtenir la version la plus récente via Homebrew) :
  ```bash
  brew install sqlite
  ```
* **Sous Windows** :
  1. Téléchargez l'archive zip des binaires pour Windows depuis la page de téléchargement officielle [2].
  2. Extrayez les fichiers (contenant `sqlite3.exe`) dans un dossier de votre choix (ex: `C:\sqlite`).
  3. Ajoutez ce chemin à la variable d'environnement `PATH` du système pour y accéder depuis n'importe quel terminal.

#### 2. Intégration du code source (L'Amalgame)
Pour les développeurs C/C++, l'intégration directe de l'amalgame est la méthode la plus simple et la plus robuste [1]. Elle garantit que l'application n'a pas de dépendances externes dynamiques qui pourraient différer d'une machine cible à l'autre.

1. Téléchargez le fichier `sqlite-amalgamation-*.zip` [2].
2. Ajoutez `sqlite3.c` et `sqlite3.h` directement dans l'arbre de sources de votre projet.
3. Compilez `sqlite3.c` en même temps que votre application. Par exemple, avec GCC :
   ```bash
   gcc -O2 my_app.c sqlite3.c -lpthread -ldl -o my_app
   ```
   *(Note : L'option `-lpthread` est requise pour le support des threads, et `-ldl` pour le chargement dynamique d'extensions sous Linux).*

### Common Workflows in the CLI
Une fois le CLI installé, vous pouvez démarrer une session de travail en ouvrant ou en créant un fichier de base de données :
```bash
sqlite3 ma_base.db
```
Si le fichier `ma_base.db` n'existe pas, SQLite le créera dès qu'une modification (comme la création d'une table) sera effectuée.

Voici les commandes de configuration initiale recommandées à exécuter dans le CLI pour une expérience de développement optimale :
```sqlite
-- Activer l'affichage des en-têtes de colonnes
.headers on

-- Configurer l'affichage sous forme de colonnes alignées
.mode column

-- Activer la coloration syntaxique et l'historique (sur les versions récentes)
.explain on
```

### Best Practices and Compilation Flags
Lors de la compilation de SQLite à partir des sources (amalgame), vous pouvez utiliser des directives de préprocesseur pour optimiser les performances, la sécurité ou activer des fonctionnalités spécifiques [3] [4].

| Drapeau de Compilation | Description | Recommandation |
| :--- | :--- | :--- |
| `-DSQLITE_ENABLE_FTS5` | Active le moteur de recherche plein texte de version 5 [5]. | Fortement recommandé pour les applications de recherche. |
| `-DSQLITE_ENABLE_JSON1` | Active le support natif des fonctions JSON (intégré par défaut depuis 3.38) [6]. | Recommandé (généralement activé par défaut). |
| `-DSQLITE_THREADSAFE=1` | Configure SQLite pour un accès thread-safe avec sérialisation interne. | Recommandé pour les applications multithread. |
| `-DSQLITE_OMIT_DEPRECATED` | Supprime les API obsolètes pour réduire la taille du binaire. | Recommandé pour les systèmes embarqués contraints. |
| `-DSQLITE_TRUSTED_SCHEMA=0` | Désactive l'exécution automatique de fonctions personnalisées dans les schémas [4]. | Recommandé pour la sécurité contre les fichiers malveillants. |

### Common Mistakes
* **Compilation sans optimisations** : Oublier d'ajouter le drapeau `-O2` lors de la compilation de `sqlite3.c` avec GCC ou Clang. SQLite est extrêmement sensible aux optimisations du compilateur ; le compiler en mode debug (`-O0`) peut diviser ses performances par deux ou trois.
* **Ignorer le support des threads** : Compiler avec `-DSQLITE_THREADSAFE=0` dans une application qui effectue des accès concurrents multi-threads. Cela peut provoquer des corruptions de mémoire et des plantages aléatoires.
* **Dépendre de la bibliothèque système sous Linux** : Utiliser la version système de SQLite sans vérifier sa version. Les distributions Linux à support long terme (LTS) intègrent souvent des versions anciennes de SQLite dépourvues de fonctionnalités modernes indispensables (comme les tables strictes ou JSONB) [1] [6].

### References
[1] How To Compile SQLite. https://sqlite.org/howtocompile.html  
[2] SQLite Download Page. https://sqlite.org/download.html  
[3] Limits In SQLite. https://sqlite.org/limits.html  
[4] Defense Against The Dark Arts. https://sqlite.org/security.html  
[5] SQLite FTS5 Extension. https://sqlite.org/fts5.html  
[6] JSON Functions And Operators. https://sqlite.org/json1.html
