# MySQL
## High Availability Architectures

### Overview
La haute disponibilité (HA) est une exigence critique pour les bases de données d'entreprise, visant à garantir la continuité de service et à minimiser les temps d'arrêt non planifiés [1]. Dans l'écosystème MySQL, l'évolution technologique a conduit au développement de solutions natives robustes basées sur le consensus distribué, éliminant les points de défaillance uniques et automatisant le processus complexe de détection de panne et de basculement (failover) [1].

### Core Concepts and Terminology
*   **Group Replication (Réplication de groupe) :** Une technologie de réplication synchrone virtuelle basée sur le protocole de consensus Paxos, permettant à un ensemble de serveurs MySQL de coordonner automatiquement la validation des transactions pour garantir la cohérence globale [2].
*   **InnoDB Cluster :** La solution de haute disponibilité clé en main d'Oracle. Elle combine trois composants natifs : MySQL Group Replication (pour la réplication et le consensus), MySQL Shell (pour l'administration et le déploiement) et MySQL Router (pour l'aiguillage du trafic applicatif) [1].
*   **MySQL Router :** Un middleware léger qui s'interpose entre l'application et l'InnoDB Cluster, chargé de diriger automatiquement les requêtes d'écriture vers le serveur primaire actif et de répartir les requêtes de lecture sur les serveurs secondaires [3].
*   **Split-Brain (Cerveau séparé) :** Une situation critique dans les systèmes distribués où un réseau coupé isole des nœuds, créant potentiellement deux serveurs primaires actifs simultanément, ce qui corrompt irrémédiablement les données. Évité dans MySQL grâce à la règle de la majorité absolue (Quorum) [2].

| Solution HA | Mécanisme de Réplication | Détection et Failover | Avantage Majeur | Limite / Complexité |
| :--- | :--- | :--- | :--- | :--- |
| **InnoDB Cluster** | Synchrone virtuelle (Group Replication) [1]. | Automatique et natif (Paxos) [1]. | Cohérence absolue, pas de perte de données [1]. | Nécessite au moins 3 nœuds, sensible à la latence réseau [1]. |
| **Replication + Orchestrateur (ex. Orchestrator)** | Asynchrone ou Semi-synchrone. | Externe (script ou outil tiers). | Flexible, supporte des topologies complexes et géodistribuées. | Risque de perte de données (si asynchrone), complexité d'intégration. |
| **Galera Cluster** | Synchrone (Multi-master). | Automatique (Consensus). | Écritures possibles sur tous les nœuds. | Verrous de certification complexes sous forte charge d'écriture. |

### Internal Architecture & Consensus Mechanism
L'architecture de **MySQL Group Replication** repose sur un mécanisme de réplication synchrone virtuelle (virtually synchronous replication) :
1.  **Validation locale :** Lorsqu'une transaction d'écriture est soumise sur un nœud du groupe, elle est traitée localement en mémoire [2].
2.  **Consensus global (Paxos) :** Avant d'autoriser la validation (`COMMIT`), le nœud diffuse les modifications (write sets) à l'ensemble des membres du groupe via le protocole Paxos [2].
3.  **Certification :** Chaque nœud du groupe compare de manière indépendante les write sets reçus avec les transactions en cours pour détecter d'éventuels conflits de verrous. Si la majorité absolue des nœuds valide la transaction (Quorum), celle-ci est validée simultanément sur tous les membres, garantissant l'absence de divergence de données [2].

```
[Application] -> [MySQL Router] -> [Primary Node (Write/Read)]
                        | (Paxos Consensus)
                        v
         [Secondary Node 1] <-> [Secondary Node 2] (Read-Only)
```

### Common Workflows
*   **Workflow d'administration d'un InnoDB Cluster via MySQL Shell :**
    1.  Se connecter à l'instance primaire via MySQL Shell : `mysqlsh --uri root@node1:3306`.
    2.  Initialiser le cluster :
        ```javascript
        dba.createCluster('prodCluster');
        ```
    3.  Ajouter les autres nœuds à la topologie HA :
        ```javascript
        var cluster = dba.getCluster('prodCluster');
        cluster.addInstance('root@node2:3306');
        cluster.addInstance('root@node3:3306');
        ```
    4.  Vérifier l'état de santé du groupe :
        ```javascript
        cluster.status();
        ```

### Best Practices & Production Recommendations
*   **Déployer au moins 3 nœuds physiques :** Pour garantir la tolérance aux pannes et le calcul du quorum Paxos, un InnoDB Cluster exige un nombre impair de nœuds, avec un minimum de 3 serveurs (permettant de tolérer la perte d'un nœud) [1].
*   **Limiter la latence réseau entre les nœuds :** Group Replication exigeant un consensus réseau pour chaque validation de transaction d'écriture, assurez-vous que les serveurs du groupe sont interconnectés via un réseau local (LAN) à très faible latence (de préférence < 2ms). Pour les architectures multi-régions, utilisez des topologies hybrides combinant InnoDB Cluster localement et réplication asynchrone classique entre régions.
*   **Configurer MySQL Router sur les serveurs d'application :** Installer et exécuter MySQL Router localement sur chaque serveur d'application web pour minimiser la latence d'aiguillage et sécuriser la connectivité vers le cluster [3].

### Common Mistakes to Avoid
*   **Ignorer les contraintes de Group Replication :** Tenter d'ajouter à un InnoDB Cluster des tables ne possédant pas de clé primaire explicite. Group Replication exige impérativement des clés primaires sur toutes les tables pour pouvoir calculer les conflits de certification Paxos [2].
*   **Laisser un nœud isolé actif :** En cas de coupure réseau, tenter de forcer manuellement des écritures sur un nœud isolé n'ayant plus accès à la majorité du groupe. Cela provoquera des divergences massives lors de la reconnexion. Laissez le protocole de consensus désactiver automatiquement le nœud en le passant en mode `OFFLINE` ou `ERROR`.

### Advanced Techniques
*   **Multi-Primary Mode vs Single-Primary Mode :**
    *   *Single-Primary (Recommandé) :* Un seul nœud accepte les écritures, les autres sont en lecture seule. Sécurité maximale, évite les conflits de certification [2].
    *   *Multi-Primary :* Tous les nœuds acceptent les écritures simultanément. Utile pour certains cas d'usage spécifiques, mais augmente le risque de rejets de transactions lors de la phase de certification si plusieurs clients modifient les mêmes lignes au même moment [2].

### Performance, Reliability, and Security Considerations
*   **Performance :** L'activation du cache d'écriture réseau de Group Replication (`group_replication_compression_threshold`) permet de compresser les write sets volumineux avant leur diffusion sur le réseau, optimisant la bande passante.
*   **Fiabilité :** L'intégration native de MySQL Router assure un basculement transparent pour l'application en moins de 5 secondes lors de la perte du serveur primaire, sans aucune intervention humaine [3].
*   **Sécurité :** Chiffrer obligatoirement le trafic de consensus interne de Group Replication via SSL/TLS (`group_replication_ssl_mode = REQUIRED`) pour protéger les données en transit entre les nœuds du cluster.

### Real-World Example
Vérification de l'état de synchronisation et du rôle de chaque nœud au sein d'un InnoDB Cluster :

```sql
-- Query Performance Schema pour vérifier l'état du groupe de réplication
SELECT MEMBER_HOST, MEMBER_PORT, MEMBER_STATE, MEMBER_ROLE 
FROM performance_schema.replication_group_members;

-- Résultat attendu pour un cluster sain :
-- node1 | 3306 | ONLINE | PRIMARY
-- node2 | 3306 | ONLINE | SECONDARY
-- node3 | 3306 | ONLINE | SECONDARY
```

### References
1. [Oracle - InnoDB Cluster Introduction](https://dev.mysql.com/doc/refman/9.0/en/mysql-innodb-cluster-introduction.html)
2. [Oracle - Group Replication](https://dev.mysql.com/doc/en/group-replication.html)
3. [StackExchange - Configuring High Availability for MySQL Router](https://dba.stackexchange.com/questions/331575/configuring-high-availability-for-mysql-router-in-a-mysql-innodb-cluster)
