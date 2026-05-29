# Redis
## 6. Lists

### Overview & Introduction historique/conceptuelle

Les listes Redis (Redis Lists) sont l'une des structures de données fondamentales et les plus utilisées au sein de l'écosystème Redis. Conceptuellement, une liste Redis est une séquence ordonnée de chaînes de caractères (strings) [1]. Contrairement aux tableaux traditionnels que l'on retrouve dans de nombreux langages de programmation, les listes Redis sont implémentées sous forme de listes chaînées (linked lists) [2]. Cette conception architecturale confère aux listes Redis des caractéristiques de performance spécifiques, notamment une complexité temporelle constante (O(1)) pour l'ajout ou la suppression d'éléments aux extrémités de la liste, indépendamment de la taille totale de celle-ci [1].

Historiquement, les listes ont été introduites très tôt dans le développement de Redis pour répondre à des besoins de gestion de files d'attente (queues) et de piles (stacks) de manière performante en mémoire. Elles permettent de modéliser efficacement des flux de données séquentiels, tels que des journaux d'événements, des fils d'actualité ou des tâches en attente de traitement. La nature binaire des chaînes de caractères dans Redis signifie que les éléments d'une liste peuvent contenir n'importe quel type de données sérialisées, offrant ainsi une grande flexibilité d'utilisation [3].

### Core concepts & Terminology

La manipulation des listes Redis repose sur un ensemble de commandes spécifiques qui définissent les opérations possibles sur cette structure de données. Les concepts clés s'articulent autour de l'insertion, de l'extraction et de la consultation des éléments, principalement aux extrémités de la liste (gauche/tête et droite/queue).

| Concept / Commande | Description | Complexité Temporelle |
| :--- | :--- | :--- |
| **LPUSH / RPUSH** | Ajoute un ou plusieurs éléments à la tête (gauche) ou à la queue (droite) de la liste. Si la clé n'existe pas, une nouvelle liste est créée [4]. | O(1) pour chaque élément ajouté. |
| **LPOP / RPOP** | Retire et retourne le premier (gauche) ou le dernier (droite) élément de la liste. Si la liste devient vide, la clé est supprimée [4]. | O(1) |
| **LLEN** | Retourne la longueur de la liste (le nombre d'éléments qu'elle contient) [4]. | O(1) |
| **LRANGE** | Retourne une plage d'éléments spécifiée par des index de début et de fin. Les index peuvent être négatifs pour compter à partir de la fin [4]. | O(S+N) où S est la distance de l'index de début et N le nombre d'éléments. |
| **LTRIM** | Réduit la liste pour ne conserver que la plage d'éléments spécifiée, supprimant tous les autres [4]. | O(N) où N est le nombre d'éléments supprimés. |
| **BLPOP / BRPOP** | Versions bloquantes de LPOP et RPOP. Si la liste est vide, la connexion est bloquée jusqu'à ce qu'un élément soit disponible ou qu'un délai d'attente expire [4]. | O(1) |
| **LMOVE / BLMOVE** | Retire un élément d'une liste et l'ajoute à une autre de manière atomique. Remplace l'ancienne commande RPOPLPUSH [4]. | O(1) |

### Internal mechanisms & Data structure internals

L'implémentation interne des listes Redis a évolué de manière significative au fil des versions pour optimiser à la fois l'utilisation de la mémoire et les performances d'accès. Initialement, Redis utilisait une simple liste doublement chaînée (linked list) ou une structure compacte appelée `ziplist` pour les petites listes. Cependant, ces approches présentaient des compromis : la liste chaînée consommait beaucoup de mémoire en raison des pointeurs, tandis que la `ziplist` souffrait de problèmes de performance lors de modifications en raison de la réallocation de mémoire en cascade [5].

Pour résoudre ces problèmes, Redis a introduit la structure `quicklist`. Une `quicklist` est une liste doublement chaînée hybride où chaque nœud n'est pas un élément individuel, mais un segment compact de données [6]. Dans les versions antérieures à Redis 7.0, ces segments étaient des `ziplists`. À partir de Redis 7.0, les `ziplists` ont été remplacées par des `listpacks`, une structure séquentielle plus robuste et efficace qui évite les effets de cascade lors des mises à jour [7].

Ainsi, une liste Redis moderne est implémentée comme une `quicklist` de `listpacks`. Cette architecture permet de combiner les avantages des deux mondes : la compacité mémoire des structures séquentielles (listpacks) pour stocker les éléments, et la flexibilité des listes chaînées (quicklist) pour permettre des insertions et suppressions rapides aux extrémités sans avoir à déplacer de grandes quantités de données en mémoire [6]. La taille maximale de chaque `listpack` au sein d'un nœud de la `quicklist` est configurable via le paramètre `list-max-listpack-size`, permettant d'ajuster le compromis entre utilisation mémoire et performance selon les cas d'usage [8].

### Memory behavior & Network behavior

Le comportement en mémoire des listes Redis est étroitement lié à leur implémentation sous forme de `quicklist`. L'utilisation de `listpacks` permet de réduire considérablement la surcharge mémoire (overhead) par rapport à une liste chaînée classique, car les éléments sont stockés de manière contiguë et les métadonnées (pointeurs) sont minimisées [7]. Cependant, il est crucial de surveiller la taille des listes, car une liste contenant des millions d'éléments consommera inévitablement une quantité importante de RAM. La commande `MEMORY USAGE` peut être utilisée pour évaluer l'empreinte mémoire exacte d'une clé de type liste [9].

Sur le plan réseau, les opérations sur les listes Redis sont généralement très efficaces en raison de leur complexité O(1). Les commandes comme `LPUSH` ou `RPOP` nécessitent un transfert de données minimal entre le client et le serveur. Toutefois, des commandes comme `LRANGE` peuvent générer un trafic réseau important si une large plage d'éléments est demandée. Il est recommandé de paginer les requêtes `LRANGE` ou d'utiliser des commandes plus spécifiques pour limiter la quantité de données transférées sur le réseau [1]. Les opérations bloquantes (`BLPOP`, `BRPOP`) maintiennent la connexion TCP ouverte en attente de données, ce qui nécessite une gestion appropriée des délais d'attente (timeouts) côté client et serveur pour éviter l'épuisement des ressources réseau [4].

### Common workflows & Advanced techniques

Les listes Redis sont particulièrement adaptées à la mise en œuvre de modèles de communication asynchrones et de gestion de flux de travail.

**Files d'attente (Queues) et Traitement en arrière-plan :**
Le cas d'usage le plus courant est l'implémentation de files d'attente de type FIFO (First-In, First-Out). Les producteurs ajoutent des tâches à la file avec `LPUSH`, et les consommateurs les récupèrent avec `RPOP` (ou `BRPOP` pour un traitement bloquant) [1].

```redis
# Producteur
LPUSH task_queue "task_data_1"
LPUSH task_queue "task_data_2"

# Consommateur (bloquant)
BRPOP task_queue 0
```

**Files d'attente fiables (Reliable Queues) :**
Pour garantir qu'aucune tâche n'est perdue en cas de défaillance d'un consommateur, la commande `LMOVE` (ou `BLMOVE`) est utilisée. Elle permet de déplacer atomiquement une tâche de la file principale vers une file de traitement (processing queue). Une fois la tâche terminée, elle est supprimée de la file de traitement [4].

```redis
# Déplacement atomique vers la file de traitement
LMOVE task_queue processing_queue RIGHT LEFT
```

**Limitation de taille (Capped Lists) :**
Les listes peuvent être utilisées pour stocker les N derniers événements (par exemple, les derniers logs ou les derniers messages d'un chat). La commande `LTRIM` est utilisée après chaque insertion pour maintenir la liste à une taille fixe [1].

```redis
LPUSH recent_logs "log_entry"
LTRIM recent_logs 0 99 # Conserve uniquement les 100 derniers éléments
```

### Real-world examples & Production recommendations

Dans des environnements de production réels, les listes Redis sont largement déployées par des entreprises technologiques pour diverses fonctionnalités. Par exemple, les réseaux sociaux utilisent souvent des listes pour gérer les fils d'actualité (timelines) des utilisateurs, où les nouveaux messages sont poussés en tête de liste [10]. Les systèmes de traitement de données en temps réel s'appuient sur les listes pour ingérer rapidement des événements avant de les traiter de manière asynchrone et de les persister dans des bases de données relationnelles [11].

**Recommandations pour la production :**
1. **Gestion de la mémoire :** Évitez de laisser les listes croître indéfiniment. Utilisez systématiquement `LTRIM` pour les listes de type journal ou mettez en place des mécanismes de nettoyage pour les files d'attente [1].
2. **Opérations bloquantes :** Privilégiez `BRPOP` ou `BLPOP` au lieu de faire du polling (interrogation répétée) avec `RPOP` ou `LPOP`. Cela réduit considérablement la charge CPU sur le serveur Redis et le trafic réseau [4].
3. **Taille des éléments :** Bien que Redis puisse stocker de grandes chaînes de caractères, il est préférable de conserver des éléments de petite taille dans les listes pour optimiser l'utilisation des `listpacks` et réduire la latence réseau.
4. **Complexité des commandes :** Soyez prudent avec les commandes en O(N) comme `LINDEX` ou `LINSERT` sur de très grandes listes, car elles peuvent bloquer le thread principal de Redis [4].

### Performance, Reliability, Scalability, and Security considerations

**Performance :** Les opérations aux extrémités des listes (`LPUSH`, `RPOP`) sont extrêmement rapides (O(1)) et constituent le point fort de cette structure. Cependant, l'accès à des éléments au milieu de la liste (`LINDEX`, `LSET`) nécessite un parcours séquentiel (O(N)) et doit être évité pour les grandes listes [4].

**Fiabilité :** La fiabilité des données stockées dans les listes dépend de la configuration de persistance de Redis (RDB et AOF). Pour des files d'attente critiques, l'utilisation de l'AOF (Append Only File) avec une politique de synchronisation appropriée (par exemple, `appendfsync everysec`) est recommandée pour minimiser la perte de données en cas de crash [12].

**Scalabilité :** Les listes individuelles ne peuvent pas être partitionnées sur plusieurs nœuds dans un cluster Redis ; une liste entière réside sur un seul nœud. Pour faire évoluer horizontalement un système basé sur des listes, il est nécessaire de distribuer la charge sur plusieurs clés de listes différentes (par exemple, en utilisant le hachage côté client ou des tags de cluster) [13].

**Sécurité :** Les considérations de sécurité pour les listes s'inscrivent dans le cadre général de la sécurité Redis. Il est essentiel d'utiliser les listes de contrôle d'accès (ACL) pour restreindre les commandes de modification des listes aux seuls utilisateurs autorisés, et de sécuriser les communications réseau via TLS [14].

### References

[1] [Redis lists | Docs](https://redis.io/docs/latest/develop/data-types/lists/)
[2] [Redis Tutorial for Beginners #6 - Lists](https://www.youtube.com/watch?v=bwMpEDWAIQU)
[3] [What is a Redis list? - Redisson PRO](https://redisson.pro/glossary/redis-list.html)
[4] [Commands | Docs](https://redis.io/docs/latest/commands/)
[5] [Redis Ziplist Data Structure - InterviewNoodle](https://interviewnoodle.com/redis-ziplist-data-structure-23c8e7e3266d)
[6] [How Redis Quicklist Data Structure Works - OneUptime](https://oneuptime.com/blog/post/2026-03-31-redis-how-redis-quicklist-data-structure-works/view)
[7] [How Redis Listpack Data Structure Works - OneUptime](https://oneuptime.com/blog/post/2026-03-31-redis-how-redis-listpack-data-structure-works/view)
[8] [How to Estimate Redis Memory for Lists Workload - OneUptime](https://oneuptime.com/blog/post/2026-03-31-redis-estimate-memory-for-lists-workload/view)
[9] [MEMORY USAGE | Docs - Redis](https://redis.io/docs/latest/commands/memory-usage/)
[10] [Top Redis Use Cases By Core Data Structure Types - ScaleGrid](https://scalegrid.io/blog/top-redis-use-cases-by-core-data-structure-types/)
[11] [Simple Scaling with Redis Lists | Necessary Context](https://ryanc.co/posts/simple-scaling-with-redis-lists)
[12] [Redis Persistence | Docs](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
[13] [Redis Cluster Specification | Docs](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)
[14] [Redis Security | Docs](https://redis.io/docs/latest/operate/oss_and_stack/management/security/) 