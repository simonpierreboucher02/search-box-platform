# Redis
## Replication and High Availability

L'architecture de Redis, bien qu'initialement conçue autour d'un modèle d'exécution à thread unique pour des performances optimales en mémoire, intègre des mécanismes sophistiqués pour assurer la durabilité, la redondance et la disponibilité continue des données. La réplication et la haute disponibilité dans Redis reposent sur trois piliers fondamentaux : la réplication asynchrone maître-réplique (leader-follower), Redis Sentinel pour la gestion automatisée du basculement (failover) dans des environnements non partitionnés, et Redis Cluster pour une architecture distribuée combinant partitionnement (sharding) et haute disponibilité [1] [2] [3].

La réplication dans Redis permet de créer des copies exactes des instances maîtresses sur une ou plusieurs instances répliques. Historiquement, ce mécanisme a évolué d'une simple commande `SYNC` bloquante vers un protocole `PSYNC` plus intelligent, capable de resynchronisations partielles après des déconnexions temporaires [1]. La haute disponibilité, quant à elle, vise à minimiser les temps d'arrêt en détectant les défaillances matérielles ou réseau et en promouvant automatiquement une réplique au rang de maître. Cette résilience est cruciale pour les applications de production modernes qui exigent un accès ininterrompu aux données en cache ou en base de données principale.

### Core concepts & Terminology

Pour comprendre les mécanismes de réplication et de haute disponibilité de Redis, il est essentiel de maîtriser la terminologie spécifique employée par le système. Le tableau suivant récapitule les concepts centraux.

| Concept | Description |
| :--- | :--- |
| **Master (Leader)** | L'instance Redis principale qui accepte les opérations de lecture et d'écriture. Elle propage les modifications de son jeu de données vers ses répliques [1]. |
| **Replica (Follower)** | Une instance Redis configurée pour conserver une copie exacte des données du maître. Elle accepte généralement uniquement des opérations de lecture et se met à jour de manière asynchrone [1]. |
| **Replication ID** | Une chaîne pseudo-aléatoire identifiant une "histoire" spécifique du jeu de données. Un maître possède un ID principal et un ID secondaire (utilisé après un basculement) [1]. |
| **Replication Offset** | Un compteur incrémenté pour chaque octet du flux de réplication produit par le maître. La combinaison de l'ID de réplication et de l'offset identifie une version exacte du jeu de données [1]. |
| **Redis Sentinel** | Un système distribué conçu pour surveiller les instances Redis, notifier les administrateurs des problèmes, et exécuter des basculements automatiques (failovers) en cas de défaillance du maître [2]. |
| **Quorum** | Le nombre minimum d'instances Sentinel devant s'accorder sur l'indisponibilité d'un maître pour initier le processus de basculement [2]. |
| **Redis Cluster** | Une topologie de déploiement offrant un partitionnement automatique des données (sharding) sur plusieurs nœuds, tout en assurant une haute disponibilité via un modèle maître-réplique interne [3] [4]. |
| **Hash Slot** | L'unité logique de partitionnement dans Redis Cluster. L'espace des clés est divisé en 16384 slots, répartis entre les différents nœuds maîtres du cluster [4]. |

### Internal mechanisms & Data structure internals

La réplication Redis repose sur un flux continu de commandes. Lorsqu'un maître et une réplique sont connectés, le maître maintient la réplique à jour en lui envoyant un flux de commandes reproduisant les effets des écritures clientes, des expirations de clés ou des évictions [1]. Ce processus est fondamentalement asynchrone, ce qui signifie que le maître n'attend pas l'acquittement de la réplique avant de répondre au client, garantissant ainsi une latence minimale.

En interne, le maître maintient un tampon mémoire appelé *replication backlog*. Ce tampon circulaire stocke les commandes récemment envoyées aux répliques. Lorsqu'une réplique se déconnecte temporairement puis se reconnecte, elle utilise la commande `PSYNC` en fournissant l'ID de réplication du maître et son dernier offset traité. Si l'offset demandé est toujours présent dans le *backlog* du maître, une resynchronisation partielle (Partial Resynchronization) a lieu : le maître n'envoie que les commandes manquées [1]. 

Si la resynchronisation partielle est impossible (par exemple, si le *backlog* a été écrasé ou si l'ID de réplication ne correspond pas), une resynchronisation complète (Full Resynchronization) est déclenchée. Le maître initie alors un processus de sauvegarde en arrière-plan (généralement via un `fork()` pour créer un processus enfant) afin de générer un fichier RDB (Redis Database). Ce fichier représente un instantané complet des structures de données en mémoire (comme les dictionnaires `dict`, les listes chaînées `quicklist`, ou les ensembles triés `skiplist`). Une fois le fichier RDB transféré et chargé par la réplique, le maître transmet toutes les commandes mises en mémoire tampon pendant la génération du RDB [1]. Pour optimiser ce processus sur des systèmes avec des disques lents, Redis supporte la réplication "diskless", où le processus enfant écrit le flux RDB directement sur le socket réseau de la réplique, sans passer par le stockage local [1].

Redis Sentinel, de son côté, fonctionne comme un système distribué de surveillance. Les instances Sentinel utilisent le protocole de publication/abonnement (Pub/Sub) de Redis pour s'auto-découvrir et échanger des informations sur l'état des maîtres et des répliques. Lorsqu'un maître ne répond plus aux requêtes PING dans un délai configuré (`down-after-milliseconds`), un Sentinel le marque subjectivement hors ligne (Subjectively Down ou SDOWN). Si un nombre suffisant de Sentinels (le quorum) confirment cet état, le maître est marqué objectivement hors ligne (Objectively Down ou ODOWN). Les Sentinels élisent alors un leader parmi eux pour orchestrer le basculement, sélectionnant la meilleure réplique (basée sur la priorité, l'offset de réplication et l'ID de l'instance) pour la promouvoir au rang de maître [2].

Dans Redis Cluster, la gestion de l'état et la détection des pannes sont intégrées directement dans les nœuds de données via un bus de communication dédié (Cluster Bus), utilisant un protocole binaire sur un port TCP distinct (généralement le port de données + 10000). Les nœuds utilisent un protocole de type *gossip* pour propager les informations de configuration et l'état de santé. Si un maître est isolé de la majorité des autres maîtres pendant une durée supérieure au `cluster-node-timeout`, il cesse d'accepter les écritures. Ses répliques, détectant la défaillance, initient une élection pour le remplacer, garantissant ainsi la continuité du service pour les *hash slots* concernés [3] [4].

### Memory behavior & Network behavior

Le comportement en mémoire lors de la réplication nécessite une attention particulière. Lors d'une resynchronisation complète, le maître utilise la sémantique *Copy-on-Write* (CoW) du système d'exploitation lors du `fork()`. Si le maître reçoit un volume important d'écritures pendant la génération du RDB, la consommation de mémoire peut augmenter significativement, car les pages mémoire modifiées doivent être dupliquées. De plus, le maître doit allouer de la mémoire pour le *client output buffer* de chaque réplique afin de stocker les commandes en attente de transfert. Si ce tampon dépasse les limites configurées (`client-output-buffer-limit replica`), la connexion avec la réplique est coupée pour protéger la mémoire du maître, forçant une nouvelle resynchronisation complète ultérieure.

Sur le plan réseau, la réplication asynchrone génère un trafic continu proportionnel au volume d'écritures. Les répliques envoient périodiquement (par défaut chaque seconde) des acquittements asynchrones au maître, indiquant l'offset de réplication qu'elles ont traité. Cela permet au maître de suivre l'état de chaque réplique et de supporter la commande `WAIT`, qui bloque le client jusqu'à ce qu'un nombre spécifié de répliques aient acquitté les écritures [1].

Dans une architecture Sentinel, le trafic réseau supplémentaire est généralement négligeable, consistant principalement en des requêtes PING/PONG et des messages Pub/Sub. Cependant, dans Redis Cluster, le trafic sur le Cluster Bus augmente de manière quadratique avec le nombre de nœuds, car chaque nœud communique avec tous les autres. C'est pourquoi la taille maximale recommandée pour un cluster Redis est d'environ 1000 nœuds [3].

### Common workflows & Advanced techniques

La configuration de base de la réplication s'effectue simplement en utilisant la directive `replicaof` (anciennement `slaveof`) dans le fichier de configuration ou via la commande dynamique `REPLICAOF`.

```redis
# Configuration d'une réplique pour suivre un maître
REPLICAOF 192.168.1.100 6379
```

Une technique avancée pour améliorer la sécurité des données sans sacrifier les performances du maître consiste à désactiver la persistance (RDB/AOF) sur le maître et à l'activer uniquement sur une ou plusieurs répliques. Cependant, cette approche comporte un risque majeur : si le maître redémarre automatiquement après un crash (par exemple, via un gestionnaire de processus comme systemd), il démarrera avec un jeu de données vide. Les répliques se synchroniseront alors avec ce maître vide, effaçant ainsi toutes leurs données. Il est donc impératif de désactiver le redémarrage automatique du maître dans ce type de configuration [1].

Pour les scénarios nécessitant une consistance plus forte, la commande `WAIT` peut être utilisée. Bien qu'elle ne transforme pas Redis en un système CP (Consistance et Tolérance au partitionnement selon le théorème CAP), elle réduit considérablement la fenêtre de perte de données en s'assurant que les écritures sont propagées avant de répondre au client.

```redis
# Attendre que l'écriture précédente soit acquittée par au moins 2 répliques, avec un timeout de 1000 millisecondes
SET mykey "myvalue"
WAIT 2 1000
```

Dans Redis Cluster, les opérations multi-clés (comme `MSET` ou les transactions) ne sont autorisées que si toutes les clés impliquées appartiennent au même *hash slot*. Pour contourner cette limitation, les développeurs utilisent des *hash tags*. En encadrant une partie de la clé avec des accolades `{}`, seul ce sous-ensemble est utilisé pour calculer le CRC16. Par exemple, les clés `user:{123}:profile` et `user:{123}:settings` seront toujours hachées vers le même slot, permettant des opérations atomiques sur ces deux clés [4].

### Real-world examples & Production recommendations

En production, le déploiement de Redis Sentinel nécessite au minimum trois instances Sentinel réparties sur des infrastructures physiques ou des zones de disponibilité distinctes pour éviter un point de défaillance unique (Single Point of Failure). Une configuration typique implique un maître, deux répliques, et trois processus Sentinel co-localisés avec les instances Redis ou sur des serveurs applicatifs [2].

Il est crucial de configurer correctement les délais de détection. Un `down-after-milliseconds` trop court peut entraîner des basculements intempestifs lors de micro-coupures réseau, tandis qu'une valeur trop longue prolonge l'indisponibilité du service. Une valeur typique en production se situe entre 5000 et 10000 millisecondes.

```redis
# Exemple de configuration Sentinel (sentinel.conf)
sentinel monitor mymaster 192.168.1.100 6379 2
sentinel down-after-milliseconds mymaster 5000
sentinel failover-timeout mymaster 60000
sentinel parallel-syncs mymaster 1
```

Le paramètre `parallel-syncs` définit combien de répliques peuvent se resynchroniser simultanément avec le nouveau maître après un basculement. Une valeur de 1 est recommandée pour éviter de surcharger le nouveau maître et le réseau, bien que cela allonge le temps total nécessaire pour que toutes les répliques soient à jour [2].

Pour Redis Cluster, il est recommandé de provisionner au moins une réplique par nœud maître. La fonctionnalité de *replicas migration* permet au cluster de réaffecter automatiquement une réplique d'un maître disposant de plusieurs répliques vers un maître orphelin (dont la réplique a échoué), augmentant ainsi la résilience globale du système face à des défaillances successives [3].

### Performance, Reliability, Scalability, and Security considerations

**Performance :** La réplication asynchrone garantit que les performances du maître ne sont pas dégradées par la présence de répliques. Les répliques peuvent être utilisées pour décharger le maître des requêtes de lecture intensives (scalabilité en lecture), bien que les clients doivent être conscients qu'ils peuvent lire des données légèrement obsolètes (stale data) en raison du délai de réplication.

**Reliability :** La fiabilité de Redis repose sur sa capacité à survivre aux pannes matérielles et aux partitions réseau. Cependant, en raison de la réplication asynchrone, Redis privilégie la disponibilité et la performance sur la consistance stricte. Dans des scénarios de partition réseau (split-brain), les écritures effectuées sur un maître isolé dans une partition minoritaire seront perdues lorsque la partition sera résolue et que ce maître sera rétrogradé en réplique du nouveau maître élu par la majorité [3] [4].

**Scalability :** Redis Cluster offre une scalabilité horizontale quasi-linéaire. L'ajout ou la suppression de nœuds s'effectue en migrant des *hash slots* d'un nœud à un autre, une opération qui peut être réalisée sans interruption de service (zéro downtime). Cela permet d'adapter dynamiquement la capacité de stockage et de traitement aux besoins de l'application [4].

**Security :** Les flux de réplication, les communications Sentinel et le Cluster Bus transmettent des données en clair par défaut. Dans des environnements cloud ou des réseaux non sécurisés, il est impératif d'activer le chiffrement TLS (introduit dans Redis 6) pour protéger les données en transit. De plus, l'authentification via des mots de passe (directive `requirepass` et `masterauth`) ou des listes de contrôle d'accès (ACLs) doit être configurée de manière cohérente sur toutes les instances (maîtres, répliques et Sentinels) pour empêcher les accès non autorisés et les reconfigurations malveillantes.

### References

[1] Redis Documentation, "Redis replication", https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
[2] Redis Documentation, "High availability with Redis Sentinel", https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
[3] Redis Documentation, "Redis cluster specification", https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/
[4] Redis Documentation, "Scale with Redis Cluster", https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/