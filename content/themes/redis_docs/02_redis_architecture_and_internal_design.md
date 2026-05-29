# Redis
## Architecture et Conception Interne

### 1. Introduction et Vue d'ensemble historique/conceptuelle

Redis (Remote Dictionary Server) est un magasin de structures de données en mémoire, open-source, utilisé comme base de données, cache, et courtier de messages. Conçu pour la performance extrême, il se distingue par sa capacité à opérer avec des latences de l'ordre de la microseconde et un débit élevé, atteignant souvent des centaines de milliers de requêtes par seconde [1] [2]. Cette rapidité est intrinsèquement liée à ses choix architecturaux fondamentaux, notamment le stockage des données en mémoire vive (RAM) et une conception monothread pour l'exécution des commandes.

Historiquement, Redis a été créé par Salvatore Sanfilippo (alias antirez) en 2009, initialement pour améliorer les performances d'un projet personnel. Il a rapidement évolué pour devenir une solution de stockage de données polyvalente, adoptée par de nombreuses entreprises pour des cas d'usage variés allant du caching de sessions à l'implémentation de classements en temps réel [2]. Sa simplicité d'utilisation, combinée à sa puissance, en a fait un outil incontournable dans l'écosystème des bases de données NoSQL.

### 2. Concepts Clés et Terminologie

Pour comprendre l'architecture de Redis, il est essentiel de maîtriser certains concepts et la terminologie associée. Le tableau suivant récapitule les éléments fondamentaux :

| Concept Clé | Description |
| :---------- | :---------- |
| **In-Memory Data Store** | Redis stocke la majorité de ses données en RAM pour des accès ultra-rapides. |
| **Single-Threaded Command Execution** | Le serveur Redis exécute les commandes client une par une dans un seul thread principal, garantissant l'atomicité des opérations et évitant les verrous complexes [1] [2]. |
| **Event-Driven I/O** | Utilise des mécanismes d'E/S multiplexées (comme `epoll` sous Linux) pour gérer des milliers de connexions concurrentes sans bloquer le thread principal [1] [2]. |
| **Persistence** | Bien que principalement en mémoire, Redis offre des options de persistance sur disque (RDB et AOF) pour la durabilité des données [1] [2]. |
| **Replication** | Permet de configurer des répliques (esclaves) qui maintiennent une copie des données du maître, améliorant la disponibilité et la capacité de lecture [1]. |
| **Redis Sentinel** | Un système de haute disponibilité qui surveille les instances Redis, gère les basculements automatiques et fournit des configurations aux clients [1]. |
| **Redis Cluster** | Solution de sharding automatique qui distribue les données sur plusieurs nœuds Redis, offrant scalabilité horizontale et haute disponibilité [1]. |
| **Data Structures** | Redis n'est pas seulement un simple magasin clé-valeur ; il prend en charge des structures de données riches comme les chaînes de caractères, listes, ensembles, hachages, ensembles triés, etc. [1] [3]. |

### 3. Mécanismes Internes et Structures de Données Sous-jacentes

Redis est écrit en C, ce qui lui confère un contrôle fin sur la gestion de la mémoire et les optimisations de performance. Les types de données exposés aux utilisateurs sont construits sur des structures de données internes hautement optimisées. Chaque clé dans Redis est associée à un `redisObject` qui contient le type de données, l'encodage et un pointeur vers la structure de données réelle [4].

#### 3.1. SDS (Simple Dynamic Strings)

Les chaînes de caractères dans Redis ne sont pas des chaînes C traditionnelles (`char*`). Elles sont implémentées via des **SDS (Simple Dynamic Strings)**. Un SDS est une structure binaire-sûre qui stocke la longueur de la chaîne (`len`), l'espace alloué (`alloc`) et le tableau de caractères (`buf`) [4] [5].

Les avantages du SDS incluent :
*   **Complexité O(1) pour la longueur** : La longueur est stockée directement, évitant un parcours coûteux.
*   **Sécurité binaire** : Peut stocker n'importe quelle donnée binaire, car la longueur est explicite et ne dépend pas d'un caractère nul.
*   **Pré-allocation et libération paresseuse** : Réduit le nombre de réallocations mémoire lors des modifications de chaîne, améliorant les performances [5].
*   **Prévention des débordements de tampon** : L'espace est vérifié et étendu si nécessaire avant toute modification.

#### 3.2. Dictionnaire (Hash Table)

Le keyspace de haut niveau de Redis est implémenté comme un dictionnaire (`dict`), qui est une table de hachage. Cette table mappe les clés (qui sont des SDS) à des `redisObject` [1]. Pour gérer les collisions, Redis utilise le chaînage. Lorsque la table de hachage devient trop grande, Redis effectue un **rehashing incrémental** pour redimensionner la table sans bloquer le serveur pendant une longue période [1].

#### 3.3. Listes (Quicklist)

Les listes Redis sont des collections ordonnées de chaînes de caractères. Dans les versions modernes de Redis (depuis Redis 3.2), elles sont implémentées comme des **quicklists** [4]. Une quicklist est une liste doublement liée de `ziplists`. Cette approche combine les avantages des listes liées (insertions/suppressions rapides aux extrémités en O(1)) avec l'efficacité mémoire des ziplists (stockage contigu pour de petits éléments) [1] [3].

#### 3.4. Hachages (Ziplist ou Hash Table)

Les hachages Redis stockent des paires champ-valeur. Pour les petits hachages, Redis utilise un **ziplist** pour une efficacité mémoire maximale. Un ziplist est une structure de données compacte qui stocke les éléments de manière contiguë en mémoire. Chaque entrée dans un ziplist contient la longueur de l'entrée précédente, l'encodage et la donnée réelle [5]. Lorsque le hachage dépasse certaines limites configurables (nombre d'entrées ou taille des valeurs), Redis le convertit automatiquement en une table de hachage standard pour maintenir des performances O(1) [1] [4].

#### 3.5. Ensembles (Intset ou Hash Table)

Les ensembles Redis sont des collections non ordonnées de chaînes de caractères uniques. Pour les petits ensembles contenant uniquement des entiers, Redis utilise un **intset**. Un intset est un tableau trié et compact d'entiers, optimisé pour l'efficacité mémoire. Si l'ensemble contient des éléments non entiers ou dépasse une certaine taille, il est converti en une table de hachage [1] [4].

#### 3.6. Ensembles Triés (Skiplist + Hash Table)

Les ensembles triés (ZSET) sont similaires aux ensembles, mais chaque membre est associé à un score flottant, et les membres sont toujours triés par leur score. L'implémentation interne des ZSET est une combinaison de deux structures de données [1] [4] :
*   Une **skiplist** : Une structure de données probabiliste qui permet des opérations de recherche, d'insertion et de suppression en O(log N), tout en maintenant les éléments triés. Elle est utilisée pour les requêtes de plage rapides.
*   Une **table de hachage** : Mappe les membres à leurs scores, permettant des recherches de score en O(1).

### 4. Comportement de la Mémoire et du Réseau

#### 4.1. Gestion de la Mémoire

Redis est un système in-memory, ce qui signifie que la gestion efficace de la mémoire est cruciale. Redis utilise `jemalloc` par défaut, un allocateur de mémoire optimisé pour réduire la fragmentation et améliorer les performances [1].

Plusieurs stratégies sont utilisées pour optimiser l'utilisation de la mémoire [6] :
*   **Encodage spécial des types de données agrégés** : Pour les petits hachages, listes, ensembles et ensembles triés, Redis utilise des encodages compacts (comme ziplist ou intset) qui consomment beaucoup moins de mémoire que les structures de données traditionnelles. Ces encodages sont automatiquement convertis en structures plus complexes si les limites configurées sont dépassées [6].
*   **Instances 32 bits** : La compilation de Redis en tant que cible 32 bits réduit la consommation de mémoire par clé (les pointeurs sont plus petits), mais limite l'instance à 4 Go de mémoire maximale [6].
*   **Utilisation des hachages pour les petits objets** : Regrouper des champs liés dans un seul hachage plutôt que d'utiliser des clés séparées pour chaque champ peut réduire considérablement l'empreinte mémoire [6].
*   **Politiques d'éviction** : Redis permet de configurer une taille maximale de mémoire (`maxmemory`) et des politiques d'éviction (par exemple, `noeviction`, `allkeys-lru`, `volatile-lru`) pour gérer le comportement lorsque la mémoire est pleine [6].

Il est important de noter que Redis ne libère pas toujours immédiatement la mémoire au système d'exploitation lorsque des clés sont supprimées. L'allocateur de mémoire réutilise les blocs libérés, ce qui signifie que la mémoire utilisée peut rester élevée même si la quantité de données stockées diminue. Il est donc recommandé de provisionner la mémoire en fonction de l'utilisation maximale [6].

#### 4.2. Comportement Réseau

Le serveur Redis est monothread pour l'exécution des commandes, mais il gère la concurrence des clients grâce à un modèle d'E/S événementiel. Le thread principal exécute une boucle d'événements qui utilise le multiplexage d'E/S du système d'exploitation (comme `epoll` sous Linux, `kqueue` sous macOS/BSD) pour surveiller de nombreuses sockets simultanément [1] [4]. Cela permet à Redis de traiter efficacement des milliers de connexions client sans avoir besoin de threads multiples pour l'exécution des commandes, minimisant ainsi les frais généraux liés à la commutation de contexte et aux verrous [1].

Les versions récentes de Redis ont introduit des threads d'E/S optionnels pour accélérer les opérations de lecture/écriture réseau, mais l'exécution des commandes reste monothread [1]. Le protocole de communication de Redis, RESP (REdis Serialization Protocol), est simple, compact et facile à analyser, ce qui contribue également à la rapidité du réseau [1]. Les clients peuvent utiliser le pipelining pour envoyer plusieurs commandes en une seule requête, réduisant ainsi la latence due aux allers-retours réseau (RTT) [1].

### 5. Flux de Travail Courants et Techniques Avancées

Redis est utilisé dans une multitude de scénarios, allant des plus simples aux plus complexes. Voici quelques exemples de commandes et de cas d'usage :

#### 5.1. Caching

Le caching est l'un des cas d'utilisation les plus courants de Redis. Les données fréquemment accédées sont stockées en mémoire pour des récupérations rapides. L'utilisation de `TTL` (Time To Live) sur les clés permet de gérer l'expiration automatique des données [2].

Exemple de commande :
```redis
SET user:100:profile ```json
{"name": "Alice", "email": "alice@example.com"}
```
EX 3600
GET user:100:profile
```

#### 5.2. Compteurs et Limiteurs de Taux

Redis est idéal pour implémenter des compteurs atomiques et des limiteurs de taux grâce à ses opérations atomiques `INCR` et `EXPIRE` [2].

Exemple de commande pour un limiteur de taux :
```redis
INCR ip:192.168.1.1:requests
EXPIRE ip:192.168.1.1:requests 60
```

#### 5.3. Files d'attente (Queues)

Les listes Redis peuvent être utilisées pour implémenter des files d'attente (FIFO) ou des piles (LIFO) avec les commandes `LPUSH`, `RPUSH`, `LPOP`, `RPOP`. Les opérations bloquantes comme `BLPOP` et `BRPOP` permettent aux consommateurs d'attendre l'arrivée de nouveaux éléments [3].

Exemple de commande pour une file d'attente :
```redis
LPUSH jobs task_id_1
LPUSH jobs task_id_2
BRPOP jobs 0
```

#### 5.4. Verrous Distribués

Redis peut être utilisé pour implémenter des verrous distribués, garantissant qu'une seule instance d'une application exécute une section critique de code à la fois. L'algorithme Redlock est une approche plus sophistiquée pour les verrous distribués avec Redis [2].

Exemple simple de verrou :
```redis
SET mylock unique_value NX PX 10000
```

#### 5.5. Classements et Jeux (Leaderboards)

Les ensembles triés (Sorted Sets) sont parfaits pour les classements, où les membres sont triés par un score. Cela permet de récupérer facilement les N meilleurs scores ou le rang d'un membre [2].

Exemple de commande :
```redis
ZADD leaderboard 1000 user:1
ZADD leaderboard 1500 user:2
ZREVRANGE leaderboard 0 9 WITHSCORES
```

### 6. Exemples Concrets et Recommandations de Production

Dans un environnement de production, l'architecture de Redis est souvent déployée de manière à garantir la haute disponibilité, la tolérance aux pannes et la scalabilité. Voici quelques scénarios et recommandations :

*   **Caching à grande échelle** : Utiliser Redis en tant que cache distribué devant une base de données relationnelle ou NoSQL pour réduire la charge sur la base de données principale et améliorer les temps de réponse. Mettre en place une politique d'éviction (`maxmemory-policy`) appropriée pour gérer la mémoire du cache.
*   **Microservices et Messagerie** : Utiliser Redis Streams ou Pub/Sub pour la communication inter-services, la gestion des événements et les files d'attente de tâches asynchrones.
*   **Sessions Utilisateur** : Stocker les sessions utilisateur dans Redis pour une récupération rapide et une gestion facile de l'expiration.
*   **Analyse en Temps Réel** : Exploiter les structures de données comme HyperLogLog pour le comptage d'éléments uniques (par exemple, visiteurs uniques sur un site web) ou les bitmaps pour des analyses rapides.

**Recommandations :**
*   **Surveillance** : Mettre en place une surveillance robuste des métriques Redis (utilisation CPU, mémoire, connexions, latence, etc.) pour détecter les problèmes de performance et de stabilité.
*   **Persistance** : Choisir la stratégie de persistance (RDB, AOF ou hybride) en fonction des exigences de durabilité des données. Pour une durabilité maximale, AOF avec `appendfsync everysec` est souvent préféré.
*   **Haute Disponibilité** : Utiliser Redis Sentinel pour la surveillance et le basculement automatique des instances maître-réplique, ou Redis Cluster pour une scalabilité horizontale et une haute disponibilité intégrée.
*   **Optimisation Mémoire** : Exploiter les encodages compacts de Redis en respectant les limites configurables. Éviter de stocker des objets très volumineux dans une seule clé Redis, ce qui peut entraîner des problèmes de fragmentation et de performance.
*   **Sécurité** : Protéger les instances Redis avec des mots de passe (`requirepass`), des listes de contrôle d'accès (ACL) et s'assurer qu'elles ne sont pas exposées directement à Internet.

### 7. Considérations de Performance, Fiabilité, Scalabilité et Sécurité

#### 7.1. Performance

La performance de Redis est légendaire, principalement due à son architecture in-memory et monothread pour l'exécution des commandes. Les opérations sont généralement en O(1) ou O(log N), ce qui garantit une latence prévisible et faible [1] [4].

**Facteurs clés de performance :**
*   **Accès RAM** : Les données étant en mémoire, les accès sont des ordres de grandeur plus rapides que les accès disque.
*   **Structures de données optimisées** : L'utilisation de structures comme SDS, quicklist, ziplist, intset et skiplist est optimisée pour la vitesse et l'efficacité mémoire.
*   **Modèle monothread** : Élimine les frais généraux de verrouillage et de synchronisation, rendant l'exécution des commandes atomique et déterministe.
*   **Multiplexage d'E/S** : Permet de gérer un grand nombre de connexions concurrentes avec un seul thread.
*   **Pipelining** : Réduit la latence réseau en envoyant plusieurs commandes en une seule requête.

#### 7.2. Fiabilité

La fiabilité de Redis dépend de la stratégie de persistance et de la configuration de la haute disponibilité :
*   **RDB (Redis Database)** : Crée des instantanés ponctuels du jeu de données. Offre une bonne performance pour les sauvegardes et les restaurations rapides, mais peut entraîner une perte de données entre les instantanés [1].
*   **AOF (Append-Only File)** : Enregistre chaque opération d'écriture dans un fichier journal. Offre une meilleure durabilité que RDB, car il peut être rejoué pour reconstruire l'état exact des données. L'option `appendfsync everysec` offre un bon compromis entre durabilité et performance [1].
*   **Réplication** : La réplication asynchrone maître-réplique garantit que les données sont copiées sur plusieurs serveurs, augmentant la tolérance aux pannes. En cas de défaillance du maître, une réplique peut être promue [1].
*   **Sentinel** : Fournit une surveillance et un basculement automatique pour les déploiements maître-réplique, améliorant la fiabilité [1].

#### 7.3. Scalabilité

Redis offre plusieurs mécanismes pour la scalabilité :
*   **Scalabilité en lecture** : La réplication permet de distribuer les requêtes de lecture sur plusieurs répliques, augmentant ainsi le débit de lecture [1].
*   **Scalabilité horizontale (Sharding)** : Redis Cluster permet de distribuer automatiquement les données sur plusieurs nœuds (shards) en utilisant des slots de hachage. Cela permet d'augmenter la capacité de stockage et le débit d'écriture/lecture en ajoutant de nouveaux nœuds au cluster [1].
*   **Optimisation des structures de données** : L'adaptation dynamique des structures de données internes (par exemple, ziplist vers hashtable) permet à Redis de gérer efficacement la croissance des données.

#### 7.4. Sécurité

La sécurité dans Redis est une considération importante, surtout lorsqu'il est exposé à des réseaux non fiables :
*   **Authentification** : Utilisation de mots de passe (`requirepass`) pour restreindre l'accès aux clients autorisés [4].
*   **ACL (Access Control List)** : Depuis Redis 6, les ACL permettent de définir des permissions granulaires pour différents utilisateurs, contrôlant les commandes qu'ils peuvent exécuter et les clés auxquelles ils peuvent accéder [4].
*   **Isolation Réseau** : Déployer Redis dans un réseau privé ou utiliser des pare-feu pour limiter l'accès aux instances Redis.
*   **Chiffrement** : Utiliser des tunnels SSL/TLS (par exemple, avec `stunnel` ou un proxy) pour chiffrer les communications entre les clients et le serveur Redis, car Redis ne prend pas en charge le chiffrement natif des données en transit.

### 8. Références Officielles et Citations

[1] Ashutoshkumarsingh. (2026, Janvier 2). *Redis: architecture, why redis is so fast, and a deep dive into internals*. Medium. [https://ashutoshkumars1ngh.medium.com/redis-architecture-why-redis-is-so-fast-and-a-deep-dive-into-internals-d153c064a549](https://ashutoshkumars1ngh.medium.com/redis-architecture-why-redis-is-so-fast-and-a-deep-dive-into-internals-d153c064a549)
[2] hellointerview.com. (s.d.). *Redis - Hello Interview System Design in a Hurry*. [https://www.hellointerview.com/learn/system-design/deep-dives/redis](https://www.hellointerview.com/learn/system-design/deep-dives/redis)
[3] ByteByteGo. (2023, Septembre 21). *A Crash Course in Redis*. Substack. [https://blog.bytebytego.com/p/a-crash-course-in-redis](https://blog.bytebytego.com/p/a-crash-course-in-redis)
[4] Farhad Rahimi Klie. (2025, Novembre 25). *Redis Database: Complete Guide (Architecture, Internals, and Real-World Usage)*. DEV Community. [https://dev.to/farhadrahimiklie/redis-the-complete-developers-guide-to-the-fastest-data-store-in-the-world-iio](https://dev.to/farhadrahimiklie/redis-the-complete-developers-guide-to-the-fastest-data-store-in-the-world-iio)
[5] metahub follower. (2023, Juin 4). *Redis underlying data structure: Everything you need to know*. DevOps.dev. [https://blog.devops.dev/redis-underlying-data-structure-everything-you-need-to-know-aafd99840c2b](https://blog.devops.dev/redis-underlying-data-structure-everything-you-need-to-know-aafd99840c2b)
[6] Redis. (s.d.). *Memory optimization*. Docs. [https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/)
