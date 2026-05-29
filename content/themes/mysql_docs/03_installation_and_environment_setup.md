# MySQL
## Installation and Environment Setup

### Overview
L'installation et la configuration initiale de MySQL en environnement de production exigent une attention particulière aux détails système. Une simple installation via les gestionnaires de paquets par défaut, sans ajustement des paramètres du système d'exploitation et du fichier de configuration (`my.cnf`), conduit inévitablement à des goulots d'étranglement de performance et à des vulnérabilités de sécurité majeures.

### Core Concepts and Terminology
*   **Fichier d'options (`my.cnf` ou `my.ini`) :** Le fichier de configuration central lu par le serveur MySQL au démarrage pour initialiser les variables système globales.
*   **Datadir :** Le répertoire physique sur disque où MySQL stocke ses bases de données, ses tables, ses espaces de table (tablespaces) et ses métadonnées.
*   **Variables système :** Paramètres configurables contrôlant le comportement du serveur (ex. `innodb_buffer_pool_size`). Elles peuvent être globales ou de session, et dynamiques (modifiables à chaud) ou statiques (nécessitant un redémarrage) [1].

### Internal Architecture & OS-Level Behavior
Le serveur MySQL (`mysqld`) interagit fortement avec le noyau du système d'exploitation. Pour des performances optimales, plusieurs réglages système (Kernel Tuning) sont requis sous Linux :
1.  **Swappiness :** MySQL doit conserver ses données chaudes en RAM (notamment le Buffer Pool). Si le noyau Linux commence à swapper la mémoire de MySQL sur le disque, les performances s'effondrent. Le paramètre `vm.swappiness` doit être réduit à `1` ou `10` [2].
2.  **Limites de fichiers ouverts (Ulimits) :** Chaque table ouverte, connexion réseau ou fichier journal consomme un descripteur de fichier. Les limites par défaut de l'OS (souvent 1024) sont insuffisantes pour la production et doivent être augmentées à au moins `65535` via `/etc/security/limits.conf`.
3.  **Système de fichiers :** Le système de fichiers **XFS** ou **ext4** (avec l'option de montage `noatime` pour éviter l'écriture systématique des métadonnées d'accès aux fichiers) est fortement recommandé pour stocker le `datadir`.

| Paramètre Système | Valeur Recommandée | Objectif |
| :--- | :--- | :--- |
| **`vm.swappiness`** | `1` ou `10` | Éviter que le système d'exploitation n'envoie le Buffer Pool sur la partition de swap. |
| **`nofile` (ulimit)** | `65535` | Permettre à MySQL d'ouvrir un grand nombre de tables et de connexions simultanées. |
| **Options de montage FS** | `noatime,nodiratime` | Réduire les écritures disque inutiles lors de la lecture des fichiers de données. |

### Common Workflows
#### Workflow d'installation et de sécurisation sous Ubuntu/Debian :
1.  Ajout du dépôt officiel MySQL pour obtenir la version stable la plus récente (ex: MySQL 8.4 LTS).
2.  Installation du paquet `mysql-server`.
3.  Exécution du script de sécurisation post-installation : `mysql_secure_installation`. Ce script permet de désactiver les connexions anonymes, d'interdire la connexion à distance du compte `root`, de supprimer la base de données de test et de configurer la politique de force des mots de passe.

### Best Practices & Production Recommendations
*   **Isoler le `datadir` :** Stocker le répertoire de données sur un volume de stockage dédié (SSD NVMe de préférence) séparé du système d'exploitation principal.
*   **Utiliser des variables persistantes à chaud :** Depuis MySQL 8.0, utilisez l'instruction `SET PERSIST` pour modifier une variable globale à chaud et l'enregistrer automatiquement dans le fichier `mysqld-auto.cnf`, évitant ainsi d'avoir à éditer manuellement le fichier `my.cnf` [1].
*   **Configurer l'encodage par défaut :** S'assurer que le serveur utilise le jeu de caractères `utf8mb4` et la collation `utf8mb4_0900_ai_ci` pour un support complet des caractères Unicode et des émojis sans perte de performance.

### Common Mistakes to Avoid
*   **Laisser les configurations de mémoire par défaut :** Le paramètre `innodb_buffer_pool_size` est configuré par défaut à 128 Mo, ce qui est dérisoire. Pour un serveur dédié, il doit être configuré à environ 70-80% de la RAM disponible [2].
*   **Exécuter le processus MySQL en tant que `root` :** Le démon `mysqld` doit impérativement s'exécuter sous son propre utilisateur système restreint (`mysql`) pour des raisons évidentes de sécurité.

### Advanced Techniques
*   **Configuration automatisée via `--innodb-dedicated-server` :** Si MySQL s'exécute sur un serveur entièrement dédié, l'activation de cette variable (`innodb_dedicated_server = ON`) permet à InnoDB de calculer et d'ajuster automatiquement la taille du Buffer Pool, de la taille des fichiers Redo Log et de la mémoire de l'historique en fonction de la RAM physique détectée au démarrage [1].

### Performance, Reliability, and Security Considerations
*   **Performance :** Configurer correctement le cache de table (`table_open_cache` et `table_definition_cache`) pour éviter que MySQL ne passe son temps à ouvrir et fermer physiquement les descripteurs de fichiers de table.
*   **Fiabilité :** Activer la variable `sync_binlog = 1` et `innodb_flush_log_at_trx_commit = 1` pour garantir une durabilité maximale des transactions (configuration "Double-1" indispensable en production) [2].
*   **Sécurité :** Restreindre les privilèges d'écriture de fichiers via la variable `secure_file_priv`, en lui attribuant un répertoire spécifique (ou `NULL` pour interdire complètement les imports/exports de fichiers via SQL).

### Real-World Example
Exemple de fichier de configuration de production minimaliste `/etc/mysql/mysql.conf.d/mysqld.cnf` pour un serveur disposant de 16 Go de RAM :

```ini
[mysqld]
user            = mysql
pid-file        = /var/run/mysqld/mysqld.pid
socket          = /var/run/mysqld/mysqld.sock
port            = 3306
datadir         = /var/lib/mysql

# Sécurité
bind-address            = 127.0.0.1
local_infile            = OFF
secure_file_priv        = /var/lib/mysql-files

# Configuration Mémoire (16 Go RAM)
innodb_buffer_pool_size         = 11G # ~70% de la RAM
innodb_buffer_pool_instances    = 11  # 1 instance par Go de pool

# Durabilité et Journalisation
innodb_flush_log_at_trx_commit  = 1
sync_binlog                     = 1
innodb_redo_log_capacity        = 2G

# Encodage
character-set-server            = utf8mb4
collation-server                = utf8mb4_0900_ai_ci
```

### References
1. [Oracle - Redo Log Configuration](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html)
2. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
