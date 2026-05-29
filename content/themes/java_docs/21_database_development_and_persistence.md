# Java
## Database Development and Persistence

### Overview
La persistance des données est un aspect critique de la majorité des applications d'entreprise. L'écosystème Java propose des API standardisées extrêmement puissantes pour interagir avec les bases de données relationnelles. La base de cette connectivité est **JDBC** (Java Database Connectivity), une API de bas niveau permettant d'exécuter des requêtes SQL et de récupérer des résultats de manière standardisée quel que soit le moteur de base de données sous-jacent. Pour simplifier le développement et éviter de manipuler directement du code SQL verbeux, l'industrie s'appuie sur la spécification **Jakarta Persistence** (JPA, anciennement Java Persistence API) et son implémentation de référence la plus populaire, **Hibernate**. Ce document explore l'architecture de la persistance en Java, compare les approches d'accès aux données et détaille les mécanismes d'optimisation indispensables pour garantir des performances de niveau production [1].

### Core Concepts and Terminology
*   **JDBC (Java Database Connectivity) :** Spécification standard de connectivité de bas niveau définissant comment une application Java interagit avec un système de gestion de base de données (SGBD) via des pilotes (*drivers*) spécifiques [1].
*   **JPA (Jakarta Persistence API) :** Spécification standard de haut niveau pour le mapping objet-relationnel (ORM) en Java, permettant de lier des objets Java (entités) à des tables de base de données relationnelles [2].
*   **Hibernate :** Le framework ORM le plus populaire de l'écosystème Java, implémentant la spécification JPA et y ajoutant des fonctionnalités avancées [3].
*   **Contexte de Persistance (Persistence Context) :** Cache de premier niveau (First-Level Cache) géré par JPA/Hibernate qui suit l'état de toutes les entités chargées en mémoire au cours d'une transaction.
*   **Pool de Connexions (Connection Pool) :** Cache de connexions de base de données physiques réutilisables, évitant le coût d'ouverture et de fermeture d'une connexion pour chaque requête SQL (ex. HikariCP) [4].

### Architectural Comparison: JDBC, JPA, and Spring Data JPA
L'écosystème propose plusieurs niveaux d'abstraction pour l'accès aux données.

| Caractéristique | JDBC Pur | JPA / Hibernate (Standard) | Spring Data JPA |
| :--- | :--- | :--- | :--- |
| **Niveau d'Abstraction** | Très bas (SQL physique écrit à la main) | Moyen (ORM, requêtes JPQL/HQL) | Très élevé (génération automatique de requêtes) |
| **Productivité** | Faible (code boilerplate verbeux) | Élevée | Maximale (méthodes de repository déclaratives) |
| **Contrôle du SQL** | Total et direct | Moyen (généré par l'ORM, personnalisable) | Moyen (généré par l'ORM, personnalisable) |
| **Gestion du Cache** | Aucune | Cache de 1er et 2nd niveau automatique | Identique à JPA (s'appuie sur Hibernate) |
| **Idéal pour...** | Requêtes ultra-spécifiques, traitements par lots de masse | Modélisation de domaines complexes | CRUD standard, développement rapide de microservices |

### JVM Behavior and ORM Internals: Dirty Checking and Lazy Loading
Le fonctionnement interne d'un ORM comme Hibernate repose sur des mécanismes sophistiqués au niveau de la JVM pour optimiser les échanges avec la base de données :
*   **Dirty Checking (Détection des modifications) :** À la fin d'une transaction, JPA compare automatiquement l'état actuel de toutes les entités présentes dans le contexte de persistance avec leur état initial lors de leur chargement depuis la base de données. Si des modifications sont détectées, JPA génère et exécute automatiquement les requêtes `UPDATE` correspondantes. Plus besoin d'appeler manuellement une méthode `save()` !
*   **Lazy Loading (Chargement paresseux) :** Pour éviter de charger l'intégralité de la base de données en mémoire lors de la récupération d'un objet (par exemple, charger tous les commentaires lors du chargement d'un article), Hibernate utilise des **proxies dynamiques** générés à la volée dans la JVM. Hibernate remplace les collections associées par des proxies. La requête SQL de récupération des données associées n'est exécutée que lorsque l'application accède réellement à la collection (par exemple, en appelant `.getCommentaires()`) [3].

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Mécanisme de Lazy Loading                       │
│                                                                        │
│  [Recherche Article] ──> [Retourne Proxy Article]                      │
│                                   │                                    │
│  [Appel getCommentaires()] <──────┘ (Déclenche requête SQL réelle)     │
│         │                                                              │
│         v                                                              │
│  [Chargement Commentaires] ──> [Retourne Données]                      │
└────────────────────────────────────────────────────────────────────────┘
```

### Key Language Features: JPA Entity and HikariCP Configuration

#### Déclaration d'une Entité JPA Moderne (Java 17+)
```java
@Entity
@Table(name = "clients")
public class Client {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nom", nullable = false, length = 100)
    private String nom;

    @Column(name = "email", unique = true, nullable = false)
    private String email;

    // Constructeur sans argument obligatoire pour JPA
    public Client() {}

    // Getters, Setters, equals(), hashCode()
}
```

#### Configuration recommandée pour le Pool de Connexions HikariCP
HikariCP est le pool de connexions par défaut de Spring Boot, réputé pour être le plus rapide de l'écosystème Java [4].
```properties
# Configuration Spring Boot / HikariCP
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.maximum-pool-size=10
spring.datasource.hikari.idle-timeout=30000
spring.datasource.hikari.max-lifetime=1800000
spring.datasource.hikari.connection-timeout=20000
```

### Common Mistakes
*   **Le problème du N+1 Select :** C'est le piège de performance le plus classique lors de l'utilisation d'un ORM. Il se produit lorsque l'application charge une liste de $N$ entités (ex. 100 articles) et que pour chaque entité, elle effectue une requête supplémentaire pour charger une relation (ex. l'auteur de l'article). Au lieu d'exécuter une seule requête optimisée avec une jointure (`JOIN`), l'application exécute $1 + N$ requêtes (1 pour les articles, 100 pour les auteurs), saturant le pool de connexions et effondrant les performances. *Solution : Utiliser des jointures de récupération (`JOIN FETCH` en JPQL) ou des graphes d'entités (`@EntityGraph`)* [2].
*   **LazyInitializationException :** Tenter d'accéder à une relation configurée en chargement paresseux (*Lazy*) en dehors de la portée de la transaction active (après la fermeture de la session Hibernate). Pour l'éviter, s'assurer que l'accès aux données s'effectue au sein d'une méthode annotée `@Transactional` ou charger explicitement les données requises dans la requête d'origine.
*   **Utiliser des Records comme Entités JPA :** Tenter d'annoter un `record` Java avec `@Entity`. Les entités JPA doivent être mutables et posséder un constructeur sans argument, ce qui est incompatible avec la nature immuable et finale des `records`. Les `records` sont en revanche parfaits pour les DTO (Data Transfer Objects) retournés par les requêtes de projection.

### Advanced Techniques: Pessimistic vs Optimistic Locking
Pour gérer les accès concurrents aux mêmes données en base de données, JPA propose deux stratégies de verrouillage :
*   **Optimistic Locking (Verrouillage Optimiste) :** Repose sur l'utilisation d'un champ de version (`@Version` de type `int` ou `long`) sur l'entité. Lors de la mise à jour, JPA vérifie que la version en base de données n'a pas changé. Si un autre thread a modifié l'entité entre-temps, une `OptimisticLockException` est levée. C'est la stratégie recommandée pour la majorité des applications car elle n'introduit aucun verrou physique bloquant en base de données [2].
*   **Pessimistic Locking (Verrouillage Pessimiste) :** Acquiert un verrou physique exclusif au niveau de la base de données (généralement via une clause `SELECT ... FOR UPDATE`). Les autres transactions doivent attendre la libération du verrou. À réserver aux opérations critiques (comme les transactions financières) pour éviter les incohérences de données [2].

### Performance, Security, and Scalability Considerations
*   **Performance :** Activer systématiquement la mise en cache des requêtes préparées (*Prepared Statement Caching*) au niveau du pilote JDBC pour éviter à la base de données de recompiler la syntaxe SQL à chaque exécution.
*   **Sécurité :** Ne jamais concaténer directement des variables dans des chaînes de requêtes SQL (ex. `"SELECT * FROM users WHERE nom = '" + saisie + "'"`). C'est la source directe de failles critiques d'**Injection SQL**. Toujours utiliser des requêtes préparées (`PreparedStatement` en JDBC, requêtes paramétrées en JPQL/HQL) où le pilote JDBC se charge d'échapper correctement les données saisies par l'utilisateur [1].

### Production Recommendations
*   Configurer HikariCP avec une taille de pool de connexions calculée selon la formule de performance recommandée par l'équipe HikariCP : `connections = ((cpu_cores * 2) + effective_spindle_count)`.
*   Activer un outil de détection automatique des requêtes lentes et des fuites de connexions (comme les propriétés de détection de fuites de HikariCP : `leak-detection-threshold`).

### References
*   [1] [Oracle JDBC Database Access](https://docs.oracle.com/javase/tutorial/jdbc/)
*   [2] [Jakarta Persistence Specification](https://jakarta.ee/specifications/persistence/)
*   [3] [Hibernate ORM User Guide](https://hibernate.org/orm/documentation/)
*   [4] [HikariCP GitHub Repository & Performance Wiki](https://github.com/brettwooldridge/HikariCP)
