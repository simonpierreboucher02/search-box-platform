# SQLite
## Backup, Restore, and Disaster Recovery

### Overview
La gestion des sauvegardes et la reprise après sinistre (Disaster Recovery) sont des aspects critiques de l'administration des bases de données [1]. Bien que SQLite stocke l'intégralité de ses données dans un fichier unique (ce qui simplifie la copie), effectuer une sauvegarde à chaud (pendant que l'application écrit activement dans la base de données) nécessite des outils spécifiques pour éviter de générer des sauvegardes corrompues ou incohérentes [1] [2].

### Core Concepts and Terminology
* **Hot Backup (Sauvegarde à chaud)** : L'opération consistant à copier la base de données pendant que d'autres processus effectuent des lectures et des écritures simultanées [1] [2].
* **Online Backup API (API de sauvegarde en ligne)** : Un ensemble de fonctions C spécifiques (`sqlite3_backup_init`, `step`, `finish`) fournies par SQLite pour copier de manière sécurisée et incrémentielle le contenu d'une base de données active vers un fichier de sauvegarde [1].
* **Vacuuming (VACUUM)** : L'opération consistant à reconstruire entièrement le fichier de base de données pour éliminer la fragmentation, libérer l'espace inutilisé et vérifier la cohérence physique [2].
* **Corruption** : L'état dans lequel la structure physique interne du fichier de base de données (en-têtes, pointeurs B-Tree, pages) a été altérée, rendant les données illisibles ou incohérentes [3].

### Backup Methods and Disaster Recovery

#### 1. L'API de Sauvegarde en Ligne (Online Backup API)
C'est la méthode recommandée pour effectuer des sauvegardes à chaud sans bloquer l'application [1].
* **Fonctionnement** : L'API de sauvegarde copie les pages de la base de données source vers la base de données de destination par petits blocs [1].
* **Gestion de la concurrence** : Si un autre processus modifie une page de la base de données source qui a déjà été copiée, l'API de sauvegarde détecte cette modification (grâce au compteur de modifications de l'en-tête) et recommence automatiquement la copie de cette page pour garantir que la sauvegarde finale est parfaitement cohérente [1].
* **Non-bloquant** : Vous pouvez configurer l'API pour copier seulement quelques pages à la fois (par exemple, 5 pages toutes les 100 millisecondes), ce qui évite de saturer les E/S du disque et permet à l'application principale de continuer à s'exécuter sans ralentissement perceptible [1].

#### 2. Sauvegarde via le CLI
L'outil en ligne de commande de SQLite intègre une commande de sauvegarde à chaud basée sur cette API [2] :
```bash
sqlite3 ma_base.db ".backup 'sauvegarde.db'"
```
Cette commande peut être planifiée via un outil système (comme `cron` sous Linux) pour automatiser les sauvegardes régulières.

#### 3. Récupération après corruption (Disaster Recovery)
La corruption d'une base de données SQLite est rare mais peut survenir en cas de défaillance matérielle (secteurs défectueux sur le disque, coupure de courant avec écriture de cache disque menteuse) ou de manipulation externe incorrecte [3]. SQLite propose plusieurs outils pour diagnostiquer et réparer une base de données corrompue :

* **Diagnostic de cohérence** :
  ```sql
  PRAGMA integrity_check;
  ```
  Cette commande inspecte l'intégralité de la base de données (recherche des pointeurs B-Tree mal alignés, des index désynchronisés, des pages manquantes) et retourne `ok` si aucune anomalie n'est détectée, ou une liste d'erreurs détaillées [2].
* **Récupération d'urgence (Recover)** :
  Depuis la version 3.29.0, le CLI de SQLite intègre une commande de récupération d'urgence extrêmement puissante `.recover` [2] :
  ```bash
  sqlite3 base_corrompue.db ".recover" > script_recup.sql
  ```
  Cette commande analyse le fichier binaire physique, extrait toutes les données lisibles qu'elle peut trouver (en ignorant les sections corrompues) et génère un script SQL contenant les instructions de création et d'insertion nécessaires pour reconstruire une nouvelle base de données saine [2].

### Best Practices and Production Recommendations
* **Ne jamais copier le fichier brut en cours d'écriture** : N'utilisez pas de commandes système comme `cp` ou `copy` pour sauvegarder un fichier de base de données actif si vous n'êtes pas en mode WAL ou si vous n'avez pas la certitude qu'aucune écriture n'est en cours. Vous risquez d'obtenir une copie "fantôme" (torn write) où la première moitié du fichier correspond à un état et la seconde moitié à un autre, rendant la sauvegarde inutilisable et corrompue.
* **Sauvegarder les fichiers `-wal` associés** : Si vous effectuez une copie physique à froid d'une base de données configurée en mode WAL, vous devez impérativement copier le fichier principal (`base.db`) ET le fichier WAL (`base.db-wal`) ensemble. Sans le fichier WAL, la base de données principale peut se retrouver dans un état incomplet ou obsolète.
* **Automatiser les vérifications d'intégrité** : Planifiez une tâche de fond hebdomadaire qui exécute `PRAGMA integrity_check;` sur vos sauvegardes pour vous assurer qu'elles sont saines et exploitables en cas de sinistre.

### Common Mistakes
* **Ignorer la commande `.recover`** : Tenter de réparer une base de données corrompue en utilisant la commande obsolète `.dump` (qui s'arrête généralement dès qu'elle rencontre la première erreur de lecture physique), alors que la commande `.recover` moderne est conçue pour sauter les blocs corrompus et récupérer le maximum de données possible [2].
* **Écrire directement dans un fichier SQLite ouvert via un éditeur externe** : Tenter d'ouvrir et de modifier le fichier de base de données binaire directement avec un outil non SQLite pendant que l'application l'utilise, ce qui brise instantanément l'intégrité physique du fichier.

### References
[1] Online Backup API. https://sqlite.org/backup.html  
[2] Command Line Shell For SQLite. https://sqlite.org/cli.html  
[3] How To Corrupt An SQLite Database File. https://sqlite.org/howtocorrupt.html
