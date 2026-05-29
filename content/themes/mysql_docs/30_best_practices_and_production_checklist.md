# MySQL
## Best Practices and Production Checklist

### Overview
La mise en production d'un serveur MySQL exige une validation rigoureuse de sa configuration, de sa sécurité, de sa stratégie de sauvegarde et de son architecture de haute disponibilité [1]. Ce dernier document de notre base de connaissances compile les meilleures pratiques de l'industrie sous forme d'une liste de contrôle (checklist) opérationnelle prête à l'emploi pour s'assurer que votre serveur MySQL est parfaitement optimisé, sécurisé et résilient face aux charges de travail réelles de production [1].

### Core Concepts and Terminology
*   **Production Readiness (Prêt pour la production) :** L'état d'un serveur ou d'un cluster de base de données qui a été configuré, testé, sécurisé et documenté selon les meilleurs standards de l'industrie pour supporter une charge de travail réelle sans interruption de service.
*   **Défense en profondeur (Defense in Depth) :** Approche de sécurité consistant à superposer plusieurs niveaux de protection (réseau, système, base de données, application) pour sécuriser les données [2].
*   **Performance Baseline (Ligne de base des performances) :** La mesure des performances normales du serveur (CPU, RAM, IOPS, temps de réponse) en période d'activité classique, indispensable pour détecter les anomalies futures.

### Comprehensive Production Checklist

#### 1. Configuration & Memory Tuning (InnoDB)
*   [ ] **`innodb_buffer_pool_size` :** Alloué à 70%-80% de la RAM physique disponible sur un serveur dédié [3].
*   [ ] **`innodb_buffer_pool_instances` :** Configuré à une valeur entre 8 et 16 (1 instance par Go de Buffer Pool) pour réduire la contention de threads [3].
*   [ ] **`innodb_redo_log_capacity` :** Ajusté à une valeur suffisante (ex. 2 Go à 8 Go) pour éviter les vagues de flush agressives [4].
*   [ ] **`innodb_flush_log_at_trx_commit` :** Configuré à `1` pour garantir la conformité ACID et la durabilité absolue des transactions [3].
*   [ ] **`innodb_io_capacity` :** Aligné sur les performances physiques réelles du stockage SSD (ex. 2000 à 5000 IOPS).
*   [ ] **`innodb_doublewrite` :** Activé (`ON`) pour protéger contre la corruption de pages due aux pannes de courant.

#### 2. Security & Access Control
*   [ ] **Désactivation de l'exposition publique :** `bind-address` configuré sur localhost (`127.0.0.1`) ou sur l'adresse IP du réseau privé de l'entreprise (VPC) [1].
*   [ ] **Principe du moindre privilège :** Aucun compte applicatif n'utilise l'utilisateur `root`. Des comptes dédiés sont créés avec des privilèges restreints [2].
*   [ ] **Plugin d'authentification sécurisé :** Tous les utilisateurs de production utilisent `caching_sha2_password` [5].
*   [ ] **Chiffrement en transit :** TLS/SSL activé et forcé pour toutes les connexions clientes (`require_secure_transport = ON`) [6].
*   [ ] **Politique de mots de passe :** Plugin `validate_password` activé et configuré avec des règles de complexité strictes [1].
*   [ ] **Sécurisation initiale :** L'utilitaire `mysql_secure_installation` a été exécuté pour supprimer les comptes anonymes et la base de données de test.

#### 3. Backup & Disaster Recovery (DR)
*   [ ] **Stratégie de sauvegarde physique :** Utilisation de Percona XtraBackup pour les bases de données volumineuses (> 50 Go) afin de garantir un RTO rapide [1].
*   [ ] **Sauvegardes hors site :** Les fichiers de sauvegarde sont chiffrés et exportés automatiquement vers un stockage objet cloud sécurisé (ex. AWS S3) [1].
*   [ ] **Point-In-Time Recovery (PITR) :** Les journaux binaires (`Binlogs`) sont activés avec une durée de rétention suffisante (ex. 7 à 14 jours) [1].
*   [ ] **Tests de restauration réguliers :** Un processus automatisé ou planifié teste la restauration complète des sauvegardes sur un serveur isolé au moins une fois par mois pour valider l'intégrité des données.

#### 4. Monitoring & Diagnostics
*   [ ] **Performance Schema activé :** `performance_schema = ON` configuré pour permettre des diagnostics fins sans overhead significatif [7].
*   [ ] **Slow Query Log activé :** Activé avec un seuil de tolérance raisonnable (ex. `long_query_time = 1.0` ou `2.0` secondes) [8].
*   [ ] **Monitoring externe :** Intégration avec un outil de monitoring moderne (ex. Percona Monitoring and Management - PMM, Prometheus + Grafana, Datadog) [1].
*   [ ] **Alertes critiques configurées :** Alertes actives sur l'utilisation CPU (> 85%), l'espace disque libre (< 15%), le nombre de connexions actives (> 80%) et le retard de réplication (> 30s).

#### 5. Database Schema & Query Optimization
*   [ ] **Clés primaires obligatoires :** Toutes les tables possèdent une clé primaire simple, compacte et de type entier auto-incrémenté ou UUID binaire pour optimiser l'index clustered d'InnoDB [9].
*   [ ] **Indexation sélective :** Des index appropriés sont créés sur toutes les colonnes utilisées fréquemment dans les clauses `WHERE`, `JOIN` et `ORDER BY`. Aucun index redondant ou inutilisé n'est conservé [9].
*   [ ] **Types de données compacts :** Les types de données les plus petits possibles ont été choisis pour chaque colonne afin d'économiser l'espace mémoire et disque [10].
*   [ ] **Prévention des injections SQL :** L'application utilise exclusivement des requêtes préparées ou des frameworks ORM sécurisés avec liaison de paramètres (parameter binding) [11].

### Summary of Key Parameters for `my.cnf`

Voici un exemple de fichier de configuration `my.cnf` optimisé pour un serveur dédié de production disposant de 16 Go de RAM et de disques SSD rapides :

```ini
[mysqld]
# --- Informations Générales ---
user            = mysql
pid-file        = /var/run/mysqld/mysqld.pid
socket          = /var/run/mysqld/mysqld.sock
port            = 3306
datadir         = /var/lib/mysql

# --- Sécurité & Réseau ---
bind-address             = 10.0.1.15 # IP privée du serveur
require_secure_transport = ON
max_connections          = 150 # Limite raisonnable pour éviter la saturation

# --- Optimisation Mémoire InnoDB ---
innodb_buffer_pool_size      = 12G # 75% de 16 Go de RAM
innodb_buffer_pool_instances = 12  # 1 instance par Go de pool
innodb_log_file_size         = 2G  # Capacité du Redo Log
innodb_flush_log_at_trx_commit = 1 # Sécurité ACID maximale
innodb_doublewrite           = ON
innodb_io_capacity           = 3000 # Adapté aux disques SSD

# --- Journaux & Monitoring ---
performance_schema = ON
slow_query_log     = ON
slow_query_log_file = /var/log/mysql/mysql-slow.log
long_query_time    = 1.0
log_error          = /var/log/mysql/error.log

# --- Réplication & GTID ---
server_id                = 1
log_bin                  = mysql-bin
binlog_format            = ROW
gtid_mode                = ON
enforce_gtid_consistency = ON
binlog_expire_logs_seconds = 604800 # Rétention de 7 jours
```

### References
1. [Computer.org - MySQL Security Best Practices](https://www.computer.org/publications/tech-news/trends/mysql-security-best-practices)
2. [ProxySQL - Database Security: Best Practices to Protect Your MySQL](https://proxysql.com/blog/database-security/)
3. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
4. [Oracle - Redo Log Configuration](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html)
5. [OneUptime - What Is caching_sha2_password in MySQL](https://oneuptime.com/blog/post/2026-03-31-mysql-what-is-cachingsha2password-in-mysql/view)
6. [SecureFlag - Improving the security of MySQL databases](https://blog.secureflag.com/2024/03/18/improving-security-of-mysql-databases/)
7. [Percona - Monitoring MySQL Performance: Essential Metrics and Tools](https://www.percona.com/blog/monitoring-mysql-performance-essential-metrics-and-tools/)
8. [Percona - Analyzing Slow Queries with pt-query-digest](https://www.percona.com/blog/analyzing-mysql-slow-queries-with-pt-query-digest/)
9. [Severalnines - An Overview of MySQL Database Indexing](https://severalnines.com/blog/overview-mysql-database-indexing/)
10. [MySQL RJWeb - Best Practices for Datatypes in a MySQL Schema](https://mysql.rjweb.org/doc.php/schema_best_practices_mysql)
11. [PortSwigger - SQL Injection Prevention and Prepared Statements](https://portswigger.net/web-security/sql-injection/preventing)
