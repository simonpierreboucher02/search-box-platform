# Java
## Testing and Quality Assurance

### Overview
La mise en place d'une stratégie de test automatisée et rigoureuse est le fondement de la qualité logicielle et de la maintenabilité des applications d'entreprise à long terme. L'écosystème Java dispose d'une suite d'outils d'une richesse exceptionnelle pour valider le code à tous les niveaux de la pyramide des tests. Le standard de l'industrie repose sur l'utilisation combinée de **JUnit 5** (pour l'écriture et l'exécution des tests), **Mockito** (pour le doublage de composants) et **AssertJ** (pour des assertions fluides et lisibles). De plus, l'avènement de technologies comme **Testcontainers** a révolutionné les tests d'intégration en permettant d'orchestrer de véritables bases de données et services tiers dans des conteneurs Docker éphémères. Ce document présente les meilleures pratiques pour concevoir une suite de tests robuste, rapide et fiable [1].

### Core Concepts and Terminology
*   **Test Unitaire :** Test validant le comportement d'une méthode ou d'une classe de manière isolée de ses dépendances externes [1].
*   **Test d'Intégration :** Test validant l'interaction et la cohérence de plusieurs composants de l'application travaillant ensemble, ou l'interaction avec des ressources externes (base de données, réseau) [1].
*   **Mock (Doublure) :** Objet simulé imitant le comportement d'un composant réel, dont on peut configurer les réponses et vérifier les interactions [2].
*   **Testcontainers :** Bibliothèque Java permettant d'instancier et de piloter des conteneurs Docker directement depuis vos tests d'intégration (ex. démarrer une vraie base de données PostgreSQL pour les tests) [3].
*   **Couverture de Code (Code Coverage) :** Métrique mesurant le pourcentage de lignes de code source exécutées lors du passage de la suite de tests (ex. mesurée via JaCoCo).

### The Testing Pyramid in Java
Une stratégie de test équilibrée doit respecter les proportions de la pyramide des tests pour garantir des temps d'exécution rapides et une détection efficace des régressions.

```
       /\
      /  \      Tests d'Acceptation (End-to-End) : Très lents, coûteux, valident le parcours complet.
     /────\
    /      \    Tests d'Intégration (Spring Boot / Testcontainers) : Moyens, valident les contrats et les flux.
   /────────\
  /          \  Tests Unitaires (JUnit 5 / Mockito) : Ultra-rapides, isolés, valident la logique métier fine.
 /────────────\
```

| Type de Test | Frameworks Clés | Vitesse d'Exécution | Isolation | Coût de Maintenance | Proportion Recommandée |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Unitaire** | JUnit 5, Mockito, AssertJ | Instantané (< 10 ms / test) | Totale (Mocks) | Très faible | 70% à 80% |
| **Intégration**| Spring Boot Test, Testcontainers | Lent (de 1s à quelques s) | Partielle (Vrais services) | Moyenne | 15% à 20% |
| **End-to-End** | Playwright, Selenium, RestAssured | Très lent (plusieurs s/minutes) | Nulle (Système complet) | Élevée | 5% |

### Key Language Features: JUnit 5, AssertJ, and Testcontainers

#### Écriture d'un Test Unitaire Moderne (JUnit 5 + Mockito + AssertJ)
```java
@ExtendWith(MockitoExtension.class) // Initialise Mockito pour JUnit 5
class ClientServiceTest {

    @Mock
    private ClientRepository clientRepository; // Crée une doublure simulée

    @InjectMocks
    private ClientService clientService; // Injecte automatiquement les mocks requis

    @Test
    @DisplayName("Devrait retourner le client lorsque l'ID existe en base de données")
    void trouverClientParIdExistant() {
        // 1. Arrange (Configuration du comportement du mock)
        Long idCible = 1L;
        Client clientSimule = new Client(idCible, "Alice", "alice@email.com");
        when(clientRepository.findById(idCible)).thenReturn(Optional.of(clientSimule));

        // 2. Act (Exécution de la méthode à tester)
        Optional<ClientDto> resultat = clientService.trouverParId(idCible);

        // 3. Assert (Assertions fluides avec AssertJ)
        assertThat(resultat)
            .isPresent()
            .hasValueSatisfying(dto -> {
                assertThat(dto.id()).isEqualTo(idCible);
                assertThat(dto.nom()).isEqualTo("Alice");
                assertThat(dto.email()).isEqualTo("alice@email.com");
            });

        // Vérification que le mock a bien été sollicité exactement une fois
        verify(clientRepository, times(1)).findById(idCible);
    }
}
```

#### Écriture d'un Test d'Intégration Réaliste avec Testcontainers
L'utilisation de Testcontainers évite d'utiliser des bases de données en mémoire comme H2 qui n'ont pas le même comportement syntaxique que les vraies bases de données de production (ex. PostgreSQL) [3].
```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers // Active la gestion automatique du cycle de vie des conteneurs
class ClientIntegrationTest {

    // Déclaration d'un conteneur PostgreSQL éphémère pour les tests
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine");

    // Configuration dynamique des propriétés de connexion Spring Boot
    @DynamicPropertySource
    static void configurerProprietes(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private ClientRepository clientRepository;

    @Test
    void verifierSauvegardeClient() {
        Client client = new Client(null, "Bob", "bob@email.com");
        Client sauvegarde = clientRepository.save(client);

        assertThat(sauvegarde.getId()).isNotNull();
        assertThat(clientRepository.findById(sauvegarde.getId())).isPresent();
    }
}
```

### Common Mistakes
*   **Abuser de l'annotation @SpringBootTest pour des tests unitaires :** Démarrer l'intégralité du conteneur Spring Boot pour tester une simple méthode de logique métier qui ne nécessite aucune dépendance avec le framework. Cela ralentit considérablement la suite de tests (le démarrage de Spring prend plusieurs secondes à chaque classe de test). Pour les tests unitaires, utiliser uniquement JUnit 5 et Mockito, sans démarrer Spring.
*   **Écrire des tests dépendants de l'ordre d'exécution :** Concevoir des tests qui s'appuient sur le fait qu'un test précédent a inséré des données en base de données ou modifié un état statique. JUnit 5 n'offre aucune garantie sur l'ordre d'exécution des tests par défaut. Chaque test doit être strictement indépendant et nettoyer ses données après son exécution (utiliser `@BeforeEach` ou `@AfterEach`).
*   **Ne pas tester les scénarios d'erreur (Happy Path Only) :** Se contenter de tester uniquement les cas nominaux où tout fonctionne bien. Il est tout aussi crucial de valider le comportement de l'application en cas d'erreur : levée d'exceptions appropriées, validation de données d'entrée invalides, gestion des timeouts réseau.

### Advanced Techniques: Mutation Testing with Pitest
La couverture de code classique (mesurée par JaCoCo) indique uniquement si une ligne de code a été exécutée par les tests, mais elle ne garantit pas que les assertions du test valident réellement le comportement du code. Pour mesurer la véritable qualité de vos tests, on utilise les **tests de mutation** (avec des outils comme **Pitest**) [4] :
1.  **Génération de Mutants :** Pitest modifie légèrement votre code source compilé en y introduisant des anomalies volontaires (les "mutants"), par exemple en remplaçant un opérateur `>` par `<` ou en supprimant un appel de méthode.
2.  **Exécution des tests :** Pitest exécute vos tests sur ce code modifié.
3.  **Analyse :** Si vos tests échouent, le mutant est "tué" (le test a détecté l'anomalie, ce qui est le comportement attendu). Si vos tests passent malgré l'anomalie, le mutant a "survécu". L'objectif est d'obtenir un taux de destruction de mutants le plus élevé possible, garantissant la robustesse de vos assertions.

### Performance, Security, and Scalability Considerations
*   **Performance :** Pour accélérer l'exécution des tests d'intégration Spring Boot, utiliser des techniques de mise en cache du contexte Spring. Éviter de modifier la configuration du contexte d'une classe de test à l'autre (par exemple en abusant de l'annotation `@MockBean`), car cela force Spring à détruire et recréer un nouveau conteneur à chaque fois, allongeant considérablement le temps global de build.
*   **Sécurité :** Ne jamais stocker de secrets, mots de passe de production ou clés privées dans les fichiers de configuration de test (comme `application-test.yml`). Toujours utiliser des valeurs fictives ou générées dynamiquement.

### Production Recommendations
*   Imposer un seuil de couverture de code minimal (ex. 80%) et un taux de réussite des tests de 100% comme condition de validation obligatoire (Quality Gate) dans votre pipeline d'intégration continue (CI/CD) avant tout déploiement en production.
*   Utiliser systématiquement **Testcontainers** pour valider l'intégralité de vos scripts de migration de base de données (ex. Flyway ou Liquibase) sur une vraie base de données identique à celle de la production lors de la phase de build.

### References
*   [1] [JUnit 5 User Guide](https://junit.org/junit5/docs/current/user-guide/)
*   [2] [Mockito Official Documentation](https://site.mockito.org/)
*   [3] [Testcontainers Java Documentation](https://java.testcontainers.org/)
*   [4] [Pitest - Mutation Testing for Java](https://pitest.org/)
