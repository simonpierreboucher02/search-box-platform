# Redis
## 4. Redis Data Model and Core Concepts

Redis (REmote DIctionary Server) s'est imposé comme l'une des bases de données en mémoire les plus performantes et polyvalentes de l'écosystème NoSQL. Contrairement aux bases de données relationnelles traditionnelles qui stockent les données sous forme de tables et de lignes, Redis est fondamentalement un serveur de structures de données. Il permet aux développeurs de manipuler des types de données complexes directement en mémoire, offrant ainsi une latence extrêmement faible et un débit élevé [1]. Historiquement conçu pour résoudre les problèmes de performance liés aux bases de données sur disque, Redis a évolué d'un simple magasin clé-valeur vers un système multi-modèle capable de gérer des cas d'usage allant du cache applicatif à la gestion de files d'attente, en passant par l'analyse en temps réel et le traitement de flux d'événements [2].

Le modèle de données de Redis repose sur une architecture où chaque clé est associée à une structure de données spécifique. Cette approche permet d'exécuter des opérations atomiques et optimisées directement sur les données, sans avoir à les extraire, les modifier côté client, puis les réécrire. La puissance de Redis réside dans sa capacité à fournir des structures de données natives qui correspondent aux concepts familiers des langages de programmation, tout en garantissant des performances prévisibles grâce à son exécution principalement mono-threadée et son modèle d'E/S non bloquant [3].

### Core Concepts & Terminology

Pour maîtriser Redis, il est essentiel de comprendre les concepts fondamentaux qui régissent son fonctionnement et les types de données qu'il propose. Le tableau suivant récapitule les principales structures de données et la terminologie associée.

| Concept / Type de Donnée | Description | Cas d'Usage Typiques |
| :--- | :--- | :--- |
| **Keyspace** | L'espace de noms global où toutes les clés sont stockées. Redis utilise un dictionnaire global (hash table) pour mapper les clés vers leurs valeurs respectives. | Gestion globale des données, expiration (TTL), éviction. |
| **Strings** | Le type de base, représentant une séquence d'octets. Peut contenir du texte, des entiers ou des données binaires (jusqu'à 512 Mo). | Mise en cache, compteurs, stockage de sessions, bitmaps. |
| **Lists** | Collections ordonnées de chaînes de caractères, implémentées sous forme de listes chaînées. L'insertion aux extrémités est en O(1). | Files d'attente (queues), flux d'activités, historiques récents. |
| **Sets** | Collections non ordonnées de chaînes uniques. Permet des opérations ensemblistes rapides (intersection, union, différence). | Tags, filtrage d'éléments uniques, relations (amis en commun). |
| **Hashes** | Structures de type dictionnaire associant des champs à des valeurs. Idéal pour représenter des objets avec de multiples attributs. | Profils utilisateurs, entités structurées, compteurs multiples. |
| **Sorted Sets (ZSets)** | Collections de chaînes uniques ordonnées par un score flottant. Permet des requêtes par rang ou par plage de scores. | Classements (leaderboards), indexation spatio-temporelle, files de priorité. |
| **Streams** | Structure de données agissant comme un journal (log) en ajout seul, permettant l'enregistrement et la distribution d'événements. | Messagerie asynchrone, architecture orientée événements, traitement de flux. |

### Internal Mechanisms & Data Structure Internals

L'efficacité de Redis ne provient pas seulement du fait qu'il opère en mémoire, mais surtout de la manière dont il implémente ses structures de données en interne. Redis utilise un système d'encodage dynamique (encoding) qui adapte la représentation en mémoire d'une structure de données en fonction de sa taille et du nombre d'éléments qu'elle contient. Cette optimisation transparente permet de concilier vitesse d'exécution et économie de mémoire [4].

Au cœur de Redis se trouve la structure `redisObject`, qui enveloppe chaque valeur stockée. Cet objet contient des métadonnées cruciales telles que le type logique de la donnée (String, List, Set, etc.), l'encodage interne utilisé, des informations pour la politique d'éviction (LRU/LFU) et un pointeur vers la structure de données réelle [4].

Pour les chaînes de caractères, Redis n'utilise pas les chaînes standard du langage C, mais une structure propriétaire appelée **Simple Dynamic String (SDS)**. Les SDS stockent explicitement la longueur de la chaîne et l'espace alloué, ce qui permet des opérations de calcul de longueur en O(1), garantit la sécurité binaire (binary safety) pour stocker n'importe quel type de données, et optimise les concaténations grâce à une stratégie de pré-allocation d'espace [5].

Les listes (Lists) sont implémentées à l'aide d'une structure hybride appelée **quicklist**. Une quicklist est une liste doublement chaînée dont chaque nœud est un **ziplist** (ou `listpack` dans les versions récentes). Un ziplist est un bloc de mémoire contigu qui stocke plusieurs éléments de manière très compacte, éliminant ainsi le surcoût des pointeurs habituels des listes chaînées. Cette approche combine l'efficacité mémoire des tableaux avec la flexibilité d'insertion des listes chaînées [4].

Pour les ensembles (Sets) contenant uniquement de petits entiers, Redis utilise un **intset**. Il s'agit d'un tableau ordonné d'entiers qui ajuste dynamiquement la taille de ses éléments (16, 32 ou 64 bits) pour minimiser l'empreinte mémoire. Les recherches s'y effectuent par dichotomie en O(log N). Lorsque l'ensemble s'agrandit ou intègre des chaînes de caractères, Redis bascule automatiquement vers une table de hachage (hashtable) classique pour maintenir des performances en O(1) [6].

Les ensembles triés (Sorted Sets) s'appuient sur une combinaison sophistiquée de deux structures : une table de hachage (dict) pour retrouver rapidement le score d'un élément, et une **skiplist** (liste à sauts) pour maintenir l'ordre et permettre des requêtes de plages efficaces. La skiplist est une structure probabiliste offrant des performances comparables aux arbres équilibrés (O(log N) pour l'insertion, la recherche et la suppression), mais avec une implémentation plus simple et un surcoût mémoire moindre. Pour les petits ensembles triés, Redis utilise à nouveau un ziplist/listpack pour économiser la mémoire [4].

### Memory Behavior & Network Behavior

La gestion de la mémoire est un aspect critique du modèle de données de Redis. Étant une base de données in-memory, la capacité de stockage est strictement limitée par la RAM disponible. Redis alloue la mémoire via des allocateurs optimisés (comme jemalloc) pour limiter la fragmentation. Lorsque la limite de mémoire définie par la directive `maxmemory` est atteinte, Redis applique une politique d'éviction (maxmemory-policy) telle que LRU (Least Recently Used), LFU (Least Frequently Used) ou volatile-ttl pour libérer de l'espace en supprimant des clés [7].

L'optimisation de la mémoire passe également par le partage d'objets. Redis pré-alloue un pool d'entiers fréquemment utilisés (de 0 à 9999) et partage ces instances en mémoire au lieu d'en créer de nouvelles, réduisant ainsi considérablement l'empreinte mémoire pour les compteurs et les petits identifiants.

Sur le plan réseau, Redis utilise un modèle d'E/S multiplexé (I/O multiplexing) basé sur des appels système comme `epoll` ou `kqueue`. Bien que l'exécution des commandes soit historiquement mono-threadée (garantissant l'atomicité sans nécessiter de verrous complexes), Redis gère des milliers de connexions clientes simultanées de manière asynchrone. Les requêtes réseau sont lues, placées dans des tampons, puis traitées séquentiellement par la boucle d'événements principale (event loop). Depuis la version 6, Redis a introduit le multi-threading pour les opérations d'E/S réseau (lecture et écriture des tampons), ce qui permet d'augmenter significativement le débit global tout en conservant l'exécution mono-threadée des commandes [3].

### Common Workflows & Advanced Techniques

Le modèle de données riche de Redis permet d'implémenter des flux de travail complexes avec un minimum de code. L'une des techniques les plus courantes est l'utilisation des Hashes pour représenter des objets métiers. Au lieu de sérialiser un objet JSON complet dans une String, stocker les attributs dans un Hash permet de lire ou modifier des champs spécifiques sans transférer l'objet entier sur le réseau.

```redis
HSET user:1001 username "alice" email "alice@example.com" last_login "2023-10-01"
HINCRBY user:1001 visits 1
HGET user:1001 email
```

Les Sorted Sets sont incontournables pour les systèmes de classement ou la gestion de fenêtres temporelles (time-series basiques). En utilisant un timestamp comme score, il est possible de maintenir une fenêtre glissante d'événements récents.

```redis
ZADD rate_limit:api_key_123 1696152000 "req_1"
ZADD rate_limit:api_key_123 1696152005 "req_2"
ZREMRANGEBYSCORE rate_limit:api_key_123 -inf 1696151900
ZCARD rate_limit:api_key_123
```

Une technique avancée d'optimisation mémoire consiste à exploiter les encodages compacts (ziplist/listpack). Si vous avez des millions de petites paires clé-valeur, les stocker directement dans le keyspace global consommera beaucoup de mémoire à cause du surcoût des structures `dictEntry` et `redisObject`. L'astuce consiste à regrouper ces clés dans des Hashes (par exemple, en utilisant les premiers caractères de la clé comme nom du Hash et le reste comme champ). Tant que le Hash contient moins d'éléments que la limite `hash-max-ziplist-entries`, il sera encodé de manière ultra-compacte, divisant parfois l'empreinte mémoire par cinq ou plus [4].

### Real-world Examples & Production Recommendations

Dans des environnements de production réels, le choix de la structure de données a un impact direct sur la scalabilité. Par exemple, Twitter utilise massivement les listes et les ensembles Redis pour gérer les timelines des utilisateurs et les graphes d'abonnements. Les identifiants des tweets sont poussés dans des listes bornées (avec `LTRIM`) pour maintenir les N derniers tweets en mémoire cache.

Pour les recommandations en production, il est impératif de surveiller la complexité temporelle des commandes. Des commandes comme `KEYS *` ou `SMEMBERS` sur de très grands ensembles peuvent bloquer le thread principal de Redis, provoquant des pics de latence pour tous les autres clients. Il faut privilégier les commandes itératives comme `SCAN`, `SSCAN` ou `ZSCAN` qui parcourent les collections par petits lots sans bloquer le serveur.

De plus, il est recommandé de configurer judicieusement les seuils d'encodage (par exemple `list-max-ziplist-size` ou `set-max-intset-entries`) en fonction des caractéristiques spécifiques des données de l'application. Un profilage régulier avec la commande `MEMORY USAGE` permet d'identifier les structures de données qui consomment le plus de ressources et d'ajuster le modèle en conséquence.

### Performance, Reliability, Scalability, and Security considerations

Les performances de Redis sont exceptionnelles, atteignant couramment des centaines de milliers d'opérations par seconde sur un seul nœud. Cependant, cette performance dépend de la bonne adéquation entre le modèle de données choisi et les schémas d'accès. L'utilisation de structures inadaptées (comme de très longues listes nécessitant des accès aléatoires) dégradera les performances.

En termes de fiabilité, bien que Redis soit in-memory, il propose des mécanismes de persistance (RDB pour les snapshots ponctuels et AOF pour le journal d'ajout) pour éviter la perte de données en cas de redémarrage. Le modèle de données influence la taille et le temps de génération de ces fichiers de persistance.

Pour la scalabilité, Redis Cluster permet de distribuer le keyspace sur plusieurs nœuds. Il est crucial de concevoir le modèle de données en tenant compte du partitionnement (sharding). Les opérations multi-clés (comme les intersections de Sets) ne sont possibles que si toutes les clés impliquées résident sur le même nœud (hash slot). L'utilisation de "hash tags" (ex: `{user:1001}:profile` et `{user:1001}:settings`) permet de forcer le routage de clés liées vers le même nœud.

Sur le plan de la sécurité, Redis est conçu pour être déployé dans des environnements de confiance. Les structures de données elles-mêmes ne portent pas de permissions granulaires. La sécurité repose sur l'isolation réseau, l'authentification globale (ou via les ACLs introduites dans Redis 6 pour restreindre l'accès à certaines commandes ou certains préfixes de clés) et le chiffrement TLS en transit [8].

### References

[1] Redis Official Documentation, "Redis data types", https://redis.io/docs/latest/develop/data-types/
[2] IBM Think Topics, "What is Redis?", https://www.ibm.com/think/topics/redis
[3] Better Programming, "An In-Depth Look Into the Internal Workings of Redis", https://betterprogramming.pub/internals-workings-of-redis-718f5871be84
[4] Thuva4 Blog, "Redis Deep Dive Part 2 - The Building Blocks", https://thuva4.com/blog/part-2-the-building-blocks/
[5] DevOps.dev, "Redis underlying data structure: Everything you need to know", https://blog.devops.dev/redis-underlying-data-structure-everything-you-need-to-know-aafd99840c2b
[6] Eric's Blog, "Redis Internal Data Structure: Intset", http://blog.wjin.org/posts/redis-internal-data-structure-intset.html
[7] Redis Official Documentation, "Memory optimization", https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/
[8] Redis Official Documentation, "Redis security", https://redis.io/docs/latest/operate/oss_and_stack/management/security/}}))