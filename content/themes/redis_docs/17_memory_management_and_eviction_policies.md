# Redis
## Gestion de la Mémoire et Politiques d'Éviction

### 1. Vue d'ensemble et Introduction Conceptuelle

Redis (Remote Dictionary Server) est un magasin de données en mémoire, open-source, utilisé comme base de données, cache et courtier de messages. Sa performance exceptionnelle est largement due à sa capacité à stocker les données directement en mémoire vive (RAM). Cependant, cette caractéristique impose une gestion rigoureuse de la mémoire pour garantir la stabilité et l'efficacité du système. La gestion de la mémoire dans Redis englobe l'allocation, l'optimisation de l'utilisation et la libération de l'espace. Lorsque la mémoire disponible atteint ses limites, Redis doit décider quelles données supprimer pour faire de la place aux nouvelles entrées, un processus régi par des **politiques d'éviction**.

L'optimisation de la mémoire et la configuration appropriée des politiques d'éviction sont cruciales pour les déploiements Redis en production. Une mauvaise gestion peut entraîner une fragmentation excessive, des performances dégradées, voire des pannes de service dues à un manque de mémoire (Out-Of-Memory, OOM).

### 2. Concepts Clés et Terminologie

Pour comprendre la gestion de la mémoire dans Redis, plusieurs termes et concepts sont fondamentaux :

*   **`maxmemory`** : Directive de configuration qui spécifie la quantité maximale de mémoire que Redis peut utiliser pour les données. Une fois cette limite atteinte, Redis applique la politique d'éviction configurée.
*   **RSS (Resident Set Size)** : Quantité de mémoire physique (RAM) utilisée par le processus Redis. Elle peut être supérieure à la mémoire logique utilisée par Redis en raison de la fragmentation de la mémoire.
*   **Fragmentation de la mémoire** : Phénomène où la mémoire physique utilisée par Redis (RSS) est significativement plus élevée que la mémoire logique rapportée par Redis. Cela se produit lorsque l'allocateur de mémoire ne peut pas libérer efficacement les blocs de mémoire au système d'exploitation après la suppression de clés.
*   **Allocateur de mémoire** : Logiciel responsable de la gestion de la mémoire dynamique. Redis utilise par défaut `jemalloc` sur Linux, connu pour sa faible fragmentation, mais peut être configuré pour utiliser `libc malloc` ou `tcmalloc`.
*   **Politique d'éviction** : Règle définie pour déterminer quelles clés doivent être supprimées lorsque la limite `maxmemory` est atteinte, afin de libérer de l'espace pour de nouvelles données.
*   **TTL (Time To Live)** : Durée de vie associée à une clé, après laquelle elle est automatiquement expirée et supprimée par Redis.

Voici un tableau récapitulatif des politiques d'éviction disponibles dans Redis [2, 3] :

| Politique d'Éviction | Description |
| :------------------- | :---------- |
| `noeviction`         | Aucune clé n'est évincée. Les tentatives d'écriture de nouvelles données échouent avec une erreur si la limite `maxmemory` est atteinte. |
| `allkeys-lru`        | Évince les clés les moins récemment utilisées (Least Recently Used) parmi *toutes* les clés. |
| `allkeys-lfu`        | Évince les clés les moins fréquemment utilisées (Least Frequently Used) parmi *toutes* les clés. |
| `allkeys-random`     | Évince des clés aléatoirement parmi *toutes* les clés. |
| `allkeys-lrm`        | Évince les clés les moins récemment modifiées (Least Recently Modified) parmi *toutes* les clés. |
| `volatile-lru`       | Évince les clés les moins récemment utilisées parmi celles qui ont un TTL défini. |
| `volatile-lfu`       | Évince les clés les moins fréquemment utilisées parmi celles qui ont un TTL défini. |
| `volatile-random`    | Évince des clés aléatoirement parmi celles qui ont un TTL défini. |
| `volatile-ttl`       | Évince les clés ayant le TTL le plus court parmi celles qui ont un TTL défini. |
| `volatile-lrm`       | Évince les clés les moins récemment modifiées parmi celles qui ont un TTL défini. |

### 3. Mécanismes Internes et Structures de Données

Redis est conçu pour être extrêmement efficace en mémoire. Cela est réalisé grâce à plusieurs mécanismes internes et l'utilisation intelligente de structures de données optimisées.

#### 3.1. Allocateurs de Mémoire

Par défaut, Redis utilise `jemalloc` sur les systèmes Linux. `jemalloc` est un allocateur de mémoire qui minimise la fragmentation de la mémoire en utilisant des classes de taille et des allocations par arène, ce qui réduit la surcharge et améliore les performances par rapport à l'allocateur `libc malloc` standard. L'utilisation de `jemalloc` contribue à une meilleure gestion de la mémoire, notamment en limitant la fragmentation [4, 5].

#### 3.2. Structures de Données Internes Optimisées

Redis utilise des encodages spéciaux pour les petites structures de données afin de réduire leur empreinte mémoire. Ces encodages sont transparents pour l'utilisateur et sont automatiquement convertis en structures plus génériques lorsque les données dépassent certains seuils configurables. Les principales structures de données et leurs optimisations incluent :

*   **String (Chaîne de caractères)** : Les petites chaînes sont stockées directement dans la structure `redisObject` ou utilisent un encodage `embstr` pour les chaînes de taille moyenne, ce qui réduit les allocations de mémoire et améliore la localité du cache. Les chaînes plus grandes utilisent un encodage `raw`.
*   **List (Liste)** : Les listes de petite taille ou contenant peu d'éléments peuvent être encodées sous forme de `ziplist` (jusqu'à Redis 6.2) ou `listpack` (à partir de Redis 7.0). Ces structures stockent les éléments de manière contiguë en mémoire, réduisant la surcharge des pointeurs. Lorsque les listes deviennent plus grandes, elles sont converties en `quicklist`, une liste de `ziplists` ou `listpacks`.
*   **Hash (Hachage)** : Les petits hachages sont encodés en `ziplist` ou `listpack`. Cela est particulièrement efficace pour représenter des objets avec plusieurs champs, car cela permet de stocker l'ensemble de l'objet de manière très compacte. Par exemple, au lieu d'utiliser une clé Redis distincte pour chaque champ d'un utilisateur (nom, email, etc.), un seul hachage peut contenir tous ces champs, réduisant considérablement l'empreinte mémoire [1].
*   **Set (Ensemble)** : Les ensembles composés uniquement d'entiers de petite taille peuvent être encodés en `intset`. Pour les ensembles plus grands ou contenant des chaînes, une table de hachage est utilisée.
*   **Sorted Set (Ensemble trié)** : Les ensembles triés de petite taille peuvent être encodés en `ziplist` ou `listpack`. Pour les ensembles triés plus grands, une combinaison de `skiplist` et de table de hachage est utilisée pour garantir des performances O(log N) pour la plupart des opérations.

Ces encodages spéciaux sont configurables via des directives dans `redis.conf`, telles que `hash-max-ziplist-entries` ou `zset-max-listpack-entries`, permettant aux administrateurs d'ajuster le compromis entre l'efficacité de la mémoire et la performance CPU lors des conversions.

### 4. Comportement de la Mémoire et du Réseau

#### 4.1. Comportement de la Mémoire

Redis stocke la plupart des données en RAM pour des performances optimales. La directive `maxmemory` est essentielle pour contrôler la consommation de mémoire. Si `maxmemory` n'est pas définie, Redis continuera d'allouer de la mémoire jusqu'à épuisement des ressources système, ce qui peut entraîner un plantage du serveur. Il est donc fortement recommandé de toujours configurer une limite de mémoire.

Il est important de noter que Redis ne libère pas toujours la mémoire au système d'exploitation immédiatement après la suppression de clés. La plupart des allocateurs de mémoire fonctionnent de cette manière : ils réutilisent les blocs de mémoire libérés pour de nouvelles allocations internes plutôt que de les retourner au système d'exploitation. Cela signifie que le RSS du processus Redis peut rester élevé même si la quantité de données logiques stockées a diminué. Pour cette raison, la planification de la mémoire doit être basée sur l'utilisation maximale de la mémoire prévue [1].

La fragmentation de la mémoire est un aspect crucial. Le ratio de fragmentation (rapport entre le RSS et la mémoire utilisée par Redis) peut indiquer l'efficacité de l'utilisation de la mémoire. Un ratio élevé peut signaler une fragmentation importante, souvent due à des motifs d'accès aux données qui créent de nombreux petits blocs de mémoire non contigus.

#### 4.2. Comportement du Réseau

Bien que la gestion de la mémoire soit principalement une préoccupation interne, elle a des implications sur le comportement réseau. Des opérations gourmandes en mémoire, comme la réplication ou la persistance (AOF/RDB), nécessitent des tampons mémoire qui ne sont pas comptabilisés dans `maxmemory`. Ces tampons sont utilisés pour stocker les mises à jour en attente d'être écrites sur les réplicas ou les fichiers de persistance. Si ces tampons deviennent trop grands, ils peuvent consommer des ressources système supplémentaires et potentiellement affecter la latence du réseau ou la disponibilité du service [3].

### 5. Flux de Travail Courants et Techniques Avancées

#### 5.1. Configuration de `maxmemory` et des Politiques d'Éviction

La configuration de `maxmemory` est la première étape pour gérer la mémoire. Elle peut être définie dans `redis.conf` ou à l'exécution via `CONFIG SET`:

```bash
# Dans redis.conf
maxmemory 2gb
maxmemory-policy allkeys-lru

# À l'exécution via redis-cli
CONFIG SET maxmemory 2gb
CONFIG SET maxmemory-policy allkeys-lru
```

Le choix de la politique d'éviction dépend fortement du modèle d'accès aux données de l'application. Pour les caches généraux où un sous-ensemble de données est accédé plus fréquemment, `allkeys-lru` est un excellent choix par défaut. Si les clés ont des durées de vie prédéfinies, `volatile-ttl` peut être plus approprié.

#### 5.2. Optimisation des Structures de Données

*   **Utiliser des Hachages pour les Objets** : Comme mentionné précédemment, regrouper les champs d'un objet dans un seul hachage Redis est beaucoup plus efficace en mémoire que d'utiliser des clés séparées pour chaque champ [1].
*   **Utiliser des Bitmaps et HyperLogLogs** : Pour des cas d'utilisation spécifiques comme le comptage d'éléments uniques ou le suivi de l'état binaire (ex: utilisateurs connectés), les bitmaps (`SETBIT`, `GETBIT`) et les HyperLogLogs (`PFADD`, `PFCOUNT`) offrent une efficacité mémoire remarquable.
*   **Définir des TTL** : L'utilisation de `EXPIRE` ou `SETEX` pour définir des durées de vie sur les clés permet à Redis de gérer automatiquement la suppression des données obsolètes, réduisant ainsi la pression sur la mémoire et les politiques d'éviction.

#### 5.3. Surveillance de la Mémoire

La commande `INFO memory` fournit des statistiques détaillées sur l'utilisation de la mémoire par Redis, y compris `used_memory`, `used_memory_rss`, `mem_fragmentation_ratio`, et `mem_not_counted_for_evict`. Ces métriques sont essentielles pour diagnostiquer les problèmes de mémoire et ajuster la configuration.

```bash
redis-cli INFO memory
```

La section `INFO stats` contient `keyspace_hits` et `keyspace_misses`, qui sont cruciaux pour évaluer l'efficacité du cache et de la politique d'éviction. Un faible taux de `keyspace_hits` peut indiquer une politique d'éviction inadaptée ou une taille de cache insuffisante [3].

### 6. Exemples Concrets et Recommandations pour la Production

#### 6.1. Exemples Concrets

*   **Cache de Session Utilisateur** : Utiliser `allkeys-lru` avec un `maxmemory` défini pour stocker les sessions utilisateur. Les sessions les moins récemment utilisées seront automatiquement évincées lorsque le cache est plein.
*   **Données de Catalogue Produit** : Si un sous-ensemble de produits est très populaire, `allkeys-lfu` pourrait être utilisé pour conserver les produits les plus consultés en mémoire.
*   **File d'attente de Tâches** : Pour une file d'attente où les tâches ont une durée de validité limitée, `volatile-ttl` serait idéal, garantissant que les tâches expirées sont supprimées en premier.

#### 6.2. Recommandations pour la Production

1.  **Définir `maxmemory`** : Toujours définir une limite `maxmemory` explicite pour éviter les problèmes d'OOM.
2.  **Choisir la Bonne Politique d'Éviction** : Analyser les modèles d'accès aux données de l'application pour choisir la politique la plus appropriée. `allkeys-lru` est un bon point de départ.
3.  **Surveiller la Fragmentation** : Surveiller régulièrement le `mem_fragmentation_ratio`. Si le ratio est constamment élevé (par exemple, > 1.5), cela peut indiquer un problème avec l'allocateur de mémoire ou un besoin de redémarrer l'instance Redis pour libérer la mémoire fragmentée.
4.  **Optimiser les Structures de Données** : Utiliser des hachages pour les objets, des bitmaps pour les drapeaux binaires, et des ensembles pour les collections uniques afin de minimiser l'empreinte mémoire.
5.  **Utiliser les TTL** : Appliquer des TTL aux clés qui n'ont pas besoin d'être stockées indéfiniment. Cela aide à gérer proactivement la mémoire.
6.  **Provisionnement de la Mémoire** : Provisionner la mémoire en fonction de l'utilisation maximale prévue, en tenant compte des tampons de réplication et de persistance.
7.  **Mettre à Jour Redis** : Les versions récentes de Redis incluent des améliorations significatives en matière d'efficacité mémoire et de performances des politiques d'éviction (par exemple, l'algorithme LRU approximatif amélioré dans Redis 3.0) [3].

### 7. Considérations sur la Performance, la Fiabilité, la Scalabilité et la Sécurité

*   **Performance** : Les politiques d'éviction, en particulier `allkeys-lru` et `allkeys-lfu`, utilisent des algorithmes approximatifs pour minimiser l'impact sur les performances. L'algorithme LRU de Redis échantillonne un petit nombre de clés pour trouver les moins récemment utilisées, ce qui est un compromis efficace entre précision et performance [3]. La taille de l'échantillon peut être ajustée via `maxmemory-samples`.
*   **Fiabilité** : Une gestion de la mémoire inadéquate peut compromettre la fiabilité. Un OOM peut entraîner un arrêt inattendu du serveur. Les politiques d'éviction aident à maintenir la disponibilité en garantissant que Redis peut toujours accepter de nouvelles écritures, même sous contrainte de mémoire.
*   **Scalabilité** : La gestion efficace de la mémoire est fondamentale pour la scalabilité. En optimisant l'utilisation de la RAM, on peut stocker plus de données sur une seule instance, ou réduire le nombre d'instances nécessaires dans un cluster. Les fonctionnalités comme Auto Tiering (dans Redis Enterprise) permettent d'étendre la capacité de stockage au-delà de la RAM en utilisant des SSD, améliorant ainsi la scalabilité des grands ensembles de données [2].
*   **Sécurité** : Bien que la gestion de la mémoire ne soit pas directement une fonctionnalité de sécurité, une instance Redis mal configurée en termes de mémoire peut être vulnérable aux attaques par déni de service (DoS) si un attaquant peut forcer l'instance à consommer toute la mémoire disponible, provoquant un OOM. Il est donc crucial de limiter la mémoire et de surveiller son utilisation.

### 8. Références Officielles et Citations

[1] Redis.io. *Memory optimization*. [https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/)
[2] Redis.io. *Eviction policy*. [https://redis.io/docs/latest/operate/rs/databases/memory-performance/eviction-policy/](https://redis.io/docs/latest/operate/rs/databases/memory-performance/eviction-policy/)
[3] Redis.io. *Key eviction*. [https://redis.io/docs/latest/develop/reference/eviction/](https://redis.io/docs/latest/develop/reference/eviction/)
[4] OneUptime. *How Redis jemalloc Memory Allocator Works*. [https://oneuptime.com/blog/post/2026-03-31-redis-jemalloc-memory-allocator/view](https://oneuptime.com/blog/post/2026-03-31-redis-jemalloc-memory-allocator/view)
[5] Stack Overflow. *Memory allocation in redis*. [https://stackoverflow.com/questions/12845020/memory-allocation-in-redis](https://stackoverflow.com/questions/12845020/memory-allocation-in-redis)
