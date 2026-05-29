# Redis
## Redis Sentinel

### 1. Overview & Introduction historique/conceptuelle

Redis Sentinel est la solution officielle de haute disponibilité pour les déploiements Redis qui n'utilisent pas Redis Cluster. Il s'agit d'un système distribué conçu pour gérer des instances Redis, offrant des fonctionnalités essentielles telles que la surveillance, la notification, le basculement automatique (failover) et la fourniture de configuration aux clients. L'objectif principal de Sentinel est d'assurer que les instances Redis continuent de fonctionner sans interruption majeure, même en cas de défaillance du nœud maître.

Historiquement, Redis Sentinel a évolué pour devenir plus robuste. La version actuelle, connue sous le nom de Sentinel 2, est une réécriture complète de l'implémentation initiale. Elle utilise des algorithmes plus fiables et plus simples à prédire. Cette version stable est incluse depuis Redis 2.8, remplaçant la version 1 (livrée avec Redis 2.6) qui est désormais obsolète et ne doit plus être utilisée [1].

Un déploiement Sentinel typique implique plusieurs processus Sentinel coopérant ensemble. Cette architecture distribuée est cruciale pour la fiabilité du système. La détection des pannes n'est confirmée que lorsque plusieurs Sentinels s'accordent sur l'indisponibilité d'un maître, ce qui réduit considérablement la probabilité de faux positifs. De plus, le système reste opérationnel même si certains processus Sentinel échouent, évitant ainsi que le système de haute disponibilité ne devienne lui-même un point de défaillance unique [1].

### 2. Core concepts & Terminology

Pour comprendre le fonctionnement de Redis Sentinel, il est essentiel de maîtriser les concepts et la terminologie suivants :

| Terme | Description |
| :--- | :--- |
| **Master** | L'instance Redis principale qui accepte les opérations de lecture et d'écriture. Sentinel surveille ce nœud pour détecter toute défaillance. |
| **Replica** | Une instance Redis configurée pour répliquer les données du Master. En cas de défaillance du Master, Sentinel peut promouvoir un Replica au rôle de Master. |
| **Quorum** | Le nombre minimum de processus Sentinel qui doivent s'accorder sur le fait qu'un Master est injoignable pour le marquer comme défaillant (état ODOWN) et initier un basculement. |
| **SDOWN (Subjectively Down)** | Un état indiquant qu'une instance Redis est considérée comme indisponible par un seul processus Sentinel (par exemple, pas de réponse au PING pendant un temps défini). |
| **ODOWN (Objectively Down)** | Un état atteint lorsque le nombre de Sentinels défini par le Quorum s'accorde sur le fait qu'un Master est en état SDOWN. Cet état déclenche le processus de basculement. |
| **Configuration Epoch** | Un numéro de version unique attribué à chaque configuration de basculement. Il garantit que chaque Sentinel utilise une version différente et que la configuration avec le numéro le plus élevé prévaut. |
| **Leader Election** | Le processus par lequel les Sentinels choisissent l'un d'entre eux pour orchestrer le basculement. Une majorité stricte de tous les Sentinels est requise pour autoriser un Leader. |
| **TILT Mode** | Un mode de protection dans lequel Sentinel entre s'il détecte des anomalies temporelles (ex: saut dans le temps de l'horloge système). Dans ce mode, Sentinel continue de surveiller mais cesse d'agir ou de voter. |

### 3. Internal mechanisms & Data structure internals

Redis Sentinel fonctionne comme un processus Redis spécialisé. Il n'utilise pas les structures de données de stockage de clés (comme les dictionnaires, ziplists ou skiplists) de la même manière qu'une instance Redis standard, car son rôle n'est pas de stocker des données utilisateur. Au lieu de cela, Sentinel maintient en mémoire un état distribué des instances qu'il surveille.

**Découverte automatique (Auto-discovery) :**
Sentinel utilise les capacités Pub/Sub de Redis pour découvrir automatiquement les autres Sentinels et les Replicas. Chaque Sentinel publie périodiquement (toutes les deux secondes) un message "hello" sur le canal `__sentinel__:hello` de chaque Master et Replica surveillé. Ce message contient son adresse IP, son port et son identifiant unique (runid). En s'abonnant à ce même canal, les Sentinels découvrent leurs pairs. De même, Sentinel interroge régulièrement le Master via la commande `INFO` pour découvrir la liste dynamique des Replicas attachés [1].

**Mécanisme de basculement (Failover) :**
Le processus de basculement est une machine à états complexe. Lorsqu'un Master est déclaré ODOWN, les Sentinels votent pour élire un Leader. Ce Leader sélectionne ensuite le meilleur Replica à promouvoir. La sélection est basée sur plusieurs critères : le temps de déconnexion du Master, la priorité du Replica (`replica-priority`), l'offset de réplication (le Replica ayant les données les plus récentes est préféré), et enfin le Run ID en cas d'égalité. Une fois sélectionné, le Leader envoie la commande `REPLICAOF NO ONE` au Replica choisi, puis reconfigure les autres Replicas pour qu'ils pointent vers le nouveau Master [1].

**Propagation de la configuration :**
Sentinel utilise un système de "Configuration Epochs" pour garantir la cohérence. Lorsqu'un basculement réussit, le Leader diffuse la nouvelle configuration avec un numéro d'Epoch incrémenté. Les autres Sentinels, voyant une configuration avec un Epoch supérieur au leur, mettent à jour leur état interne. Ce mécanisme garantit que le système converge vers la configuration la plus récente, même en cas de partitions réseau [1].

### 4. Memory behavior & Network behavior

**Comportement mémoire :**
L'empreinte mémoire d'un processus Sentinel est généralement très faible par rapport à une instance Redis de données. Il ne stocke que des métadonnées sur les instances surveillées (adresses, états, timers, configurations). Il n'y a pas de structures de données complexes liées au stockage de clés. La mémoire est principalement consommée par les connexions réseau maintenues avec les instances Redis et les autres Sentinels.

**Comportement réseau :**
Le comportement réseau de Sentinel est intensif en termes de connexions mais léger en termes de bande passante. Sentinel maintient deux types de connexions avec chaque instance Redis (Master et Replicas) :
1.  **Une connexion de commande :** Utilisée pour envoyer des commandes comme `PING`, `INFO`, et pour reconfigurer l'instance lors d'un basculement.
2.  **Une connexion Pub/Sub :** Utilisée pour s'abonner au canal `__sentinel__:hello` pour la découverte automatique.

Sentinel envoie des requêtes `PING` fréquentes (par défaut chaque seconde) pour vérifier la vivacité des instances. La latence réseau et les partitions sont des facteurs critiques. Si un Sentinel est isolé dans une partition réseau minoritaire, il ne pourra pas initier de basculement, car il ne pourra pas obtenir l'autorisation de la majorité des Sentinels [1].

### 5. Common workflows & Advanced techniques

**Configuration de base :**
Un workflow typique commence par la configuration du fichier `sentinel.conf`. Il est impératif de définir le Master à surveiller et le Quorum.

```text
sentinel monitor mymaster 127.0.0.1 6379 2
sentinel down-after-milliseconds mymaster 5000
sentinel failover-timeout mymaster 60000
sentinel parallel-syncs mymaster 1
```

Dans cet exemple, Sentinel surveille un Master nommé `mymaster`. Le Quorum est de 2. Le paramètre `down-after-milliseconds` définit le temps (5 secondes) avant qu'une instance ne soit considérée en SDOWN. `parallel-syncs` limite le nombre de Replicas qui se synchronisent simultanément avec le nouveau Master après un basculement, évitant ainsi de surcharger le nouveau Master [1].

**Reconfiguration à l'exécution :**
Sentinel permet de modifier sa configuration sans redémarrage via l'API. Par exemple, pour changer le Quorum d'un Master :

```text
SENTINEL SET mymaster quorum 3
```

Pour ajouter un nouveau Master à surveiller dynamiquement :

```text
SENTINEL MONITOR newmaster 192.168.1.50 6379 2
```

**Interaction avec les clients :**
Les clients Redis modernes intègrent le support Sentinel. Au lieu de se connecter directement à un Master, le client se connecte aux Sentinels et demande l'adresse du Master actuel pour un service donné :

```text
SENTINEL get-master-addr-by-name mymaster
```

Le client doit ensuite vérifier le rôle de l'instance retournée avec la commande `ROLE` et s'abonner aux événements Sentinel (via Pub/Sub) pour être notifié des changements de topologie (ex: événement `+switch-master`) [2].

### 6. Real-world examples & Production recommendations

**Déploiement recommandé :**
La recommandation absolue pour la production est de déployer au moins trois instances Sentinel sur trois machines physiques ou zones de disponibilité distinctes. Un déploiement à deux Sentinels est un anti-pattern dangereux : si la machine hébergeant le Master et un Sentinel tombe en panne, le Sentinel restant ne pourra jamais atteindre la majorité requise pour autoriser un basculement [1].

**Exemple de topologie robuste :**
Une topologie courante consiste à placer un processus Sentinel sur chaque nœud hébergeant une instance Redis (un Master et deux Replicas). Le Quorum est fixé à 2. Si le nœud Master tombe, les deux Sentinels restants sur les nœuds Replicas s'accorderont sur la panne et éliront un nouveau Master.

**Gestion du Split-Brain et de la perte de données :**
Redis utilisant une réplication asynchrone, Sentinel ne peut garantir l'absence de perte de données lors d'un basculement. Si une partition réseau isole le Master avec des clients, ces clients peuvent continuer à écrire sur l'ancien Master. Lors de la résolution de la partition, l'ancien Master deviendra un Replica et ses données divergentes seront écrasées.
Pour atténuer ce risque, il est recommandé d'utiliser les paramètres Redis suivants sur le Master :

```text
min-replicas-to-write 1
min-replicas-max-lag 10
```

Cela force le Master à cesser d'accepter des écritures s'il ne peut pas communiquer avec au moins un Replica avec un décalage inférieur à 10 secondes, limitant ainsi la fenêtre de perte de données [1].

**Attention avec Docker et le NAT :**
L'utilisation de Sentinel dans des environnements conteneurisés (comme Docker) avec du mappage de ports (Port Mapping) ou du NAT nécessite une attention particulière. Le mappage de ports casse la découverte automatique, car les Sentinels annoncent leur adresse IP et port internes. Il est nécessaire d'utiliser les directives `announce-ip` et `announce-port` dans la configuration Sentinel pour forcer l'annonce des adresses routables publiquement [1].

### 7. Performance, Reliability, Scalability, and Security considerations

**Performance :**
Sentinel a un impact négligeable sur les performances des instances Redis de données. Les requêtes `PING` et `INFO` sont légères. Le paramètre `parallel-syncs` est crucial pour les performances post-basculement : une valeur trop élevée peut saturer le réseau et les I/O du nouveau Master lors de la synchronisation initiale des Replicas.

**Reliability (Fiabilité) :**
La fiabilité repose sur le déploiement d'un nombre impair de Sentinels (3, 5, etc.) pour éviter les situations d'égalité lors des votes (split-brain au niveau de Sentinel). Le mode TILT protège le système contre les comportements erratiques dus à des problèmes d'horloge système ou de surcharge CPU du serveur hébergeant Sentinel [1].

**Scalability (Évolutivité) :**
Sentinel gère la haute disponibilité, mais ne gère pas le partitionnement des données (sharding). Pour faire évoluer la capacité de stockage ou les performances en écriture au-delà d'un seul nœud, il faut se tourner vers Redis Cluster. Sentinel est idéal pour faire évoluer les lectures en ajoutant des Replicas, les clients pouvant interroger Sentinel pour obtenir la liste des Replicas disponibles via la commande `SENTINEL replicas mymaster` [2].

**Security (Sécurité) :**
Depuis Redis 6, Sentinel supporte les Access Control Lists (ACL). Il est fortement recommandé de configurer des utilisateurs spécifiques avec des permissions restreintes pour les communications entre Sentinels et entre Sentinels et instances Redis.
Pour les versions antérieures, l'authentification par mot de passe est requise. Il faut configurer `requirepass` et `masterauth` sur toutes les instances Redis, et utiliser `sentinel auth-pass` dans la configuration Sentinel. De plus, les instances Sentinel elles-mêmes doivent être protégées par un mot de passe (`requirepass` dans `sentinel.conf`), et ce mot de passe doit être identique sur tous les Sentinels du cluster pour qu'ils puissent communiquer entre eux [1].

### References

[1] Redis Official Documentation: High availability with Redis Sentinel. Available at: https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
[2] Redis Official Documentation: Sentinel client spec. Available at: https://redis.io/docs/latest/develop/reference/sentinel-clients/
[3] Redis Official Documentation: Redis High Availability: Replication & Sentinel. Available at: https://redis.io/tutorials/operate/redis-at-scale/high-availability/