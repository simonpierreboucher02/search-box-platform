# Redis
## Strings

### Overview & Introduction

Les chaînes de caractères, ou **Strings**, constituent le type de données le plus fondamental et le plus simple dans Redis. Elles sont utilisées pour stocker des séquences de bytes, ce qui inclut non seulement du texte encodé (comme UTF-8), mais aussi des entiers, des nombres à virgule flottante, des objets sérialisés (JSON, MessagePack) et des tableaux binaires (images, vidéos). Cette polyvalence fait des Strings la base de nombreuses applications Redis, allant du simple cache de valeurs à des compteurs atomiques et des opérations bit à bit.

Historiquement, les Strings ont été le premier type de données introduit dans Redis, reflétant la nature de base d'un magasin clé-valeur. Chaque clé dans Redis est elle-même une String, ce qui signifie que l'association la plus élémentaire dans Redis est une String mappée à une autre String. Leur simplicité et leur efficacité en font un choix privilégié pour de nombreux cas d'usage où la rapidité d'accès et la faible latence sont cruciales.

### Core Concepts & Terminology

Une String Redis est une séquence de bytes. Contrairement aux chaînes de caractères dans de nombreux langages de programmation qui sont souvent limitées au texte, les Strings Redis sont **binaires-sûres** (binary-safe). Cela signifie qu'elles peuvent contenir n'importe quelle séquence de bytes, y compris des caractères non imprimables ou des données binaires brutes, sans interprétation spéciale. La taille maximale d'une String Redis est de 512 Mo.

Les opérations fondamentales sur les Strings incluent la définition et la récupération de valeurs. Redis fournit des commandes atomiques pour manipuler ces valeurs, garantissant la cohérence même en cas d'accès concurrents.

| Commande Redis | Description |
| :------------- | :---------- |
| `SET key value` | Définit la `value` d'une `key`. Si la `key` existe déjà, sa valeur est écrasée. |
| `GET key` | Récupère la `value` associée à la `key`. Si la `key` n'existe pas, `nil` est retourné. |
| `MSET key1 value1 [key2 value2 ...]` | Définit plusieurs paires `key-value` en une seule opération atomique. |
| `MGET key1 [key2 ...]` | Récupère les `value` de plusieurs `key` en une seule opération. |
| `INCR key` | Incrémente la valeur numérique stockée à la `key` de un. La `key` est créée avec la valeur `0` si elle n'existe pas. |
| `DECR key` | Décrémente la valeur numérique stockée à la `key` de un. |
| `INCRBY key increment` | Incrémente la valeur numérique stockée à la `key` de `increment`. |
| `DECRBY key decrement` | Décrémente la valeur numérique stockée à la `key` de `decrement`. |
| `GETSET key value` | Définit la `value` de la `key` et retourne l'ancienne valeur. |
| `APPEND key value` | Ajoute la `value` à la fin de la valeur existante de la `key`. |
| `STRLEN key` | Retourne la longueur de la valeur de la `key`. |

### Internal Mechanisms & Data Structure Internals

Redis n'utilise pas les chaînes de caractères C standard (`char*`) pour ses Strings. Au lieu de cela, il implémente sa propre structure appelée **SDS (Simple Dynamic Strings)**. Cette implémentation est conçue pour surmonter les limitations des chaînes C, telles que les opérations de longueur O(N), les risques de débordement de tampon et l'incapacité à gérer des données binaires en toute sécurité.

La structure `sdshdr` (ou ses variantes `sdshdr5`, `sdshdr8`, `sdshdr16`, `sdshdr32`, `sdshdr64` pour optimiser l'espace en fonction de la longueur de la chaîne) est définie comme suit [1]:

```c
struct sdshdr {
    long len;  // Longueur actuelle de la chaîne (sans le terminateur nul)
    long free; // Nombre de bytes libres disponibles à la fin du tampon
    char buf[];// Tampon de caractères pour stocker la chaîne
};
```

Les avantages clés de SDS sont :

*   **Complexité O(1) pour la longueur de la chaîne** : Le champ `len` stocke la longueur de la chaîne, permettant une récupération instantanée sans avoir à parcourir la chaîne.
*   **Prévention des débordements de tampon** : Le champ `free` permet à SDS de pré-allouer de l'espace supplémentaire lors des modifications, réduisant ainsi le besoin de réallocations fréquentes et coûteuses. Lors d'une opération d'agrandissement, Redis alloue plus d'espace que nécessaire, laissant de l'espace libre pour de futures modifications.
*   **Sécurité binaire** : SDS ne dépend pas du caractère nul (`\0`) pour déterminer la fin de la chaîne, ce qui permet de stocker n'importe quel type de données binaires. Cependant, il ajoute un caractère nul à la fin pour la compatibilité avec les fonctions de chaînes C standard.

Redis utilise également différentes **encodings** pour les objets String afin d'optimiser l'utilisation de la mémoire [2]:

*   **`int`** : Si une String représente un entier 64 bits signé, Redis peut la stocker directement sous forme d'entier pour économiser de l'espace.
*   **`embstr`** : Pour les petites chaînes (généralement jusqu'à 44 bytes), Redis alloue l'objet `redisObject` et le tampon SDS contigu en une seule allocation mémoire. Cela réduit la fragmentation et les frais généraux de mémoire.
*   **`raw`** : Pour les chaînes plus grandes, l'objet `redisObject` et le tampon SDS sont alloués séparément.

### Memory Behavior & Network Behavior

**Comportement mémoire** :

L'efficacité de la gestion de la mémoire est cruciale pour Redis. Les Strings, étant le type de données le plus courant, bénéficient d'optimisations significatives :

*   **Allocation dynamique avec SDS** : Comme mentionné, SDS pré-alloue de l'espace pour réduire les réallocations. La stratégie d'allocation double la taille de l'espace libre si la chaîne est inférieure à 1 Mo, et ajoute 1 Mo si elle est plus grande. Cela permet une croissance efficace.
*   **Partage de chaînes** : Redis peut partager des objets String identiques pour les valeurs constantes, réduisant ainsi la duplication de données en mémoire. Par exemple, les entiers fréquemment utilisés (0-9999) sont pré-alloués et partagés.
*   **Encodages optimisés** : L'utilisation des encodages `int`, `embstr` et `raw` permet à Redis d'adapter la représentation mémoire en fonction de la taille et du contenu de la String, minimisant l'empreinte mémoire.
*   **Limite de 512 Mo** : Chaque String individuelle ne peut pas dépasser 512 Mo. Cette limite est une contrainte de conception pour éviter des allocations mémoire excessives et potentiellement bloquantes pour le serveur.

**Comportement réseau** :

Les opérations sur les Strings sont généralement très rapides, ce qui les rend idéales pour les applications à faible latence. Les commandes comme `MSET` et `MGET` sont particulièrement importantes pour le comportement réseau. En regroupant plusieurs opérations `SET` ou `GET` en une seule commande, le nombre d'allers-retours (round-trips) entre le client et le serveur Redis est réduit. Cela diminue considérablement la latence globale et améliore le débit, surtout dans les environnements distribués ou avec une latence réseau élevée.

### Common Workflows & Advanced Techniques

Les Strings Redis sont incroyablement polyvalentes et supportent une variété de workflows :

*   **Mise en cache (Caching)** : Le cas d'usage le plus courant. Les Strings sont parfaites pour stocker des fragments HTML, des pages web complètes, des résultats de requêtes API ou des objets sérialisés qui peuvent être récupérés rapidement. Exemple : `SET user:123:profile '{ "name": "Alice", "age": 30 }' EX 3600`.
*   **Compteurs et Taux Limiteurs (Counters & Rate Limiters)** : Les commandes `INCR`, `DECR`, `INCRBY`, `DECRBY` sont atomiques, ce qui les rend idéales pour implémenter des compteurs de vues, des identifiants uniques ou des systèmes de limitation de taux. Exemple : `INCR daily:visits:2026-05-29`.
*   **Verrous Distribués (Distributed Locks)** : Bien que des structures plus complexes comme Redlock existent, des verrous simples peuvent être implémentés avec `SET key value NX PX milliseconds`. `NX` garantit que la clé n'est définie que si elle n'existe pas, et `PX` définit une expiration, évitant les verrous morts.
*   **Opérations Bit à Bit (Bitwise Operations)** : Redis permet d'effectuer des opérations bit à bit sur les Strings, les traitant comme des tableaux de bits. Des commandes comme `GETBIT`, `SETBIT`, `BITCOUNT`, `BITOP` sont utiles pour des cas d'usage comme le suivi de l'activité des utilisateurs (présence en ligne), les filtres de Bloom ou la gestion de drapeaux binaires. Pour des manipulations plus avancées d'entiers dans des chaînes, les **Bitfields** sont utilisés [3].
*   **Opérations sur les sous-chaînes (Substring Operations)** : `GETRANGE` et `SETRANGE` permettent de récupérer ou de modifier des parties d'une String. `GETRANGE key start end` retourne une sous-chaîne, tandis que `SETRANGE key offset value` écrase une partie de la chaîne à partir d'un décalage donné.

### Real-world Examples & Production Recommendations

**Exemples concrets** :

1.  **Cache de session utilisateur** : Stocker les données de session utilisateur sérialisées pour un accès rapide. `SET session:user:12345 '{ "login_time": "...", "cart_items": [...] }' EX 86400`.
2.  **Compteur de vues d'articles** : Chaque fois qu'un article est consulté, incrémenter un compteur. `INCR article:1001:views`.
3.  **Gestion de files d'attente simples** : Utiliser `RPUSH` (sur une List, mais les éléments sont des Strings) et `LPOP` pour une file d'attente de tâches simples.

**Recommandations en production** :

*   **Taille des Strings** : Bien que la limite soit de 512 Mo, il est généralement recommandé de garder les Strings plus petites pour de meilleures performances et une gestion mémoire plus efficace. Les opérations O(N) comme `GETRANGE` ou `SETRANGE` sur de très grandes chaînes peuvent bloquer le serveur.
*   **Utilisation de `MSET`/`MGET`** : Pour les applications qui nécessitent de lire ou d'écrire plusieurs clés String en même temps, utilisez `MSET` et `MGET` pour réduire la latence réseau.
*   **Encodage des données** : Pour les données structurées, envisagez d'utiliser des types de données Redis plus appropriés comme les **Hashes** ou **JSON** [4] si vous avez besoin d'accéder à des champs individuels sans désérialiser toute la String. Si la désérialisation est acceptable et que la structure est simple, une String JSON peut être efficace.
*   **Gestion de l'expiration** : Utilisez les options `EX` (secondes) ou `PX` (millisecondes) avec `SET` pour définir des durées de vie (TTL) pour les données de cache, garantissant que les données obsolètes sont automatiquement supprimées.

### Performance, Reliability, Scalability, and Security Considerations

*   **Performance** : La plupart des opérations sur les Strings (comme `GET`, `SET`, `INCR`) sont de complexité temporelle **O(1)**, ce qui signifie qu'elles sont extrêmement rapides et ne dépendent pas de la taille de la String. Cependant, les opérations comme `GETRANGE`, `SETRANGE`, `APPEND` et `STRLEN` peuvent être **O(N)**, où N est la longueur de la String ou de la partie affectée. L'utilisation judicieuse de ces commandes est essentielle pour maintenir des performances optimales, en particulier avec de très grandes chaînes.
*   **Fiabilité** : Les opérations atomiques de Redis, comme `INCR`, garantissent la fiabilité des compteurs même en cas de requêtes concurrentes. Le mécanisme de persistance (RDB et AOF) assure que les données des Strings sont durables et peuvent être récupérées après un redémarrage du serveur.
*   **Scalabilité** : Les Strings, comme tous les types de données Redis, bénéficient de l'architecture single-threaded de Redis qui minimise les problèmes de concurrence et maximise le débit sur un seul cœur de CPU. Pour la scalabilité horizontale, Redis Cluster permet de distribuer les clés String sur plusieurs nœuds, augmentant ainsi la capacité de stockage et le débit.
*   **Sécurité** : La sécurité des Strings dans Redis est intrinsèquement liée à la sécurité globale de l'instance Redis. Il est crucial de sécuriser l'accès à Redis via des pare-feu, des mots de passe robustes (via `requirepass`), et potentiellement SSL/TLS. Les données sensibles stockées sous forme de Strings doivent être chiffrées avant d'être stockées dans Redis si la sécurité des données au repos est une exigence.

### References

[1] String internals - Redis Documentation. Disponible sur : [https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-sds/](https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-sds/)
[2] How Redis Object Encoding System Works - OneUptime. Disponible sur : [https://oneuptime.com/blog/post/2026-03-31-redis-how-redis-object-encoding-system-works/view](https://oneuptime.com/blog/post/2026-03-31-redis-how-redis-object-encoding-system-works/view)
[3] Redis Bitfields - Redis Documentation. Disponible sur : [https://redis.io/docs/latest/develop/data-types/bitfields/](https://redis.io/docs/latest/develop/data-types/bitfields/)
[4] Redis JSON - Redis Documentation. Disponible sur : [https://redis.io/docs/latest/develop/data-types/json/](https://redis.io/docs/latest/develop/data-types/json/)
