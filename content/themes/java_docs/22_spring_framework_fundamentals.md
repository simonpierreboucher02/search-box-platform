# Java
## Spring Framework Fundamentals

### Overview
Le **Spring Framework** est le standard de fait pour le développement d'applications d'entreprise en Java. Conçu à l'origine par Rod Johnson en 2003 comme une alternative légère et non intrusive aux technologies complexes de l'époque (comme les EJB d'EJB 2.x), Spring s'est imposé grâce à sa philosophie de simplification du code et son architecture modulaire. Au cœur de Spring réside le conteneur d'injection de dépendances (Inversion of Control - IoC), qui gère le cycle de vie des composants de l'application. Ce document présente les fondations de Spring, le fonctionnement de l'IoC, la programmation orientée aspect (AOP) et les mécanismes d'abstraction clés du framework [1].

### Core Concepts and Terminology
*   **Inversion of Control (IoC) :** Principe de conception où le contrôle de la création et de la configuration des objets est délégué à un conteneur externe (le conteneur Spring), plutôt que d'être géré directement par le code de l'application [1].
*   **Dependency Injection (DI) :** Processus par lequel le conteneur IoC injecte les dépendances requises dans un objet lors de sa création [1].
*   **Bean :** Un objet géré, instancié et configuré par le conteneur Spring IoC [1].
*   **ApplicationContext :** L'interface représentant le conteneur Spring IoC, responsable du chargement de la configuration, de la gestion des Beans et de l'orchestration de l'application [1].
*   **Aspect-Oriented Programming (AOP) :** Paradigme de programmation permettant de séparer les préoccupations transversales (comme la journalisation, la sécurité ou la gestion des transactions) de la logique métier principale de l'application [2].

### Bean Scopes Comparison
Spring permet de définir la durée de vie et la politique de partage de chaque Bean via la notion de portée (*scope*) [1].

| Portée (Scope) | Durée de Vie / Politique de Partage | Environnement requis | Cas d'Usage Typique |
| :--- | :--- | :--- | :--- |
| **`singleton`** | Une seule instance par conteneur Spring IoC (par défaut). | Tous | Services sans état, Repositories, Contrôleurs. |
| **`prototype`** | Une nouvelle instance créée à chaque demande du Bean. | Tous | Objets avec état, composants de traitement temporaires. |
| **`request`** | Une instance par requête HTTP unique. | Web | Données spécifiques à une requête utilisateur. |
| **`session`** | Une instance par session HTTP utilisateur. | Web | Panier d'achat, informations de session utilisateur. |
| **`application`**| Une instance par cycle de vie de la `ServletContext`. | Web | Paramètres de configuration globale de l'application web. |

### JVM Behavior and Spring Internals: Proxy Generation
Le fonctionnement de Spring repose massivement sur la génération dynamique de proxies au sein de la JVM pour implémenter l'AOP (par exemple pour gérer l'annotation `@Transactional`) :
*   **Proxies JDK Dynamiques :** Si la classe cible implémente au moins une interface, Spring utilise l'API de réflexion native du JDK pour générer un proxy dynamique en mémoire. Ce proxy implémente les mêmes interfaces et intercepte les appels de méthodes pour y injecter les comportements transversaux (comme démarrer une transaction avant d'appeler la méthode réelle) [2].
*   **Proxies CGLIB :** Si la classe cible n'implémente aucune interface, Spring utilise la bibliothèque CGLIB (ou ByteBuddy) pour générer dynamiquement à la volée une sous-classe de la classe cible dans la JVM. Cette technique permet d'intercepter les appels de méthodes sur des classes concrètes, mais nécessite que la classe et ses méthodes ne soient pas déclarées `final` [2].

```
                ┌───────────────────────────────────────────────────┐
                │             Appel de Méthode sur Bean             │
                └───────────────────────────────────────────────────┘
                                          │
                                          v
                ┌───────────────────────────────────────────────────┐
                │                Spring Proxy                       │
                │ ┌───────────────────────────────────────────────┐ │
                │ │  Intercepteur (ex: Démarrer Transaction)     │ │
                │ └───────────────────────────────────────────────┘ │
                └───────────────────────────────────────────────────┘
                                          │
                                          v
                ┌───────────────────────────────────────────────────┐
                │              Bean Réel (Logique Métier)           │
                └───────────────────────────────────────────────────┘
```

### Key Language Features: Configuration and Injection

#### Déclaration de Beans et Injection par Constructeur (Recommandée)
L'injection par constructeur est la méthode recommandée par l'équipe Spring car elle permet de déclarer les dépendances comme `final` (garantissant l'immuabilité) et facilite l'écriture de tests unitaires sans avoir à démarrer le conteneur Spring [1].
```java
@Service // Déclare la classe comme un Bean de type Service
public class ClientService {

    private final ClientRepository clientRepository;

    // Injection automatique de la dépendance par le constructeur (Autowired implicite)
    public ClientService(ClientRepository clientRepository) {
        this.clientRepository = clientRepository;
    }

    public List<Client> obtenirTousLesClients() {
        return clientRepository.findAll();
    }
}
```

#### Configuration Déclarative via une Classe Java
```java
@Configuration // Déclare une classe de configuration Spring
public class AppConfig {

    @Bean // Déclare un Bean géré manuellement
    public RestTemplate restTemplate() {
        return new RestTemplate();
    }
}
```

### Common Mistakes
*   **Utiliser l'injection par champ (@Autowired sur l'attribut) :** Déclarer `@Autowired private ClientRepository repository;`. C'est un anti-pattern majeur. Cela rend la classe dépendante du conteneur Spring pour son instanciation, empêche de déclarer l'attribut comme `final` et complique considérablement l'écriture de tests unitaires. Toujours privilégier l'injection par constructeur.
*   **Ignorer l'auto-invocation (Self-Invocation Issue) :** Appeler une méthode annotée `@Transactional` ou `@Async` depuis une autre méthode de la même classe. Puisque Spring applique ces fonctionnalités via des proxies intermédiaires, l'appel interne (*self-invocation*) contourne le proxy et s'exécute directement sur l'instance réelle. Par conséquent, la transaction n'est pas démarrée ou la méthode ne s'exécute pas de manière asynchrone [2].
```java
public class Service {
    public void executer() {
        traitementTransactionnel(); // Le proxy est contourné, PAS de transaction !
    }

    @Transactional
    public void traitementTransactionnel() { ... }
}
```
*   **Créer des dépendances circulaires :** Concevoir deux Beans qui dépendent l'un de l'autre (le Bean A nécessite le Bean B, et le Bean B nécessite le Bean A). Cela empêche le conteneur Spring d'instancier les Beans et provoque un échec de démarrage de l'application. Redessiner l'architecture pour éliminer la dépendance circulaire ou utiliser l'annotation `@Lazy` avec parcimonie.

### Advanced Techniques: Custom Aspects with AspectJ
L'AOP permet de centraliser la gestion de comportements transversaux complexes. Voici comment définir un aspect personnalisé pour mesurer le temps d'exécution des méthodes annotées d'une annotation personnalisée `@MesurerTemps` [2].
```java
@Aspect
@Component
public class PerformanceAspect {

    private static final Logger logger = LoggerFactory.getLogger(PerformanceAspect.class);

    @Around("@annotation(com.entreprise.annotation.MesurerTemps)")
    public Object mesurer(ProceedingJoinPoint joinPoint) throws Throwable {
        long debut = System.currentTimeMillis();
        try {
            return joinPoint.proceed(); // Exécution de la méthode réelle
        } finally {
            long duree = System.currentTimeMillis() - debut;
            logger.info("Méthode {} exécutée en {} ms", joinPoint.getSignature().toShortString(), duree);
        }
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Spring effectue beaucoup de travail de réflexion et de scan de classpath lors du démarrage de l'application. Pour optimiser les performances de démarrage, limiter le périmètre du scan de composants (`@ComponentScan`) aux packages strictement nécessaires.
*   **Sécurité :** Spring s'intègre parfaitement avec **Spring Security** pour sécuriser les couches applicatives. Utiliser l'AOP pour sécuriser l'accès aux méthodes métiers via des annotations déclaratives comme `@PreAuthorize` (par exemple : `@PreAuthorize("hasRole('ADMIN')")`).

### Production Recommendations
*   Bannir définitivement l'injection par champ au profit de l'injection par constructeur.
*   Utiliser des profils Spring (`@Profile`) pour séparer strictement les configurations d'environnement (par exemple, utiliser une base de données en mémoire H2 pour le profil `test` et PostgreSQL pour le profil `prod`).

### References
*   [1] [Spring Framework Core Documentation](https://docs.spring.io/spring-framework/reference/core.html)
*   [2] [Spring Framework AOP Documentation](https://docs.spring.io/spring-framework/reference/core/aop.html)
