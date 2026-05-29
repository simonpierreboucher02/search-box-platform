# Redis
## 19. Caching Strategies and Cache Patterns

### Overview & Introduction historique/conceptuelle

Dans l'architecture des systèmes d'information modernes, la latence et la charge sur les bases de données primaires constituent des défis majeurs. Historiquement, les bases de données relationnelles ou orientées documents, bien qu'optimisées pour la persistance et l'intégrité des données, montrent des limites de performance face à des requêtes répétitives ou complexes à fort volume. C'est dans ce contexte que le concept de cache en mémoire s'est imposé comme une solution incontournable.

Redis (Remote Dictionary Server) a été conçu dès son origine pour opérer principalement en mémoire vive (RAM), offrant ainsi des temps de réponse de l'ordre de la milliseconde, voire de la microseconde. Contrairement aux caches traditionnels qui se limitent souvent à de simples paires clé-valeur (comme Memcached), Redis se distingue par sa capacité à manipuler des structures de données complexes (listes, ensembles, tables de hachage, ensembles triés) directement en mémoire. Cette richesse structurelle permet aux développeurs de déporter non seulement les données, mais aussi une partie de la logique de calcul vers la couche de cache.

L'utilisation de Redis comme couche de cache ne se limite pas à une simple duplication des données. Elle implique la mise en place de stratégies de cache (Caching Strategies) et de modèles d'accès (Cache Patterns) qui définissent comment et quand les données sont lues, écrites, invalidées ou mises à jour. Une stratégie de cache bien conçue permet de réduire drastiquement la charge sur les bases de données sous-jacentes, d'améliorer l'expérience utilisateur globale en réduisant la latence, et d'assurer une scalabilité horizontale plus fluide lors des pics de trafic [1] [2].

### Core concepts & Terminology

Pour maîtriser l'utilisation de Redis en tant que cache, il est essentiel de comprendre les concepts fondamentaux et la terminologie associée. Ces concepts dictent le comportement du système face aux requêtes et à la gestion de la mémoire.

| Concept | Description | Impact sur l'architecture |
| :--- | :--- | :--- |
| **Cache Hit** | Se produit lorsque l'application demande une donnée à Redis et que celle-ci est présente et valide dans le cache. | Réduit la latence de la requête et évite une sollicitation de la base de données principale. Un taux de *Cache Hit* élevé est l'objectif principal d'une bonne stratégie. |
| **Cache Miss** | Se produit lorsque la donnée demandée n'est pas trouvée dans Redis (soit elle n'a jamais été mise en cache, soit elle a expiré ou a été évincée). | Oblige l'application à interroger la base de données principale, ce qui augmente la latence de la requête spécifique et la charge sur le backend. |
| **TTL (Time To Live)** | Durée de vie assignée à une clé dans Redis. Une fois le temps écoulé, la clé est automatiquement supprimée. | Essentiel pour garantir la fraîcheur des données et éviter de servir des informations obsolètes (Stale Data). |
| **Eviction Policy** | Règle définie dans la configuration de Redis (ex: `maxmemory-policy`) qui détermine quelles clés doivent être supprimées lorsque la limite de mémoire allouée est atteinte. | Protège le serveur Redis contre les erreurs de type Out-Of-Memory (OOM) tout en essayant de conserver les données les plus pertinentes en cache. |
| **Stale Data** | Données présentes dans le cache qui ne reflètent plus l'état actuel de la base de données principale. | Peut causer des incohérences applicatives. Géré par des stratégies d'invalidation explicites ou par l'utilisation de TTL appropriés. |
| **Cache Stampede** | Phénomène où une clé très demandée expire, provoquant simultanément une multitude de requêtes vers la base de données principale pour la même donnée. | Peut provoquer un effondrement des performances de la base de données. Nécessite des techniques de verrouillage (locking) ou de rafraîchissement asynchrone. |
| **Cache Penetration** | Situation où une donnée qui n'existe ni dans le cache ni dans la base de données est continuellement demandée, contournant ainsi le cache à chaque fois. | Surcharge inutilement la base de données. Souvent mitigé par la mise en cache de valeurs nulles ou l'utilisation de filtres de Bloom. |

Ces concepts forment la base sur laquelle s'appuient les différents modèles d'architecture de cache (Cache Patterns) tels que le Cache-Aside, le Read-Through ou le Write-Through, qui seront détaillés dans les sections suivantes.

### Internal mechanisms & Data structure internals

Redis, étant un magasin de données en mémoire, optimise l'utilisation de la RAM et la vitesse d'accès grâce à des structures de données internes sophistiquées et des mécanismes de gestion de la mémoire. Contrairement à une idée reçue, Redis n'utilise pas toujours les structures de données les plus évidentes pour chaque type de données, mais adapte dynamiquement l'encodage en fonction de la taille et du nombre d'éléments, afin de minimiser l'empreinte mémoire [3].

#### Structures de données sous-jacentes

Redis utilise une variété de structures de données internes, chacune optimisée pour des cas d'utilisation spécifiques et des contraintes de performance. Voici les principales :

*   **SDS (Simple Dynamic Strings)** : Les chaînes de caractères dans Redis ne sont pas des chaînes C classiques (`char*`). Le SDS est une structure qui stocke la longueur de la chaîne (`len`), l'espace alloué (`alloc`) et le tableau de caractères (`buf`). Cela permet une récupération de la longueur en O(1), la sécurité binaire (peut contenir des caractères `\0`) et une allocation efficace avec pré-allocation pour les opérations d'ajout, réduisant les réallocations fréquentes [4]. Les clés Redis sont toujours des SDS.

*   **Dict (Table de hachage)** : C'est la structure principale pour stocker les paires clé-valeur dans Redis. Chaque base de données Redis (`redisDb`) contient un `dict` qui mappe les clés (SDS) à leurs valeurs (objets Redis). Pour gérer les collisions et la croissance, Redis utilise le chaînage et le réhachage progressif. Le réhachage progressif permet de migrer les données d'une table de hachage à une autre en arrière-plan, évitant ainsi les pics de latence [3].

*   **Ziplist** : Une liste compressée conçue pour stocker de petits nombres d'éléments de petite taille de manière très efficace en mémoire. Les éléments sont stockés de manière contiguë, éliminant le surcoût des pointeurs. Cependant, les insertions et suppressions au milieu sont coûteuses (O(N)) car elles nécessitent des déplacements de mémoire. Redis utilise `ziplist` pour les listes, les hachages et les ensembles triés lorsque certaines conditions de taille et de nombre d'éléments sont remplies [5].

*   **Quicklist** : Introduite dans Redis 3.2, la `quicklist` est l'implémentation principale des listes. C'est une liste doublement liée où chaque nœud est un `ziplist` (ou `listpack` dans les versions plus récentes). Cela combine les avantages des listes chaînées (insertion/suppression rapide aux extrémités) avec l'efficacité mémoire des `ziplist` pour les petits éléments [3].

*   **Intset** : Un ensemble d'entiers optimisé pour stocker de petits ensembles d'entiers. Il stocke les entiers de manière contiguë et triée, ce qui permet une recherche binaire rapide (O(log N)). Si un nouvel entier est ajouté et qu'il ne peut pas être représenté avec le type d'entier actuel (par exemple, un `int32` dans un `int16` `intset`), l'état est automatiquement mis à niveau pour stocker des entiers plus grands, convertissant tous les éléments existants [4].

*   **Skiplist (Liste à sauts)** : Utilisée conjointement avec une table de hachage pour implémenter les ensembles triés (Sorted Sets). Une `skiplist` est une structure de données probabiliste qui permet des recherches, insertions et suppressions rapides (en moyenne O(log N)). Elle est plus complexe que les listes chaînées mais offre de meilleures performances pour les opérations de recherche d'intervalle et de classement [3].

Le choix de l'encodage interne (par exemple, `ziplist` vs `dict` pour les hachages) est dynamique et transparent pour l'utilisateur. Redis bascule automatiquement vers une structure plus générique (et consommatrice de mémoire) si les conditions de taille ou de nombre d'éléments sont dépassées. Ces seuils sont configurables via des paramètres comme `hash-max-ziplist-entries` ou `list-max-ziplist-size` [5].

#### Comportement mémoire

La gestion de la mémoire est cruciale pour Redis, car il opère principalement en RAM. Plusieurs aspects influencent son comportement mémoire :

*   **`maxmemory`** : Cette directive de configuration spécifie la quantité maximale de mémoire que Redis est autorisé à utiliser pour les données. Lorsque cette limite est atteinte, Redis applique une politique d'éviction pour libérer de l'espace [6].

*   **Politiques d'éviction (`maxmemory-policy`)** : Lorsque `maxmemory` est atteint, Redis doit décider quelles clés supprimer. Les politiques courantes incluent `allkeys-lru` (Least Recently Used), `allkeys-lfu` (Least Frequently Used), `volatile-ttl` (supprime les clés avec le TTL le plus court), et `noeviction` (refuse les écritures). Le choix de la politique a un impact direct sur l'efficacité du cache [6] [7].

*   **Fragmentation mémoire** : En raison des allocations et désallocations dynamiques, la mémoire peut se fragmenter. Redis fournit des métriques (`mem_fragmentation_ratio` via `INFO memory`) pour surveiller cela. Un ratio élevé peut indiquer une utilisation inefficace de la mémoire et potentiellement nécessiter un redémarrage de l'instance ou l'utilisation de `jemalloc` [6].

*   **Coût des objets Redis (`redisObject`)** : Chaque valeur stockée dans Redis est encapsulée dans une structure `redisObject` (`robj`), qui ajoute un surcoût mémoire (environ 16 octets) en plus de la structure de données réelle. C'est pourquoi les encodages compacts sont essentiels pour les petits éléments [3].

#### Comportement réseau

Redis est un serveur mono-thread qui gère les requêtes réseau de manière asynchrone via un modèle d'E/S multiplexé (comme `epoll` ou `kqueue`). Cela lui permet de gérer un grand nombre de connexions clientes simultanément sans bloquer le thread principal [8].

*   **Protocole RESP (REdis Serialization Protocol)** : Redis utilise un protocole simple et efficace pour la communication client-serveur. RESP est facile à implémenter et à parser, ce qui contribue à la faible latence de Redis. Les clients envoient des commandes sous forme de tableaux de chaînes RESP, et le serveur répond avec des types de données RESP [8].

*   **Latence réseau** : Bien que Redis soit extrêmement rapide en interne, la latence réseau entre le client et le serveur reste un facteur limitant. Pour atténuer cela, des techniques comme le *pipelining* (envoi de plusieurs commandes sans attendre de réponse) et les *transactions* (exécution atomique d'un groupe de commandes) peuvent être utilisées pour réduire le nombre d'allers-retours réseau [9].

*   **Mise en cache côté client (Client-Side Caching)** : Redis prend en charge des mécanismes de mise en cache côté client, où les clients peuvent maintenir une copie locale de certaines données. Cela réduit encore davantage le trafic réseau et la latence en évitant les requêtes au serveur Redis pour les données fréquemment accédées [10].

### Common workflows & Advanced techniques

L'intégration de Redis en tant que couche de cache repose sur des modèles d'architecture (Cache Patterns) bien définis. Le choix du modèle dépend des exigences de l'application en matière de cohérence des données, de latence et de complexité d'implémentation.

Le modèle **Cache-Aside** (ou Lazy Loading) est la stratégie la plus répandue. Dans cette approche, l'application est responsable de la gestion du cache. Lorsqu'une donnée est requise, l'application interroge d'abord Redis. En cas de succès (*Cache Hit*), la donnée est retournée immédiatement. En cas d'échec (*Cache Miss*), l'application récupère la donnée depuis la base de données principale, la stocke dans Redis pour les requêtes futures, puis la retourne au client. Ce modèle est particulièrement adapté aux charges de travail orientées lecture (read-heavy). Il garantit que seules les données effectivement demandées occupent de l'espace en mémoire. Cependant, il introduit une latence supplémentaire lors du premier accès à une donnée non mise en cache et nécessite une gestion rigoureuse de l'invalidation pour éviter de servir des données obsolètes [1] [2].

Un exemple d'implémentation du Cache-Aside avec des commandes Redis classiques implique l'utilisation de `GET` pour vérifier la présence de la clé, suivi d'un `SET` avec l'option `EX` (expiration) en cas de *Cache Miss* :
`GET user:1001:profile`
*(Si nil)* -> Requête SQL -> `SET user:1001:profile "{...json...}" EX 3600`

Le modèle **Write-Through** adopte une approche proactive. L'application écrit simultanément les données dans le cache Redis et dans la base de données principale. Bien que cela augmente légèrement la latence d'écriture, ce modèle garantit une forte cohérence entre le cache et la base de données. Il est souvent couplé au Cache-Aside pour gérer les lectures. L'avantage majeur est que les données fréquemment mises à jour sont toujours disponibles et à jour dans le cache, réduisant ainsi les *Cache Misses* [2].

Le modèle **Write-Behind** (ou Write-Back) pousse l'optimisation des écritures plus loin. L'application écrit les données uniquement dans Redis, qui se charge ensuite de synchroniser ces modifications avec la base de données principale de manière asynchrone. Cette technique offre des performances d'écriture exceptionnelles, idéales pour les applications à fort volume d'ingestion de données. Néanmoins, elle introduit un risque de perte de données si l'instance Redis subit une défaillance avant la synchronisation avec le stockage persistant [2].

Parmi les techniques avancées, le **Pipelining** permet d'envoyer plusieurs commandes à Redis sans attendre les réponses individuelles, réduisant considérablement la latence réseau globale. De plus, l'utilisation de structures de données complexes comme les **Hashes** (`HSET`, `HGETALL`) permet de mettre en cache des objets entiers de manière structurée, évitant la sérialisation/désérialisation coûteuse de gros blocs JSON.

### Real-world examples & Production recommendations

Dans des environnements de production réels, la mise en œuvre de Redis nécessite des ajustements fins pour garantir stabilité et performance. Un cas d'usage classique est la mise en cache de sessions utilisateur. Au lieu d'interroger une base de données relationnelle à chaque requête HTTP pour valider une session, l'identifiant de session est stocké dans Redis avec un TTL correspondant à la durée d'inactivité autorisée. L'utilisation de la commande `EXPIRE` permet de renouveler ce TTL à chaque interaction de l'utilisateur, assurant une gestion fluide et performante.

Pour la mise en cache de résultats de requêtes complexes (comme des catalogues de produits ou des classements), les **Sorted Sets** (`ZADD`, `ZRANGE`) se révèlent extrêmement puissants. Ils permettent de maintenir des listes ordonnées en mémoire, offrant des temps de réponse instantanés pour des opérations qui nécessiteraient des tris coûteux en base de données.

En termes de recommandations pour la production, la gestion de l'éviction est primordiale. Il est fortement conseillé de configurer la directive `maxmemory` pour éviter que Redis ne consomme toute la RAM disponible sur le serveur, ce qui pourrait déclencher le mécanisme OOM (Out-Of-Memory) du système d'exploitation. La politique d'éviction `volatile-lru` (Least Recently Used sur les clés avec un TTL) est souvent le choix par défaut le plus judicieux, car elle permet à Redis de supprimer les données les moins utilisées tout en respectant les durées de vie définies par l'application [6] [7].

Il est également crucial de surveiller activement les métriques de performance via la commande `INFO`. Le suivi du ratio de *Cache Hit* (`keyspace_hits` / (`keyspace_hits` + `keyspace_misses`)) permet d'évaluer l'efficacité de la stratégie de cache. Un ratio faible peut indiquer un TTL trop court, une politique d'éviction inadaptée ou un modèle d'accès aux données qui ne bénéficie pas de la mise en cache. Enfin, pour éviter le phénomène de *Cache Stampede*, l'implémentation de verrous distribués (via `SETNX` ou Redlock) lors du rafraîchissement d'une clé expirée est une pratique recommandée pour protéger la base de données sous-jacente.

### Performance, Reliability, Scalability, and Security considerations

L'utilisation de Redis comme cache introduit des considérations importantes en matière de performance, de fiabilité, de scalabilité et de sécurité, qui doivent être gérées avec soin pour maximiser les bénéfices.

#### Performance

La performance de Redis est intrinsèquement liée à son fonctionnement en mémoire et à son architecture mono-thread événementielle. Pour maintenir des performances optimales, il est crucial de :

*   **Minimiser la latence réseau** : Placer les instances Redis géographiquement proches des applications clientes. Utiliser le *pipelining* pour regrouper les commandes et réduire les allers-retours réseau [9].
*   **Optimiser l'utilisation de la mémoire** : Choisir des politiques d'éviction (`maxmemory-policy`) adaptées aux modèles d'accès aux données. Surveiller la fragmentation mémoire et redémarrer les instances si nécessaire ou utiliser des allocateurs mémoire comme `jemalloc` [6]. Utiliser des encodages compacts (comme `ziplist` ou `intset`) pour les petites structures de données.
*   **Éviter les opérations coûteuses** : Les opérations O(N) sur de très grandes collections peuvent bloquer le thread principal de Redis. Privilégier les opérations O(1) ou O(log N). Si des opérations coûteuses sont inévitables, les exécuter sur des réplicas ou les décharger vers des systèmes de traitement en arrière-plan.

#### Reliability

La fiabilité du cache Redis est essentielle, surtout si le cache contient des données critiques ou si une panne peut entraîner une dégradation significative du service :

*   **Persistance des données** : Bien que Redis soit un cache en mémoire, il offre des options de persistance (RDB pour les snapshots ponctuels et AOF pour la journalisation des commandes) pour récupérer les données après un redémarrage. Le choix entre RDB et AOF, ou une combinaison des deux, dépend du niveau de tolérance à la perte de données [11].
*   **Haute disponibilité** : Utiliser Redis Sentinel pour la surveillance, la détection de pannes et le basculement automatique vers un réplica en cas de défaillance du maître. Pour une disponibilité encore plus élevée et une scalabilité en écriture, Redis Cluster est la solution [12].
*   **Sauvegardes régulières** : Mettre en place des stratégies de sauvegarde et de restauration régulières des données Redis, en particulier pour les caches qui contiennent des données difficiles à reconstruire depuis la source primaire.

#### Scalability

Redis est hautement scalable, mais la stratégie de scalabilité doit être planifiée :

*   **Scalabilité en lecture** : Facilement réalisable en ajoutant des réplicas (esclaves) qui peuvent servir les requêtes de lecture, déchargeant ainsi le maître. Les applications peuvent distribuer les requêtes de lecture entre le maître et les réplicas [12].
*   **Scalabilité en écriture et en capacité** : Nécessite Redis Cluster, qui permet de partitionner les données sur plusieurs nœuds (sharding). Chaque nœud du cluster gère un sous-ensemble des données, permettant d'augmenter la capacité de stockage et le débit d'écriture en ajoutant des nœuds [12].
*   **Mise à l'échelle automatique** : Dans les environnements cloud, utiliser des services gérés (comme Azure Cache for Redis, AWS ElastiCache) qui offrent des fonctionnalités de mise à l'échelle automatique basées sur la charge ou l'utilisation de la mémoire.

#### Security

La sécurité de Redis est souvent négligée, mais elle est cruciale pour protéger les données sensibles en cache :

*   **Authentification et autorisation** : Utiliser des mots de passe robustes (`requirepass`) et, si possible, des mécanismes d'authentification plus avancés (comme ACLs introduites dans Redis 6) pour contrôler l'accès aux commandes et aux clés [13].
*   **Chiffrement du trafic** : Chiffrer les communications entre les clients et les serveurs Redis à l'aide de TLS/SSL. Cela est particulièrement important dans les environnements non fiables ou sur Internet.
*   **Isolation réseau** : Déployer Redis dans un réseau privé ou un sous-réseau isolé, et configurer des pare-feu pour restreindre l'accès uniquement aux applications autorisées. Ne jamais exposer une instance Redis directement sur Internet sans mesures de sécurité adéquates.
*   **Mises à jour régulières** : Maintenir Redis à jour avec les dernières versions pour bénéficier des correctifs de sécurité et des améliorations de performance.

### Official references & Citations

[1] Fast caching solutions with Redis. *Redis.io*. Disponible sur : [https://redis.io/solutions/caching/](https://redis.io/solutions/caching/)
[2] Caching patterns - Database Caching Strategies Using Redis. *AWS Documentation*. Disponible sur : [https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html](https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html)
[3] Redis Deep Dive Part 2 - The Building Blocks. *Thuva4.com*. Disponible sur : [https://thuva4.com/blog/part-2-the-building-blocks/](https://thuva4.com/blog/part-2-the-building-blocks/)
[4] Redis internal: Understand underlying data structures used in Redis. *Blog.hieunt.me*. Disponible sur : [https://blog.hieunt.me/blog/redis-internal-understand-underlying-data-structures-used-in-redis](https://blog.hieunt.me/blog/redis-internal-understand-underlying-data-structures-used-in-redis)
[5] Redis Ziplist. *Redis.io*. Disponible sur : [https://redis.io/glossary/redis-ziplist/](https://redis.io/glossary/redis-ziplist/)
[6] Key eviction. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/develop/reference/eviction/](https://redis.io/docs/latest/develop/reference/eviction/)
[7] Cache Eviction Strategies Every Redis Developer Should Know. *Redis.io Blog*. Disponible sur : [https://redis.io/blog/cache-eviction-strategies/](https://redis.io/blog/cache-eviction-strategies/)
[8] How Redis Internally works ?. What is redis - Neeru K Singh. *Medium.com*. Disponible sur : [https://singhneeruk.medium.com/how-redis-internally-works-in-progress-e2aea2841427](https://singheeruk.medium.com/how-redis-internally-works-in-progress-e2aea2841427)
[9] Pipelining. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/develop/reference/pipelining/](https://redis.io/docs/latest/develop/reference/pipelining/)
[10] Client-side caching introduction. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/develop/clients/client-side-caching/](https://redis.io/docs/latest/develop/clients/client-side-caching/)
[11] Redis Persistence. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/operate/oss_and_stack/persistence/](https://redis.io/docs/latest/operate/oss_and_stack/persistence/)
[12] Redis High Availability. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/operate/oss_and_stack/replication/](https://redis.io/docs/latest/operate/oss_and_stack/replication/)
[13] Redis ACLs. *Redis.io*. Disponible sur : [https://redis.io/docs/latest/develop/reference/security/acl/](https://redis.io/docs/latest/develop/reference/security/acl/)
