# Java
## Methods and Functional Programming Features

### Overview
Les méthodes sont les blocs de construction fondamentaux du comportement en Java, encapsulant la logique métier associée aux objets. Historiquement purement orienté objet, Java a opéré un virage paradigmatique majeur avec la sortie de Java 8 en intégrant des concepts de programmation fonctionnelle. L'introduction des expressions lambda, des références de méthodes et des interfaces fonctionnelles a profondément transformé la manière de concevoir les API et d'écrire le code, favorisant un style plus déclaratif, concis et propice au parallélisme [1].

### Core Concepts and Terminology
*   **Signature de Méthode :** Combinaison unique du nom de la méthode et de la liste ordonnée des types de ses paramètres. Le type de retour ne fait pas partie de la signature.
*   **Surcharge (Overloading) :** Définition de plusieurs méthodes ayant le même nom au sein d'une classe, mais avec des signatures différentes [1].
*   **Redéfinition (Overriding) :** Remplacement du comportement d'une méthode héritée d'une classe parente par une implémentation spécifique dans la classe enfant.
*   **Interface Fonctionnelle :** Interface ne possédant qu'une seule et unique méthode abstraite (Single Abstract Method - SAM). Elle peut être annotée `@FunctionalInterface` [2].
*   **Expression Lambda :** Fonction anonyme permettant d'implémenter de manière concise une interface fonctionnelle sans créer de classe anonyme [3].

### Standard Functional Interfaces
Le package `java.util.function` fournit un ensemble complet d'interfaces fonctionnelles standards couvrant la majorité des besoins de la programmation fonctionnelle [2].

| Interface Fonctionnelle | Signature de la SAM | Rôle Principal | Exemple d'Usage |
| :--- | :--- | :--- | :--- |
| `Predicate<T>` | `boolean test(T t)` | Filtre ou évalue une condition | `liste.removeIf(s -> s.isEmpty())` |
| `Function<T, R>` | `R apply(T t)` | Transforme un objet de type T en type R | `noms.map(String::toUpperCase)` |
| `Consumer<T>` | `void accept(T t)` | Consomme ou effectue une action sur un objet | `liste.forEach(System.out::println)` |
| `Supplier<T>` | `T get()` | Produit ou fournit un nouvel objet | `Optional.orElseGet(() -> new Client())` |
| `UnaryOperator<T>` | `T apply(T t)` | Cas particulier de `Function` où l'entrée et la sortie ont le même type | `liste.replaceAll(s -> s.trim())` |

### JVM Behavior and Runtime Internals (invokedynamic)
L'intégration des expressions lambda en Java a nécessité une évolution majeure de la JVM. Plutôt que de compiler les lambdas sous forme de classes anonymes générées sur le disque (ce qui aurait surchargé la mémoire et ralenti le démarrage de l'application), la JVM utilise l'instruction de bytecode **`invokedynamic`** (introduite en Java 7) [4].
1.  **Génération Dynamique :** Lors du premier passage sur une expression lambda, la JVM appelle une méthode d'amorçage (*bootstrap method*) via `invokedynamic`.
2.  **Metafactory :** Cette méthode d'amorçage fait appel à `LambdaMetafactory` pour générer dynamiquement en mémoire une classe implémentant l'interface fonctionnelle requise.
3.  **Liaison (Call Site) :** La JVM lie ensuite de manière définitive le site d'appel à cette implémentation hautement optimisée, garantissant des performances équivalentes à celles d'un appel de méthode classique [4].

### Language Features: Lambdas and Method References

#### Syntaxe des Expressions Lambda
Une expression lambda est composée de paramètres, de l'opérateur flèche `->` et d'un corps.
```java
// Syntaxe complète
Comparator<String> comp = (String s1, String s2) -> {
    return Integer.compare(s1.length(), s2.length());
};

// Syntaxe simplifiée (inférence de type et retour implicite)
Comparator<String> compSimplifie = (s1, s2) -> Integer.compare(s1.length(), s2.length());
```

#### Références de Méthodes
Les références de méthodes fournissent une syntaxe encore plus concise pour écrire des lambdas qui se contentent d'appeler une méthode existante. Elles utilisent le double deux-points `::` [5].
*   **Méthode statique :** `Math::abs` (équivaut à `x -> Math.abs(x)`)
*   **Méthode d'instance d'un objet particulier :** `monObjet::executer` (équivaut à `() -> monObjet.executer()`)
*   **Méthode d'instance d'un objet arbitraire d'un type particulier :** `String::toLowerCase` (équivaut à `(String s) -> s.toLowerCase()`)
*   **Constructeur :** `ArrayList::new` (équivaut à `() -> new ArrayList()`)

### Common Mistakes
*   **Tenter de modifier des variables locales non finales :** Une expression lambda ne peut capturer que des variables locales qui sont effectivement finales (*effectively final*), c'est-à-dire dont la valeur n'est pas modifiée après leur initialisation. Tenter de réaffecter une variable capturée provoque une erreur de compilation [1].
```java
int compteur = 0;
Runnable r = () -> {
    compteur++; // Erreur de compilation : "local variables referenced from a lambda expression must be final or effectively final"
};
```
*   **Abuser des lambdas complexes :** Écrire des lambdas de plusieurs dizaines de lignes nuit gravement à la lisibilité et au débogage (les traces de pile deviennent difficiles à analyser). Si une lambda dépasse 3 lignes, extraire sa logique dans une méthode privée bien nommée et utiliser une référence de méthode.

### Advanced Techniques: Currying and Closure
Bien que Java ne supporte pas nativement le currying (transformation d'une fonction à plusieurs arguments en une suite de fonctions à un seul argument) de manière aussi fluide que les langages purement fonctionnels (comme Haskell), il est possible de le simuler en imbriquant des interfaces fonctionnelles.
```java
// Définition d'une fonction currying pour additionner deux entiers
Function<Integer, Function<Integer, Integer>> additionneur = x -> y -> x + y;

// Utilisation
Function<Integer, Integer> ajouterCinq = additionneur.apply(5);
int resultat = ajouterCinq.apply(10); // Retourne 15
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Grâce à `invokedynamic`, les lambdas ne souffrent d'aucun surcoût d'instanciation systématique sur le tas par rapport aux classes anonymes. De plus, elles facilitent grandement l'utilisation des Streams parallèles pour distribuer le travail sur plusieurs cœurs CPU de manière transparente.
*   **Sécurité :** Éviter de passer des lambdas qui effectuent des opérations d'écriture de manière asynchrone sans synchronisation adéquate, car cela peut entraîner des conditions de concurrence (*race conditions*) sur l'état partagé de l'application.

### Production Recommendations
*   Annoter systématiquement toutes les interfaces fonctionnelles personnalisées avec `@FunctionalInterface` pour s'assurer qu'aucun autre développeur n'ajoute par inadvertance une seconde méthode abstraite, ce qui briserait la compatibilité avec les expressions lambda.
*   Dans les architectures d'entreprise, utiliser la programmation fonctionnelle principalement pour les opérations de transformation de données sans effet de bord (fonctions pures), préservant ainsi la prédictibilité et la testabilité du code.

### References
*   [1] [The Java Language Specification: Methods](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4)
*   [2] [Java API Documentation: java.util.function](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html)
*   [3] [The Java Language Specification: Lambda Expressions](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.27)
*   [4] [JEP 186: Lambda Expressions](https://openjdk.org/jeps/186)
*   [5] [The Java Language Specification: Method Reference Expressions](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13)
