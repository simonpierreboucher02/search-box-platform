# Java
## REST APIs and Microservices

### Overview
Dans l'ère du cloud et du développement distribué, l'architecture de microservices s'est imposée comme le standard pour concevoir des applications d'entreprise scalables, résilientes et faciles à faire évoluer. Au cœur de ces architectures résident les **API REST** (Representational State Transfer), qui standardisent la communication synchrone entre les services à l'aide des protocoles et méthodes du web (HTTP). Pour concevoir, documenter et interconnecter ces microservices de manière robuste, l'écosystème Java propose des frameworks et des outils de pointe. Ce document détaille la conception d'API REST d'entreprise, la gestion de la communication inter-services, l'application des patterns de résilience et la mise en œuvre de la documentation automatique [1].

### Core Concepts and Terminology
*   **REST (Representational State Transfer) :** Style d'architecture logicielle définissant un ensemble de contraintes (stateless, adressabilité des ressources, utilisation uniforme des méthodes HTTP) pour concevoir des services web [1].
*   **Microservice :** Style d'architecture où une application est décomposée en un ensemble de services autonomes, hautement cohésifs, faiblement couplés et spécialisés par domaine métier [2].
*   **OpenAPI / Swagger :** Spécification standard pour décrire, documenter et consommer des API REST de manière lisible par l'homme et par la machine [3].
*   **Disjoncteur (Circuit Breaker) :** Pattern de conception empêchant une panne réseau ou un ralentissement d'un service distant de se propager en cascade à l'ensemble de l'architecture distribuée [4].

### HTTP Methods and Status Codes
Une API REST bien conçue s'appuie sur l'utilisation sémantique correcte des méthodes HTTP et des codes de statut de réponse.

| Méthode HTTP | Sémantique REST | Idempotent | Sûr (Safe) | Code de Statut Succès Typique | Code de Statut Erreur Typique |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`GET`** | Récupérer une ressource ou une collection | Oui | Oui | `200 OK` | `404 Not Found` |
| **`POST`** | Créer une nouvelle ressource | Non | Non | `201 Created` (avec en-tête Location) | `400 Bad Request` (validation) |
| **`PUT`** | Remplacer complètement une ressource existante | Oui | Non | `200 OK` ou `204 No Content` | `404 Not Found` |
| **`PATCH`** | Modifier partiellement une ressource existante | Non | Non | `200 OK` | `422 Unprocessable Entity` |
| **`DELETE`** | Supprimer une ressource | Oui | Non | `204 No Content` | `404 Not Found` |

### Inter-Service Communication: Declarative Clients with Spring Cloud OpenFeign
Dans une architecture de microservices, les services doivent fréquemment communiquer entre eux. Plutôt que d'écrire manuellement du code verbeux avec `RestTemplate` ou `WebClient`, Spring Cloud propose **OpenFeign**, un client HTTP déclaratif qui permet d'appeler d'autres microservices en définissant simplement des interfaces annotées [5].
```java
@FeignClient(name = "service-facturation", url = "${services.facturation.url}")
public interface FacturationClient {

    @PostMapping("/api/v1/factures")
    FactureDto genererFacture(@RequestBody FactureCreationRequest requete);

    @GetMapping("/api/v1/factures/{id}")
    FactureDto obtenirFacture(@PathVariable("id") Long id);
}
```

### Resilience and Fault Tolerance: Resilience4j Circuit Breaker
Pour éviter qu'un microservice lent ou en panne ne bloque tous les threads de l'application appelante, il est indispensable d'intégrer un **disjoncteur**. La bibliothèque de référence en Java est **Resilience4j** [4].
*   **État Fermé (Closed) :** Le disjoncteur laisse passer toutes les requêtes normalement. Il surveille le taux d'échec.
*   **État Ouvert (Open) :** Si le taux d'échec dépasse un seuil critique (ex. 50% d'échecs sur les 100 derniers appels), le disjoncteur s'ouvre. Toutes les requêtes suivantes sont immédiatement rejetées en local (mécanisme de *fail-fast*), évitant de saturer le réseau et de bloquer des threads.
*   **État Demi-Ouvert (Half-Open) :** Après un délai d'attente configurable, le disjoncteur laisse passer quelques requêtes de test pour vérifier si le service distant s'est rétabli. Si c'est le cas, il se referme ; sinon, il s'ouvre à nouveau.

```java
@Service
public class CommandeService {

    private final FacturationClient facturationClient;

    public CommandeService(FacturationClient facturationClient) {
        this.facturationClient = facturationClient;
    }

    @CircuitBreaker(name = "facturationService", fallbackMethod = "fallbackGenererFacture")
    public CommandeDto traiterCommande(CommandeCreationRequest requete) {
        // Appel réseau vers le microservice de facturation
        FactureDto facture = facturationClient.genererFacture(new FactureCreationRequest(requete.montant()));
        return developperCommande(requete, facture);
    }

    // Méthode de secours (Fallback) exécutée immédiatement si le disjoncteur est ouvert ou en cas d'erreur
    public CommandeDto fallbackGenererFacture(CommandeCreationRequest requete, Throwable t) {
        logger.warn("Le service de facturation est indisponible. Mode dégradé activé.");
        return developperCommandeSansFacture(requete);
    }
}
```

### Common Mistakes
*   **Concevoir des Microservices Trop Couplés (Le Monolithe Distribué) :** Créer des microservices qui ne peuvent pas fonctionner de manière autonome et qui nécessitent des appels synchrones en cascade à travers de multiples services pour traiter une seule requête. Cela cumule les inconvénients des monolithes et des architectures distribuées (latence élevée, faible résilience). Privilégier la communication asynchrone basée sur les événements (comme Kafka ou RabbitMQ) pour découpler les services.
*   **Ne pas versionner les API REST :** Publier une API REST sans stratégie de versioning (par exemple, ne pas utiliser `/api/v1/`). Toute modification de la structure JSON de réponse cassera immédiatement les applications clientes existantes. Toujours versionner vos API dans l'URL (`/api/v1/`) ou via les en-têtes HTTP.
*   **Ignorer la documentation d'API :** Développer des API sans documentation à jour, forçant les autres équipes à lire le code source pour comprendre comment l'utiliser. Utiliser la bibliothèque **Springdoc OpenAPI** pour générer automatiquement une documentation Swagger UI interactive et à jour à partir du code Java [3].

### Advanced Techniques: Distributed Tracing with Micrometer and Zipkin
Dans une architecture de microservices, une seule requête utilisateur peut traverser des dizaines de services distincts. Si la requête échoue ou est lente, identifier la source du problème est extrêmement difficile. On utilise pour cela le **traçage distribué** (Distributed Tracing) [6] :
*   **Trace ID :** Identifiant unique généré lors de l'entrée de la requête dans le premier service, transmis à travers tous les appels réseau inter-services (via des en-têtes HTTP comme `traceparent`).
*   **Span ID :** Identifiant représentant une unité de travail spécifique au sein d'un service individuel.
*   **Visualisation :** Des outils comme **Zipkin** ou **Jaeger** collectent ces identifiants pour afficher une frise chronologique complète du parcours de la requête à travers tous les microservices, facilitant le diagnostic immédiat des goulots d'étranglement.

### Performance, Security, and Scalability Considerations
*   **Performance :** Utiliser la compression de données GZIP ou Brotli sur les réponses HTTP volumineuses pour économiser de la bande passante réseau.
*   **Sécurité :** Ne jamais exposer directement vos microservices internes sur Internet. Utiliser une **Passerelle API** (API Gateway, comme Spring Cloud Gateway) comme point d'entrée unique. La passerelle se charge de l'authentification (validation des jetons JWT), de la répartition de charge (Load Balancing) et de la limitation du débit de requêtes (*Rate Limiting*) pour protéger l'architecture contre les abus et les attaques par déni de service.

### Production Recommendations
*   Intégrer systématiquement la bibliothèque **Springdoc OpenAPI** dans vos microservices pour maintenir une documentation Swagger UI interactive accessible sur `/swagger-ui.html`.
*   Configurer des disjoncteurs Resilience4j sur l'intégralité des appels réseau inter-services et définir des méthodes de secours (*fallbacks*) claires pour garantir une expérience utilisateur dégradée mais fonctionnelle en cas de panne d'un composant tiers.

### References
*   [1] [Architectural Styles and the Design of Network-based Software Architectures (Roy Fielding)](https://www.ics.uci.edu/~fielding/pubs/dissertation/top.htm)
*   [2] [Microservices - Martin Fowler](https://martinfowler.com/articles/microservices.html)
*   [3] [Springdoc OpenAPI Official Documentation](https://springdoc.org/)
*   [4] [Resilience4j Official Documentation](https://resilience4j.readme.io/)
*   [5] [Spring Cloud OpenFeign Reference](https://docs.spring.io/spring-cloud-openfeign/docs/current/reference/html/)
*   [6] [Micrometer Tracing Documentation](https://micrometer.io/docs/tracing)
