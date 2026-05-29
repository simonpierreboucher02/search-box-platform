# Redis
## Monitoring, Observability, and Troubleshooting

L'exploitation de Redis en production nécessite une stratégie rigoureuse de surveillance (monitoring), d'observabilité et de dépannage (troubleshooting). Bien que Redis soit reconnu pour ses performances exceptionnelles et sa faible latence, des problèmes liés à la gestion de la mémoire, à la saturation du processeur ou à la congestion du réseau peuvent survenir. L'observabilité permet de comprendre le comportement interne du système, d'anticiper les dégradations de performance et de diagnostiquer rapidement les incidents. Ce document détaille les concepts fondamentaux, les mécanismes internes, les flux de travail courants et les recommandations de production pour assurer la fiabilité et la scalabilité d'une infrastructure Redis.

### Overview & Introduction historique/conceptuelle

Historiquement, la surveillance de Redis reposait principalement sur la commande `INFO`, qui fournit un instantané des métriques du serveur. Avec l'évolution des architectures vers des déploiements distribués (Redis Cluster) et des environnements cloud natifs, le besoin d'une observabilité plus fine s'est fait sentir. L'observabilité moderne de Redis englobe non seulement la collecte de métriques en temps réel, mais aussi l'analyse des journaux (logs), le traçage des requêtes lentes (Slow Log) et la détection des pics de latence via le framework de surveillance de la latence (Latency Monitoring Framework) [1].

L'objectif principal est de passer d'une approche réactive (répondre à une panne) à une approche proactive (détecter les signes avant-coureurs d'une dégradation). Cela implique de surveiller les ressources clés telles que l'utilisation de la mémoire, la charge du processeur (CPU), le nombre de connexions clientes et le trafic réseau, tout en suivant des indicateurs de performance spécifiques à la base de données comme la latence, le taux de réussite du cache (cache hit ratio) et le taux d'éviction des clés [2].

### Core concepts & Terminology

Pour appréhender efficacement l'observabilité de Redis, il est essentiel de maîtriser la terminologie et les concepts clés associés aux métriques et aux outils de diagnostic. Le tableau suivant récapitule ces éléments fondamentaux.

| Concept / Terme | Description | Importance pour l'Observabilité |
| :--- | :--- | :--- |
| **INFO Command** | Commande retournant des informations et statistiques détaillées sur le serveur Redis (mémoire, clients, persistance, réplication). | Fournit la base de la plupart des métriques de surveillance en temps réel [1]. |
| **Slow Log** | Mécanisme enregistrant les requêtes dont le temps d'exécution dépasse un seuil configuré. | Permet d'identifier les commandes inefficaces ou bloquantes qui dégradent les performances [1]. |
| **Latency Monitoring** | Framework interne échantillonnant les chemins de code sensibles à la latence pour détecter les pics d'exécution. | Aide à diagnostiquer les causes profondes des ralentissements (ex: forks, évictions, fsync) [1]. |
| **Cache Hit Ratio** | Pourcentage de requêtes de lecture servies avec succès à partir du cache par rapport au total des requêtes. | Indicateur clé de l'efficacité du cache ; un ratio faible peut indiquer une mémoire insuffisante [2]. |
| **Eviction Rate** | Taux auquel Redis supprime des clés pour libérer de la mémoire lorsque la limite `maxmemory` est atteinte. | Une éviction excessive peut entraîner un "thrashing" et augmenter la latence de l'application [2]. |
| **Fragmentation Ratio** | Rapport entre la mémoire allouée par le système d'exploitation et la mémoire réellement utilisée par Redis. | Un ratio élevé indique une fragmentation de la mémoire, nécessitant potentiellement un redémarrage ou une défragmentation active [1]. |

### Internal mechanisms & Data structure internals

Les mécanismes internes de Redis influencent directement les métriques observées. Redis étant principalement monothread pour l'exécution des commandes, la gestion du processeur et de la mémoire est critique.

**Comportement de la mémoire (Memory behavior)**
Redis gère la mémoire via un allocateur (généralement jemalloc). La métrique `used_memory` indique la mémoire allouée pour les données, tandis que `used_memory_rss` représente la mémoire résidente allouée par le système d'exploitation. La différence entre les deux définit le ratio de fragmentation (`mem_fragmentation_ratio`). Lorsque la limite `maxmemory` est atteinte, Redis applique une politique d'éviction (ex: `allkeys-lru`, `volatile-ttl`). Le processus d'éviction lui-même consomme des cycles CPU et peut bloquer temporairement le thread principal, augmentant ainsi la latence des commandes d'écriture [2]. Les structures de données sous-jacentes, telles que les `ziplist` ou `quicklist` pour les listes et les hachages de petite taille, sont optimisées pour réduire l'empreinte mémoire, mais leur manipulation peut devenir coûteuse en CPU si elles dépassent certaines limites.

**Comportement du réseau et du processeur (Network and CPU behavior)**
Bien que l'exécution des commandes soit monothread, Redis utilise des threads d'E/S (I/O threads) depuis la version 6 pour gérer la lecture et l'écriture sur les sockets réseau, améliorant ainsi le débit. La charge CPU doit être surveillée à plusieurs niveaux : le CPU du shard (le processus Redis lui-même), qui ne doit pas dépasser 80% pour éviter la saturation du thread principal, et le CPU du nœud (le serveur physique ou virtuel). Une utilisation élevée du CPU d'un shard unique dans un cluster indique souvent la présence d'une clé "chaude" (hot key), c'est-à-dire une clé accédée de manière disproportionnée [2].

Le framework de surveillance de la latence utilise des "hooks" dans le code source pour mesurer le temps passé dans des opérations spécifiques, telles que les appels système `fork(2)` lors de la création de snapshots RDB, ou `fsync(2)` lors de l'écriture dans l'AOF (Append Only File). Ces opérations, bien qu'exécutées en arrière-plan, peuvent induire des blocages si le système d'E/S sous-jacent est saturé [1].

### Common workflows & Advanced techniques

Le dépannage et la surveillance de Redis impliquent des flux de travail spécifiques utilisant les outils intégrés et des solutions externes.

**Analyse de la latence et des performances**
L'outil `redis-cli` offre des options avancées pour mesurer la latence. L'option `--latency` échantillonne continuellement la latence, tandis que `--latency-dist` affiche un spectre de distribution de la latence. Pour identifier les commandes lentes, les administrateurs utilisent la commande `SLOWLOG GET`, qui retourne les requêtes ayant dépassé le paramètre `slowlog-log-slower-than`.

**Diagnostic de la mémoire et des clés**
Pour analyser l'utilisation de la mémoire, la commande `MEMORY STATS` fournit un rapport détaillé, et `MEMORY DOCTOR` offre une analyse heuristique des problèmes potentiels. Lors de la recherche de clés problématiques, `redis-cli` propose les options `--bigkeys` (pour trouver les clés occupant le plus de mémoire) et `--hotkeys` (pour identifier les clés les plus fréquemment accédées, nécessitant la politique d'éviction LFU).

**Intégration avec des outils externes**
Dans les environnements de production modernes, les métriques de Redis sont exportées vers des systèmes de surveillance centralisés. Redis Software expose un point de terminaison Prometheus (ex: `https://<IP>:8070/v2`) permettant de collecter des séries temporelles. Ces données sont ensuite visualisées dans des tableaux de bord Grafana, facilitant la corrélation entre les métriques de Redis (ex: `connected_clients`, `instantaneous_ops_per_sec`) et celles de l'infrastructure sous-jacente [1] [2].

### Real-world examples & Production recommendations

La gestion de Redis en production exige la mise en place d'alertes proactives et l'application de bonnes pratiques pour éviter les interruptions de service.

**Recommandations pour les charges de travail de mise en cache (Caching workloads)**
Pour les applications utilisant Redis comme cache, il est acceptable que l'utilisation de la mémoire atteigne 100%, à condition qu'une politique d'éviction appropriée (comme `allkeys-lru`) soit configurée. Cependant, il est crucial de surveiller le taux de réussite du cache (`keyspace_hits` / (`keyspace_hits` + `keyspace_misses`)). Un taux inférieur à 50% couplé à un taux d'éviction élevé indique que la taille du cache est insuffisante, provoquant un phénomène de "thrashing" où les données sont constamment évincées et rechargées, dégradant les performances de l'application [2].

**Recommandations pour les charges de travail persistantes (Non-caching workloads)**
Lorsque Redis est utilisé comme base de données principale (sans politique d'éviction), il cessera d'accepter des écritures si la mémoire atteint 100%. Il est donc impératif de configurer des alertes lorsque l'utilisation de la mémoire atteint 80%. Si ce seuil est franchi, la capacité mémoire doit être augmentée (scale-up) ou les données réparties sur de nouveaux shards (scale-out) [2].

**Gestion des connexions et du CPU**
Une augmentation soudaine du nombre de connexions clientes (`connected_clients`) peut saturer le serveur. Il est recommandé de configurer des alertes si ce nombre dépasse les attentes de l'application ou s'approche de la limite `maxclients`. De même, une utilisation du CPU du shard supérieure à 80% nécessite une investigation. Si la charge est répartie uniformément, le cluster est sous-dimensionné. Si un seul shard est saturé, il s'agit probablement d'un problème de clé chaude, nécessitant une modification du modèle de données applicatif pour distribuer la charge [2].

### Performance, Reliability, Scalability, and Security considerations

L'observabilité est le pilier de la fiabilité et de la scalabilité de Redis. En surveillant les métriques de réplication (ex: `master_link_down_since`, `master_last_io_seconds_ago`), les administrateurs peuvent détecter les partitions réseau ou les défaillances des nœuds primaires avant qu'elles n'impactent la disponibilité globale. La scalabilité est assurée par le suivi de l'utilisation du CPU et de la mémoire par shard, permettant de déclencher des opérations de resharding de manière proactive.

D'un point de vue de la sécurité, la surveillance des journaux (logs) de Redis est essentielle. Les niveaux de journalisation (`WARNING`, `NOTICE`, `VERBOSE`, `DEBUG`) permettent d'ajuster la verbosité. En production, il est recommandé de configurer Redis pour envoyer ses journaux vers un serveur syslog distant. Cela garantit l'intégrité des journaux, facilite la rétention à long terme et permet la corrélation avec d'autres événements de sécurité pour détecter d'éventuelles attaques ou accès non autorisés [1].

### References

[1] Redis. "Redis Observability: Monitoring, Metrics, and Troubleshooting." Redis.io. https://redis.io/tutorials/operate/redis-at-scale/observability/
[2] Redis. "Redis Software observability and monitoring guidance." Redis.io. https://redis.io/docs/latest/integrate/prometheus-with-redis-enterprise/observability/