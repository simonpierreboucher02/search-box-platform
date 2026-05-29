# Java
## Security and Authentication

### Overview
La sécurisation des applications d'entreprise et la protection des données sensibles sont des exigences non négociables dans le paysage informatique moderne. L'écosystème Java propose des frameworks de sécurité de premier plan, au premier rang desquels **Spring Security**, qui fournit un modèle d'authentification et d'autorisation hautement personnalisable et robuste. De plus, la sécurisation moderne repose sur des protocoles d'autorisation standardisés à l'échelle de l'industrie comme **OAuth 2.1** et **OIDC** (OpenID Connect) pour déléguer l'authentification à des fournisseurs d'identité spécialisés. Ce document détaille l'architecture de la sécurité en Java, le fonctionnement du filtrage de sécurité, la gestion des jetons JWT et les meilleures pratiques pour se prémunir contre les vulnérabilités courantes [1].

### Core Concepts and Terminology
*   **Authentification :** Processus consistant à vérifier l'identité d'un utilisateur ou d'un système (qui êtes-vous ?).
*   **Autorisation :** Processus consistant à vérifier les droits d'accès d'un utilisateur authentifié à une ressource spécifique (qu'avez-vous le droit de faire ?).
*   **Security Filter Chain :** Chaîne ordonnée de filtres de servlet interceptant chaque requête HTTP entrante pour y appliquer les vérifications de sécurité avant qu'elle n'atteigne les contrôleurs applicatifs [1].
*   **JWT (JSON Web Token) :** Format de jeton compact et autonome permettant de transmettre de manière sécurisée des informations (revendications / *claims*) entre les parties sous forme d'objet JSON signé numériquement [2].
*   **OAuth 2.1 / OIDC :** Standards de l'industrie pour la délégation d'autorisation et l'authentification fédérée, simplifiant la gestion des identités dans les architectures de microservices [3].

### Security Filter Chain Architecture
L'architecture de Spring Security repose sur un ensemble de filtres de servlet chaînés. Chaque filtre possède une responsabilité unique et précise.

```
[Requête HTTP] ──> CorsFilter ──> CsrfFilter ──> BearerTokenAuthenticationFilter ──> AuthorizationFilter ──> [Contrôleur]
```

1.  **`CorsFilter` :** Gère les requêtes d'origine croisée (CORS) en validant les en-têtes HTTP requis par les navigateurs.
2.  **`CsrfFilter` :** Protège contre les attaques de type CSRF (Cross-Site Request Forgery) en validant la présence d'un jeton CSRF valide sur les requêtes d'écriture (POST, PUT, DELETE) [1].
3.  **`BearerTokenAuthenticationFilter` :** Extrait le jeton JWT de l'en-tête `Authorization: Bearer <token>` pour authentifier l'utilisateur.
4.  **`AuthorizationFilter` :** Vérifie que l'utilisateur authentifié possède les rôles ou permissions requis pour accéder à l'URL demandée [1].

### Key Language Features: Spring Security 6 Configuration (Java 17+)
La configuration de Spring Security 6 utilise une syntaxe DSL basée sur des lambdas, plus lisible et éliminant le besoin de configurer de longs fichiers XML ou des configurations verbeuses dépréciées [1].
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity // Active la sécurisation des méthodes via des annotations (ex: @PreAuthorize)
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // 1. Configuration du CORS
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            
            // 2. Désactivation du CSRF uniquement si l'on utilise des API stateless (JWT)
            .csrf(AbstractHttpConfigurer::disable)
            
            // 3. Configuration de la politique de session (Stateless pour les API REST)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            
            // 4. Règles d'autorisation sur les URLs
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/public/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll() // Accès public
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN") // Réservé aux administrateurs
                .anyRequest().authenticated() // Tout le reste nécessite une authentification
            )
            
            // 5. Configuration du serveur de ressources OAuth2 (validation des JWT)
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        // Algorithme de hachage de mot de passe fort et recommandé (BCrypt)
        return new BCryptPasswordEncoder(12); // Facteur de force de 12 (compromis performance/sécurité)
    }

    private CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("https://mon-application.com"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setExposedHeaders(List.of("X-Total-Count"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
```

### Common Mistakes
*   **Stocker des mots de passe en clair ou avec des algorithmes obsolètes :** Enregistrer les mots de passe des utilisateurs en clair ou en utilisant des algorithmes de hachage obsolètes et vulnérables comme MD5 ou SHA-1. Ces algorithmes sont extrêmement rapides à casser à l'aide de tables de correspondance précalculées (*rainbow tables*). Toujours utiliser des algorithmes de hachage adaptatifs lents dotés d'un sel automatique comme **BCrypt**, **Argon2** ou **PBKDF2** [1].
*   **Désactiver globalement le CSRF sans raison :** Désactiver la protection CSRF sur des applications web classiques qui utilisent des sessions HTTP basées sur les cookies pour l'authentification. Cela expose directement vos utilisateurs à des attaques de vol de session. Le CSRF ne doit être désactivé que sur les API purement *stateless* (sans état) qui s'appuient sur des jetons JWT transmis dans l'en-tête `Authorization` (et non dans des cookies).
*   **Ne pas valider la signature des jetons JWT :** Accepter des jetons JWT côté serveur sans valider rigoureusement leur signature cryptographique ou en acceptant l'algorithme de signature `"none"` dans l'en-tête du JWT. Cela permet à n'importe quel attaquant de forger un jeton avec des droits d'administrateur et de contourner la sécurité de l'application. Toujours utiliser des bibliothèques de confiance (comme Spring Security OAuth2 Resource Server ou Nimbus-JWT) pour valider la signature et la date d'expiration des jetons [2].

### Advanced Techniques: Method-Level Security with SpEL
Spring Security permet d'appliquer des règles de sécurité extrêmement fines directement sur les méthodes de logique métier à l'aide de l'expression de langage Spring (SpEL). Cela garantit que la sécurité est appliquée même si un contrôleur appelle directement le service [1].
```java
@Service
public class CompteService {

    // Vérifie que l'utilisateur connecté est le propriétaire du compte ou possède le rôle ADMIN
    @PreAuthorize("#idProprietaire == authentication.principal.claim('sub') or hasRole('ADMIN')")
    public void modifierCompte(String idProprietaire, CompteDto modification) {
        // Traitement sécurisé
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Le hachage des mots de passe avec BCrypt est volontairement conçu pour être lent et coûteux en CPU afin de ralentir les attaques par force brute. Cependant, cela peut être utilisé par un attaquant pour saturer les ressources du serveur en envoyant des milliers de requêtes de connexion simultanées. Mettre en place un mécanisme de limitation du débit (*Rate Limiting*) sur les endpoints d'authentification pour se prémunir contre ce type d'attaque par déni de service (DoS).
*   **Sécurité :** S'assurer que la JVM en production utilise une source d'entropie cryptographique forte pour la génération de nombres aléatoires sécurisés (`SecureRandom`). Sous Linux, configurer la JVM pour utiliser `/dev/urandom` afin d'éviter des blocages de threads lors de la génération de clés de session ou de jetons cryptographiques.

### Production Recommendations
*   Bannir définitivement l'utilisation de protocoles non sécurisés. Activer l'obligation d'utiliser le protocole HTTPS partout en production et configurer l'en-tête de sécurité **HSTS** (HTTP Strict Transport Security) pour forcer les navigateurs à utiliser des connexions sécurisées.
*   Utiliser des outils d'analyse de dépendances (comme Snyk ou OWASP Dependency-Check) intégrés dans le pipeline CI/CD pour détecter et corriger immédiatement les vulnérabilités de sécurité présentes dans vos bibliothèques tierces (CVEs).

### References
*   [1] [Spring Security Reference Documentation](https://docs.spring.io/spring-security/reference/index.html)
*   [2] [RFC 7519: JSON Web Token (JWT)](https://datatracker.ietf.org/doc/html/rfc7519)
*   [3] [OAuth 2.1 Specification Draft](https://oauth.net/2.1/)
