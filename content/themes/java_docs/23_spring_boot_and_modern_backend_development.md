# Java
## Spring Boot and Modern Backend Development

### Overview
**Spring Boot** a révolutionné le développement d'applications Java d'entreprise en simplifiant drastiquement la configuration et le déploiement de l'écosystème Spring classique. Introduit par Pivotal en 2014, Spring Boot repose sur le principe de la **convention plutôt que la configuration** (*convention over configuration*). Il permet de créer des applications autonomes de niveau production, prêtes à être exécutées immédiatement ("Just Run"). Ce document présente l'architecture de Spring Boot, le fonctionnement de l'auto-configuration, la gestion des dépendances via les Starters, et les outils d'observabilité indispensables pour la production [1].

### Core Concepts and Terminology
*   **Auto-Configuration :** Capacité de Spring Boot à configurer automatiquement l'application Spring en fonction des bibliothèques (JARs) présentes dans le classpath [1].
*   **Starter POMs :** Ensembles de descripteurs de dépendances de commodité que l'on peut inclure dans son projet pour obtenir un ensemble de technologies cohérentes et pré-configurées (ex. `spring-boot-starter-web`) [2].
*   **Serveur Embarqué :** Intégration directe d'un conteneur de servlets (comme Tomcat, Jetty ou Undertow) au sein du fichier d'archive de l'application (JAR), éliminant le besoin de déployer un fichier WAR sur un serveur d'applications externe [3].
*   **Actuator :** Module de Spring Boot fournissant des points d'accès (endpoints) de production pour surveiller et interagir avec l'application (santé, métriques, configuration) [4].

### Spring Boot Starters Comparison
Les Starters simplifient la gestion des dépendances en regroupant des technologies complémentaires testées pour fonctionner ensemble de manière stable.

| Starter Spring Boot | Technologies Incluses | Cas d'Usage Principal |
| :--- | :--- | :--- |
| **`spring-boot-starter-web`** | Spring MVC, Tomcat, Jackson, validation | Développement d'applications web et d'API REST classiques |
| **`spring-boot-starter-data-jpa`**| Hibernate, HikariCP, Spring Data JPA | Persistance des données dans des bases relationnelles SQL |
| **`spring-boot-starter-security`**| Spring Security, OAuth2 Client, BCrypt | Sécurisation de l'application (authentification, autorisation) |
| **`spring-boot-starter-validation`**| Hibernate Validator, Jakarta Validation | Validation déclarative des données d'entrée (ex. `@NotNull`) |
| **`spring-boot-starter-actuator`**| Micrometer, endpoints de monitoring | Observabilité, vérification de santé, métriques Prometheus |
| **`spring-boot-starter-test`** | JUnit 5, Mockito, AssertJ, Hamcrest | Tests unitaires, d'intégration et de tranches applicatives |

### JVM Behavior and Spring Boot Internals: Auto-Configuration Mechanics
L'auto-configuration de Spring Boot est un mécanisme extrêmement sophistiqué qui s'exécute lors du démarrage de l'application au sein de la JVM :
1.  **La classe d'entrée :** L'application démarre via une classe annotée `@SpringBootApplication`. Cette annotation est une combinaison de trois annotations clés : `@SpringBootConfiguration`, `@EnableAutoConfiguration` et `@ComponentScan` [1].
2.  **Scan de configuration :** Spring Boot recherche dans le classpath tous les fichiers `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (ou `spring.factories` dans les anciennes versions) présents dans les JARs importés. Ces fichiers listent des dizaines de classes de configuration potentielles.
3.  **Évaluation des conditions :** Pour chaque classe d'auto-configuration, Spring Boot évalue des annotations de condition spécifiques. Par exemple, la configuration d'une source de données PostgreSQL ne s'activera que si la classe du pilote JDBC PostgreSQL est présente dans le classpath (`@ConditionalOnClass`) et qu'aucune source de données n'a été configurée manuellement par le développeur (`@ConditionalOnMissingBean`).
*Ce mécanisme garantit que l'application ne configure que ce qui est strictement nécessaire, tout en laissant le développeur reprendre le contrôle total dès qu'il définit sa propre configuration.*

### Key Language Features: REST Controllers and Actuator Configuration

#### Déclaration d'un Contrôleur REST Moderne
```java
@RestController // Déclare un contrôleur REST gérant les réponses JSON
@RequestMapping("/api/v1/clients")
public class ClientController {

    private final ClientService clientService;

    public ClientController(ClientService clientService) {
        this.clientService = clientService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClientDto> obtenirClient(@PathVariable Long id) {
        return clientService.trouverParId(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<ClientDto> creerClient(@Valid @RequestBody ClientCreationRequest requete) {
        ClientDto nouveauClient = clientService.creer(requete);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(nouveauClient.id())
            .toUri();
        return ResponseEntity.created(uri).body(nouveauClient);
    }
}
```

#### Configuration recommandée pour la Production (`application.yml`)
```yaml
# Configuration Spring Boot de production
server:
  port: 8080
  shutdown: graceful # Arrêt gracieux pour ne pas couper les requêtes en cours

spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s # Délai d'attente pour l'arrêt gracieux

management:
  endpoints:
    web:
      exposure:
        include: health, metrics, prometheus # Expose uniquement les endpoints de monitoring nécessaires
  endpoint:
    health:
      show-details: when_authorized # Masque les détails de santé aux utilisateurs anonymes
```

### Common Mistakes
*   **Abuser de l'auto-configuration sans la comprendre :** Laisser Spring Boot configurer des Beans lourds (comme des bases de données ou des systèmes de messagerie) qui ne sont pas réellement utilisés par l'application, ce qui ralentit le démarrage et augmente l'empreinte mémoire inutilement. Désactiver les auto-configurations non souhaitées via l'attribut `exclude` de `@SpringBootApplication`.
*   **Exposer tous les endpoints d'Actuator sans sécurité :** Exposer l'intégralité des endpoints d'Actuator (comme `/actuator/env` ou `/actuator/heapdump`) publiquement sur Internet. Ces endpoints contiennent des informations hautement sensibles (variables d'environnement, clés d'API, mots de passe) et peuvent permettre de télécharger un instantané de la mémoire contenant des données confidentielles. Toujours sécuriser Actuator avec Spring Security ou les exposer sur un port réseau privé distinct (`management.server.port`).
*   **Ne pas configurer l'arrêt gracieux (Graceful Shutdown) :** Arrêter brutalement l'application lors d'un déploiement ou d'une mise à l'échelle dans Kubernetes, ce qui coupe les connexions réseau et interrompt les requêtes HTTP en cours de traitement. Toujours activer `server.shutdown=graceful` [3].

### Advanced Techniques: Ahead-Of-Time (AOT) Compilation and GraalVM
Pour répondre aux exigences des architectures cloud-native et serverless (où le temps de démarrage et l'empreinte mémoire doivent être minimaux), Spring Boot 3 intègre le support natif de la compilation **Ahead-Of-Time (AOT)** avec **GraalVM**.
*   **Compilation Native :** Au lieu de compiler l'application en bytecode Java exécuté par la JVM HotSpot classique, le moteur AOT analyse statiquement l'application à la compilation pour résoudre toutes les configurations dynamiques, la réflexion et l'injection de dépendances.
*   **Binaire Natif :** GraalVM compile ensuite l'application directement en un binaire exécutable natif spécifique au système d'exploitation cible. Le temps de démarrage passe de quelques secondes à quelques millisecondes, et la consommation de mémoire est divisée par 5, éliminant également le surcoût de démarrage du JIT [5].

### Performance, Security, and Scalability Considerations
*   **Performance :** Dans les environnements hautement concurrents, configurer Spring Boot 3.2+ pour utiliser les **Virtual Threads** en activant simplement la propriété `spring.threads.virtual.enabled=true`. Cela permet au serveur Tomcat embarqué de traiter chaque requête HTTP entrante dans un thread virtuel léger, augmentant drastiquement la scalabilité de l'application sans surcoût matériel [6].
*   **Sécurité :** Utiliser des profils de configuration externes et sécurisés (comme Spring Cloud Config ou HashiCorp Vault) pour injecter les secrets et les mots de passe de production au lieu de les stocker en clair dans le fichier `application.yml` du projet.

### Production Recommendations
*   Activer systématiquement l'arrêt gracieux (`server.shutdown=graceful`) en production.
*   Utiliser l'endpoint de santé `/actuator/health` pour configurer les sondes de démarrage (*startup*), de survie (*liveness*) et de préparation (*readiness*) dans vos déploiements Kubernetes.

### References
*   [1] [Spring Boot Reference Documentation](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/)
*   [2] [Spring Boot Starters List](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#using.build-systems.starters)
*   [3] [Spring Boot Graceful Shutdown](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#web.graceful-shutdown)
*   [4] [Spring Boot Actuator Documentation](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#actuator)
*   [5] [Spring Boot GraalVM Native Image Support](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#native-image)
*   [6] [Spring Boot Virtual Threads Support](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#features.spring-application.virtual-threads)
