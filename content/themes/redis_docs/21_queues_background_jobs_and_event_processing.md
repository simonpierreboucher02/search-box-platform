# Redis
## Queues, Background Jobs, and Event Processing

L'utilisation de Redis comme système de messagerie, de file d'attente et de traitement d'événements est devenue une pratique standard dans l'architecture des systèmes distribués modernes. Bien que Redis soit principalement connu comme un magasin de structures de données en mémoire, ses fonctionnalités avancées permettent de construire des pipelines de traitement asynchrones robustes, performants et fiables. Cette section explore en profondeur les mécanismes internes, les concepts fondamentaux et les meilleures pratiques pour implémenter des files d'attente, des tâches de fond et le traitement d'événements avec Redis.

### Overview & Introduction historique/conceptuelle

Historiquement, les systèmes de files d'attente traditionnels (comme RabbitMQ ou ActiveMQ) étaient les solutions privilégiées pour le traitement asynchrone. Cependant, avec l'évolution des architectures microservices et le besoin croissant de performances à faible latence, Redis s'est imposé comme une alternative viable et souvent supérieure pour de nombreux cas d'usage. Initialement, les développeurs utilisaient les structures de données de base de Redis, telles que les listes (Lists) et les ensembles triés (Sorted Sets), pour simuler des files d'attente. L'introduction de Redis Pub/Sub a permis la diffusion de messages en temps réel, bien que sans persistance. 

La véritable révolution est survenue avec l'introduction de Redis Streams dans la version 5.0. Cette structure de données, inspirée des journaux d'ajout (append-only logs) comme Apache Kafka, a apporté la persistance, la notion de groupes de consommateurs (Consumer Groups) et la sémantique de livraison fiable (at-least-once delivery). Aujourd'hui, Redis offre un écosystème complet pour gérer les tâches de fond, allant des simples files d'attente FIFO (First In, First Out) aux architectures événementielles complexes nécessitant une coordination distribuée.

### Core concepts & Terminology

Pour comprendre comment Redis gère les files d'attente et les événements, il est essentiel de maîtriser les concepts clés et la terminologie associée. Le tableau suivant récapitule ces éléments fondamentaux.

| Concept | Description | Structure Redis associée |
| :--- | :--- | :--- |
| **Producer** | L'entité qui crée et envoie des messages ou des tâches dans le système. | N/A (Client) |
| **Consumer** | L'entité qui lit, traite et acquitte les messages ou les tâches. | N/A (Client) |
| **Queue (FIFO)** | Une structure de données où le premier élément ajouté est le premier retiré. | List |
| **Priority Queue** | Une file d'attente où les éléments sont traités en fonction d'un score de priorité plutôt que de leur ordre d'arrivée. | Sorted Set |
| **Pub/Sub** | Un modèle de messagerie où les producteurs publient sur des canaux et les consommateurs s'abonnent pour recevoir les messages en temps réel (sans persistance). | Pub/Sub Channels |
| **Stream** | Un journal d'ajout persistant permettant de stocker des séquences d'événements avec des identifiants uniques. | Stream |
| **Consumer Group** | Un mécanisme permettant à plusieurs consommateurs de se partager la charge de lecture d'un Stream, garantissant qu'un message n'est traité que par un seul consommateur du groupe. | Stream (Consumer Groups) |
| **Pending Entries List (PEL)** | Une liste interne à un groupe de consommateurs qui suit les messages lus mais non encore acquittés (ACK). | Stream (Internal) |
| **Dead Letter Queue (DLQ)** | Une file d'attente distincte où sont déplacés les messages ayant échoué après un nombre maximum de tentatives de traitement. | Stream / List |

### Internal mechanisms & Data structure internals

La performance exceptionnelle de Redis dans la gestion des files d'attente repose sur l'optimisation de ses structures de données internes en mémoire.

Pour les files d'attente basées sur les listes, Redis utilisait historiquement des listes chaînées (linked lists) ou des ziplists pour optimiser l'utilisation de la mémoire. Depuis la version 3.2, Redis utilise une structure appelée `quicklist`. Une `quicklist` est une liste doublement chaînée de `ziplists`. Cette approche hybride combine l'efficacité d'accès et de modification aux extrémités (head et tail) des listes chaînées avec la compacité en mémoire des `ziplists`. Les opérations `LPUSH` et `RPOP`, couramment utilisées pour les files d'attente FIFO, s'exécutent en temps constant $O(1)$, ce qui garantit des performances prévisibles même sous forte charge.

Les ensembles triés (Sorted Sets), utilisés pour les files d'attente de priorité ou les tâches différées, reposent sur une combinaison de tables de hachage (`dict`) et de listes à sauts (`skiplist`). La table de hachage permet un accès en $O(1)$ pour vérifier l'existence d'un élément et récupérer son score, tandis que la `skiplist` maintient les éléments triés par score, permettant des opérations de plage (comme récupérer les tâches dont le temps d'exécution est échu) en $O(\log(N))$.

Redis Streams, la structure la plus avancée pour le traitement d'événements, est implémentée en utilisant des arbres radix (radix trees), spécifiquement une variante optimisée appelée `listpack`. Un arbre radix permet une recherche rapide et une compression efficace des clés (les identifiants de messages). Les données réelles des messages sont stockées dans des nœuds `listpack`, qui sont des blocs de mémoire contigus hautement optimisés pour réduire la fragmentation et l'empreinte mémoire. Cette architecture permet à Redis Streams de gérer des millions de messages avec une surcharge mémoire minimale tout en offrant des lectures et écritures extrêmement rapides.

### Memory behavior & Network behavior

Le comportement en mémoire de Redis lors de l'utilisation de files d'attente nécessite une attention particulière. Contrairement aux courtiers de messages traditionnels qui écrivent agressivement sur le disque, Redis conserve toutes les données en mémoire. Si une file d'attente croît plus vite que les consommateurs ne peuvent la traiter, la consommation de mémoire augmentera jusqu'à atteindre la limite `maxmemory` configurée. Il est donc crucial de configurer des politiques d'éviction appropriées (bien que l'éviction de messages non traités soit généralement indésirable) ou de limiter la taille des Streams en utilisant l'argument `MAXLEN` lors de l'ajout de messages avec `XADD`.

Sur le plan réseau, Redis excelle grâce à son modèle d'E/S multiplexé non bloquant. Pour les files d'attente, les commandes bloquantes comme `BRPOP` ou `XREAD BLOCK` sont particulièrement efficaces. Au lieu que le client interroge continuellement le serveur (polling), ce qui gaspillerait de la bande passante et des cycles CPU, la connexion est mise en attente par Redis. Dès qu'un nouvel élément est ajouté à la liste ou au flux, Redis réveille le client et lui envoie les données. Cela minimise la latence réseau et réduit la charge globale du système.

### Common workflows & Advanced techniques

L'implémentation de files d'attente et de tâches de fond avec Redis suit généralement plusieurs modèles bien établis.

**1. Reliable Queues avec Lists**
Le modèle de base FIFO utilise `LPUSH` pour ajouter des tâches et `RPOP` pour les consommer. Cependant, si un consommateur plante après avoir reçu une tâche mais avant de l'avoir terminée, la tâche est perdue. Pour créer une file d'attente fiable, on utilise la commande `BRPOPLPUSH` (ou `BLMOVE` dans les versions récentes). Cette commande retire atomiquement un élément de la file principale et le place dans une file de traitement temporaire. Une fois la tâche terminée, le consommateur supprime l'élément de la file temporaire avec `LREM`.

**2. Delayed Tasks avec Sorted Sets**
Pour exécuter des tâches dans le futur, les ensembles triés sont idéaux. Le score de l'élément est défini comme le timestamp (temps Unix) auquel la tâche doit être exécutée. Un processus de fond interroge régulièrement l'ensemble avec `ZRANGEBYSCORE` pour récupérer les tâches dont le score est inférieur ou égal au temps actuel, les retire avec `ZREM`, puis les place dans une file d'attente standard pour traitement immédiat.

**3. Event Processing avec Redis Streams**
Pour les architectures événementielles robustes, Redis Streams est la solution de choix. Les producteurs utilisent `XADD` pour ajouter des événements. Les consommateurs utilisent `XREADGROUP` pour lire les messages au sein d'un groupe de consommateurs. Cela garantit que chaque message est distribué à un seul travailleur. Après un traitement réussi, le travailleur appelle `XACK` pour acquitter le message. Si un travailleur échoue, le message reste dans la Pending Entries List (PEL). Un autre processus peut inspecter la PEL avec `XPENDING` et réclamer les messages bloqués depuis trop longtemps en utilisant `XCLAIM`.

### Real-world examples & Production recommendations

Dans un environnement de production, la gestion des tâches de fond nécessite une architecture résiliente. Un cas d'usage courant est le traitement d'images ou l'envoi d'e-mails en arrière-plan.

Une implémentation robuste avec Redis Streams implique de stocker les métadonnées de la tâche (comme l'état, le nombre de tentatives et les résultats) dans des structures JSON ou Hash, tout en utilisant le Stream uniquement pour la distribution des identifiants de tâches. Cela sépare la charge utile de la tâche de la mécanique de la file d'attente.

**Recommandations de production :**
- **Gestion des échecs (Dead Letter Queues) :** Implémentez toujours un mécanisme pour limiter le nombre de tentatives de traitement d'un message. Si un message échoue systématiquement (par exemple, en raison d'un bug dans le code du consommateur), il doit être déplacé vers une Dead Letter Queue (DLQ) après un nombre défini de tentatives pour éviter de bloquer le système.
- **Surveillance de la latence :** Surveillez la taille des files d'attente et le temps de séjour des messages. Une file d'attente qui s'allonge indique que les consommateurs ne suivent pas le rythme des producteurs.
- **Nettoyage des Streams :** Utilisez toujours `MAXLEN` avec `XADD` ou configurez des tâches de nettoyage régulières avec `XTRIM` pour éviter que les Streams ne consomment toute la mémoire disponible.

### Performance, Reliability, Scalability, and Security considerations

**Performance :** Redis offre des performances exceptionnelles pour les opérations de file d'attente, traitant souvent des centaines de milliers d'opérations par seconde sur un seul nœud. L'utilisation de pipelines (pipelining) pour l'ajout en masse de tâches ou l'acquittement multiple peut encore améliorer le débit.

**Reliability :** La fiabilité dépend de la configuration de persistance de Redis (RDB et AOF). Pour les files d'attente critiques, l'AOF (Append Only File) avec une politique `fsync` configurée sur `everysec` offre un bon compromis entre performance et durabilité. De plus, l'utilisation de Redis Streams avec des groupes de consommateurs et des acquittements explicites garantit la sémantique de livraison "au moins une fois" (at-least-once).

**Scalability :** Bien qu'un seul nœud Redis puisse gérer une charge massive, la mise à l'échelle horizontale peut être réalisée en partitionnant les files d'attente sur plusieurs nœuds à l'aide de Redis Cluster. Cependant, les opérations impliquant plusieurs clés (comme le déplacement atomique entre files) nécessitent que toutes les clés résident sur le même slot de hachage, ce qui demande une conception minutieuse des clés (utilisation de hash tags).

**Security :** Les files d'attente peuvent contenir des données sensibles ou des charges utiles d'exécution. Il est impératif de sécuriser l'accès à Redis via l'authentification (ACLs introduites dans Redis 6) et de chiffrer les communications en transit avec TLS. De plus, les consommateurs doivent valider et assainir toutes les données extraites des files d'attente pour prévenir les vulnérabilités d'injection.

### References

[1] [Redis Queue: fast message handling](https://redis.io/glossary/redis-queue/)
[2] [How to build a Redis-backed job queue for background workers](https://redis.io/tutorials/redis-backed-job-queue-for-background-workers/)
[3] [Fast messaging solutions with Redis](https://redis.io/solutions/messaging/)
[4] [How to Implement Reliable Message Queues with Redis Streams](https://oneuptime.com/blog/post/2026-01-21-redis-streams-message-queues/view)