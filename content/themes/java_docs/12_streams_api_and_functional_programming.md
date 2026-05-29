# Java
## Streams API and Functional Programming

### Overview
Introduite en Java 8, l'**API Streams** (`java.util.stream`) a profondément transformé le traitement des données en Java en permettant d'exprimer des calculs complexes de manière déclarative. Un Stream n'est pas une structure de données qui stocke des éléments, mais un canal à travers lequel des éléments transitent depuis une source (comme une collection, un tableau ou une ressource d'E/S) vers une série d'opérations de traitement. Combinée aux expressions lambda, l'API Streams permet d'écrire du code plus lisible, plus facile à paralléliser et exempt d'états mutables intermédiaires [1].

### Core Concepts and Terminology
*   **Pipeline de Stream :** Suite d'opérations appliquées sur un flux de données. Un pipeline complet est composé d'une **source**, de zéro ou plusieurs **opérations intermédiaires**, et d'une **opération terminale** [1].
*   **Opération Intermédiaire :** Opération qui transforme un Stream en un autre Stream (ex. `filter`, `map`, `flatMap`). Ces opérations sont systématiquement **paresseuses** (*lazy*) [2].
*   **Opération Terminale :** Opération qui déclenche l'exécution du pipeline et produit un résultat final ou un effet de bord (ex. `collect`, `forEach`, `reduce`). Une fois l'opération terminale exécutée, le Stream est consommé et ne peut plus être réutilisé [2].
*   **Évaluation Paresseuse (Lazy Evaluation) :** Les opérations intermédiaires ne sont exécutées que lorsqu'une opération terminale est appelée. Cela permet d'optimiser le parcours des données en évitant des calculs inutiles.

```
[Source (ex: List)] ──> filter() [Intermédiaire] ──> map() [Intermédiaire] ──> collect() [Terminale]
```

### Stream Pipeline Operations
Le tableau suivant présente les opérations les plus courantes de l'API Streams.

| Opération | Type | Rôle | Signature Type (Conceptuelle) |
| :--- | :--- | :--- | :--- |
| `filter` | Intermédiaire | Conserve uniquement les éléments validant un prédicat | `Stream<T> -> Stream<T>` |
| `map` | Intermédiaire | Transforme chaque élément en appliquant une fonction | `Stream<T> -> Stream<R>` |
| `flatMap` | Intermédiaire | Remplace chaque élément par un flux d'éléments, puis "aplatit" le résultat | `Stream<T> -> Stream<R>` |
| `distinct` | Intermédiaire | Supprime les doublons (basé sur `equals()`) | `Stream<T> -> Stream<T>` |
| `sorted` | Intermédiaire | Trie les éléments selon l'ordre naturel ou un comparateur | `Stream<T> -> Stream<T>` |
| `limit` | Intermédiaire | Tronque le flux pour ne conserver que les $N$ premiers éléments | `Stream<T> -> Stream<T>` |
| `collect` | Terminale | Accumule les éléments dans une structure de données (ex. `List`, `Map`) | `Stream<T> -> R` |
| `reduce` | Terminale | Combine les éléments pour produire une valeur unique (somme, concaténation) | `Stream<T> -> Optional<T>` |
| `forEach` | Terminale | Applique une action (effet de bord) à chaque élément | `Stream<T> -> void` |

### JVM Behavior: Lazy Evaluation and Loop Fusion
L'un des avantages majeurs de l'API Streams réside dans l'optimisation interne effectuée par la JVM lors de l'exécution du pipeline :
*   **Fusion de Boucles (Loop Fusion) :** Plutôt que de parcourir la collection source une fois pour filtrer, puis une seconde fois pour transformer, la JVM fusionne les opérations intermédiaires. Les éléments sont traités un par un à travers tout le pipeline. Si un élément est rejeté par un `filter`, il ne passe pas à l'étape suivante, évitant tout calcul inutile sur cet élément.
*   **Court-Circuit (Short-Circuiting) :** Certaines opérations terminales (comme `findFirst`, `anyMatch`) ou intermédiaires (comme `limit`) peuvent interrompre le traitement dès que le résultat est connu, évitant de parcourir l'intégralité de la source.

### Key Language Features: Primitive Streams and Collectors

#### Streams Spécialisés pour Primitifs
Pour éviter le coût d'autoboxing/unboxing lors de la manipulation de flux de nombres, l'API fournit des versions spécialisées de Streams : `IntStream`, `LongStream` et `DoubleStream`. Elles offrent des méthodes de calcul statistique directes (`sum()`, `average()`, `summaryStatistics()`) [3].
```java
int sommeAge = personnes.stream()
                        .mapToInt(Personne::getAge) // Retourne un IntStream (pas de boxing)
                        .sum();
```

#### Collecteurs Avancés (`Collectors`)
La classe `java.util.stream.Collectors` fournit des implémentations de collecteurs extrêmement puissantes pour regrouper ou partitionner des données [4].
```java
// Regrouper des employés par département
Map<Departement, List<Employe>> employesParDept = employes.stream()
    .collect(Collectors.groupingBy(Employe::getDepartement));

// Partitionner une liste de nombres entre pairs et impairs
Map<Boolean, List<Integer>> pairsEtImpairs = nombres.stream()
    .collect(Collectors.partitioningBy(n -> n % 2 == 0));
```

### Common Mistakes
*   **Réutiliser un Stream consommé :** Tenter d'appeler une opération sur un Stream après qu'une opération terminale a été exécutée lève une `IllegalStateException`.
```java
Stream<String> stream = liste.stream();
stream.forEach(System.out::println); // Ok
long count = stream.count(); // Lève IllegalStateException !
```
*   **Introduire des effets de bord dans les opérations intermédiaires :** Modifier l'état d'objets externes au sein d'un `filter` ou d'un `map`. Cela détruit la prédictibilité du code et provoque des comportements imprévisibles, en particulier lors de l'utilisation de Streams parallèles.
*   **Utiliser des Streams parallèles par défaut :** Appeler `.parallelStream()` en pensant que cela accélérera systématiquement le traitement. Les Streams parallèles utilisent un pool de threads partagé à l'échelle de la JVM (`ForkJoinPool.commonPool()`). Si l'une des tâches bloque (E/S, attente réseau), tout le pool est pénalisé. De plus, pour de petites collections, le surcoût de gestion des threads dépasse largement le gain de performance.

### Advanced Techniques: Custom Collectors
Bien que la classe `Collectors` soit très riche, il est possible de créer son propre collecteur personnalisé en implémentant l'interface `Collector<T, A, R>` qui définit quatre fonctions : un fournisseur (`supplier`), un accumulateur (`accumulator`), un combineur (`combiner` pour le traitement parallèle) et un finisseur (`finisher`) [4].

### Performance, Security, and Scalability Considerations
*   **Performance :** Pour les collections de petite taille (moins de 10 000 éléments), une boucle `for` classique reste souvent plus rapide qu'un Stream en raison de l'absence de création d'objets intermédiaires (les objets de pipeline). Cependant, l'écart est négligeable pour la majorité des applications d'entreprise où la lisibilité doit primer.
*   **Scalabilité :** Pour les traitements de données massifs en mémoire, l'utilisation de Streams parallèles est pertinente si et seulement si les opérations sont purement de calcul (CPU-bound) et que la source est facilement divisible (comme une `ArrayList` ou un tableau, contrairement à une `LinkedList` qui se divise très mal) [5].

### Production Recommendations
*   Bannir l'utilisation de `forEach` lorsque l'on peut utiliser un collecteur approprié. Préférer `.collect(Collectors.toList())` ou le nouveau `.toList()` (introduit en Java 16) pour transformer un flux en liste.
*   Documenter systématiquement l'usage des Streams parallèles et s'assurer qu'ils n'effectuent aucune opération d'E/S bloquante.

### References
*   [1] [Java API Documentation: java.util.stream Package Description](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html)
*   [2] [Oracle Java Tutorials: Aggregate Operations](https://docs.oracle.com/javase/tutorial/collections/streams/index.html)
*   [3] [Java API Documentation: java.util.stream.IntStream](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/IntStream.html)
*   [4] [Java API Documentation: java.util.stream.Collectors](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html)
*   [5] [JEP 107: Bulk Data Operations for Collections](https://openjdk.org/jeps/107)
