# Java
## Reflection, Annotations, and Metaprogramming

### Overview
La métaprogrammation est la capacité d'un programme à examiner, analyser ou modifier son propre comportement ou sa structure à l'exécution. En Java, cette capacité est principalement portée par l'**API de Réflexion** (`java.lang.reflect`) et le système d'**Annotations**. Ces outils sont les fondations invisibles de la quasi-totalité des frameworks d'entreprise modernes (comme Spring, Hibernate ou Jackson) qui s'appuient sur eux pour réaliser l'injection de dépendances, le mapping objet-relationnel (ORM) et la sérialisation de données. Ce document détaille le fonctionnement de la réflexion, l'analyse des annotations à l'exécution, et introduit les alternatives modernes de haute performance comme l'API `MethodHandles` et les processeurs d'annotations à la compilation [1].

### Core Concepts and Terminology
*   **Réflexion (Reflection) :** Processus permettant à une application Java en cours d'exécution d'inspecter les classes, interfaces, champs et méthodes, et d'interagir avec eux de manière dynamique (instanciation, appel de méthodes) [1].
*   **Annotation :** Métadonnée ajoutée au code source Java qui n'a pas d'impact direct sur l'exécution du code en elle-même, mais qui peut être lue et exploitée par le compilateur, des outils de build ou le runtime de la JVM [2].
*   **Politique de Rétention (Retention Policy) :** Cycle de vie d'une annotation déterminant si elle doit être conservée uniquement dans le code source (`SOURCE`), dans le fichier compilé `.class` (`CLASS`), ou être lisible à l'exécution via la réflexion (`RUNTIME`) [3].
*   **Method Handle :** Alternative moderne et typée à l'API de réflexion classique, introduite en Java 7 pour offrir des performances d'invocation dynamique optimales [4].

### Retention Policies Comparison
Le choix de la politique de rétention d'une annotation détermine comment et quand elle peut être exploitée.

| Politique de Rétention | Présente dans le Source | Présente dans le `.class` | Lisible à l'Exécution (Réflexion) | Cas d'Usage Typique | Exemple standard |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SOURCE`** | Oui | Non | Non | Analyse statique, génération de code à la compilation, validation de syntaxe. | `@Override`, `@SuppressWarnings`, annotations Lombok |
| **`CLASS`** | Oui | Oui | Non | Optimisation d'outils de build, instrumentation de bytecode à chaud, vérifications de sécurité pré-exécution (par défaut). | `@NonNull` (certains linters) |
| **`RUNTIME`** | Oui | Oui | Oui | Configuration dynamique de frameworks d'entreprise, injection de dépendances, mapping ORM. | `@Autowired`, `@Entity`, `@JsonProperty` |

### JVM Behavior: Reflection Costs and Security Restrictions
La réflexion est un outil puissant mais qui comporte des contreparties majeures en termes de performances et de sécurité au sein de la JVM :
*   **Coût de Performance :** L'utilisation de la réflexion contourne de nombreuses optimisations de la JVM. L'accès à un champ ou l'appel d'une méthode via la réflexion nécessite une vérification dynamique des types et des droits d'accès à chaque appel. De plus, le compilateur JIT ne peut pas effectuer d'optimisations agressives (comme l'inlining de méthodes) sur des appels réflexifs, car la cible réelle de l'appel n'est pas connue à l'avance.
*   **Restrictions de Sécurité (Strong Encapsulation) :** Depuis l'introduction du système de modules (JPMS) en Java 9 et son durcissement dans Java 17, la JVM applique une encapsulation forte par défaut. Tenter d'utiliser la réflexion pour accéder à des champs ou méthodes privés de classes internes du JDK ou de modules tiers non exportés (via `setAccessible(true)`) lève une `InaccessibleObjectException` [5].

### Key Language Features: Reflection and Annotation Processing

#### Exemple d'Usage de la Réflexion Classique
```java
// Instanciation dynamique et appel de méthode privée via la réflexion
Class<?> clazz = Class.forName("com.entreprise.ServiceInterne");
Object instance = clazz.getDeclaredConstructor().newInstance();

Method methodePrivee = clazz.getDeclaredMethod("executerTraitement", String.class);
methodePrivee.setAccessible(true); // Autorise l'accès si le module le permet

// Invocation dynamique
String resultat = (String) methodePrivee.invoke(instance, "Paramètre");
```

#### Définition d'une Annotation Personnalisée à l'Exécution
```java
@Retention(RetentionPolicy.RUNTIME) // Indispensable pour être lue à l'exécution
@Target(ElementType.METHOD)         // S'applique uniquement sur les méthodes
public @interface Journalise {
    String niveau() default "INFO";  // Attribut avec valeur par défaut
}
```

### Common Mistakes
*   **Abuser de la réflexion dans le code métier :** Utiliser la réflexion pour des opérations courantes qui pourraient être réalisées de manière statique et typée. Cela ralentit l'application, rend le code illisible et désactive la détection d'erreurs à la compilation.
*   **Ignorer l'impact de l'encapsulation forte :** Développer une application qui s'appuie sur `setAccessible(true)` pour modifier des champs privés du JDK (comme modifier l'état interne d'une `String` ou d'un `ArrayList`). Ce code cassera immédiatement lors de la migration vers une version récente du JDK (Java 17/21).
*   **Ne pas mettre en cache les objets de réflexion :** Rechercher à chaque appel de méthode l'objet `Method` ou `Field` associé. Ces recherches sont extrêmement coûteuses. Si l'usage de la réflexion est indispensable, mettre impérativement en cache les objets de métadonnées (`Class`, `Method`, `Field`) dans des structures statiques.

### Advanced Techniques: High-Performance Invocation with MethodHandles
Pour pallier les lenteurs de l'API de réflexion classique, Java propose l'API `java.lang.invoke` basée sur les **Method Handles**. Un `MethodHandle` est une référence directe, typée et hautement optimisée vers une méthode, un constructeur ou un champ sous-jacent. Lorsqu'il est stocké dans une variable statique et finale (`static final`), la JVM peut optimiser son invocation de manière aussi agressive qu'un appel de méthode direct [4].
```java
public class GenerateurInvocateur {
    private static final MethodHandle handleCalculer;

    static {
        try {
            MethodHandles.Lookup lookup = MethodHandles.lookup();
            MethodType type = MethodType.methodType(double.class, double.class);
            // Recherche de la méthode statique Math.sin
            handleCalculer = lookup.findStatic(Math.class, "sin", type);
        } catch (Exception e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    public double executer(double valeur) throws Throwable {
        // Invocation ultra-rapide optimisable par le compilateur JIT
        return (double) handleCalculer.invokeExact(valeur);
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Dans les frameworks modernes (comme Spring Boot 3 ou Quarkus), la tendance est d'éliminer la réflexion à l'exécution au profit de la **génération de code à la compilation** (via des processeurs d'annotations - *Annotation Processors*) ou de la compilation en image native via **GraalVM**. Cela permet d'obtenir des temps de démarrage instantanés et une empreinte mémoire drastiquement réduite en éliminant le besoin de charger des métadonnées réflexives lourdes en mémoire.
*   **Sécurité :** Lors de la désérialisation de données dynamiques (comme du JSON ou du XML), l'utilisation de la réflexion non sécurisée peut permettre à un attaquant d'instancier des classes malveillantes présentes dans le classpath (failles d'injection de gadgets). Toujours configurer les frameworks de sérialisation pour restreindre les classes autorisées à être instanciées dynamiquement.

### Production Recommendations
*   Bannir l'utilisation de la réflexion classique dans le code de logique métier. Si un comportement dynamique est requis, préférer l'utilisation de design patterns classiques (comme le pattern Strategy) ou d'interfaces fonctionnelles.
*   Pour les projets cloud-native modernes, privilégier des frameworks qui effectuent l'injection de dépendances à la compilation (comme Quarkus, Micronaut ou Spring Boot en mode AOT) pour éliminer le surcoût de la réflexion au démarrage.

### References
*   [1] [The Java Language Specification: Reflection](https://docs.oracle.com/javase/specs/jls/se21/html/jls-1.html)
*   [2] [The Java Language Specification: Annotations](https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.7)
*   [3] [Java API Documentation: java.lang.annotation.RetentionPolicy](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/RetentionPolicy.html)
*   [4] [Java API Documentation: java.lang.invoke.MethodHandles](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/invoke/MethodHandles.html)
*   [5] [JEP 396: Strongly Encapsulate JDK Internals by Default](https://openjdk.org/jeps/396)
