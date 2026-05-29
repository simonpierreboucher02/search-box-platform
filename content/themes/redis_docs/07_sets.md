# Redis
## Sets

Les ensembles (Sets) dans Redis constituent une structure de données fondamentale et puissante, conçue pour stocker des collections non ordonnées de chaînes de caractères uniques. Contrairement aux listes (Lists) qui préservent l'ordre d'insertion et autorisent les doublons, les Sets garantissent l'unicité absolue de leurs éléments, ce qui en fait un outil de choix pour des opérations mathématiques ensemblistes telles que l'intersection, l'union et la différence [1].

Historiquement, les Sets ont été introduits très tôt dans le développement de Redis pour répondre au besoin de gérer des relations d'appartenance et de réaliser des vérifications d'existence avec une complexité temporelle optimale. L'approche de Redis repose sur l'utilisation de tables de hachage sous-jacentes, permettant ainsi d'atteindre une complexité de O(1) pour les opérations d'ajout, de suppression et de vérification d'appartenance [2]. Cette efficacité algorithmique permet aux développeurs de concevoir des systèmes capables de traiter des millions d'éléments en temps réel, qu'il s'agisse de filtrage de données, de gestion de tags ou d'analyse de comportement utilisateur.

L'utilisation des Sets s'inscrit dans une philosophie de conception où la base de données en mémoire ne se contente pas de stocker des valeurs, mais offre également des primitives de calcul directement sur les données. En déportant la logique ensembliste du côté du serveur Redis, les applications clientes réduisent considérablement la quantité de données transférées sur le réseau et bénéficient de la vitesse d'exécution du moteur Redis, écrit en C et hautement optimisé.

### Core concepts & Terminology

Pour maîtriser l'utilisation des Sets dans Redis, il est essentiel de comprendre les concepts fondamentaux et la terminologie associée. Le tableau suivant récapitule les termes clés et leur signification dans le contexte de cette structure de données.

| Concept | Description | Complexité Temporelle Typique |
| :--- | :--- | :--- |
| **Member** | Un élément individuel stocké au sein d'un Set. Chaque membre doit être une chaîne de caractères unique. | N/A |
| **Cardinality** | Le nombre total de membres contenus dans un Set. Redis maintient cette valeur pour permettre une récupération instantanée. | O(1) |
| **Membership Check** | L'opération consistant à vérifier si une valeur spécifique existe déjà en tant que membre dans un Set donné. | O(1) |
| **Intersection** | Une opération mathématique qui renvoie un nouveau Set contenant uniquement les membres présents dans tous les Sets spécifiés. | O(N*M) où N est le plus petit Set et M le nombre de Sets |
| **Union** | Une opération mathématique qui combine les membres de plusieurs Sets en un seul, en éliminant automatiquement les doublons. | O(N) où N est le nombre total d'éléments |
| **Difference** | Une opération mathématique qui renvoie les membres présents dans le premier Set mais absents de tous les autres Sets spécifiés. | O(N) où N est le nombre total d'éléments |

La manipulation de ces concepts s'effectue via un ensemble de commandes dédiées, toutes préfixées par la lettre "S" (pour Set). Par exemple, l'ajout d'un membre se fait via la commande `SADD`, tandis que la récupération de la cardinalité s'effectue avec `SCARD`. Cette convention de nommage cohérente facilite l'apprentissage et l'utilisation de l'API Redis.

### Internal mechanisms & Data structure internals

L'efficacité redoutable des Sets dans Redis repose sur une implémentation interne sophistiquée qui adapte dynamiquement la structure de données sous-jacente en fonction de la nature et du nombre d'éléments stockés. Redis utilise principalement deux structures internes pour représenter un Set : l'**intset** (ensemble d'entiers) et la **hashtable** (table de hachage) [3].

Lorsqu'un Set est créé et que tous les éléments insérés peuvent être représentés comme des entiers (par exemple, des identifiants d'utilisateurs numériques), Redis privilégie l'utilisation de la structure `intset`. Un `intset` est un tableau d'entiers triés, stocké de manière contiguë en mémoire. Cette représentation est extrêmement compacte et permet de réaliser des économies de mémoire significatives. La recherche d'un élément dans un `intset` s'effectue via une recherche dichotomique (binary search), offrant une complexité de O(log N). Bien que légèrement moins performante qu'une table de hachage pour la recherche, la compacité de l' `intset` compense largement ce coût pour des ensembles de petite à moyenne taille.

Cependant, l'utilisation de l' `intset` est soumise à des limites strictes. Si un élément non entier (une chaîne de caractères classique) est ajouté au Set, ou si le nombre d'éléments dépasse un seuil configuré (défini par la directive `set-max-intset-entries` dans le fichier de configuration `redis.conf`, avec une valeur par défaut de 512), Redis procède à une conversion automatique et irréversible de la structure interne vers une `hashtable`.

La `hashtable` (ou dictionnaire, implémenté via la structure `dict` dans le code source de Redis) est la représentation standard pour les Sets contenant des chaînes de caractères ou un grand nombre d'éléments. Dans cette configuration, les membres du Set sont stockés en tant que clés de la table de hachage, tandis que les valeurs associées sont définies à `NULL` (puisqu'un Set ne stocke que des éléments uniques, sans valeur associée). Cette structure garantit une complexité temporelle de O(1) en moyenne pour les opérations d'ajout, de suppression et de vérification d'appartenance, indépendamment de la taille du Set.

Le mécanisme de redimensionnement (rehashing) de la table de hachage est géré de manière incrémentale par Redis. Lorsqu'une table de hachage devient trop pleine (ou trop vide), Redis alloue une nouvelle table et transfère progressivement les éléments de l'ancienne vers la nouvelle lors des opérations de lecture et d'écriture ultérieures. Cette approche évite les blocages prolongés du serveur (qui fonctionne de manière monothreadée pour le traitement des commandes) et garantit une latence prévisible, même lors de la manipulation de Sets contenant des millions d'éléments.

### Memory behavior & Network behavior

Le comportement en mémoire des Sets est directement lié à la structure interne utilisée. L'utilisation de l' `intset` est particulièrement avantageuse pour minimiser l'empreinte mémoire, car elle évite le surcoût (overhead) associé aux pointeurs et aux métadonnées d'une table de hachage. Les développeurs soucieux de l'optimisation mémoire ont donc tout intérêt à utiliser des identifiants numériques lorsque cela est possible et à ajuster le paramètre `set-max-intset-entries` en fonction de leurs besoins spécifiques.

En revanche, l'utilisation de la `hashtable` implique une consommation mémoire plus importante. Chaque élément stocké nécessite l'allocation d'une structure d'entrée de dictionnaire (`dictEntry`), d'un objet chaîne de caractères Redis (`robj` ou `sds`), ainsi que l'espace pour les pointeurs de la table de hachage elle-même. Il est donc crucial de surveiller la consommation mémoire globale de l'instance Redis lors de l'utilisation intensive de grands Sets.

Sur le plan du comportement réseau, les opérations sur les Sets peuvent générer un trafic variable. Les commandes simples comme `SADD`, `SREM` ou `SISMEMBER` ne transfèrent que quelques octets et sont extrêmement rapides. Cependant, des commandes comme `SMEMBERS` (qui renvoie tous les éléments d'un Set) peuvent provoquer un transfert de données massif si le Set contient des millions d'éléments. Cela peut saturer la bande passante réseau et bloquer le thread principal de Redis pendant la sérialisation et l'envoi de la réponse.

Pour pallier ce problème, Redis propose la commande `SSCAN`, qui permet d'itérer sur les éléments d'un Set de manière incrémentale. `SSCAN` renvoie un curseur et un sous-ensemble d'éléments à chaque appel, permettant au client de parcourir l'intégralité du Set sans bloquer le serveur ni surcharger le réseau. L'utilisation de `SSCAN` est fortement recommandée en production pour l'exploration de grands ensembles.

### Common workflows & Advanced techniques

Les Sets dans Redis se prêtent à une multitude de cas d'usage, allant de la simple gestion de tags à des analyses de données complexes. Voici quelques workflows courants et techniques avancées illustrant la puissance de cette structure de données.

La gestion de tags (Tagging) est l'un des cas d'usage les plus classiques. Imaginez une plateforme de commerce électronique où chaque produit est associé à plusieurs tags (par exemple, "électronique", "ordinateur", "promotion"). En utilisant un Set pour chaque tag, il est possible de stocker les identifiants des produits correspondants.

```redis
SADD tag:electronique 101 102 105
SADD tag:ordinateur 101 105
SADD tag:promotion 105 200
```

Pour trouver les produits qui sont à la fois des ordinateurs et en promotion, il suffit d'utiliser la commande d'intersection `SINTER` :

```redis
SINTER tag:ordinateur tag:promotion
```

Cette opération renverra l'identifiant `105`. Pour des requêtes plus complexes, impliquant de multiples tags, l'utilisation de `SINTERSTORE` permet de sauvegarder le résultat de l'intersection dans un nouveau Set temporaire, évitant ainsi de recalculer l'intersection à chaque requête [2]. Cette technique de mise en cache des résultats d'intersection est particulièrement efficace pour améliorer les performances des filtres de recherche complexes.

Une autre technique avancée consiste à utiliser les Sets pour le suivi des visiteurs uniques (Unique Visitors Tracking). Bien que la structure HyperLogLog soit souvent privilégiée pour estimer la cardinalité de très grands ensembles avec une empreinte mémoire minimale, les Sets restent pertinents lorsqu'il est nécessaire de conserver la liste exacte des identifiants (par exemple, les adresses IP ou les ID utilisateurs) pour des analyses ultérieures.

```redis
SADD visitors:2023-10-25 "192.168.1.1" "10.0.0.5"
SCARD visitors:2023-10-25
```

Les Sets sont également utiles pour implémenter des systèmes de relations sociales, tels que les abonnements (followers/following). En maintenant un Set des utilisateurs suivis par l'utilisateur A et un Set des utilisateurs suivis par l'utilisateur B, la commande `SINTER` permet de trouver instantanément leurs amis communs.

### Real-world examples & Production recommendations

Dans des environnements de production réels, les Sets Redis sont déployés pour résoudre des problèmes de performance et de scalabilité à grande échelle. Par exemple, des plateformes d'analyse de comportement utilisateur utilisent les Sets pour segmenter leur audience en temps réel. En associant chaque utilisateur à des Sets représentant ses centres d'intérêt ou ses actions récentes, ces plateformes peuvent cibler des campagnes marketing avec une précision et une rapidité inégalées.

Cependant, l'utilisation des Sets en production requiert le respect de certaines bonnes pratiques pour garantir la stabilité et les performances du système. La recommandation la plus critique concerne l'utilisation des commandes d'opérations ensemblistes (`SINTER`, `SUNION`, `SDIFF`) sur de très grands Sets. Ces commandes ont une complexité temporelle qui dépend de la taille des ensembles impliqués. L'exécution d'une intersection sur plusieurs Sets contenant des millions d'éléments peut bloquer le thread principal de Redis pendant plusieurs dizaines, voire centaines de millisecondes, impactant ainsi toutes les autres requêtes en attente.

Pour atténuer ce risque, il est recommandé de déporter ces calculs lourds vers des instances Redis dédiées (read replicas) ou d'utiliser des tâches asynchrones (background jobs) pour précalculer les résultats via les commandes `SINTERSTORE`, `SUNIONSTORE` ou `SDIFFSTORE`. Ces commandes stockent le résultat dans une nouvelle clé, qui peut ensuite être interrogée rapidement avec une complexité de O(1).

Une autre recommandation importante concerne la gestion du cycle de vie des données. Les Sets utilisés pour des analyses temporelles (comme les visiteurs uniques par jour) doivent être configurés avec un délai d'expiration (TTL) via la commande `EXPIRE`. Cela permet de purger automatiquement les données obsolètes et d'éviter une croissance incontrôlée de la consommation mémoire.

Enfin, lors de la conception du schéma de clés, il est judicieux d'utiliser des espaces de noms clairs et structurés (par exemple, `app:feature:entity:id`) pour faciliter la maintenance et le débogage. L'utilisation de l'outil `redis-cli` avec l'option `--bigkeys` permet d'identifier les Sets anormalement volumineux qui pourraient nécessiter une optimisation ou une refonte de la modélisation des données.

### Performance, Reliability, Scalability, and Security considerations

Les performances des Sets Redis sont exceptionnelles pour les opérations unitaires (`SADD`, `SREM`, `SISMEMBER`), offrant des temps de réponse de l'ordre de la microseconde grâce à la complexité algorithmique de O(1) et à l'exécution en mémoire. Cependant, comme mentionné précédemment, les opérations ensemblistes complexes nécessitent une attention particulière pour éviter les goulots d'étranglement.

En termes de fiabilité, les Sets bénéficient des mécanismes de persistance standard de Redis : RDB (Redis Database) pour des instantanés périodiques et AOF (Append Only File) pour une journalisation continue des commandes. La restauration d'un Set à partir d'un fichier RDB ou AOF recrée fidèlement la structure de données en mémoire, garantissant ainsi la durabilité des informations en cas de redémarrage du serveur.

La scalabilité des Sets peut être abordée sous deux angles. Pour la scalabilité en lecture, l'utilisation de réplicas (Redis Replication) permet de distribuer les requêtes de lecture (comme `SISMEMBER` ou `SCARD`) sur plusieurs nœuds, augmentant ainsi le débit global du système. Pour la scalabilité en écriture et le partitionnement des données (sharding), Redis Cluster offre une solution native. Cependant, il est crucial de noter que les opérations ensemblistes multi-clés (`SINTER`, `SUNION`, etc.) ne sont supportées dans Redis Cluster que si toutes les clés impliquées résident sur le même nœud (hash slot). Pour garantir cela, les développeurs doivent utiliser des "hash tags" dans le nommage de leurs clés (par exemple, `{user:1000}:followers` et `{user:1000}:following`), forçant ainsi Redis à les allouer au même emplacement.

D'un point de vue de la sécurité, les Sets ne présentent pas de vulnérabilités spécifiques au-delà des considérations générales liées à Redis. Il est impératif de sécuriser l'accès à l'instance Redis via des mots de passe forts (directive `requirepass`), de restreindre les interfaces réseau écoutées (directive `bind`), et d'utiliser le chiffrement TLS pour les communications en transit. De plus, la fonctionnalité ACL (Access Control List) introduite dans Redis 6 permet de définir des permissions granulaires, restreignant par exemple l'utilisation des commandes potentiellement dangereuses comme `SMEMBERS` ou `SUNION` à des utilisateurs spécifiques ou à des applications internes de confiance.

### References

[1] Redis Documentation: Redis sets. Available at: https://redis.io/docs/latest/develop/data-types/sets/
[2] An Introduction to Redis Sets — The Underrated Data Structure. Available at: https://itnext.io/an-introduction-to-redis-sets-the-underrated-data-structure-dcb5169a8182
[3] Redis Source Code: dict.c and intset.c. Available at: https://github.com/redis/redis/tree/unstable/src