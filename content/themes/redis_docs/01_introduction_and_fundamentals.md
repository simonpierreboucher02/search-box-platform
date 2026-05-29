# Redis
## Introduction et Fondamentaux

### 1. Vue d'ensemble et Introduction historique/conceptuelle

Redis (REmote DIctionary Server) est un magasin de données en mémoire, open-source, largement utilisé comme base de données, cache et courtier de messages. Conçu par Salvatore Sanfilippo en 2009, Redis s'est rapidement imposé grâce à sa vitesse exceptionnelle, sa flexibilité et sa capacité à gérer des structures de données complexes directement en mémoire [1]. Contrairement aux bases de données relationnelles traditionnelles qui stockent les données sur disque, Redis conserve toutes les données en RAM, ce qui lui permet d'atteindre des latences de l'ordre de la sous-milliseconde pour les opérations de lecture et d'écriture [1].

Redis est classé parmi les bases de données NoSQL de type clé-valeur, où des clés uniques sont associées à des valeurs de divers types de données. Cette approche sans schéma offre une grande flexibilité aux développeurs pour organiser leurs données. Sa conception monothreadée pour le traitement des commandes, combinée à des mécanismes de persistance sur disque, garantit à la fois des performances élevées et la durabilité des données [1].

### 2. Concepts fondamentaux et Terminologie

Redis se distingue par sa prise en charge de structures de données riches, allant au-delà du simple stockage de chaînes de caractères. Ces structures sont optimisées pour des modèles d'accès spécifiques, ce qui en fait un outil polyvalent pour de nombreux cas d'utilisation [1].

| Terme | Description | Cas d'utilisation typique |
|---|---|---|
| **Clé (Key)** | Identifiant unique associé à une valeur dans Redis. | Nom d'utilisateur, ID de session, ID de produit |
| **Valeur (Value)** | Donnée stockée, dont le type est défini par Redis (chaîne, liste, hachage, etc.). | Contenu d'une page, liste d'amis, profil utilisateur |
| **Chaînes (Strings)** | Type de données le plus simple, stockant du texte, des nombres ou des données binaires jusqu'à 512 Mo. | Compteurs, valeurs mises en cache, jetons de session |
| **Listes (Lists)** | Collections ordonnées de chaînes de caractères, implémentées comme des listes liées. | Flux d'activités, files de messages |
| **Ensembles (Sets)** | Collections non ordonnées de chaînes de caractères uniques. | Tags, visiteurs uniques, opérations ensemblistes |
| **Hachages (Hashes)** | Mappes de paires champ-valeur, similaires aux objets. | Profils utilisateur, détails de produits |
| **Ensembles triés (Sorted Sets)** | Ensembles où chaque membre unique est associé à un score numérique, permettant un tri. | Classements, files de priorité, limiteurs de débit |
| **Flux (Streams)** | Structures de données de journal append-only, permettant le stockage d'événements. | Sourcing d'événements, journaux d'activités |
| **JSON** | Stockage et interrogation natifs de documents JSON. | Données imbriquées complexes, mise en cache de réponses API |
| **Persistence** | Mécanismes (RDB, AOF) pour sauvegarder les données en mémoire sur disque. | Durabilité des données après redémarrage |
| **Atomicité** | Garantie que les opérations sont exécutées entièrement ou pas du tout. | Transactions, compteurs incrémentiels |

### 3. Mécanismes internes et structures de données sous-jacentes

Redis utilise des structures de données internes hautement optimisées pour gérer efficacement les données en mémoire. Ces implémentations sont cruciales pour ses performances [2].

*   **SDS (Simple Dynamic Strings)**: Redis n'utilise pas les chaînes de caractères C standard. Au lieu de cela, il utilise des SDS, qui sont plus sûres (pas de débordement de tampon), plus rapides (longueur précalculée) et binaires (peuvent stocker n'importe quel type de données binaires) [2].
*   **Listes (Lists)**: Pour les listes, Redis utilise une structure appelée `quicklist`. Une `quicklist` est une liste doublement liée de `ziplists`. Une `ziplist` est une structure de données compacte qui stocke des éléments séquentiellement en mémoire, réduisant la surcharge mémoire pour les petites listes. Lorsque les `ziplists` deviennent trop grandes, elles sont divisées ou converties en une structure de liste liée plus traditionnelle [2].
*   **Hachages (Hashes)**: Les hachages peuvent être encodés de deux manières : `ziplist` pour les petits hachages (peu de paires champ-valeur) et `hashtable` (table de hachage) pour les plus grands. La `hashtable` est une implémentation de table de hachage standard avec gestion des collisions [2].
*   **Ensembles (Sets)**: Les ensembles sont généralement implémentés à l'aide d'une `hashtable` où les valeurs sont nulles. Pour les petits ensembles d'entiers, Redis peut utiliser un `intset`, une structure de données compacte qui stocke des entiers de manière triée et sans doublons [2].
*   **Ensembles triés (Sorted Sets)**: Les ensembles triés sont l'une des structures les plus complexes de Redis. Ils sont implémentés à l'aide d'une combinaison d'une `ziplist` (pour les petits ensembles triés) et d'une `skiplist` (liste à sauts) avec une `hashtable`. La `skiplist` permet des recherches, des insertions et des suppressions rapides (logarithmiques), tandis que la `hashtable` mappe les membres à leurs scores pour un accès rapide par membre [2].
*   **Dictionnaire (Dict)**: Le dictionnaire est la structure de données fondamentale de Redis pour stocker les clés et leurs valeurs. Il s'agit d'une table de hachage qui utilise un hachage double pour éviter les problèmes de performance lors du redimensionnement et pour gérer les collisions [2].

### 4. Comportement de la mémoire et du réseau

#### Comportement de la mémoire

Redis est avant tout un système en mémoire, ce qui signifie que toutes les données sont stockées dans la RAM pour des performances optimales. Cela implique une gestion attentive de la mémoire disponible. Redis permet de configurer une limite de mémoire maximale (`maxmemory`). Lorsque cette limite est atteinte, Redis peut utiliser différentes politiques d'éviction (par exemple, `noeviction`, `allkeys-lru`, `volatile-lru`) pour libérer de l'espace [1].

La consommation de mémoire est influencée par les structures de données utilisées. Les structures compactes comme `ziplist` et `intset` sont utilisées pour les petits ensembles de données afin de minimiser l'empreinte mémoire. Cependant, à mesure que les données augmentent, Redis peut convertir ces structures en leurs équivalents plus génériques (par exemple, `hashtable`, `quicklist`), ce qui peut augmenter la consommation de mémoire mais améliorer les performances d'accès [2].

#### Comportement du réseau

Redis utilise un modèle de réseau asynchrone et non bloquant, basé sur un seul thread d'événements pour le traitement des commandes. Cela signifie que Redis peut gérer un grand nombre de connexions clientes simultanément sans bloquer l'exécution des commandes. À partir de Redis 6.0, le threading d'E/S a été introduit pour décharger le travail de lecture/écriture réseau vers des threads d'arrière-plan, permettant à Redis de saturer les interfaces réseau modernes multi-cœurs tout en conservant son modèle d'exécution monothread pour les commandes [1].

Les clients se connectent à Redis via TCP. Le protocole de communication est simple et efficace, ce qui contribue à la faible latence de Redis. Les requêtes sont traitées séquentiellement par le thread principal, garantissant l'atomicité des opérations individuelles [1].

### 5. Flux de travail courants et techniques avancées

Redis est utilisé dans une multitude de scénarios. Voici quelques flux de travail courants et techniques avancées, illustrés par des exemples de commandes.

#### Caching

Le caching est l'un des cas d'utilisation les plus répandus de Redis. Il permet de stocker des données fréquemment consultées en mémoire pour réduire la charge sur la base de données principale et accélérer les temps de réponse [1].

```redis
SET user:123:profile "{ \"name\": \"Alice\", \"email\": \"alice@example.com\" }" EX 3600
GET user:123:profile
```

Dans cet exemple, le profil de l'utilisateur 123 est stocké sous forme de chaîne JSON avec une expiration de 3600 secondes (1 heure).

#### Gestion de sessions

Redis est excellent pour stocker les sessions utilisateur dans des applications web distribuées, grâce à sa rapidité et à la prise en charge de l'expiration des clés [1].

```redis
HSET session:abcde123 user_id 456 last_login "2026-05-29T10:00:00Z"
EXPIRE session:abcde123 7200
HGETALL session:abcde123
```

Ici, un hachage est utilisé pour stocker les détails de la session, avec une expiration de 2 heures.

#### Classements et compteurs

Les ensembles triés sont parfaits pour construire des classements en temps réel, tandis que les chaînes peuvent servir de compteurs atomiques [1].

```redis
ZADD leaderboard 1000 "player:Alice"
ZADD leaderboard 1500 "player:Bob"
ZINCRBY leaderboard 200 "player:Alice"
ZREVRANGE leaderboard 0 -1 WITHSCORES

INCR page_views:homepage
GET page_views:homepage
```

#### Pub/Sub (Publish/Subscribe)

Redis peut fonctionner comme un courtier de messages, permettant la diffusion de messages à plusieurs abonnés en temps réel [1].

```redis
PUBLISH chat:room1 "Hello everyone!"
SUBSCRIBE chat:room1
```

Un client publie un message sur le canal `chat:room1`, et tous les clients abonnés à ce canal le reçoivent instantanément.

#### Transactions

Redis prend en charge les transactions via les commandes `MULTI` et `EXEC`, garantissant que toutes les commandes au sein du bloc sont exécutées de manière atomique [1].

```redis
MULTI
INCR user:1:balance
DECR user:2:balance
EXEC
```

### 6. Exemples concrets et recommandations de production

De nombreuses entreprises de premier plan utilisent Redis pour des applications critiques, notamment Amazon, Flipkart, Netflix, Facebook, Instagram et Uber [4].

*   **Amazon & Flipkart**: Utilisent Redis pour la mise en cache des détails de produits, des prix et des sessions utilisateur, assurant des chargements de pages rapides et un processus de paiement fluide lors des périodes de forte affluence [4].
*   **Netflix**: Emploie Redis pour la mise en cache des données de contenu fréquemment consultées et la gestion des sessions utilisateur en temps réel, offrant une expérience de streaming fluide [4].
*   **Facebook & Instagram**: S'appuient sur Redis pour gérer les notifications en temps réel, les flux d'actualités et l'activité des utilisateurs, garantissant des interactions rapides et réactives [4].

**Recommandations de production :**

1.  **Gestion de la mémoire**: Surveillez attentivement l'utilisation de la mémoire et configurez la politique `maxmemory` et d'éviction appropriée pour éviter les problèmes de performance ou les pannes [1].
2.  **Persistance**: Choisissez la stratégie de persistance (RDB, AOF ou les deux) en fonction des exigences de durabilité des données. AOF offre une meilleure durabilité, tandis que RDB est plus adapté aux sauvegardes et récupérations rapides [1].
3.  **Haute disponibilité**: Utilisez Redis Sentinel pour la surveillance, la notification et le basculement automatique en cas de défaillance d'une instance maître. Pour une évolutivité horizontale et une haute disponibilité, Redis Cluster est la solution recommandée [1].
4.  **Sécurité**: Protégez les instances Redis avec des mots de passe (`requirepass`), configurez les pare-feu et exécutez Redis avec les privilèges minimaux nécessaires. Évitez d'exposer les instances Redis directement à Internet [1].
5.  **Surveillance**: Mettez en place une surveillance robuste des métriques Redis (utilisation CPU, mémoire, connexions, latence, nombre de clés) pour détecter et résoudre les problèmes de manière proactive.

### 7. Considérations sur la performance, la fiabilité, l'évolutivité et la sécurité

*   **Performance**: La performance de Redis est principalement due à son fonctionnement en mémoire et à son modèle d'exécution monothread qui évite les verrous et garantit l'atomicité des opérations. Le threading d'E/S (depuis Redis 6.0) améliore encore la gestion des E/S réseau sans compromettre le modèle monothread [1].
*   **Fiabilité**: La fiabilité est assurée par les mécanismes de persistance (RDB et AOF) qui permettent de récupérer les données après un redémarrage. Redis Sentinel et Redis Cluster contribuent également à la fiabilité en fournissant des capacités de haute disponibilité et de basculement automatique [1].
*   **Évolutivité**: Redis peut être mis à l'échelle verticalement en augmentant les ressources de la machine hôte. Pour une évolutivité horizontale, Redis Cluster permet de distribuer les données sur plusieurs nœuds, offrant un sharding automatique et une tolérance aux pannes [1].
*   **Sécurité**: La sécurité de Redis repose sur plusieurs piliers : l'authentification par mot de passe, la configuration de l'accès réseau (pare-feu), l'utilisation de TLS/SSL pour les communications chiffrées, et l'exécution de Redis avec un utilisateur non privilégié. Il est crucial de ne pas exposer les instances Redis directement sur des réseaux non sécurisés [1].

### 8. Références officielles et Citations

[1] Redis. (n.d.). *What is Redis?: An Overview*. Consulté le 29 mai 2026, de [https://redis.io/tutorials/what-is-redis/](https://redis.io/tutorials/what-is-redis/)
[2] blog.hieunt.me. (2024, 28 décembre). *Redis internal: Understand underlying data structures used in Redis*. Consulté le 29 mai 2026, de [https://blog.hieunt.me/blog/redis-internal-understand-underlying-data-structures-used-in-redis](https://blog.hieunt.me/blog/redis-internal-understand-underlying-data-structures-used-in-redis)
[3] Redis. (n.d.). *Redis Quick Start Guide: Install, Connect, and Query in Minutes*. Consulté le 29 mai 2026, de [https://redis.io/tutorials/howtos/quick-start/](https://redis.io/tutorials/howtos/quick-start/)
[4] GeeksforGeeks. (2026, 17 avril). *Redis Introduction - GeeksforGeeks*. Consulté le 29 mai 2026, de [https://www.geeksforgeeks.org/system-design/introduction-to-redis-server/](https://www.geeksforgeeks.org/system-design/introduction-to-redis-server/)
