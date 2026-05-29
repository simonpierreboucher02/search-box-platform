# Redis
## Sorted Sets

Les Sorted Sets (ensembles triés) constituent l'une des structures de données les plus puissantes et polyvalentes proposées par Redis. Ils combinent les caractéristiques des ensembles (Sets) classiques, garantissant l'unicité de chaque élément, avec celles des listes ordonnées, en associant à chaque membre une valeur numérique appelée "score" [1] [2]. Cette conception hybride permet de maintenir une collection d'éléments uniques tout en offrant un tri automatique et dynamique basé sur ce score, ce qui rend les Sorted Sets particulièrement adaptés aux scénarios nécessitant un classement en temps réel, tels que les classements de jeux (leaderboards), les systèmes de limitation de débit (rate limiters) ou la gestion de files d'attente prioritaires [1] [3].

Historiquement, Redis a introduit les Sorted Sets pour répondre au besoin croissant de manipuler des données ordonnées avec des performances élevées. Contrairement aux ensembles standards où l'ordre des éléments n'est pas garanti, chaque membre d'un Sorted Set est positionné de manière déterministe. Si deux membres possèdent le même score, Redis les ordonne de manière lexicographique, assurant ainsi une prévisibilité totale dans la récupération des données [1]. Cette structure permet des opérations d'insertion, de suppression et de recherche avec une complexité temporelle logarithmique, offrant un équilibre optimal entre la flexibilité des données et l'efficacité des requêtes [4].

### Core Concepts & Terminology

Pour maîtriser les Sorted Sets, il est essentiel de comprendre les concepts fondamentaux qui régissent leur fonctionnement. Le tableau suivant récapitule la terminologie clé associée à cette structure de données :

| Concept | Description |
| :--- | :--- |
| **Member** | Une chaîne de caractères unique (string) stockée dans le Sorted Set. Les doublons ne sont pas autorisés [1]. |
| **Score** | Une valeur numérique à virgule flottante (64-bit float) associée à chaque membre, utilisée pour déterminer son ordre dans l'ensemble [1] [2]. |
| **Rank** | La position d'un membre dans le Sorted Set, indexée à partir de 0. Le membre avec le score le plus bas a le rang 0 [2]. |
| **Lexicographical Order** | L'ordre alphabétique utilisé pour trier les membres ayant des scores identiques. La comparaison s'effectue octet par octet [1]. |
| **ZSET** | L'abréviation couramment utilisée dans la documentation et les commandes Redis pour désigner un Sorted Set [2]. |

### Internal Mechanisms & Data Structure Internals

L'efficacité des Sorted Sets repose sur une implémentation interne sophistiquée qui s'adapte dynamiquement à la taille de la collection. Redis utilise deux structures de données distinctes pour optimiser l'utilisation de la mémoire et les performances des opérations : le `listpack` (anciennement `ziplist`) et une combinaison de `hash table` et de `skiplist` [5] [6].

Pour les Sorted Sets de petite taille, Redis privilégie une structure compacte appelée `listpack` (qui a remplacé la `ziplist` dans les versions récentes). Cette structure stocke les membres et leurs scores de manière contiguë en mémoire, ce qui réduit considérablement l'empreinte mémoire (memory overhead) [5]. Par défaut, un Sorted Set utilise un `listpack` tant qu'il contient moins de 128 éléments et que la taille maximale de chaque élément ne dépasse pas 64 octets [5]. Bien que les opérations sur un `listpack` aient une complexité de $O(N)$, la petite taille de la collection garantit des performances très rapides grâce à la localité du cache CPU [7].

Lorsque le Sorted Set dépasse ces seuils, Redis convertit automatiquement la structure en une combinaison d'une table de hachage (`hash table`) et d'une liste à sauts (`skiplist`) [4] [5]. La table de hachage permet de mapper chaque membre à son score, offrant un accès en temps constant $O(1)$ pour récupérer le score d'un élément spécifique [4]. Simultanément, la `skiplist` maintient les membres triés par score, permettant des opérations d'insertion, de suppression et de recherche de plages (range queries) avec une complexité moyenne de $O(\log N)$ [4] [6].

La `skiplist` est une structure de données probabiliste inventée par William Pugh, qui offre une alternative plus simple et tout aussi performante aux arbres équilibrés (balanced trees) [6] [8]. Elle est constituée de plusieurs niveaux de listes chaînées, où chaque niveau supérieur agit comme une "voie rapide" (express lane) sautant un certain nombre d'éléments [4]. Dans l'implémentation de Redis, la `skiplist` est doublement chaînée au niveau le plus bas pour permettre des parcours inversés efficaces (utilisés par des commandes comme `ZREVRANGE`) [6]. De plus, chaque nœud de la `skiplist` stocke une valeur appelée `span`, qui représente le nombre de nœuds traversés pour l'atteindre. Cette astuce permet à Redis de calculer le rang d'un élément (`ZRANK`) en $O(\log N)$ en additionnant simplement les `spans` lors de la recherche [4] [6].

### Memory Behavior & Network Behavior

Le comportement en mémoire des Sorted Sets dépend fortement de l'encodage utilisé. L'encodage `listpack` est extrêmement économe en mémoire, mais il nécessite des réallocations de mémoire lors de l'ajout de nouveaux éléments, ce qui peut fragmenter la mémoire si la collection grandit fréquemment. À l'inverse, l'encodage `skiplist` consomme plus de mémoire en raison des pointeurs supplémentaires requis pour maintenir les différents niveaux de la liste et de la table de hachage associée [6]. Redis permet de configurer les seuils de conversion via les paramètres `zset-max-listpack-entries` et `zset-max-listpack-value` dans le fichier `redis.conf`, offrant ainsi aux administrateurs la possibilité d'ajuster le compromis entre utilisation de la mémoire et performances CPU [5].

Sur le plan réseau, les opérations sur les Sorted Sets peuvent générer un trafic important si elles impliquent la récupération de grandes plages de données. Par exemple, une commande `ZRANGE` demandant des milliers d'éléments avec l'option `WITHSCORES` renverra une réponse volumineuse, ce qui peut saturer la bande passante réseau et bloquer le thread principal de Redis pendant la sérialisation de la réponse [5]. Il est donc recommandé d'utiliser la pagination ou des itérateurs comme `ZSCAN` pour limiter la taille des réponses réseau [5].

### Common Workflows & Advanced Techniques

Les Sorted Sets sont au cœur de nombreux modèles de conception (design patterns) dans les applications modernes. Voici quelques flux de travail courants et techniques avancées :

**1. Leaderboards (Classements)**
C'est le cas d'usage le plus emblématique. Les joueurs sont ajoutés avec leur score, et Redis maintient le classement en temps réel.
- Ajouter ou mettre à jour un score : `ZADD leaderboard 1500 "player:1"`
- Obtenir le top 10 : `ZREVRANGE leaderboard 0 9 WITHSCORES`
- Obtenir le rang d'un joueur : `ZREVRANK leaderboard "player:1"` [1] [2].

**2. Rate Limiting (Limitation de débit)**
Les Sorted Sets permettent d'implémenter des limiteurs de débit à fenêtre glissante (sliding window rate limiters). Le score représente le timestamp de la requête, et le membre est un identifiant unique (ex: UUID).
- Ajouter une requête : `ZADD rate_limit:user_id <current_timestamp> <uuid>`
- Supprimer les requêtes hors de la fenêtre : `ZREMRANGEBYSCORE rate_limit:user_id -inf <current_timestamp - window_size>`
- Compter les requêtes valides : `ZCARD rate_limit:user_id` [1] [4].

**3. Time-Series Data (Séries temporelles)**
Bien que Redis propose un module dédié (RedisTimeSeries), les Sorted Sets peuvent être utilisés pour stocker des événements chronologiques simples, où le score est le timestamp de l'événement [1].

**4. Set Operations (Opérations sur les ensembles)**
Redis permet de réaliser des intersections (`ZINTERSTORE`) et des unions (`ZUNIONSTORE`) sur plusieurs Sorted Sets. Ces commandes sont puissantes mais coûteuses en temps de calcul ($O(N \times K + M \log M)$). Elles permettent d'appliquer des poids (`WEIGHTS`) et des fonctions d'agrégation (`SUM`, `MIN`, `MAX`) pour combiner les scores [2] [5].

### Real-world Examples & Production Recommendations

Dans un environnement de production, la gestion des Sorted Sets volumineux nécessite des précautions particulières pour éviter de bloquer le serveur Redis, qui est fondamentalement monothreadé pour l'exécution des commandes.

**Pagination et Itération :**
Évitez d'utiliser `ZRANGE myzset 0 -1` sur de grands ensembles, car cela retourne tous les éléments et bloque Redis avec une complexité $O(N)$ [5]. Utilisez plutôt la pagination avec `ZRANGE` ou la commande `ZSCAN` pour itérer de manière incrémentale sur les éléments sans bloquer le serveur [5].

**Suppression de grands ensembles :**
La commande `DEL` sur un Sorted Set contenant des millions d'éléments bloquera Redis pendant la libération de la mémoire. Il est impératif d'utiliser la commande `UNLINK`, qui supprime la clé de l'espace de noms de manière asynchrone dans un thread d'arrière-plan [5]. Pour une suppression progressive, `ZREMRANGEBYRANK` peut être utilisé par lots [5].

**Partitionnement (Sharding) :**
Si un Sorted Set devient trop grand (par exemple, un classement global historique), il est recommandé de le partitionner. Au lieu d'un seul grand classement, utilisez des classements temporels (ex: `leaderboard:2023-10`, `leaderboard:2023-11`). Cela maintient les ensembles sous le seuil du `listpack` plus longtemps et facilite la purge des anciennes données [5].

### Performance, Reliability, Scalability, and Security considerations

**Performance :**
Les performances des Sorted Sets sont exceptionnelles grâce à la `skiplist`. Les opérations d'insertion (`ZADD`), de suppression (`ZREM`) et de recherche (`ZRANK`, `ZSCORE`) s'exécutent en $O(\log N)$ [4] [5]. Cependant, les opérations d'intersection et d'union (`ZINTERSTORE`, `ZUNIONSTORE`) sont très coûteuses et doivent être utilisées avec parcimonie ou exécutées sur des réplicas en lecture pour ne pas impacter le nœud primaire [5].

**Reliability & Scalability :**
La fiabilité des Sorted Sets est garantie par les mécanismes de persistance de Redis (RDB et AOF). Lors de la restauration à partir d'un fichier RDB, Redis reconstruit la `skiplist` et la table de hachage en mémoire. Pour la scalabilité, les Sorted Sets volumineux peuvent poser problème dans un environnement Redis Cluster si une seule clé concentre tout le trafic (hot key). Le partitionnement temporel ou logique est la solution recommandée pour distribuer la charge sur plusieurs nœuds [5].

**Security :**
D'un point de vue sécurité, les Sorted Sets ne présentent pas de vulnérabilités spécifiques, mais ils peuvent être le vecteur d'attaques par déni de service (DoS) si un attaquant parvient à forcer l'exécution de commandes coûteuses comme `ZUNIONSTORE` sur de très grands ensembles. L'utilisation des Access Control Lists (ACL) introduites dans Redis 6 permet de restreindre l'accès à ces commandes potentiellement dangereuses pour les utilisateurs non autorisés [1].

### References

[1] Redis Official Documentation: Redis sorted sets. https://redis.io/docs/latest/develop/data-types/sorted-sets/
[2] Redis Glossary: Redis Sorted Sets. https://redis.io/glossary/redis-sorted-sets/
[3] Redis Official Documentation: Redis data types. https://redis.io/docs/latest/develop/data-types/
[4] Jothi P. N. (2023). Redis Sorted Sets - Under the Hood. https://jothipn.github.io/2023/04/07/redis-sorted-set.html
[5] Nawaz Dhandala (2026). How Redis Handles Large Sorted Set Operations. https://oneuptime.com/blog/post/2026-03-31-redis-how-redis-handles-large-sorted-set-operations/view
[6] Prashant Saksena (2024). Redis Sorted Set Internals. https://medium.com/@saksenaprashant06/redis-sorted-set-internals-fd8840efa9d9
[7] RedisGate. Redis SKIP List of ZSETS (SORTED SETS). https://redisgate.kr/redis/configuration/internal_skiplist.php
[8] James Fisher (2018). How is the Redis sorted set implemented? https://jameshfisher.com/2018/04/22/redis-sorted-set/