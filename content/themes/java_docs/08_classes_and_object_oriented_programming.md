# Java
## Classes and Object-Oriented Programming

### Overview
Java est un langage de programmation orienté objet (POO) basé sur le concept de classes. Chaque objet en Java est une instance d'une classe, qui sert de modèle définissant son état (champs) et son comportement (méthodes). La POO en Java repose sur quatre piliers fondamentaux : l'**encapsulation**, l'**héritage**, le **polymorphisme** et l'**abstraction**. Ce document explore en détail la conception des classes, le cycle de vie des objets, le fonctionnement de l'héritage et l'apport des structures modernes comme les `records` pour simplifier le développement d'applications d'entreprise [1].

### Core Concepts and Terminology
*   **Encapsulation :** Pratique consistant à masquer les détails d'implémentation interne d'un objet et à n'autoriser l'accès à son état qu'à travers des méthodes publiques bien définies (les accesseurs/mutateurs ou *getters/setters*) [1].
*   **Héritage :** Mécanisme permettant à une classe (sous-classe) d'acquérir les propriétés et comportements d'une autre classe (super-classe). Java ne supporte que l'héritage simple de classe [2].
*   **Polymorphisme :** Capacité d'un objet à prendre plusieurs formes. En Java, cela se traduit par le fait qu'une variable de type super-classe peut référencer une instance de n'importe quelle sous-classe, et que l'appel d'une méthode exécutera l'implémentation spécifique de la sous-classe à l'exécution (liaison dynamique) [3].
*   **Constructeur :** Méthode spéciale invoquée lors de la création d'un objet via le mot-clé `new`, chargée d'initialiser son état.

### Access Modifiers
Les modificateurs d'accès contrôlent la visibilité des classes, des constructeurs, des champs et des méthodes.

| Modificateur | Visibilité Classe | Visibilité Package | Visibilité Sous-Classe | Visibilité Globale |
| :--- | :--- | :--- | :--- | :--- |
| `private` | Oui | Non | Non | Non |
| *Default* (aucun) | Oui | Oui | Non | Non |
| `protected` | Oui | Oui | Oui | Non |
| `public` | Oui | Oui | Oui | Oui |

### JVM Behavior: Object Creation and Lifecycle
Le cycle de vie d'un objet Java s'articule autour de plusieurs étapes gérées par la JVM :
1.  **Chargement de la classe :** La JVM charge le fichier `.class` si ce n'est pas déjà fait.
2.  **Allocation Mémoire :** La JVM alloue l'espace nécessaire pour l'objet sur le **Tas (Heap)**. La taille de l'objet dépend de ses variables d'instance.
3.  **Initialisation par défaut :** Tous les champs de l'objet sont initialisés à leur valeur par défaut (`0`, `false` ou `null`).
4.  **Exécution des blocs d'initialisation et du constructeur :** Le constructeur est appelé pour configurer l'état initial.
5.  **Gestion par le Garbage Collector :** Lorsque l'objet n'est plus référencé par aucune variable active (directement ou indirectement depuis un thread racine), il devient éligible pour la collecte de mémoire et sera détruit par le Garbage Collector lors d'un cycle ultérieur [4].

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Cycle de vie de l'objet                       │
│                                                                        │
│  [javac/new] ──> [Allocation Tas] ──> [Constructeur] ──> [Utilisation] │
│                                                                 │      │
│  [Destruction/GC] <── [Éligibilité GC] <── [Plus de Références] ┘      │
└────────────────────────────────────────────────────────────────────────┘
```

### Modern Language Features: Records (Java 16+)
Historiquement, la création de classes de données pures en Java nécessitait l'écriture de beaucoup de code répétitif (*boilerplate*) : constructeur, accesseurs, `equals()`, `hashCode()` et `toString()`. Les **Records** résolvent élégamment ce problème en fournissant une syntaxe concise pour les classes immuables [5].

```java
// Déclaration d'un Record en une seule ligne
public record ClientRecord(Long id, String nom, String email) {}
```
Le compilateur génère automatiquement sous le capot :
*   Des champs privés et finaux pour chaque composant.
*   Un constructeur canonique initialisant tous les champs.
*   Des méthodes d'accès (ex. `nom()` au lieu de `getNom()`).
*   Des implémentations robustes et cohérentes de `equals()`, `hashCode()` et `toString()`.

### Common Mistakes
*   **Abuser de l'héritage (Violation du principe de substitution de Liskov) :** Utiliser l'héritage uniquement pour réutiliser du code. Si la relation "est un" (*is-a*) n'est pas strictement respectée, préférer systématiquement la **composition** ("a un" / *has-a*) à l'héritage [2].
*   **Exposer des objets mutables depuis un Record ou une classe immuable :** Si un Record contient une référence vers une liste mutable, l'état interne peut être modifié de l'extérieur, brisant l'immuabilité théorique.
```java
// Risque de modification externe !
public record Commande(Long id, List<String> articles) {
    // Solution : copier la liste dans un constructeur compact pour garantir l'immuabilité
    public Commande {
        articles = List.copyOf(articles); // Crée une liste immuable
    }
}
```
*   **Surcharger inutilement les constructeurs sans chaînage :** Écrire du code d'initialisation dupliqué dans plusieurs constructeurs. Toujours utiliser le chaînage de constructeurs via `this(...)` pour centraliser la logique.

### Advanced Techniques: Compact Constructors in Records
Les Records permettent de définir des constructeurs d'une manière simplifiée appelée **constructeur compact**. Ce constructeur n'a pas de paramètres explicites (ils sont implicites) et est idéal pour valider ou normaliser les données avant l'affectation finale [5].
```java
public record CompteBancaire(String titulaire, double solde) {
    // Constructeur compact pour validation
    public CompteBancaire {
        if (solde < 0) {
            throw new IllegalArgumentException("Le solde initial ne peut pas être négatif");
        }
        titulaire = titulaire.trim(); // Normalisation
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Les Records, étant intrinsèquement immuables, facilitent grandement le travail du compilateur JIT et réduisent les risques d'erreurs de synchronisation dans les environnements hautement concurrents.
*   **Sécurité :** L'encapsulation stricte (champs `private final`) empêche les modifications non autorisées de l'état interne d'un objet depuis l'extérieur de son package ou de sa classe, limitant les failles de sécurité de type corruption d'état.

### Production Recommendations
*   Favoriser l'utilisation des `records` pour tous les objets de transfert de données (DTO), les requêtes d'API, les réponses et les clés de caches.
*   Appliquer systématiquement le mot-clé `final` sur les classes pour empêcher l'héritage non désiré, sauf si la classe est explicitement conçue pour être étendue.

### References
*   [1] [The Java Language Specification: Classes](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html)
*   [2] [Oracle Java Tutorials: Inheritance](https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html)
*   [3] [Oracle Java Tutorials: Polymorphism](https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html)
*   [4] [The Java Virtual Machine Specification: Creation and Loading](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html)
*   [5] [JEP 395: Records](https://openjdk.org/jeps/395)
