# Redis
## Hashes

L'utilisation des structures de données adaptées est fondamentale pour garantir les performances et l'efficacité de la gestion de la mémoire au sein des bases de données en mémoire. Parmi les types de données proposés par Redis, les *Hashes* occupent une place centrale pour la modélisation d'objets complexes. Ce document détaille de manière exhaustive les concepts, les mécanismes internes, les comportements en mémoire et sur le réseau, ainsi que les considérations de production liées à l'utilisation des Hashes dans Redis.

### Overview et Introduction Historique et Conceptuelle

Les Hashes dans Redis sont des structures de données qui associent des clés de type chaîne de caractères (champs) à des valeurs également de type chaîne de caractères. Conceptuellement, un Hash Redis s'apparente à un dictionnaire, une table de hachage ou un objet JSON plat dans les langages de programmation modernes [1]. L'introduction des Hashes dans Redis a répondu au besoin de représenter des objets structurés sans avoir à sérialiser l'ensemble de l'objet dans une seule chaîne de caractères, ni à utiliser de multiples clés de premier niveau pour chaque attribut de l'objet.

Historiquement, avant l'optimisation des Hashes, les développeurs devaient choisir entre stocker un objet sous forme de chaîne JSON (nécessitant une désérialisation complète pour accéder à un seul champ) ou utiliser une convention de nommage des clés (par exemple, `user:1000:name`, `user:1000:email`), ce qui polluait l'espace des clés global et augmentait la surcharge mémoire. Les Hashes résolvent ce dilemme en regroupant les champs associés sous une seule clé de premier niveau, permettant des accès et des modifications granulaires tout en optimisant l'empreinte mémoire globale.

### Core Concepts et Terminologie

La manipulation des Hashes repose sur une terminologie spécifique et un ensemble de commandes dédiées. Le tableau suivant récapitule les concepts fondamentaux et les commandes associées, illustrant la richesse sémantique offerte par Redis pour ce type de données.

| Concept / Commande | Description Technique | Complexité Temporelle |
| :--- | :--- | :--- |
| **Key** | L'identifiant unique de premier niveau dans l'espace des clés Redis qui pointe vers la structure de Hash. | O(1) pour la résolution |
| **Field** | La sous-clé à l'intérieur du Hash, agissant comme l'identifiant de l'attribut de l'objet. | N/A |
| **Value** | La donnée associée à un champ spécifique, stockée sous forme de chaîne de caractères. | N/A |
| **HSET** | Définit la valeur d'un ou plusieurs champs dans un Hash. Crée le Hash s'il n'existe pas. | O(1) par champ |
| **HGET** | Récupère la valeur associée à un champ spécifique dans un Hash. | O(1) |
| **HMGET** | Récupère les valeurs associées à plusieurs champs spécifiés. | O(N) où N est le nombre de champs |
| **HGETALL** | Récupère l'intégralité des champs et des valeurs d'un Hash. | O(N) où N est la taille du Hash |
| **HINCRBY** | Incrémente la valeur entière d'un champ spécifique par un entier donné. | O(1) |
| **HDEL** | Supprime un ou plusieurs champs d'un Hash. | O(1) par champ |

Ces commandes permettent une interaction fine avec les attributs individuels, évitant ainsi le transfert de données superflues sur le réseau lors de la mise à jour d'un sous-ensemble de l'objet.

### Internal Mechanisms et Data Structure Internals

L'efficacité des Hashes dans Redis repose sur une gestion dynamique des structures de données sous-jacentes. Redis utilise deux implémentations distinctes pour stocker les Hashes, basculant de l'une à l'autre en fonction de la taille et du nombre d'éléments, afin d'optimiser le compromis entre l'utilisation de la mémoire et le temps d'accès [2].

Initialement, pour les petits Hashes, Redis utilisait une structure appelée *ziplist*. Une ziplist est une liste doublement chaînée optimisée pour la mémoire, stockée dans un bloc de mémoire contigu. Les champs et les valeurs sont stockés de manière adjacente. Bien que la recherche dans une ziplist soit en O(N), la petite taille de la structure et la localité du cache CPU rendent cette opération extrêmement rapide en pratique.

Cependant, depuis les versions récentes de Redis (à partir de la version 7.0), la structure *ziplist* a été remplacée par la *listpack* pour les Hashes. La *listpack* conserve les avantages de compacité de la ziplist tout en résolvant certains problèmes de mise à jour en cascade qui pouvaient survenir lors de la modification d'éléments. Dans une listpack, les paires champ-valeur sont encodées de manière séquentielle, ce qui permet une itération et une recherche efficaces tout en minimisant la fragmentation de la mémoire.

Lorsque le Hash dépasse certains seuils de configuration (historiquement définis par `hash-max-ziplist-entries` et `hash-max-ziplist-value`, désormais `hash-max-listpack-entries` et `hash-max-listpack-value`), Redis convertit automatiquement la structure interne en une véritable table de hachage (*hashtable* ou *dict*). Le dictionnaire interne de Redis utilise un algorithme de hachage robuste pour distribuer les éléments dans des buckets. La table de hachage offre une complexité temporelle stricte de O(1) pour les opérations de lecture et d'écriture, au prix d'une surcharge mémoire plus importante due aux pointeurs et à la gestion des collisions.

### Memory Behavior et Network Behavior

Le comportement en mémoire des Hashes est fortement influencé par l'encodage interne. L'utilisation de l'encodage *listpack* permet de réduire drastiquement l'empreinte mémoire, car elle élimine la surcharge associée aux pointeurs de dictionnaire et aux métadonnées des objets Redis (Redis Object overhead). Il est donc recommandé de dimensionner les objets pour qu'ils restent sous les seuils de conversion si la mémoire est une contrainte critique.

Sur le plan réseau, les Hashes offrent une efficacité supérieure par rapport à la manipulation de chaînes JSON complètes. Lorsqu'une application nécessite la mise à jour d'un seul attribut d'un objet volumineux, l'utilisation de `HSET` permet de ne transmettre que le nom du champ et sa nouvelle valeur. Cela réduit considérablement la bande passante réseau consommée et le temps de sérialisation et désérialisation côté client, par rapport à la récupération de l'objet entier, sa modification locale, et sa réécriture complète via une commande `SET`.

### Common Workflows et Advanced Techniques

Les Hashes sont couramment utilisés pour représenter des entités du domaine de l'application, telles que des profils d'utilisateurs, des sessions, ou des configurations d'appareils.

Un workflow classique de gestion de session utilisateur peut impliquer la création du Hash lors de la connexion. Par exemple, la commande `HSET session:987654321 user_id 1000 ip_address "192.168.1.50" last_login "2023-10-27T10:00:00Z"` initialise la session. Pour mettre à jour uniquement la date de dernière activité sans affecter les autres champs, l'application exécutera simplement `HSET session:987654321 last_activity "2023-10-27T10:05:00Z"`.

Une technique avancée consiste à utiliser les Hashes pour implémenter des compteurs multidimensionnels. Par exemple, pour suivre les statistiques d'une vidéo, les commandes `HINCRBY video:555:stats views 1` et `HINCRBY video:555:stats likes 1` permettent de maintenir des compteurs atomiques au sein d'une même structure logique.

Il est également possible d'utiliser `HSCAN` pour itérer sur les champs d'un Hash volumineux sans bloquer le thread principal de Redis, ce qui est crucial pour les opérations de maintenance ou d'extraction de données en production.

### Real-world Examples et Production Recommendations

Dans un environnement de production, la modélisation des données avec des Hashes doit être réfléchie. Un exemple concret est le stockage de paniers d'achat dans une application de commerce électronique. La clé du Hash représente l'identifiant du panier, les champs représentent les identifiants des produits, et les valeurs représentent les quantités.

Plusieurs recommandations de production doivent être suivies pour garantir des performances optimales. Premièrement, il est crucial de contrôler la taille des Hashes. Il faut éviter de créer des Hashes contenant des millions de champs, un phénomène connu sous le nom de "large key" ou "bigkey". Un Hash trop volumineux bloquera le thread Redis lors de sa suppression avec la commande `DEL` ou lors de l'exécution de `HGETALL`. Si un Hash doit contenir un grand nombre d'éléments, il est recommandé de le partitionner (sharding) sur plusieurs clés.

Deuxièmement, l'optimisation des seuils *listpack* est une pratique courante. L'ajustement des paramètres `hash-max-listpack-entries` et `hash-max-listpack-value` dans le fichier de configuration de Redis permet de trouver le bon équilibre entre l'utilisation de la mémoire et du CPU. Augmenter ces valeurs permet d'économiser de la mémoire au détriment d'une légère augmentation de l'utilisation du CPU lors des accès.

Enfin, l'utilisation de `HMGET` au lieu de `HGETALL` est fortement conseillée. Lorsque l'application ne nécessite qu'un sous-ensemble des champs, privilégier `HMGET` permet de réduire la charge réseau et le temps de traitement, plutôt que de récupérer systématiquement l'intégralité du Hash.

### Performance, Reliability, Scalability, and Security Considerations

Les considérations de performance sont primordiales lors de l'utilisation des Hashes. Les opérations individuelles sur les champs sont extrêmement rapides, s'exécutant généralement en temps constant O(1). Cependant, des commandes globales comme `HGETALL`, `HKEYS` ou `HVALS` ont une complexité linéaire en O(N). Sur des Hashes de grande taille, l'exécution de ces commandes peut induire une latence significative et bloquer le traitement des autres requêtes. L'utilisation de curseurs via la commande `HSCAN` est donc impérative pour une itération sécurisée et non bloquante.

En termes de fiabilité, les Hashes bénéficient des mêmes mécanismes de persistance robustes que les autres types de données Redis, à savoir les instantanés RDB et le journal d'ajout AOF. Lors de la réécriture de l'AOF, Redis optimise la représentation des commandes liées aux Hashes pour minimiser la taille du fichier de journalisation et accélérer le processus de récupération après un redémarrage.

La scalabilité des Hashes dans un environnement distribué nécessite une attention particulière. Dans un cluster Redis, l'intégralité d'un Hash réside sur un seul nœud, déterminé par le calcul du hash slot de sa clé. Par conséquent, un Hash extrêmement sollicité en lecture ou en écriture peut devenir un goulot d'étranglement, communément appelé "hot key". Le partitionnement applicatif du Hash sur plusieurs clés distinctes, en utilisant par exemple des suffixes de hachage, est la solution architecturale standard pour distribuer la charge équitablement sur plusieurs nœuds du cluster.

Concernant la sécurité, la protection des Hashes repose sur la sécurité globale de l'instance Redis. Au niveau des structures de données internes, l'utilisation de l'algorithme SipHash pour les tables de hachage (*dict*) protège Redis contre les attaques par déni de service (DoS) basées sur des collisions de hachage délibérées. Cet algorithme garantit une distribution uniforme des clés dans les buckets, assurant ainsi des performances prévisibles et stables même en présence de données potentiellement malveillantes injectées par des utilisateurs [3].

### References

[1] Redis Official Documentation, "Redis hashes", disponible sur : https://redis.io/docs/latest/develop/data-types/hashes/
[2] Redis GitHub Repository, "Hash data structure implementation", disponible sur : https://github.com/redis/redis/blob/unstable/src/dict.c
[3] Redis GitHub Repository, "SipHash implementation", disponible sur : https://github.com/redis/redis/blob/unstable/src/siphash.c