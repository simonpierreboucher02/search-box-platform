# MySQL
## Scaling and Read/Write Splitting

### Overview
Lorsque la charge de travail d'une application web augmente, un serveur de base de données MySQL unique finit par saturer ses ressources matérielles (CPU, RAM, I/O disque) [1]. Pour soutenir la croissance de l'activité, il devient nécessaire de déployer des stratégies de scaling horizontal. La méthode la plus courante et la plus efficace consiste à séparer les flux d'écriture et de lecture (Read/Write Splitting), en dirigeant les écritures vers un serveur primaire unique et en répartissant les lectures sur plusieurs serveurs répliques [1].

### Core Concepts and Terminology
*   **Vertical Scaling (Scaling vertical / Scale-up) :** Augmenter les ressources physiques d'un serveur existant (ajouter de la RAM, des cœurs CPU ou migrer vers un stockage SSD plus rapide) [1]. Limité par des contraintes physiques et budgétaires.
*   **Horizontal Scaling (Scaling horizontal / Scale-out) :** Ajouter de nouveaux serveurs MySQL à la topologie pour répartir la charge de travail globale [1].
*   **Read/Write Splitting (Séparation Lecture/Écriture) :** Technique d'architecture consistant à identifier la nature de chaque requête SQL pour envoyer les écritures vers l'instance primaire et les lectures vers les instances secondaires (répliques) [1].
*   **Database Proxy (Proxy de base de données) :** Un middleware d'aiguillage réseau qui s'interpose entre l'application et la topologie MySQL pour gérer automatiquement la répartition de charge, le pooling de connexions et le failover (ex. **ProxySQL**, MySQL Router) [2].

| Approche de Routage | Implémentation | Avantage Majeur | Limite / Inconvénient |
| :--- | :--- | :--- | :--- |
| **Routage applicatif** | Géré directement dans le code de l'application. | Aucun composant d'infrastructure supplémentaire à maintenir. | Complexifie le code, difficile à maintenir lors des changements de topologie. |
| **Proxy dédié (ProxySQL)** | Middleware d'aiguillage réseau intelligent [2]. | Routage transparent, pooling de connexions, mise en cache [2]. | Ajoute un saut réseau supplémentaire (négligeable si bien configuré). |
| **MySQL Router** | Composant officiel de l'InnoDB Cluster [3]. | Intégration native parfaite, failover ultra-rapide [3]. | Moins de fonctionnalités de routage avancées que ProxySQL. |

### Internal Architecture & ProxySQL Mechanics
L'outil de référence open source pour le scaling horizontal de MySQL est **ProxySQL** [2]. Son architecture interne est conçue pour supporter des charges de travail extrêmes :
1.  **Aiguillage basé sur des règles (Rule-Based Routing) :** ProxySQL analyse le texte des requêtes SQL entrantes à l'aide d'un moteur de regex ultra-rapide en mémoire vive. Il associe ensuite chaque requête à un groupe de serveurs (Hostgroup) cible. Par exemple, une règle configure l'envoi de toutes les requêtes commençant par `SELECT` vers le groupe de répliques (Hostgroup 10), tandis que toutes les autres requêtes (écritures) sont dirigées vers le groupe primaire (Hostgroup 20) [2].
2.  **Gestion de la cohérence de lecture (Read-After-Write Consistency) :** L'un des défis majeurs de la séparation lecture/écriture est le retard de réplication (replication lag). Si un utilisateur modifie son profil (écriture sur le primaire) puis recharge immédiatement sa page (lecture sur une réplique en retard), il ne verra pas ses modifications. ProxySQL et les proxies intelligents permettent de configurer des règles pour router temporairement les lectures d'un utilisateur vers le primaire immédiatement après une écriture de sa part, garantissant ainsi une expérience utilisateur cohérente.

```
[Application] -> [ProxySQL (Port 6033)]
                     | (Query Analysis & Routing Rules)
         +-----------+-----------+
         | (Writes / SELECT FOR UPDATE) | (SELECT Reads)
         v                       v
[Primary Server (Hostgroup 10)] [Read Replica 1 (Hostgroup 20)] <-> [Read Replica 2]
```

### Common Workflows
*   **Workflow de configuration de ProxySQL pour le Read/Write Splitting :**
    1.  Déclarer les serveurs MySQL de la topologie dans ProxySQL (table `mysql_servers`).
    2.  Définir les groupes de serveurs (Hostgroup 10 pour le primaire, Hostgroup 20 pour les répliques).
    3.  Créer les règles de routage SQL (table `mysql_query_rules`) :
        ```sql
        -- Règle 1 : Envoyer les SELECT de verrouillage vers le primaire (Hostgroup 10)
        INSERT INTO mysql_query_rules (rule_id, active, match_pattern, destination_hostgroup, apply) 
        VALUES (1, 1, '^SELECT .* FOR UPDATE', 10, 1);

        -- Règle 2 : Envoyer tous les autres SELECT vers les répliques (Hostgroup 20)
        INSERT INTO mysql_query_rules (rule_id, active, match_pattern, destination_hostgroup, apply) 
        VALUES (2, 1, '^SELECT', 20, 1);
        ```
    4.  Charger la configuration en mémoire d'exécution : `LOAD MYSQL QUERY RULES TO RUNTIME; SAVE MYSQL QUERY RULES TO DISK;`.

### Best Practices & Production Recommendations
*   **Utiliser ProxySQL en production :** Pour les architectures de scaling complexes, ProxySQL s'impose comme le choix incontournable. Il offre des fonctionnalités d'aiguillage, de mise en cache de requêtes en mémoire vive, de limitation de débit (rate limiting) et de pooling de connexions extrêmement avancées [2].
*   **Gérer le retard de réplication de manière proactive :** Ne lisez jamais de données hautement critiques (comme les soldes bancaires ou les étapes de validation de paniers d'achat) sur des répliques de lecture asynchrones. Forcez ces requêtes spécifiques à s'exécuter sur le serveur primaire (par exemple, en utilisant des commentaires SQL spécifiques ou des règles de routage dédiées).
*   **Surveiller l'état de santé des serveurs depuis le proxy :** Configurez le module de monitoring interne de ProxySQL pour qu'il vérifie continuellement l'état de santé des instances MySQL et ajuste automatiquement le routage en excluant instantanément tout serveur réplique défaillant ou présentant un retard de réplication excessif.

### Common Mistakes to Avoid
*   **Envoyer des requêtes d'écriture vers des répliques en lecture seule :** Configurer incorrectement les règles de routage, ce qui entraîne l'envoi de requêtes `INSERT` ou `UPDATE` vers des serveurs secondaires configurés en `super_read_only = ON`, provoquant des erreurs bloquantes pour l'application.
*   **Ignorer la surcharge de connexions réseau :** Laisser chaque instance d'application web ouvrir des centaines de connexions directes vers le serveur MySQL primaire. Utilisez ProxySQL comme un multiplexeur de connexions pour regrouper des milliers de connexions clientes virtuelles au sein d'un pool stable de quelques dizaines de connexions physiques réelles vers MySQL.

### Advanced Techniques
*   **Query Caching au niveau du Proxy :** ProxySQL permet de mettre en cache le résultat de requêtes `SELECT` fréquentes et coûteuses directement au niveau du proxy (en mémoire RAM), sans solliciter le serveur MySQL. C'est une technique extrêmement puissante pour soulager instantanément une base de données saturée lors d'un pic de trafic soudain :
    ```sql
    -- Mettre en cache la requête de configuration globale pendant 60 secondes
    INSERT INTO mysql_query_rules (rule_id, active, match_pattern, cache_ttl, apply) 
    VALUES (3, 1, '^SELECT \* FROM global_settings', 60000, 1);
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** Le multiplexage de connexions de ProxySQL réduit drastiquement la consommation de mémoire vive et de CPU sur le serveur MySQL principal.
*   **Fiabilité :** Déployer au moins deux instances de ProxySQL hautement disponibles (configurées avec Keepalived ou un Load Balancer cloud) pour éviter que le proxy ne devienne lui-même un point de défaillance unique (SPOF).
*   **Sécurité :** ProxySQL permet de masquer l'architecture réseau réelle de vos serveurs MySQL. Les applications web se connectent uniquement au proxy, qui est le seul autorisé à communiquer avec les serveurs de bases de données physiques au sein du réseau privé.

### Real-World Example
Analyse de l'état de santé et de la répartition de charge des serveurs MySQL gérés par ProxySQL :

```sql
-- Se connecter à l'interface d'administration de ProxySQL (Port 6032)
-- mysql -u admin -p -h 127.0.0.1 -P 6032

-- Vérifier l'état de santé des serveurs MySQL configurés
SELECT hostgroup, hostname, port, status, Queries 
FROM monitor.mysql_server_status;

-- Le statut doit afficher 'ONLINE' pour tous les serveurs actifs.
-- La colonne 'Queries' permet de vérifier la répartition réelle du trafic entre le primaire et les répliques.
```

### References
1. [OneUptime - MySQL Schema Design Best Practices](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-schema-design-best-practices/view)
2. [ProxySQL - Read/Write Split with ProxySQL](https://proxysql.com/blog/configure-read-write-split/)
3. [Oracle - MySQL Router Overview](https://dev.mysql.com/doc/mysql-router/8.0/en/mysql-router-introduction.html)
