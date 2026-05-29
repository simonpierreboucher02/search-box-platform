# Java
## Collections Framework

### Overview
Le framework de Collections de Java (`Java Collections Framework` - JCF) fournit une architecture unifiée pour stocker et manipuler des groupes d'objets. Avant l'introduction du JCF en Java 1.2, les développeurs devaient s'appuyer sur des structures de données disparates et peu cohérentes (comme `Vector`, `Hashtable` ou de simples tableaux). Le JCF a standardisé ces structures en proposant un ensemble d'interfaces hautement réutilisables, d'implémentations concrètes prêtes à l'emploi et d'algorithmes polymorphes (tri, recherche). Ce document présente l'architecture du JCF, compare les performances des différentes implémentations et détaille les nouveautés récentes comme les *Sequenced Collections* introduites dans Java 21 [1].

### Core Interfaces and Architecture
L'architecture du JCF est structurée autour de deux hiérarchies d'interfaces distinctes :
1.  **`Collection` :** La racine de la majorité des structures, qui se divise en trois sous-interfaces majeures :
    *   `List` : Collection ordonnée d'éléments pouvant contenir des doublons [2].
    *   `Set` : Collection n'autorisant aucun doublon [3].
    *   `Queue` / `Deque` : Structures conçues pour le traitement d'éléments selon un ordre précis (FIFO, LIFO) [4].
2.  **`Map` :** Structure associant des clés uniques à des valeurs. Bien qu'elle fasse partie du JCF, elle n'étend pas l'interface `Collection` car sa structure conceptuelle est différente [5].

```
                     ┌───────────┐
                     │   Map     │
                     └───────────┘
                           ▲
             ┌─────────────┴─────────────┐
       ┌───────────┐               ┌───────────┐
       │ SortedMap │               │SequencedMap│ (Java 21)
       └───────────┘               └───────────┘

                     ┌───────────┐
                     │Collection │
                     └───────────┘
                           ▲
       ┌───────────────────┼───────────────────┐
 ┌───────────┐       ┌───────────┐       ┌───────────┐
 │   List    │       │    Set    │       │   Queue   │
 └───────────┘       └───────────┘       └───────────┘
       ▲                   ▲                   ▲
       └─────────┬─────────┘                   │
           ┌───────────┐                 ┌───────────┐
           │SequencedColl│ (Java 21)     │   Deque   │
           └───────────┘                 └───────────┘
```

### Structural and Performance Comparison
Le choix de l'implémentation a un impact direct sur la complexité algorithmique et l'empreinte mémoire de l'application.

| Interface | Implémentation | Accès par Index | Recherche (valeur) | Insertion / Suppression | Ordre des Éléments | Accepte `null` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`List`** | `ArrayList` | $O(1)$ | $O(N)$ | $O(N)$ (fin amorti en $O(1)$) | Ordre d'insertion | Oui |
| **`List`** | `LinkedList` | $O(N)$ | $O(N)$ | $O(1)$ (si nœud connu) | Ordre d'insertion | Oui |
| **`Set`** | `HashSet` | N/A | $O(1)$ | $O(1)$ | Aucun ordre garanti | Oui |
| **`Set`** | `LinkedHashSet`| N/A | $O(1)$ | $O(1)$ | Ordre d'insertion | Oui |
| **`Set`** | `TreeSet` | N/A | $O(\log N)$ | $O(\log N)$ | Ordre naturel ou via `Comparator` | Non |
| **`Map`** | `HashMap` | N/A | $O(1)$ (clé) | $O(1)$ | Aucun ordre garanti | Oui (une clé) |
| **`Map`** | `TreeMap` | N/A | $O(\log N)$ (clé) | $O(\log N)$ | Ordre naturel des clés | Non (pour clé) |

### JVM Behavior: HashMap Internals and Hash Collisions
La structure `HashMap` est l'une des plus utilisées et sa mécanique interne au sein de la JVM est particulièrement sophistiquée :
*   **Mécanisme des seaux (Buckets) :** Une `HashMap` est initialement composée d'un tableau de seaux. L'index du seau pour une clé donnée est calculé via la formule : `index = (n - 1) & hash(key)`.
*   **Gestion des Collisions :** Lorsque deux clés différentes produisent le même index de seau, il y a collision. Historiquement (jusqu'à Java 7), ces collisions étaient résolues à l'aide d'une liste chaînée au sein de chaque seau. En cas de forte collision, la complexité de recherche pouvait s'effondrer de $O(1)$ à $O(N)$.
*   **Arborisation (Treeification - Java 8+) :** Pour pallier ce problème, si le nombre d'éléments dans un seau dépasse un seuil critique (seuil de `TREEIFY_THRESHOLD = 8`) et que la taille globale de la table est suffisante, la JVM transforme dynamiquement la liste chaînée en un **arbre rouge-noir** (arbre binaire de recherche équilibré). La complexité de recherche en cas de collision est ainsi plafonnée à $O(\log N)$, protégeant l'application contre les dégradations de performance et certaines attaques par déni de service basées sur les collisions de hash (Hash Collision DoS) [5].

### Modern Language Features: Sequenced Collections (Java 21)
Avant Java 21, obtenir le premier ou le dernier élément d'une collection de manière uniforme était étonnamment complexe et verbeux (il fallait utiliser des syntaxes différentes pour une `List`, un `LinkedHashSet` ou un `Deque`). Java 21 introduit les **Sequenced Collections** pour unifier ce comportement [6].

Les nouvelles interfaces (`SequencedCollection`, `SequencedSet`, `SequencedMap`) définissent des méthodes d'accès direct cohérentes :
```java
SequencedCollection<String> deq = new ArrayList<>(List.of("A", "B", "C"));

String premier = deq.getFirst(); // "A"
String dernier = deq.getLast();  // "C"

SequencedCollection<String> inversee = deq.reversed(); // Vue inversée en temps constant O(1)
```

### Common Mistakes
*   **Modifier la clé d'une HashMap après son insertion :** Si l'état d'un objet utilisé comme clé dans une `HashMap` est modifié de telle sorte que sa valeur de `hashCode()` change, l'objet devient virtuellement introuvable dans la map. Les clés d'une `HashMap` doivent toujours être strictement **immuables** (l'utilisation de `records` ou de `String` est idéale).
*   **Utiliser TreeSet/TreeMap avec des objets n'implémentant pas Comparable :** Tenter d'insérer un objet dans un `TreeSet` sans lui fournir de `Comparator` explicite et sans que sa classe implémente l'interface `Comparable` lève immédiatement une `ClassCastException` à l'exécution.
*   **Confondre la capacité et la taille :** Initialiser une `ArrayList` avec une capacité initiale élevée (ex. `new ArrayList<>(1000)`) n'ajoute aucun élément à la liste. La méthode `size()` renverra toujours `0`. Cela réserve simplement l'espace mémoire pour éviter des redimensionnements coûteux lors des premières insertions.

### Advanced Techniques: IdentityHashMap vs WeakHashMap
*   **`IdentityHashMap` :** Version spéciale de `Map` qui utilise l'égalité de référence (`==`) plutôt que l'égalité de contenu (`equals()`) pour comparer les clés. Elle est principalement utilisée lors de la sérialisation d'objets ou de la construction de graphes d'objets pour éviter les boucles infinies.
*   **`WeakHashMap` :** Implémentation de `Map` dont les clés sont enveloppées dans des références faibles (`WeakReference`). Si une clé de la map n'est plus référencée nulle part ailleurs dans l'application, la JVM peut la collecter lors du prochain cycle de Garbage Collection, supprimant automatiquement l'entrée correspondante de la map. C'est l'outil idéal pour construire des caches mémoire temporaires sans risque de fuite de mémoire [7].

### Performance, Security, and Scalability Considerations
*   **Performance :** Toujours spécifier la capacité initiale d'une `HashMap` ou d'un `HashSet` si la taille finale est connue à l'avance pour éviter le coût de re-hachage dynamique (qui se produit lorsque le taux de charge dépasse `0.75`).
*   **Sécurité :** Les collections standards ne sont pas synchronisées et ne sont pas thread-safe. Pour les environnements multi-threads, utiliser impérativement les collections concurrentes du package `java.util.concurrent` (comme `ConcurrentHashMap`) plutôt que de synchroniser manuellement les collections via `Collections.synchronizedMap` qui introduit un goulot d'étranglement majeur.

### Production Recommendations
*   Utiliser les fabriques statiques immuables introduites en Java 9 (`List.of()`, `Set.of()`, `Map.of()`) pour initialiser des collections en lecture seule de manière concise et sécurisée.
*   Bannir l'utilisation des classes obsolètes de Java 1.0 (`Vector` et `Hashtable`) qui synchronisent systématiquement chaque opération au détriment des performances, au profit de leurs équivalents modernes non synchronisés ou explicitement concurrents.

### References
*   [1] [Oracle Java Tutorials: Collections Framework Overview](https://docs.oracle.com/javase/tutorial/collections/intro/index.html)
*   [2] [Java API Documentation: java.util.List](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html)
*   [3] [Java API Documentation: java.util.Set](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Set.html)
*   [4] [Java API Documentation: java.util.Queue](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Queue.html)
*   [5] [Java API Documentation: java.util.HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html)
*   [6] [JEP 431: Sequenced Collections](https://openjdk.org/jeps/431)
*   [7] [Java API Documentation: java.util.WeakHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/WeakHashMap.html)
