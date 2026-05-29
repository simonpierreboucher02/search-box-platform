# Redis
## 10. Streams

Les Redis Streams représentent une structure de données sophistiquée introduite dans Redis 5.0, modélisant un journal d'événements (append-only log) de manière abstraite. Contrairement aux journaux traditionnels, les Streams offrent des fonctionnalités avancées telles que l'accès aléatoire en temps constant $O(1)$ et des stratégies de consommation complexes via des groupes de consommateurs. Cette structure est particulièrement adaptée pour l'enregistrement et la syndication simultanée d'événements en temps réel, offrant une solution robuste pour les architectures orientées événements et le traitement de flux de données.

### Overview & Introduction historique/conceptuelle

Historiquement, avant l'introduction des Streams, les développeurs utilisaient souvent les listes (Lists) ou les canaux de publication/abonnement (Pub/Sub) pour gérer les files d'attente de messages dans Redis. Cependant, ces approches présentaient des limitations significatives : le Pub/Sub ne persistait pas les messages (les messages envoyés lorsqu'un client était déconnecté étaient perdus), et les listes nécessitaient des implémentations complexes pour gérer plusieurs consommateurs de manière fiable.

L'introduction des Streams a comblé cette lacune en fournissant une structure de données persistante, capable de stocker des séquences d'événements de manière ordonnée. Chaque entrée dans un Stream est identifiée par un identifiant unique, généralement basé sur l'horodatage, permettant un suivi précis et une récupération séquentielle ou aléatoire. Les Streams introduisent également le concept de "Consumer Groups" (groupes de consommateurs), inspiré d'Apache Kafka, permettant à plusieurs clients de coopérer pour consommer une même file de messages, avec un suivi de l'état de traitement (acquittement) pour garantir qu'aucun message n'est perdu.

### Core concepts & Terminology

Pour comprendre et utiliser efficacement les Redis Streams, il est essentiel de maîtriser les concepts fondamentaux qui régissent leur fonctionnement.

| Concept | Description |
| :--- | :--- |
| **Stream** | La structure de données principale, agissant comme un journal d'événements (append-only log) où chaque nouvelle entrée est ajoutée à la fin. |
| **Entry (Message)** | Un élément individuel stocké dans le Stream. Il est composé d'un identifiant unique et d'un ensemble de paires clé-valeur (similaire à un Hash Redis). |
| **Entry ID** | L'identifiant unique d'une entrée, formaté typiquement comme `<millisecondsTime>-<sequenceNumber>` (ex: `1518951480106-0`). Il garantit l'ordre chronologique strict des messages. |
| **Consumer Group** | Un mécanisme permettant à un groupe de clients (consommateurs) de se répartir la charge de lecture d'un Stream. Chaque message est délivré à un seul consommateur du groupe. |
| **Consumer** | Un client individuel au sein d'un Consumer Group qui lit et traite les messages. |
| **Pending Entries List (PEL)** | Une liste interne à chaque Consumer Group qui suit les messages qui ont été délivrés à un consommateur mais qui n'ont pas encore été acquittés (ACK). |
| **Acknowledgment (ACK)** | L'action par laquelle un consommateur confirme qu'il a traité avec succès un message, ce qui le retire de la PEL. |

### Internal mechanisms & Data structure internals

En interne, Redis implémente les Streams en utilisant une structure de données hautement optimisée appelée **Radix Tree** (ou arbre de base, spécifiquement une implémentation appelée *Rax* dans le code source de Redis). 

Le Radix Tree est une structure d'arbre préfixe qui permet de stocker les identifiants des entrées de manière extrêmement compacte. Étant donné que les identifiants de Stream partagent souvent des préfixes communs (puisqu'ils sont basés sur des horodatages séquentiels), le Radix Tree compresse ces préfixes, réduisant considérablement l'empreinte mémoire globale.

Chaque nœud du Radix Tree dans un Stream ne stocke pas un seul message, mais plutôt un **macro-nœud** (macro-node) qui contient plusieurs entrées encodées sous forme de *listpack* (une structure de données compacte qui a remplacé les *ziplists* dans les versions récentes de Redis). Cette approche hybride offre un équilibre optimal :
1. **Efficacité mémoire** : Le listpack compresse les paires clé-valeur des messages, tandis que le Radix Tree compresse les identifiants.
2. **Efficacité d'accès** : Le Radix Tree permet une recherche rapide $O(K)$ où $K$ est la longueur de la clé, facilitant les opérations de recherche par plage (`XRANGE`) et l'accès aléatoire.

Les Consumer Groups maintiennent également leur propre état interne, incluant le dernier identifiant délivré (`last_id`) et la liste des entrées en attente (PEL), qui est elle-même gérée efficacement pour permettre des requêtes rapides sur les messages non acquittés.

### Memory behavior & Network behavior

**Comportement en mémoire :**
Les Streams sont conçus pour être efficaces en mémoire, mais comme ils sont de type "append-only", ils peuvent croître indéfiniment s'ils ne sont pas gérés. Redis fournit des mécanismes de limitation (trimming) via la commande `XTRIM` ou l'argument `MAXLEN` lors de l'utilisation de `XADD`. Ces commandes permettent de limiter la taille du Stream à un nombre spécifique d'entrées ou à un âge spécifique (avec `MINID`), libérant ainsi la mémoire occupée par les anciens messages. L'utilisation de l'opérateur `~` (ex: `MAXLEN ~ 1000`) permet un trimming approximatif, ce qui est beaucoup plus performant car il supprime des macro-nœuds entiers du Radix Tree plutôt que des entrées individuelles.

**Comportement réseau :**
Les opérations sur les Streams peuvent générer un trafic réseau significatif, en particulier lors de la lecture de grandes plages de données avec `XRANGE` ou lors de la consommation bloquante avec `XREAD` ou `XREADGROUP`. Les commandes bloquantes maintiennent la connexion réseau ouverte jusqu'à ce que de nouvelles données soient disponibles ou qu'un délai d'attente soit atteint, ce qui est efficace pour réduire la latence par rapport à un polling constant (interrogation répétée). Cependant, il est crucial de configurer des délais d'attente appropriés pour éviter de saturer les connexions réseau.

### Common workflows & Advanced techniques

**1. Ajout de données (Producer Workflow) :**
Le producteur ajoute des données au Stream en utilisant la commande `XADD`.
```redis
XADD mystream * sensor_id 1234 temperature 19.8
```
L'astérisque `*` indique à Redis de générer automatiquement l'identifiant de l'entrée.

**2. Consommation simple (Consumer Workflow) :**
Un consommateur peut lire les nouveaux messages de manière bloquante avec `XREAD`.
```redis
XREAD BLOCK 5000 STREAMS mystream $
```
Le symbole `$` indique de lire uniquement les messages ajoutés après le début de la commande bloquante.

**3. Traitement distribué avec Consumer Groups :**
Pour répartir la charge, on crée un groupe de consommateurs :
```redis
XGROUP CREATE mystream mygroup $ MKSTREAM
```
Les consommateurs lisent ensuite via le groupe :
```redis
XREADGROUP GROUP mygroup consumer1 COUNT 10 BLOCK 2000 STREAMS mystream >
```
Le symbole `>` indique de lire les messages qui n'ont jamais été délivrés à aucun autre consommateur du groupe.

**4. Acquittement et gestion des échecs :**
Après traitement, le consommateur doit acquitter le message :
```redis
XACK mystream mygroup 1518951480106-0
```
Si un consommateur échoue avant l'acquittement, d'autres consommateurs peuvent inspecter la PEL avec `XPENDING` et réclamer les messages bloqués avec `XCLAIM` ou `XAUTOCLAIM`.

### Real-world examples & Production recommendations

**Cas d'usage réels :**
1. **Event Sourcing :** Stocker l'historique complet des modifications d'état d'une application (ex: transactions financières, modifications de profil utilisateur).
2. **Traitement de flux de télémétrie :** Collecter et analyser en temps réel les métriques de serveurs ou les données de capteurs IoT.
3. **Files d'attente de tâches (Task Queues) :** Remplacer des systèmes comme Celery ou Sidekiq pour des tâches asynchrones nécessitant une garantie de livraison (at-least-once delivery).

**Recommandations pour la production :**
- **Trimming proactif :** Toujours utiliser `MAXLEN ~` ou `MINID ~` avec `XADD` pour éviter l'épuisement de la mémoire (Out-Of-Memory).
- **Surveillance de la PEL :** Surveiller activement la taille de la Pending Entries List. Une PEL qui croît continuellement indique que les consommateurs ne parviennent pas à suivre le rythme de production ou qu'ils échouent sans acquitter les messages.
- **Gestion des "Poison Pills" :** Implémenter une logique pour gérer les messages qui provoquent systématiquement des plantages (ex: déplacer le message vers un "Dead Letter Stream" après un certain nombre de tentatives de livraison infructueuses).

### Performance, Reliability, Scalability, and Security considerations

**Performance :**
Les Streams offrent des performances exceptionnelles, capables de gérer des centaines de milliers d'opérations par seconde. L'insertion (`XADD`) est une opération $O(1)$, tout comme la lecture séquentielle. La recherche par identifiant (`XRANGE`) est $O(log(N))$ grâce au Radix Tree.

**Fiabilité :**
Les Streams bénéficient des mécanismes de persistance standard de Redis (RDB et AOF). En utilisant AOF avec `appendfsync always` ou `everysec`, on obtient une haute durabilité des données. Les Consumer Groups garantissent une sémantique de livraison "au moins une fois" (at-least-once), assurant qu'aucun message n'est perdu même en cas de défaillance d'un consommateur.

**Scalabilité :**
Bien qu'un seul Stream soit limité par la capacité d'un seul nœud Redis, la scalabilité horizontale peut être atteinte en partitionnant (sharding) les données sur plusieurs Streams répartis sur un cluster Redis, en utilisant par exemple l'identifiant du capteur ou de l'utilisateur comme clé de routage.

**Sécurité :**
La sécurité des Streams repose sur les listes de contrôle d'accès (ACL) de Redis. Il est possible de restreindre l'accès aux commandes de Stream (ex: autoriser `XADD` pour les producteurs, et `XREADGROUP` pour les consommateurs) afin de prévenir les manipulations non autorisées des données ou des groupes de consommateurs.

### Official references & Citations

[1] Redis Official Documentation: Redis Streams. Disponible sur : https://redis.io/docs/latest/develop/data-types/streams/
[2] Redis Commands Reference: Stream commands. Disponible sur : https://redis.io/commands/?group=stream
[3] Redis Source Code: Radix Tree implementation (rax.c). Disponible sur : https://github.com/redis/redis/blob/unstable/src/rax.c
[4] Redis Source Code: Stream data type implementation (t_stream.c). Disponible sur : https://github.com/redis/redis/blob/unstable/src/t_stream.c
