# MySQL
## Backup and Recovery

### Overview
La mise en place d'une stratégie de sauvegarde et de restauration rigoureuse est l'assurance vie de toute infrastructure de base de données de production [1]. La perte de données peut survenir à la suite de défaillances matérielles, d'erreurs humaines (comme un `DROP TABLE` accidentel) ou d'attaques malveillantes. Une stratégie de sauvegarde professionnelle doit non seulement copier les données physiques, mais également garantir le respect des objectifs de temps de récupération (RTO) et de point de récupération (RPO) de l'entreprise [1].

### Core Concepts and Terminology
*   **RTO (Recovery Time Objective) :** La durée maximale admissible pour restaurer le service après un incident (combien de temps le système peut-il rester indisponible ?) [1].
*   **RPO (Recovery Point Objective) :** La quantité maximale de données que l'entreprise accepte de perdre, mesurée en temps (par exemple, perdre au maximum 1 heure de transactions) [1].
*   **Logical Backup (Sauvegarde logique) :** Extrait la structure (DDL) et les données sous forme de fichiers texte contenant des instructions SQL (`INSERT`). Exemples : `mysqldump`, `mydumper`, utilitaires de sauvegarde MySQL Shell [1].
*   **Physical Backup (Sauvegarde physique) :** Copie brute des fichiers de données réels d'InnoDB (fichiers `.ibd`, espaces de table, redo logs). Exemples : **Percona XtraBackup**, Oracle MySQL Enterprise Backup, instantanés de stockage (snapshots) [1].
*   **Point-In-Time Recovery (PITR) :** Technique permettant de restaurer la base de données à un instant précis dans le passé en combinant une sauvegarde complète et l'application séquentielle des journaux binaires (Binlogs) accumulés depuis cette sauvegarde [1].

| Type de Sauvegarde | Outil Recommandé | Vitesse de Sauvegarde | Vitesse de Restauration | Impact sur la Production |
| :--- | :--- | :--- | :--- | :--- |
| **Physique** | **Percona XtraBackup** [1] | Très rapide (copie de blocs) | Très rapide (restauration directe) | Faible (non bloquant pour InnoDB) [1]. |
| **Logique** | **mydumper** ou MySQL Shell [1] | Moyenne (multi-threads) | Lente (reconstruction SQL) | Moyen (peut causer des verrous de métadonnées). |
| **Instantané** | LVM / AWS RDS Snapshots [1] | Instantanée | Rapide (restauration de volume) | Nul (si exécuté sur une réplique). |

### Internal Architecture & Physical Backup Mechanics
L'outil de référence open source pour les sauvegardes physiques à chaud de bases de données InnoDB est **Percona XtraBackup** [1]. Son fonctionnement interne est remarquable d'ingéniosité :
1.  **Copie des fichiers de données :** XtraBackup commence à copier les fichiers de données physiques d'InnoDB (`.ibd`) de manière séquentielle. Cette copie prenant du temps, les fichiers copiés au début de l'opération deviennent inévitablement incohérents par rapport aux fichiers copiés à la fin, car des transactions continuent d'être validées en production.
2.  **Journalisation des Redo Logs :** Pour résoudre cette incohérence, un thread d'arrière-plan de XtraBackup surveille en continu le journal de transactions d'InnoDB (Redo Log) et copie toutes les modifications physiques de blocs qui surviennent pendant toute la durée de la copie des fichiers de données.
3.  **Phase de préparation (Prepare Phase) :** Lors de la restauration, XtraBackup exécute une phase de préparation locale en utilisant le moteur InnoDB intégré. Il applique les modifications du Redo Log copié sur les fichiers de données incohérents (Redo Phase) et annule les transactions non validées (Undo Phase), reconstruisant ainsi un jeu de fichiers de données parfaitement cohérent à un instant T précis.

```
[XtraBackup Start] -> [Copy .ibd files (Disk)] --------------> [Inconsistent Backup Files]
                            |                                           |
                    (Monitor & Copy Redo Logs)                          | (Prepare Phase)
                            v                                           v
                  [Copied Redo Log Data] ------------------------> [Consistent Restored DB]
```

### Common Workflows
*   **Workflow de restauration à un instant T (Point-In-Time Recovery) :**
    1.  Restaurer la dernière sauvegarde physique complète cohérente (ex. prise à minuit).
    2.  Identifier la position du GTID ou le fichier et la position du Binlog correspondant à la fin de cette sauvegarde.
    3.  Extraire les transactions du Binlog actif depuis cette position jusqu'à l'instant précis souhaité (ex. juste avant une erreur humaine à 14h15) à l'aide de l'outil `mysqlbinlog` [1] :
        ```bash
        mysqlbinlog --start-datetime="2026-05-29 00:00:00" --stop-datetime="2026-05-29 14:14:59" \
                    --read-from-remote-server --host=master_ip -u user -p mysql-bin.000123 > pitr_recovery.sql
        ```
    4.  Appliquer le fichier SQL résultant sur l'instance restaurée pour rejouer les transactions manquantes.

### Best Practices & Production Recommendations
*   **Privilégier les sauvegardes physiques pour les bases de données volumineuses :** Au-delà de 50 Go de données, les sauvegardes logiques deviennent trop lentes à restaurer (RTO trop élevé). Utilisez Percona XtraBackup pour garantir des restaurations physiques ultra-rapides [1].
*   **Exécuter les sauvegardes sur les répliques de lecture :** Pour éliminer tout impact de performance sur le serveur primaire de production, configurez et exécutez vos tâches de sauvegarde régulières sur un serveur réplique dédié [1].
*   **Tester régulièrement le processus de restauration :** Une sauvegarde n'a de valeur que si elle peut être restaurée avec succès. Automatisez une tâche hebdomadaire de restauration de vos sauvegardes sur un serveur de test isolé pour valider l'intégrité des fichiers et mesurer le RTO réel.

### Common Mistakes to Avoid
*   **Stocker les sauvegardes sur le même serveur physique :** Conserver les fichiers de sauvegarde sur les mêmes disques ou le même serveur que le `datadir` actif de production. En cas de panne matérielle du serveur, les données actives et les sauvegardes seront perdues simultanément [1]. Exportez systématiquement vos sauvegardes vers un stockage objet hors site (ex. AWS S3, Google Cloud Storage) [1].
*   **Négliger la conservation des Binlogs :** Configurer une durée de rétention des Binlogs (`binlog_expire_logs_seconds`) trop courte (ex. moins de 24 heures), ce qui empêche d'effectuer un Point-In-Time Recovery si un incident survenu le week-end n'est détecté que le lundi matin.

### Advanced Techniques
*   **Sauvegardes incrémentales physiques :** Percona XtraBackup permet de réaliser des sauvegardes incrémentales en ne copiant que les pages de données InnoDB ayant été modifiées depuis la dernière sauvegarde complète (mesuré grâce au numéro LSN de chaque page), réduisant drastiquement l'espace de stockage et la bande passante réseau nécessaires pour les sauvegardes quotidiennes [1].

### Performance, Reliability, and Security Considerations
*   **Performance :** Utiliser l'option `--parallel` de XtraBackup pour copier les fichiers en utilisant plusieurs threads CPU simultanément, optimisant l'utilisation de la bande passante du stockage SSD [1].
*   **Fiabilité :** Conserver des copies de sauvegarde immuables (Write-Once-Read-Many - WORM) protégées contre les ransomwares.
*   **Sécurité :** Chiffrer systématiquement vos fichiers de sauvegarde lors de leur génération (via l'option `--encrypt` de XtraBackup) avant de les transférer sur le réseau ou de les stocker dans le cloud [1].

### Real-World Example
Script de sauvegarde physique à chaud automatisé avec Percona XtraBackup :

```bash
#!/bin/bash
# Script de sauvegarde physique InnoDB
BACKUP_DIR="/var/backups/mysql/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Exécuter la sauvegarde physique à chaud
xtrabackup --backup \
    --target-dir="$BACKUP_DIR" \
    --user=backup_user \
    --password=secure_password \
    --parallel=4

# Préparer la sauvegarde pour la rendre immédiatement restaurable (cohérente)
xtrabackup --prepare --target-dir="$BACKUP_DIR"

echo "Sauvegarde physique cohérente créée dans : $BACKUP_DIR"
```

### References
1. [Percona - MySQL Backup and Recovery Best Practices](https://www.percona.com/blog/mysql-backup-and-recovery-best-practices/)
