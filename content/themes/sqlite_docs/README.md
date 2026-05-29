# Documentation SQLite — Base de Connaissances Complète

**Auteur** : Manus AI  
**Date** : Mai 2026  
**Version SQLite de référence** : 3.45+ (avec support JSONB, tables STRICT, FTS5)

---

Cette base de documentation couvre l'intégralité de l'écosystème SQLite en 30 documents Markdown structurés, depuis les fondamentaux théoriques jusqu'aux stratégies de déploiement en production. Chaque document est autonome, cité avec des sources officielles, et organisé selon une structure homogène (Overview, Core Concepts, Mécanismes internes, Bonnes pratiques, Erreurs courantes, Références).

---

## Table des Matières

### Fondamentaux et Architecture

| # | Titre | Description |
| :--- | :--- | :--- |
| 01 | [Introduction and Fundamentals](01_introduction_and_fundamentals.md) | Vue d'ensemble, philosophie de conception, architecture de haut niveau et workflows fondamentaux. |
| 02 | [SQLite Architecture](02_sqlite_architecture.md) | Analyse détaillée des composants internes : Tokenizer, Parser, VDBE, B-Tree, Pager, VFS. |
| 03 | [Installation and Environment Setup](03_installation_and_environment_setup.md) | Installation CLI, intégration de l'amalgame C, drapeaux de compilation et configuration initiale. |

### Stockage, Types et Schéma

| # | Titre | Description |
| :--- | :--- | :--- |
| 04 | [Database Files and Storage Model](04_database_files_and_storage_model.md) | Structure physique du fichier, en-tête de 100 octets, types de pages, Freelist et verrouillage. |
| 05 | [Data Types and Type Affinity System](05_data_types_and_type_affinity_system.md) | Manifest Typing, 5 classes de stockage, 5 affinités de type, tables STRICT. |
| 06 | [Tables, Rows, and Schema Design](06_tables_rows_and_schema_design.md) | rowid, INTEGER PRIMARY KEY, WITHOUT ROWID, format d'enregistrement binaire. |

### Langage SQL et Optimisation

| # | Titre | Description |
| :--- | :--- | :--- |
| 07 | [SQL Support and Query Language](07_sql_support_and_query_language.md) | Dialecte SQL, CTE récursifs, fonctions de fenêtrage, UPSERT, colonnes générées. |
| 08 | [Indexes and Indexing Strategies](08_indexes_and_indexing_strategies.md) | Index composites, couvrants, partiels, sur expressions, stratégies d'indexation. |
| 09 | [Query Planner and Query Optimization](09_query_planner_and_query_optimization.md) | NGQP, ANALYZE, EXPLAIN QUERY PLAN, PRAGMA optimize, forçage d'index. |

### Transactions et Concurrence

| # | Titre | Description |
| :--- | :--- | :--- |
| 10 | [Transactions and ACID Guarantees](10_transactions_and_acid_guarantees.md) | Protocole d'atomic commit, Rollback Journal, récupération après crash, SAVEPOINT. |
| 11 | [Locking and Concurrency Model](11_locking_and_concurrency_model.md) | 5 états de verrouillage, verrous POSIX/Windows, BEGIN IMMEDIATE, busy_timeout. |
| 12 | [WAL Mode (Write-Ahead Logging)](12_wal_mode_write_ahead_logging.md) | Fonctionnement du WAL, End Mark, WAL-Index, Checkpointing, synchronous=NORMAL. |

### Mémoire, Format Physique et Fonctionnalités Avancées

| # | Titre | Description |
| :--- | :--- | :--- |
| 13 | [Memory Management and Caching](13_memory_management_and_caching.md) | Cache de pages, PCache, Memory-Mapped I/O, cache partagé, cache spill. |
| 14 | [File Format Internals](14_file_format_internals.md) | Structure binaire des pages B-Tree, cellules, varints, pages de débordement. |
| 15 | [Views, Triggers, and Constraints](15_views_triggers_and_constraints.md) | Vues, déclencheurs BEFORE/AFTER/INSTEAD OF, contraintes CHECK, FOREIGN KEY. |
| 16 | [Virtual Tables and External Data Integration](16_virtual_tables_and_external_data_integration.md) | API de tables virtuelles, xBestIndex, xFilter, modules FTS5, R-Tree, DBSTAT. |

### Extensions et Fonctionnalités Modernes

| # | Titre | Description |
| :--- | :--- | :--- |
| 17 | [FTS5 (Full-Text Search)](17_fts5_full_text_search.md) | Tokenizers, index inversé, BM25, tables de contenu externe, highlight/snippet. |
| 18 | [JSON Support and JSONB](18_json_support_and_jsonb.md) | Opérateurs -> et ->>, JSONB binaire, index sur expressions JSON, json_each. |
| 19 | [Extensions and Runtime Loading](19_extensions_and_runtime_loading.md) | Compilation d'extensions C, chargement dynamique, sécurisation, extensions statiques. |
| 20 | [Backup, Restore, and Disaster Recovery](20_backup_restore_and_disaster_recovery.md) | API de sauvegarde en ligne, CLI .backup, integrity_check, commande .recover. |

### Sécurité et Performance

| # | Titre | Description |
| :--- | :--- | :--- |
| 21 | [Security and Threat Modeling](21_security_and_threat_modeling.md) | Injection SQL, TRUSTED_SCHEMA, chiffrement SQLCipher, limites de ressources. |
| 22 | [Performance Tuning and Benchmarking](22_performance_tuning_and_benchmarking.md) | PRAGMA WAL/synchronous/cache_size/mmap_size, piège de l'auto-commit, VACUUM. |

### Déploiement par Plateforme

| # | Titre | Description |
| :--- | :--- | :--- |
| 23 | [SQLite on Mobile (iOS and Android)](23_sqlite_on_mobile_ios_and_android.md) | Core Data, Room, SQLCipher, gestion du cycle de vie, migrations de schémas. |
| 24 | [SQLite on Desktop (Windows, macOS, Linux)](24_sqlite_on_desktop_windows_macos_linux.md) | Format de fichier d'application, Electron, Qt, .NET, user_version, VACUUM. |
| 25 | [SQLite in Embedded and IoT Systems](25_sqlite_in_embedded_and_iot_systems.md) | Minimisation de l'empreinte, wear leveling, résilience aux pannes, RTOS. |

### Développement et Écosystème

| # | Titre | Description |
| :--- | :--- | :--- |
| 26 | [Application Development and API Best Practices](26_application_development_and_api_best_practices.md) | Cycle de vie de l'API C, prepare/bind/step/finalize, gestion des erreurs, RAII. |
| 27 | [Language Drivers and Ecosystem](27_language_drivers_and_ecosystem.md) | Python, Node.js, Rust, Go, ORM, pool de connexions, compilation bundled. |
| 28 | [Monitoring, Diagnostics, and Troubleshooting](28_monitoring_diagnostics_and_troubleshooting.md) | Codes d'erreur étendus, Trace API, dbstat, SQLITE_BUSY, SQLITE_CORRUPT. |

### Production et Synthèse

| # | Titre | Description |
| :--- | :--- | :--- |
| 29 | [Production Deployment and Serverless SQLite](29_production_deployment_and_serverless_sqlite.md) | Single-server, Litestream, LiteFS, Turso/libSQL, Cloudflare D1. |
| 30 | [Best Practices and Anti-Patterns](30_best_practices_and_anti_patterns.md) | Synthèse des bonnes pratiques et des anti-patterns à éviter absolument. |

---

## Sources Officielles de Référence

L'ensemble de cette documentation est basé sur les sources officielles suivantes :

| Source | URL |
| :--- | :--- |
| Documentation officielle SQLite | https://sqlite.org/docs.html |
| Architecture de SQLite | https://sqlite.org/arch.html |
| Format de fichier SQLite | https://sqlite.org/fileformat.html |
| Write-Ahead Logging | https://sqlite.org/wal.html |
| Verrouillage et Concurrence | https://sqlite.org/lockingv3.html |
| Planificateur de requêtes | https://sqlite.org/queryplanner.html |
| Types de données | https://sqlite.org/datatype3.html |
| Extension FTS5 | https://sqlite.org/fts5.html |
| Fonctions JSON | https://sqlite.org/json1.html |
| Sécurité (Dark Arts) | https://sqlite.org/security.html |
| API de sauvegarde en ligne | https://sqlite.org/backup.html |
| Tables virtuelles | https://sqlite.org/vtab.html |
| Usages appropriés | https://sqlite.org/whentouse.html |
