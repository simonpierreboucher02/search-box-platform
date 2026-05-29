# Redis
## Pub/Sub Messaging

Le modèle de messagerie Publish/Subscribe (Pub/Sub) est un paradigme de communication asynchrone fondamental dans les architectures distribuées modernes. Contrairement aux modèles de communication point-à-point traditionnels où un expéditeur transmet directement un message à un destinataire spécifique, le modèle Pub/Sub découple totalement les producteurs de messages (publishers) des consommateurs (subscribers). Dans Redis, cette fonctionnalité permet aux clients de publier des messages sur des canaux (channels) nommés, tandis que d'autres clients peuvent s'abonner à ces canaux pour recevoir les messages en temps réel. Ce découplage offre une grande flexibilité, permettant aux éditeurs d'envoyer des données sans se soucier de l'identité ou du nombre de destinataires, et aux abonnés de recevoir uniquement les informations qui les intéressent.

L'implémentation de Pub/Sub dans Redis se distingue par sa légèreté, sa rapidité et sa simplicité. Introduite au début de l'année 2010, cette fonctionnalité a transformé Redis, initialement conçu comme un simple magasin clé-valeur, en un puissant courtier de messages (message broker). La communication dans Redis Pub/Sub est strictement synchrone et suit une sémantique de livraison "au plus une fois" (at-most-once) de type "Fire & Forget". Cela signifie que les messages sont diffusés instantanément à tous les abonnés actifs au moment de la publication. Si un abonné est déconnecté ou incapable de traiter le message, celui-ci est définitivement perdu, car Redis ne conserve aucune file d'attente ni historique des messages Pub/Sub.

### Core concepts & Terminology

Le système Pub/Sub de Redis repose sur plusieurs concepts clés qui orchestrent la distribution des messages. Le tableau suivant résume la terminologie essentielle :

| Concept | Description |
| :--- | :--- |
| **Publisher** | Le client ou l'application qui émet (publie) des messages vers un canal spécifique à l'aide de la commande `PUBLISH`. |
| **Subscriber** | Le client ou l'application qui s'abonne à un ou plusieurs canaux (via `SUBSCRIBE` ou `PSUBSCRIBE`) pour recevoir des messages. |
| **Channel** | Le sujet ou le flux d'informations (topic) servant d'intermédiaire logique. Les canaux ne sont pas persistés et n'ont aucun lien avec l'espace de clés (keyspace) ou les bases de données Redis. |
| **Message** | La charge utile (payload) des données transmises du publisher vers les subscribers. Dans Redis, les messages sont généralement de simples chaînes de caractères (souvent formatées en JSON). |
| **Pattern Matching** | La capacité de s'abonner à plusieurs canaux simultanément en utilisant des expressions régulières de type glob (ex: `news.*`), permettant une flexibilité accrue dans le routage des messages. |
| **Fire & Forget** | Le modèle de livraison où le publisher envoie le message sans attendre d'accusé de réception, et où le broker (Redis) ne stocke pas le message après sa diffusion. |

### Internal mechanisms & Data structure internals

Sous le capot, l'implémentation de Pub/Sub dans Redis est un modèle d'efficacité, écrite en C ANSI. Redis utilise des structures de données spécifiques pour gérer les abonnements de manière performante, tout en minimisant l'empreinte mémoire et en optimisant les temps de recherche. La gestion des abonnements repose principalement sur deux structures globales : `pubsub_channels` et `pubsub_patterns`.

La variable globale `pubsub_channels` est une table de hachage (hash table ou dictionnaire) qui mappe les noms des canaux aux ensembles de clients abonnés. Lorsqu'un client exécute la commande `SUBSCRIBE`, Redis hache le nom du canal pour trouver le bucket correspondant dans cette table. Pour gérer les collisions, Redis utilise le chaînage (hash chaining), où chaque bucket pointe vers une liste chaînée de canaux. La valeur associée à chaque clé (le nom du canal, stocké sous forme de Simple Dynamic String ou SDS) est une liste chaînée (linked list) contenant les objets clients (représentant les descripteurs de fichiers des connexions TCP). L'utilisation d'une liste chaînée pour les abonnés d'un canal est optimisée pour l'opération `PUBLISH`, qui nécessite une itération rapide sur tous les clients pour leur envoyer le message.

Pour gérer efficacement les déconnexions (ou la commande `UNSUBSCRIBE`), Redis doit pouvoir retirer un client de tous les canaux auxquels il est abonné sans avoir à parcourir l'intégralité de la table `pubsub_channels`. Pour ce faire, chaque objet client maintient son propre ensemble de canaux souscrits. Contrairement à la liste chaînée utilisée globalement, cet ensemble local au client est implémenté sous forme de table de hachage. Cette conception asymétrique est délibérée : elle optimise les recherches (O(1)) lors des désabonnements, tout en acceptant un léger surcoût mémoire (les pointeurs de valeurs de cette table de hachage locale étant inutilisés).

Les abonnements par motif (pattern subscriptions) sont gérés séparément via la liste globale `pubsub_patterns`. Il s'agit d'une liste chaînée où chaque nœud contient un motif (pattern) et le client associé. Lors d'un `PUBLISH`, après avoir distribué le message aux abonnés directs via `pubsub_channels`, Redis itère sur l'ensemble de la liste `pubsub_patterns` pour vérifier si le nom du canal correspond à l'un des motifs enregistrés, et distribue le message aux clients correspondants.

### Memory behavior & Network behavior

Le comportement mémoire de Redis Pub/Sub est extrêmement volatile. Contrairement aux types de données standard de Redis (comme les listes, les ensembles ou les flux), les canaux Pub/Sub n'occupent pas d'espace dans le keyspace et ne sont pas affectés par les numéros de base de données (un message publié sur la DB 10 sera reçu par un abonné connecté sur la DB 1). La mémoire consommée par Pub/Sub se limite strictement aux structures de données de routage (les tables de hachage et listes chaînées mentionnées précédemment) et aux tampons de sortie (output buffers) des clients.

Sur le plan réseau, lorsqu'un client entre dans l'état d'abonnement (via `SUBSCRIBE` ou `PSUBSCRIBE`), la sémantique de sa connexion change radicalement. Dans le protocole RESP2, un client abonné ne peut plus émettre de commandes standard ; il est restreint à un sous-ensemble très limité de commandes liées à Pub/Sub (comme `PING`, `UNSUBSCRIBE`, `QUIT`). Les réponses du serveur deviennent un flux continu (stream) de messages asynchrones (push messages). Chaque message poussé est un tableau (array-reply) contenant trois éléments : le type de message (ex: `message`, `pmessage`, `subscribe`), le nom du canal (ou le motif), et la charge utile.

La gestion des tampons réseau est critique. Lors d'un `PUBLISH`, Redis écrit le message dans le tampon de sortie de chaque abonné. Si un abonné est trop lent pour lire les données de son socket TCP, le tampon de sortie de Redis pour ce client va croître. Pour éviter l'épuisement de la mémoire (OOM), Redis implémente des limites configurables (`client-output-buffer-limit pubsub`). Si le tampon d'un abonné dépasse la limite stricte (hard limit) ou reste au-dessus de la limite souple (soft limit) pendant un temps défini, Redis fermera de force la connexion de ce client, entraînant la perte de son abonnement et des messages non lus.

### Common workflows & Advanced techniques

Le flux de travail standard implique au moins deux clients distincts : un producteur et un consommateur. Le consommateur initie l'écoute en s'abonnant à un ou plusieurs canaux.

```redis
# Client 1 (Subscriber)
SUBSCRIBE notifications.system
```

Le serveur confirme l'abonnement en renvoyant un message de type `subscribe`. Ensuite, le producteur peut diffuser des messages.

```redis
# Client 2 (Publisher)
PUBLISH notifications.system "{\"alert\": \"High CPU usage\", \"server\": \"web-01\"}"
```

Le Client 1 recevra instantanément le message. Une technique avancée très courante est l'utilisation du Pattern Matching pour créer des hiérarchies de canaux. Par exemple, un client peut s'abonner à tous les événements d'un sous-système spécifique :

```redis
# Client 3 (Pattern Subscriber)
PSUBSCRIBE notifications.*
```

Si un message est publié sur `notifications.system`, le Client 3 le recevra sous forme de `pmessage`. Il est important de noter qu'un client peut recevoir le même message plusieurs fois s'il est abonné à la fois au canal exact et à un motif qui correspond à ce canal.

Depuis Redis 7.0, une fonctionnalité avancée appelée "Sharded Pub/Sub" a été introduite pour les environnements Redis Cluster. Dans le Pub/Sub global traditionnel, chaque message publié est diffusé à tous les nœuds du cluster via le bus du cluster, ce qui peut saturer la bande passante réseau à grande échelle. Le Sharded Pub/Sub (utilisant les commandes `SPUBLISH`, `SSUBSCRIBE`, `SUNSUBSCRIBE`) assigne les canaux à des slots de hachage (hash slots) en utilisant le même algorithme que pour les clés. Les messages sont alors restreints au shard (fragment) propriétaire du slot, permettant une mise à l'échelle horizontale (horizontal scaling) de l'utilisation de Pub/Sub en ajoutant simplement plus de shards.

### Real-world examples & Production recommendations

Redis Pub/Sub est largement utilisé dans l'industrie pour des cas d'usage nécessitant une faible latence et où la perte occasionnelle de messages est tolérable. Les exemples concrets incluent :

1. **Applications de chat en temps réel** : Diffusion de messages dans des salons de discussion où l'historique est géré par une autre base de données, et où seuls les utilisateurs en ligne reçoivent les messages en direct.
2. **Invalidation de cache distribué** : Lorsqu'une application met à jour une donnée dans la base de données principale, elle publie un message sur un canal Pub/Sub. Toutes les instances de l'application abonnées à ce canal reçoivent le message et invalident leur cache local en mémoire, garantissant la cohérence globale.
3. **Tableaux de bord en temps réel et IoT** : Transmission de métriques de capteurs ou de cotations boursières à des interfaces utilisateur web via des WebSockets, où seule la valeur la plus récente importe.

En production, il est crucial de respecter certaines recommandations. Tout d'abord, ne jamais utiliser Pub/Sub pour des données critiques nécessitant une garantie de livraison (comme des transactions financières). Pour ces cas, Redis Streams ou Apache Kafka sont appropriés. Ensuite, il faut surveiller attentivement la taille des messages et le nombre d'abonnés. La complexité temporelle de la commande `PUBLISH` étant O(N+M) (où N est le nombre d'abonnés au canal et M le nombre total de motifs souscrits), un nombre massif d'abonnés ou de motifs peut impacter les performances du thread principal de Redis. Enfin, il est impératif de configurer correctement les limites de tampons de sortie (`client-output-buffer-limit`) pour protéger le serveur contre les abonnés lents (slow consumers).

### Performance, Reliability, Scalability, and Security considerations

**Performance** : Redis Pub/Sub est conçu pour une latence extrêmement faible, souvent inférieure à la milliseconde. Étant donné que les messages ne sont pas écrits sur le disque et qu'il n'y a pas de mécanisme d'acquittement (ACK), le débit (throughput) est exceptionnellement élevé. Cependant, comme Redis est principalement monothread, la publication de messages volumineux vers un très grand nombre d'abonnés peut bloquer le thread principal, augmentant la latence des autres commandes.

**Reliability** : La fiabilité est le compromis assumé de ce modèle. La sémantique "at-most-once" signifie qu'il n'y a aucune durabilité. En cas de redémarrage du serveur Redis, de basculement (failover) vers un réplica, ou de déconnexion réseau transitoire du client, les messages publiés pendant l'interruption sont irrémédiablement perdus. Les applications doivent être conçues pour tolérer cette perte ou implémenter leurs propres mécanismes de récupération (par exemple, en interrogeant l'état complet lors de la reconnexion).

**Scalability** : La scalabilité verticale est limitée par la capacité CPU du thread principal de Redis et la bande passante réseau. Pour la scalabilité horizontale, le Pub/Sub global dans Redis Cluster propage les messages à tous les nœuds, ce qui limite l'évolutivité globale. L'introduction du Sharded Pub/Sub dans Redis 7.0 résout ce problème en confinant le trafic de messagerie au sein des shards pertinents, permettant au système de croître linéairement avec l'ajout de nouveaux nœuds.

**Security** : Les canaux Pub/Sub ne sont pas isolés par des bases de données logiques. Par conséquent, tout client authentifié sur le serveur Redis peut potentiellement s'abonner à n'importe quel canal ou publier des messages. Pour sécuriser l'accès, il est recommandé d'utiliser les listes de contrôle d'accès (ACL) introduites dans Redis 6.0. Les ACL permettent de restreindre précisément quels utilisateurs peuvent exécuter les commandes Pub/Sub et sur quels canaux (en utilisant des motifs de canaux dans la configuration ACL), empêchant ainsi les écoutes clandestines ou l'injection de messages malveillants.

### References

[1] Redis Official Documentation, "Redis Pub/sub", redis.io. Available: https://redis.io/docs/latest/develop/pubsub/
[2] Redis Glossary, "Understanding pub/sub in distributed systems", redis.io. Available: https://redis.io/glossary/pub-sub/
[3] J. Fisher, "Redis Pub/Sub under the hood", jameshfisher.com, 2017. Available: https://jameshfisher.com/2017/03/01/redis-pubsub-under-the-hood/
[4] J. W. Awad, "Redis Pub/Sub In-Depth", Medium, 2024. Available: https://joudwawad.medium.com/redis-pub-sub-in-depth-d2c6f4334826
[5] P. Brebner, "Redis Pub/Sub vs Apache Kafka: Redis Pub/Sub Extras, Use Cases and Comparison With Apache Kafka", Instaclustr, 2022. Available: https://www.instaclustr.com/blog/redis-pub-sub-part-2/