# Java
## Software Architecture and Design Patterns

### Overview
L'architecture logicielle et les patrons de conception (Design Patterns) sont les piliers de la construction de systèmes d'information robustes, flexibles et faciles à maintenir. En Java, l'application de ces concepts a évolué en parallèle avec les capacités du langage. Si les patrons de conception classiques du "Gang of Four" (GoF) restent fondamentaux, l'introduction de fonctionnalités modernes (comme les Records, le Pattern Matching et la programmation fonctionnelle) a grandement simplifié leur implémentation, éliminant le code verbeux historique. De plus, les architectures d'entreprise modernes privilégient désormais des approches modulaires et centrées sur le domaine métier, telles que la **Clean Architecture** et le **Domain-Driven Design (DDD)**. Ce document explore l'implémentation moderne des patrons de conception et présente les grands principes d'architecture logicielle appliqués à l'écosystème Java [1].

### Core Concepts and Terminology
*   **Design Patterns (Patrons de conception) :** Solutions éprouvées et standardisées à des problèmes de conception logicielle récurrents [1].
*   **Domain-Driven Design (DDD) :** Approche de conception logicielle centrée sur le domaine métier, s'appuyant sur un langage omniprésent (*Ubiquitous Language*) et une décomposition en contextes délimités (*Bounded Contexts*) [2].
*   **Clean Architecture / Hexagonal Architecture :** Styles d'architecture logicielle visant à isoler le cœur métier (le domaine) des dépendances externes (frameworks, bases de données, interfaces utilisateur) à l'aide de ports et d'adaptateurs [3].
*   **Principes SOLID :** Ensemble de cinq principes de conception orientée objet garantissant la cohésion, la flexibilité et la testabilité du code [4].

### Architectural Styles Comparison: Monolith, Modular Monolith, and Microservices
Le choix du style d'architecture a un impact profond sur l'organisation des équipes et la scalabilité du système.

| Style d'Architecture | Complexité Opérationnelle | Couplage | Facilité de Déploiement | Scalabilité | Alignement Organisationnel |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Monolithe Classique** | Très faible | Élevé | Très facile (un seul artefact) | Limitée | Faible (une seule équipe globale) |
| **Monolithe Modulaire** | Faible | Faible (encapsulation stricte) | Facile (un seul artefact) | Moyenne | Élevé (équipes par modules) [5] |
| **Microservices** | Très élevée | Très faible (réseau) | Complexe (orchestration requise) | Maximale | Total (équipes autonomes par service) |

### JVM Behavior and Architecture: The Power of Strong Encapsulation
L'implémentation d'une architecture modulaire (comme le Monolithe Modulaire ou la Clean Architecture) repose sur la capacité à masquer les détails d'implémentation pour éviter le couplage accidentel. Java propose deux mécanismes puissants pour garantir cette étanchéité :
1.  **L'encapsulation par package (Package-Private) :** En ne déclarant pas de modificateur de visibilité (visibilité par défaut), une classe n'est accessible qu'aux autres classes du même package. Cela permet de n'exposer publiquement que les interfaces de services et de masquer toutes les classes d'implémentation concrètes.
2.  **Le Système de Modules Java (JPMS) :** Introduit en Java 9, JPMS permet de définir de manière stricte au niveau de la JVM quelles parties d'un module (JAR) sont exportées et visibles par les autres modules. Même si une classe est déclarée `public`, la JVM interdira son accès à l'exécution si son package n'est pas explicitement exporté dans le fichier `module-info.java`, garantissant une étanchéité architecturale absolue au niveau du runtime [6].

### Key Language Features: Modern Implementation of Design Patterns

#### Le Patron de Conception Builder Moderne (Java 17+)
Historiquement très verbeux, l'implémentation du pattern Builder est aujourd'hui grandement simplifiée grâce aux **Records** et à la validation intégrée, garantissant la création d'objets immuables et cohérents [1].
```java
public record Commande(
    String id,
    String client,
    double montant,
    List<String> articles
) {
    // Constructeur compact de validation
    public Commande {
        Objects.requireNonNull(id, "L'identifiant est obligatoire");
        Objects.requireNonNull(client, "Le client est obligatoire");
        if (montant < 0) {
            throw new IllegalArgumentException("Le montant ne peut pas être négatif");
        }
        articles = List.copyOf(articles); // Garantie d'immuabilité de la liste
    }

    // Builder statique interne
    public static class Builder {
        private String id;
        private String client;
        private double montant;
        private final List<String> articles = new ArrayList<>();

        public Builder id(String id) { this.id = id; return this; }
        public Builder client(String client) { this.client = client; return this; }
        public Builder montant(double montant) { this.montant = montant; return this; }
        public Builder ajouterArticle(String article) { this.articles.add(article); return this; }

        public Commande build() {
            return new Commande(id, client, montant, articles);
        }
    }
}
```

#### Le Patron de Conception Strategy Moderne avec la Programmation Fonctionnelle
L'utilisation des interfaces fonctionnelles élimine le besoin de créer de multiples classes concrètes pour implémenter le pattern Strategy [1].
```java
public class GenerateurFacture {

    // Utilisation d'une interface fonctionnelle comme stratégie de calcul de taxe
    public double calculerTotal(double montant, DoubleUnaryOperator strategieTaxe) {
        double taxe = strategieTaxe.applyAsDouble(montant);
        return montant + taxe;
    }

    public static void main(String[] args) {
        GenerateurFacture generateur = new GenerateurFacture();

        // Définition des stratégies directement via des expressions lambda
        DoubleUnaryOperator taxeFrance = montant -> montant * 0.20;
        DoubleUnaryOperator taxeExport = montant -> 0.0;

        double totalTtc = generateur.calculerTotal(100.0, taxeFrance);
        System.out.println("Total TTC France : " + totalTtc); // 120.0
    }
}
```

### Common Mistakes
*   **Abuser des Design Patterns (Over-Engineering) :** Appliquer des patrons de conception complexes (comme Abstract Factory ou Visitor) sur des portions de code simples qui n'en ont pas besoin. Cela complexifie inutilement l'architecture, augmente le nombre de classes et nuit à la lisibilité. Toujours privilégier la simplicité (*KISS - Keep It Simple, Stupid*).
*   **Violer le Principe de Responsabilité Unique (SRP) :** Concevoir des classes "Dieu" (God Classes) qui gèrent à la fois la logique métier, la persistance des données, la validation et l'affichage. Ces classes sont impossibles à tester unitairement et extrêmement difficiles à modifier sans introduire de régressions. Décomposer vos classes en composants spécialisés et cohésifs [4].
*   **Créer des Fuites d'Abstraction (Leaky Abstractions) :** Exposer des types de données ou des exceptions spécifiques à une technologie de persistance (comme des classes Hibernate ou des exceptions SQL) dans la couche de domaine métier. Cela lie de manière irréversible votre logique métier à une technologie spécifique, violant les principes de la Clean Architecture [3].

### Advanced Techniques: Hexagonal Architecture in Java
L'architecture hexagonale (Ports et Adaptateurs) permet de concevoir une application dont le cœur métier est totalement indépendant des technologies de base de données, des frameworks web ou des clients de messagerie [3].
*   **Le Domaine (Cœur) :** Contient la logique métier pure (entités et cas d'usage). Il n'a aucune dépendance vers des frameworks (pas de Spring, pas de JPA).
*   **Les Ports :** Interfaces définies par le domaine pour communiquer avec l'extérieur. Les ports d'entrée (*Inbound Ports*) représentent les cas d'usage de l'application. Les ports de sortie (*Outbound Ports*) représentent les besoins d'infrastructure (ex. sauvegarder un client).
*   **Les Adaptateurs :** Implémentations concrètes des ports. Un adaptateur d'entrée (*Inbound Adapter*) peut être un contrôleur REST Spring Boot. Un adaptateur de sortie (*Outbound Adapter*) peut être un repository Spring Data JPA [3].

```
┌─────────────────────────────────────────────────────────────┐
│                     Hexagonal Architecture                  │
│                                                             │
│   [Contrôleur REST] ──> (Port Entrée)                       │
│                              │                              │
│                              v                              │
│                      [Cœur du Domaine]                      │
│                              │                              │
│                              v                              │
│   [Repository JPA]  <── (Port Sortie)                       │
└─────────────────────────────────────────────────────────────┘
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Dans les architectures modulaires, s'assurer que les appels entre modules s'effectuent en mémoire (appels de méthodes Java directs) plutôt que de diviser prématurément l'application en microservices nécessitant des appels réseau (HTTP/gRPC) coûteux en latence et en bande passante.
*   **Sécurité :** L'isolation des responsabilités permet de renforcer la sécurité. Appliquer des contrôles de sécurité stricts au niveau des adaptateurs d'entrée (validation des données, authentification) pour garantir que seules des données saines et autorisées atteignent le cœur du domaine métier.

### Production Recommendations
*   Pour les nouvelles applications d'entreprise de taille moyenne, privilégier l'approche du **Monolithe Modulaire** (Modular Monolith) à l'aide d'outils de validation d'architecture comme **ArchUnit** pour garantir l'étanchéité des modules à la compilation.
*   Bannir l'usage d'annotations de frameworks (comme JPA ou Spring) au sein des classes de votre domaine métier pour préserver la pureté et la portabilité de votre logique métier.

### References
*   [1] [Design Patterns: Elements of Reusable Object-Oriented Software (Gang of Four)](https://www.pearson.com/en-us/subject-catalog/p/design-patterns-elements-of-reusable-object-oriented-software/P200000003241)
*   [2] [Domain-Driven Design: Tackling Complexity in the Heart of Software (Eric Evans)](https://www.oreilly.com/library/view/domain-driven-design-tackling/0321125215/)
*   [3] [Hexagonal Architecture - Alistair Cockburn](https://alistair.cockburn.us/hexagonal-architecture/)
*   [4] [SOLID Principles of Object-Oriented Design (Robert C. Martin)](https://blog.cleancoder.com/)
*   [5] [Modular Monoliths - Martin Fowler](https://martinfowler.com/articles/modular-monolith-principles.html)
*   [6] [The Java Language Specification: Modules](https://docs.oracle.com/javase/specs/jls/se21/html/jls-7.html#jls-7.7)
