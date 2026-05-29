# PHP
## REST API Development

### 1. Vue d'ensemble et Concepts Clés

Le développement d'API REST (Representational State Transfer) en PHP est une approche architecturale pour la conception de services web qui permettent la communication entre différents systèmes informatiques. Une API RESTful adhère aux principes REST, offrant une interface uniforme et sans état pour manipuler des ressources via des opérations standardisées.

#### Principes Fondamentaux de REST

Les API REST sont basées sur six principes clés qui guident leur conception et leur comportement :

*   **Client-Server** : La séparation des préoccupations entre le client et le serveur améliore la portabilité de l'interface utilisateur sur plusieurs plateformes et la scalabilité du serveur.
*   **Stateless (Sans État)** : Chaque requête du client au serveur doit contenir toutes les informations nécessaires pour comprendre la requête. Le serveur ne doit pas stocker de contexte client entre les requêtes. Cela améliore la scalabilité et la fiabilité.
*   **Cacheable (Cachable)** : Les réponses doivent être explicitement ou implicitement définies comme cachables ou non cachables pour éviter la réutilisation de données obsolètes et améliorer les performances.
*   **Uniform Interface (Interface Uniforme)** : Ce principe central simplifie l'architecture et améliore la visibilité des interactions. Il est réalisé par quatre contraintes :
    *   **Identification des ressources** : Les ressources sont identifiées par des URI (Uniform Resource Identifiers).
    *   **Manipulation des ressources via des représentations** : Les clients manipulent les ressources en utilisant des représentations (par exemple, JSON, XML).
    *   **Messages auto-descriptifs** : Chaque message contient suffisamment d'informations pour décrire comment traiter le message.
    *   **Hypermedia as the Engine of Application State (HATEOAS)** : Les clients interagissent avec l'application entièrement via les hypermédias fournis dynamiquement par les serveurs.
*   **Layered System (Système en Couches)** : Un client ne peut généralement pas savoir s'il est connecté directement au serveur final ou à un intermédiaire. Cela permet d'ajouter des proxys, des passerelles ou des équilibreurs de charge pour améliorer la scalabilité.
*   **Code-On-Demand (Code à la Demande)** : (Optionnel) Les serveurs peuvent étendre la fonctionnalité du client en transférant du code exécutable. Ce principe est rarement utilisé dans les API REST modernes.

#### Ressources, URI et Verbes HTTP

Dans une API REST, tout est une **ressource**. Une ressource est une entité abstraite ou un objet de données que l'API peut manipuler. Chaque ressource est identifiée de manière unique par un **URI** (Uniform Resource Identifier). Par exemple, `/articles` pourrait représenter une collection d'articles, et `/articles/123` un article spécifique.

Les **verbes HTTP** (méthodes HTTP) sont utilisés pour indiquer l'action à effectuer sur une ressource :

| Verbe HTTP | Description                                        | Idempotent | Sûr (Safe) |
| :--------- | :------------------------------------------------- | :--------- | :--------- |
| `GET`      | Récupère une représentation de la ressource.       | Oui        | Oui        |
| `POST`     | Crée une nouvelle ressource ou soumet des données. | Non        | Non        |
| `PUT`      | Met à jour une ressource existante (remplacement complet). | Oui        | Non        |
| `PATCH`    | Met à jour une ressource existante (mise à jour partielle). | Non        | Non        |
| `DELETE`   | Supprime une ressource.                            | Oui        | Non        |

*   **Idempotent** : Une opération est idempotente si elle peut être appliquée plusieurs fois sans changer le résultat initial au-delà de la première application.
*   **Sûr (Safe)** : Une opération est sûre si elle ne modifie pas l'état du serveur.

#### Codes de Statut HTTP

Les codes de statut HTTP sont des réponses numériques envoyées par le serveur pour indiquer le résultat d'une requête. Ils sont cruciaux pour la communication client-serveur et la gestion des erreurs. Voici quelques catégories courantes :

*   **1xx (Information)** : La requête a été reçue et le processus continue.
*   **2xx (Succès)** : La requête a été reçue, comprise et acceptée avec succès.
    *   `200 OK` : Succès général.
    *   `201 Created` : Une nouvelle ressource a été créée avec succès (souvent après un `POST`).
    *   `204 No Content` : La requête a été traitée avec succès, mais il n'y a pas de contenu à renvoyer (souvent après un `DELETE` ou `PUT` sans réponse).
*   **3xx (Redirection)** : Une action supplémentaire est nécessaire pour compléter la requête.
    *   `301 Moved Permanently` : La ressource a été déplacée de façon permanente.
*   **4xx (Erreur Client)** : La requête contient une mauvaise syntaxe ou ne peut pas être satisfaite.
    *   `400 Bad Request` : La requête est mal formée.
    *   `401 Unauthorized` : L'authentification est requise et a échoué ou n'a pas été fournie.
    *   `403 Forbidden` : Le client n'a pas les droits d'accès à la ressource.
    *   `404 Not Found` : La ressource demandée n'existe pas.
    *   `405 Method Not Allowed` : La méthode HTTP utilisée n'est pas autorisée pour la ressource.
    *   `409 Conflict` : Conflit avec l'état actuel de la ressource (par exemple, tentative de créer une ressource existante).
    *   `422 Unprocessable Entity` : La requête est sémantiquement incorrecte (souvent utilisée pour la validation des données).
    *   `429 Too Many Requests` : Le client a envoyé trop de requêtes dans un laps de temps donné (limitation de débit).
*   **5xx (Erreur Serveur)** : Le serveur a échoué à satisfaire une requête apparemment valide.
    *   `500 Internal Server Error` : Erreur générique du serveur.
    *   `503 Service Unavailable` : Le serveur n'est pas prêt à gérer la requête.

#### Formats de Données

Le format de données le plus courant pour les API REST est **JSON** (JavaScript Object Notation) en raison de sa légèreté et de sa facilité de lecture et d'analyse par les machines et les humains. **XML** (Extensible Markup Language) est une alternative, bien que moins fréquente aujourd'hui pour les nouvelles API.

```json
{
    "id": 1,
    "titre": "Mon Premier Article",
    "contenu": "Ceci est le contenu de mon premier article.",
    "auteur": "Jane Doe",
    "date_creation": "2023-01-15T10:00:00Z"
}
```

### 2. Fonctionnalités du Langage et Comportement au Runtime

PHP, en tant que langage de script côté serveur, est particulièrement adapté au développement d'API REST. Son comportement au runtime et ses fonctionnalités linguistiques modernes (PHP 8+) facilitent la création d'applications robustes et performantes.

#### Gestion des Requêtes HTTP en PHP

Lorsqu'une requête HTTP arrive sur un serveur web (Apache, Nginx), elle est transmise à PHP via une interface de serveur API (SAPI). Les SAPI les plus courantes pour les API sont :

*   **FPM (FastCGI Process Manager)** : Le mode le plus performant et le plus courant pour les applications web en production. FPM gère un pool de processus PHP qui attendent les requêtes, réduisant ainsi la surcharge de démarrage de l'interpréteur PHP pour chaque requête.
*   **CLI (Command Line Interface)** : Utilisé pour les scripts en ligne de commande, les tâches planifiées (cron jobs) et parfois pour les serveurs web intégrés de développement.

Chaque requête HTTP déclenche un cycle de vie PHP distinct, où le script est exécuté, les ressources sont allouées, la logique de l'application est traitée, une réponse est générée, puis les ressources sont libérées. L'architecture sans état de REST s'aligne parfaitement avec ce modèle de "shared-nothing" de PHP, où chaque requête est traitée indépendamment.

#### Autoloading et Gestion des Dépendances

**Composer** est le gestionnaire de dépendances de facto pour PHP. Il permet de déclarer les bibliothèques dont votre projet dépend et les installe. Pour les API REST, Composer est essentiel pour intégrer des frameworks, des bibliothèques d'authentification, des validateurs de données, etc.

```php
// composer.json
{
    "require": {
        "php": ">=8.1",
        "slim/slim": "^4.0",
        "slim/psr7": "^1.0",
        "php-di/php-di": "^6.0",
        "firebase/php-jwt": "^6.0"
    },
    "autoload": {
        "psr-4": {
            "App\\": "src/"
        }
    }
}
```

L'autoloading, configuré via Composer (standard PSR-4), permet de charger automatiquement les classes PHP uniquement lorsqu'elles sont nécessaires, optimisant ainsi l'utilisation de la mémoire et les performances.

#### Gestion des Erreurs et Exceptions

Une API REST doit gérer les erreurs de manière prévisible et renvoyer des réponses significatives. PHP utilise un mécanisme d'exceptions pour la gestion des erreurs. Il est crucial de capturer les exceptions et de les traduire en codes de statut HTTP appropriés et en messages d'erreur JSON structurés.

```php
declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Throwable;

class ApiException extends Exception
{
    public function __construct(
        string $message = "Une erreur est survenue.",
        int $code = 500,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $code, $previous);
    }
}

// Exemple d'utilisation dans un contrôleur
try {
    // ... logique de l'API ...
    if (!$resource) {
        throw new ApiException("Ressource non trouvée.", 404);
    }
} catch (ApiException $e) {
    header('Content-Type: application/json');
    http_response_code($e->getCode());
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage(),
        'code' => $e->getCode()
    ]);
    exit();
} catch (Throwable $e) {
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Erreur interne du serveur.',
        'code' => 500
    ]);
    exit();
}
```

#### Typage Fort et Fonctionnalités PHP 8+

PHP 8+ a introduit de nombreuses fonctionnalités qui améliorent la robustesse et la lisibilité du code, essentielles pour des API maintenables :

*   **Déclarations de type (Type Declarations)** : Permettent de spécifier les types des arguments de fonction, des valeurs de retour, des propriétés de classe et des constantes. L'utilisation de `declare(strict_types=1);` au début de chaque fichier assure un typage strict.

    ```php
    declare(strict_types=1);

    class Article
    {
        public function __construct(
            public readonly int $id,
            public string $titre,
            public string $contenu,
            public string $auteur,
            public DateTimeImmutable $dateCreation
        ) {}
    }

    function getArticleById(int $id): ?Article {
        // ... logique de récupération ...
        return null;
    }
    ```

*   **Propriétés `readonly`** : Introduites en PHP 8.1, elles permettent de déclarer des propriétés qui ne peuvent être initialisées qu'une seule fois (dans le constructeur ou lors de la déclaration) et ne peuvent plus être modifiées par la suite, garantissant l'immuabilité des objets de valeur (Value Objects).
*   **Types d'intersection (Intersection Types)** : (PHP 8.1) Permettent de spécifier qu'une valeur doit implémenter plusieurs interfaces ou étendre plusieurs classes (bien que l'héritage multiple ne soit pas supporté, cela s'applique aux interfaces).

    ```php
    declare(strict_types=1);

    interface Logger {}
    interface Cacheable {}

    function process(Logger&Cacheable $service): void {
        // $service doit implémenter Logger ET Cacheable
    }
    ```

*   **Attributs (Attributes)** : (PHP 8.0) Fournissent un moyen de joindre des métadonnées structurées et syntaxiques aux déclarations de classes, méthodes, fonctions, paramètres, propriétés et constantes. Ils sont extrêmement utiles pour la configuration de routes, la validation, la sérialisation/désérialisation dans les frameworks d'API.

    ```php
    declare(strict_types=1);

    #[Attribute(Attribute::TARGET_METHOD)]
    class Route
    {
        public function __construct(public string $path, public string $method) {}
    }

    class ArticleController
    {
        #[Route("/articles/{id}", "GET")]
        public function getArticle(int $id): Article {
            // ...
        }
    }
    ```

*   **Expression `match`** : (PHP 8.0) Une alternative plus stricte et plus expressive à l'instruction `switch`, permettant des comparaisons de valeurs et des retours de valeurs.

    ```php
    declare(strict_types=1);

    enum HttpStatus: int
    {
        case OK = 200;
        case CREATED = 201;
        case NOT_FOUND = 404;
    }

    function getStatusMessage(HttpStatus $status): string {
        return match ($status) {
            HttpStatus::OK => "Succès",
            HttpStatus::CREATED => "Créé",
            HttpStatus::NOT_FOUND => "Non trouvé",
            default => "Erreur inconnue"
        };
    }
    ```

Ces fonctionnalités, combinées à une bonne gestion des dépendances et des erreurs, permettent de construire des API REST PHP modernes, performantes et faciles à maintenir.

### 3. Cas d'Usage et Workflows Courants

Cette section présente des exemples de code concrets et prêts pour la production, illustrant le développement d'une API RESTful simple pour la gestion d'articles. Nous utiliserons un micro-framework comme Slim pour la gestion des routes et des concepts modernes de PHP 8+.

#### Préparation du Projet avec Composer

Commencez par créer un nouveau projet et installer les dépendances nécessaires :

```bash
mkdir api-articles && cd api-articles
composer init --no-interaction
composer require slim/slim slim/psr7 php-di/php-di nyholm/psr7 nyholm/psr7-server
```

Votre `composer.json` devrait ressembler à ceci (simplifié) :

```json
{
    "name": "vendor/api-articles",
    "description": "API REST pour la gestion d'articles",
    "type": "project",
    "autoload": {
        "psr-4": {
            "App\\": "src/"
        }
    },
    "require": {
        "php": ">=8.1",
        "slim/slim": "^4.0",
        "slim/psr7": "^1.0",
        "php-di/php-di": "^6.0",
        "nyholm/psr7": "^1.0",
        "nyholm/psr7-server": "^1.0"
    }
}
```

Exécutez `composer dump-autoload` après avoir modifié `composer.json`.

#### Structure du Projet

```
api-articles/
├── public/
│   └── index.php
├── src/
│   ├── Controllers/
│   │   └── ArticleController.php
│   ├── Models/
│   │   └── Article.php
│   ├── Repositories/
│   │   └── ArticleRepository.php
│   └── Services/
│       └── ArticleValidator.php
├── composer.json
├── composer.lock
└── vendor/
```

#### Fichier `public/index.php` (Point d'entrée)

```php
declare(strict_types=1);

use Slim\Factory\AppFactory;
use DI\Container;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Controllers\ArticleController;

require __DIR__ . '/../vendor/autoload.php';

// Instancier le conteneur de dépendances PHP-DI
$container = new Container();

// Définir les dépendances
$container->set(PDO::class, function () {
    $dbHost = getenv('DB_HOST') ?: 'localhost';
    $dbName = getenv('DB_NAME') ?: 'api_db';
    $dbUser = getenv('DB_USER') ?: 'user';
    $dbPass = getenv('DB_PASS') ?: 'password';
    $dsn = "mysql:host=$dbHost;dbname=$dbName;charset=utf8mb4";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    try {
        return new PDO($dsn, $dbUser, $dbPass, $options);
    } catch (PDOException $e) {
        throw new RuntimeException("Erreur de connexion à la base de données: " . $e->getMessage());
    }
});

// Créer l'application Slim
AppFactory::setContainer($container);
$app = AppFactory::create();

// Middleware de gestion des erreurs (à configurer plus en détail en production)
$errorMiddleware = $app->addErrorMiddleware(true, true, true);
$errorMiddleware->setDefaultErrorHandler(function (
    Request $request,
    Throwable $exception,
    bool $displayErrorDetails,
    bool $logErrors,
    bool $logErrorDetails
) use ($app) {
    $payload = [
        'status' => 'error',
        'message' => $exception->getMessage(),
        'code' => $exception->getCode() ?: 500
    ];

    $response = $app->getResponseFactory()->createResponse();
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE));

    return $response->withHeader('Content-Type', 'application/json')->withStatus($payload['code']);
});

// Définition des routes
$app->group('/articles', function ('\Slim\Routing\RouteCollectorProxy' $group) {
    $group->get('', ArticleController::class . ':index');
    $group->post('', ArticleController::class . ':create');
    $group->get('/{id}', ArticleController::class . ':show');
    $group->put('/{id}', ArticleController::class . ':update');
    $group->delete('/{id}', ArticleController::class . ':delete');
});

$app->run();
```

#### `src/Models/Article.php` (Modèle de Données)

```php
declare(strict_types=1);

namespace App\Models;

use DateTimeImmutable;

class Article
{
    public function __construct(
        public readonly ?int $id,
        public string $titre,
        public string $contenu,
        public string $auteur,
        public readonly DateTimeImmutable $dateCreation
    ) {}

    /**
     * Crée une instance d'Article à partir d'un tableau de données.
     * @param array<string, mixed> $data
     * @return self
     * @throws InvalidArgumentException Si les données sont invalides.
     */
    public static function fromArray(array $data): self
    {
        if (!isset($data['titre'], $data['contenu'], $data['auteur'])) {
            throw new InvalidArgumentException("Données d'article manquantes.");
        }

        return new self(
            $data['id'] ?? null,
            $data['titre'],
            $data['contenu'],
            $data['auteur'],
            new DateTimeImmutable($data['date_creation'] ?? 'now')
        );
    }

    /**
     * Convertit l'instance d'Article en tableau.
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'titre' => $this->titre,
            'contenu' => $this->contenu,
            'auteur' => $this->auteur,
            'date_creation' => $this->dateCreation->format(DateTimeImmutable::ATOM)
        ];
    }
}
```

#### `src/Repositories/ArticleRepository.php` (Accès aux Données)

```php
declare(strict_types=1);

namespace App\Repositories;

use App\Models\Article;
use PDO;
use PDOException;
use DateTimeImmutable;

class ArticleRepository
{
    public function __construct(private PDO $pdo) {}

    /**
     * Récupère tous les articles.
     * @return Article[]
     */
    public function findAll(): array
    {
        $stmt = $this->pdo->query("SELECT id, titre, contenu, auteur, date_creation FROM articles ORDER BY date_creation DESC");
        $articles = [];
        while ($row = $stmt->fetch()) {
            $articles[] = new Article(
                (int) $row['id'],
                $row['titre'],
                $row['contenu'],
                $row['auteur'],
                new DateTimeImmutable($row['date_creation'])
            );
        }
        return $articles;
    }

    /**
     * Récupère un article par son ID.
     * @param int $id
     * @return Article|null
     */
    public function findById(int $id): ?Article
    {
        $stmt = $this->pdo->prepare("SELECT id, titre, contenu, auteur, date_creation FROM articles WHERE id = :id");
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();

        if (!$row) {
            return null;
        }

        return new Article(
            (int) $row['id'],
            $row['titre'],
            $row['contenu'],
            $row['auteur'],
            new DateTimeImmutable($row['date_creation'])
        );
    }

    /**
     * Crée un nouvel article.
     * @param Article $article
     * @return Article
     * @throws PDOException
     */
    public function create(Article $article): Article
    {
        $stmt = $this->pdo->prepare(
            "INSERT INTO articles (titre, contenu, auteur, date_creation) VALUES (:titre, :contenu, :auteur, :date_creation)"
        );
        $stmt->execute([
            'titre' => $article->titre,
            'contenu' => $article->contenu,
            'auteur' => $article->auteur,
            'date_creation' => $article->dateCreation->format('Y-m-d H:i:s')
        ]);

        $id = (int) $this->pdo->lastInsertId();
        return new Article(
            $id,
            $article->titre,
            $article->contenu,
            $article->auteur,
            $article->dateCreation
        );
    }

    /**
     * Met à jour un article existant.
     * @param Article $article
     * @return bool
     * @throws PDOException
     */
    public function update(Article $article): bool
    {
        if ($article->id === null) {
            throw new InvalidArgumentException("L'ID de l'article est requis pour la mise à jour.");
        }

        $stmt = $this->pdo->prepare(
            "UPDATE articles SET titre = :titre, contenu = :contenu, auteur = :auteur WHERE id = :id"
        );
        return $stmt->execute([
            'titre' => $article->titre,
            'contenu' => $article->contenu,
            'auteur' => $article->auteur,
            'id' => $article->id
        ]);
    }

    /**
     * Supprime un article par son ID.
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool
    {
        $stmt = $this->pdo->prepare("DELETE FROM articles WHERE id = :id");
        return $stmt->execute(['id' => $id]);
    }
}
```

#### `src/Services/ArticleValidator.php` (Validation des Données)

```php
declare(strict_types=1);

namespace App\Services;

use InvalidArgumentException;

class ArticleValidator
{
    /**
     * Valide les données d'un article.
     * @param array<string, mixed> $data
     * @throws InvalidArgumentException Si les données sont invalides.
     */
    public function validate(array $data, bool $isUpdate = false): void
    {
        if (!$isUpdate && (!isset($data['titre']) || !is_string($data['titre']) || trim($data['titre']) === '')) {
            throw new InvalidArgumentException("Le titre de l'article est requis.");
        }
        if (!$isUpdate && (!isset($data['contenu']) || !is_string($data['contenu']) || trim($data['contenu']) === '')) {
            throw new InvalidArgumentException("Le contenu de l'article est requis.");
        }
        if (!isset($data['auteur']) || !is_string($data['auteur']) || trim($data['auteur']) === '') {
            throw new InvalidArgumentException("L'auteur de l'article est requis.");
        }

        if (isset($data['titre']) && strlen($data['titre']) > 255) {
            throw new InvalidArgumentException("Le titre est trop long (max 255 caractères).");
        }
        if (isset($data['auteur']) && strlen($data['auteur']) > 100) {
            throw new InvalidArgumentException("L'auteur est trop long (max 100 caractères).");
        }
    }
}
```

#### `src/Controllers/ArticleController.php` (Contrôleur d'API)

```php
declare(strict_types=1);

namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\ArticleRepository;
use App\Models\Article;
use App\Services\ArticleValidator;
use InvalidArgumentException;
use RuntimeException;

class ArticleController
{
    public function __construct(
        private ArticleRepository $articleRepository,
        private ArticleValidator $articleValidator
    ) {}

    /**
     * Récupère tous les articles.
     * GET /articles
     */
    public function index(Request $request, Response $response): Response
    {
        $articles = $this->articleRepository->findAll();
        $payload = array_map(fn(Article $article) => $article->toArray(), $articles);
        $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json')->withStatus(200);
    }

    /**
     * Crée un nouvel article.
     * POST /articles
     */
    public function create(Request $request, Response $response): Response
    {
        $data = $request->getParsedBody();
        if (!is_array($data)) {
            throw new InvalidArgumentException("Corps de requête invalide.");
        }

        $this->articleValidator->validate($data);

        try {
            $article = Article::fromArray($data);
            $newArticle = $this->articleRepository->create($article);
            $response->getBody()->write(json_encode($newArticle->toArray(), JSON_UNESCAPED_UNICODE));
            return $response->withHeader('Content-Type', 'application/json')->withStatus(201);
        } catch (InvalidArgumentException $e) {
            throw new RuntimeException("Erreur lors de la création de l'article: " . $e->getMessage(), 400);
        } catch (RuntimeException $e) {
            throw new RuntimeException("Erreur interne du serveur lors de la création de l'article.", 500);
        }
    }

    /**
     * Récupère un article spécifique.
     * GET /articles/{id}
     */
    public function show(Request $request, Response $response, array $args): Response
    {
        $id = (int) $args['id'];
        $article = $this->articleRepository->findById($id);

        if (!$article) {
            throw new RuntimeException("Article non trouvé.", 404);
        }

        $response->getBody()->write(json_encode($article->toArray(), JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json')->withStatus(200);
    }

    /**
     * Met à jour un article existant.
     * PUT /articles/{id}
     */
    public function update(Request $request, Response $response, array $args): Response
    {
        $id = (int) $args['id'];
        $data = $request->getParsedBody();
        if (!is_array($data)) {
            throw new InvalidArgumentException("Corps de requête invalide.");
        }

        $this->articleValidator->validate($data, true);

        $existingArticle = $this->articleRepository->findById($id);
        if (!$existingArticle) {
            throw new RuntimeException("Article non trouvé.", 404);
        }

        // Créer un nouvel objet Article avec les données mises à jour
        // Les propriétés readonly comme id et dateCreation sont conservées de l'article existant
        $updatedArticle = new Article(
            $existingArticle->id,
            $data['titre'] ?? $existingArticle->titre,
            $data['contenu'] ?? $existingArticle->contenu,
            $data['auteur'] ?? $existingArticle->auteur,
            $existingArticle->dateCreation
        );

        if (!$this->articleRepository->update($updatedArticle)) {
            throw new RuntimeException("Échec de la mise à jour de l'article.", 500);
        }

        $response->getBody()->write(json_encode($updatedArticle->toArray(), JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json')->withStatus(200);
    }

    /**
     * Supprime un article.
     * DELETE /articles/{id}
     */
    public function delete(Request $request, Response $response, array $args): Response
    {
        $id = (int) $args['id'];

        if (!$this->articleRepository->findById($id)) {
            throw new RuntimeException("Article non trouvé.", 404);
        }

        if (!$this->articleRepository->delete($id)) {
            throw new RuntimeException("Échec de la suppression de l'article.", 500);
        }

        return $response->withStatus(204);
    }
}
```

#### Authentification JWT (JSON Web Tokens)

Pour sécuriser l'API, l'authentification par JWT est une méthode courante. Le client envoie un token dans l'en-tête `Authorization` (`Bearer <token>`).

**Installation de la bibliothèque JWT :**

```bash
composer require firebase/php-jwt
```

**Exemple de Middleware d'Authentification JWT :**

```php
declare(strict_types=1);

namespace App\Middleware;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;

class JwtAuthMiddleware implements MiddlewareInterface
{
    private string $secretKey;

    public function __construct(string $secretKey)
    {
        $this->secretKey = $secretKey;
    }

    public function process(Request $request, RequestHandler $handler): Response
    {
        $authHeader = $request->getHeaderLine('Authorization');

        if (empty($authHeader)) {
            throw new RuntimeException("Token d'authentification manquant.", 401);
        }

        if (!preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            throw new RuntimeException("Format de token invalide.", 401);
        }

        $jwt = $matches[1];

        try {
            $decoded = JWT::decode($jwt, new Key($this->secretKey, 'HS256'));
            // Ajouter les données décodées à la requête pour les contrôleurs suivants
            $request = $request->withAttribute('jwt', $decoded);
        } catch (Throwable $e) {
            throw new RuntimeException("Token invalide ou expiré: " . $e->getMessage(), 401);
        }

        return $handler->handle($request);
    }
}
```

**Intégration du Middleware dans `public/index.php` :**

```php
// ... après la création de $app ...

// Définir la clé secrète pour JWT (à gérer via variables d'environnement en production)
$jwtSecret = getenv('JWT_SECRET') ?: 'super_secret_key_change_me';
$jwtAuthMiddleware = new App\Middleware\JwtAuthMiddleware($jwtSecret);

// Appliquer le middleware à un groupe de routes nécessitant une authentification
$app->group('/articles', function ('\Slim\Routing\RouteCollectorProxy' $group) use ($jwtAuthMiddleware) {
    $group->get('', ArticleController::class . ':index');
    $group->post('', ArticleController::class . ':create')->add($jwtAuthMiddleware);
    $group->get('/{id}', ArticleController::class . ':show');
    $group->put('/{id}', ArticleController::class . ':update')->add($jwtAuthMiddleware);
    $group->delete('/{id}', ArticleController::class . ':delete')->add($jwtAuthMiddleware);
});

$app->run();
```

#### Base de Données (Exemple MySQL)

Pour cet exemple, une table `articles` simple est nécessaire :

```sql
CREATE DATABASE IF NOT EXISTS api_db;
USE api_db;

CREATE TABLE IF NOT EXISTS articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    contenu TEXT NOT NULL,
    auteur VARCHAR(100) NOT NULL,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO articles (titre, contenu, auteur) VALUES
('Premier Article', 'Ceci est le contenu du premier article.', 'Alice'),
('Deuxième Article', 'Le contenu du deuxième article.', 'Bob');
```

### 4. Techniques Avancées

Au-delà des opérations CRUD de base, les API REST peuvent intégrer des techniques avancées pour améliorer leur flexibilité, leur performance et leur maintenabilité.

#### Versionnement d'API

Le versionnement est crucial pour permettre l'évolution de votre API sans casser les applications clientes existantes. Les stratégies courantes incluent :

*   **Versionnement par URI** : La version est incluse dans le chemin de l'URI (ex: `/v1/articles`). C'est la méthode la plus simple et la plus visible, mais elle peut rendre les URI moins "propres".
*   **Versionnement par Header** : La version est spécifiée dans un en-tête HTTP personnalisé (ex: `X-API-Version: 1`). Moins visible mais plus flexible.
*   **Versionnement par Query Parameter** : La version est passée comme paramètre de requête (ex: `/articles?version=1`). Moins recommandé car les paramètres de requête ne devraient pas modifier la ressource elle-même.

L'approche par URI est souvent préférée pour sa clarté.

```php
// Exemple de versionnement par URI dans Slim
$app->group('/v1', function ('\Slim\Routing\RouteCollectorProxy' $group) {
    $group->get('/articles', ArticleController::class . ':index');
    // ... autres routes v1 ...
});

$app->group('/v2', function ('\Slim\Routing\RouteCollectorProxy' $group) {
    $group->get('/articles', ArticleV2Controller::class . ':index');
    // ... routes spécifiques à la v2 ...
});
```

#### Pagination, Filtrage et Tri

Pour les collections de ressources, il est essentiel de permettre aux clients de paginer, filtrer et trier les résultats afin de gérer de grands ensembles de données et d'optimiser la bande passante.

*   **Pagination** : Utilisation de paramètres de requête comme `page` et `limit` (ou `offset`).

    ```php
    // GET /articles?page=2&limit=10
    public function index(Request $request, Response $response): Response
    {
        $queryParams = $request->getQueryParams();
        $page = (int) ($queryParams['page'] ?? 1);
        $limit = (int) ($queryParams['limit'] ?? 20);
        $offset = ($page - 1) * $limit;

        $articles = $this->articleRepository->findPaginated($limit, $offset);
        $total = $this->articleRepository->countAll();

        $payload = [
            'data' => array_map(fn(Article $article) => $article->toArray(), $articles),
            'meta' => [
                'total' => $total,
                'page' => $page,
                'limit' => $limit,
                'total_pages' => ceil($total / $limit)
            ]
        ];
        // ...
    }
    ```

*   **Filtrage** : Utilisation de paramètres de requête pour filtrer les ressources (ex: `/articles?auteur=Alice`).
*   **Tri** : Utilisation de paramètres de requête pour spécifier l'ordre de tri (ex: `/articles?sort=date_creation&order=desc`).

#### Rate Limiting (Limitation de Débit)

Le rate limiting protège votre API contre les abus, les attaques par déni de service (DoS) et assure une utilisation équitable des ressources. Il limite le nombre de requêtes qu'un client peut faire dans une période donnée.

Un middleware est l'endroit idéal pour implémenter le rate limiting, souvent en utilisant un cache distribué comme Redis pour stocker les compteurs de requêtes par adresse IP ou par clé d'API.

```php
declare(strict_types=1);

namespace App\Middleware;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Redis;
use RuntimeException;

class RateLimitMiddleware implements MiddlewareInterface
{
    private Redis $redis;
    private int $limit;
    private int $period;

    public function __construct(Redis $redis, int $limit = 60, int $period = 60) // 60 requêtes par minute
    {
        $this->redis = $redis;
        $this->limit = $limit;
        $this->period = $period;
    }

    public function process(Request $request, RequestHandler $handler): Response
    {
        $ipAddress = $request->getServerParams()['REMOTE_ADDR'] ?? 'unknown';
        $key = 'rate_limit:' . $ipAddress;

        $currentRequests = (int) $this->redis->get($key);

        if ($currentRequests === 0) {
            $this->redis->setex($key, $this->period, 1);
        } elseif ($currentRequests < $this->limit) {
            $this->redis->incr($key);
        } else {
            throw new RuntimeException("Trop de requêtes. Veuillez réessayer plus tard.", 429);
        }

        return $handler->handle($request);
    }
}
```

#### Caching

Le caching est essentiel pour améliorer les performances des API en réduisant la charge sur le serveur et la base de données. Deux types principaux :

*   **Caching HTTP (Client-side/Proxy-side)** : Utilise les en-têtes HTTP (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) pour indiquer aux clients et aux proxys comment et combien de temps mettre en cache les réponses.
*   **Caching au niveau de l'application (Server-side)** : Mise en cache des résultats de requêtes coûteuses (base de données, calculs complexes) en mémoire (Redis, Memcached) ou sur disque.

```php
declare(strict_types=1);

namespace App\Repositories;

use App\Models\Article;
use PDO;
use Redis;
use DateTimeImmutable;

class CachedArticleRepository extends ArticleRepository
{
    private Redis $redis;
    private int $cacheTtl;

    public function __construct(PDO $pdo, Redis $redis, int $cacheTtl = 3600) // 1 heure
    {
        parent::__construct($pdo);
        $this->redis = $redis;
        $this->cacheTtl = $cacheTtl;
    }

    public function findById(int $id): ?Article
    {
        $cacheKey = 'article:' . $id;
        $cachedData = $this->redis->get($cacheKey);

        if ($cachedData !== false) {
            $data = json_decode($cachedData, true);
            if (is_array($data)) {
                return Article::fromArray($data);
            }
        }

        $article = parent::findById($id);

        if ($article) {
            $this->redis->setex($cacheKey, $this->cacheTtl, json_encode($article->toArray()));
        }

        return $article;
    }

    // Surcharger d'autres méthodes si nécessaire pour le caching
}
```

#### HATEOAS (Hypermedia as the Engine of Application State)

HATEOAS est une contrainte REST qui permet aux clients d'interagir avec une API entièrement via les hypermédias fournis dynamiquement par le serveur. Au lieu de coder en dur les URI, le serveur inclut des liens pertinents dans ses réponses, guidant le client sur les actions possibles.

```json
{
    "id": 1,
    "titre": "Mon Premier Article",
    "contenu": "Ceci est le contenu de mon premier article.",
    "auteur": "Jane Doe",
    "date_creation": "2023-01-15T10:00:00Z",
    "_links": [
        {
            "rel": "self",
            "href": "/articles/1",
            "method": "GET"
        },
        {
            "rel": "edit",
            "href": "/articles/1",
            "method": "PUT"
        },
        {
            "rel": "delete",
            "href": "/articles/1",
            "method": "DELETE"
        }
    ]
}
```

L'implémentation de HATEOAS rend les API plus découplées et plus résilientes aux changements d'URI.

### 5. Considérations de Performance, Sécurité et Scalabilité

Le succès d'une API REST en production dépend fortement de sa performance, de sa sécurité et de sa capacité à évoluer.

#### Performance

*   **Opcache** : Indispensable pour toute application PHP en production. Opcache compile le code PHP en bytecode et le stocke en mémoire partagée, évitant ainsi la recompilation à chaque requête. Assurez-vous qu'il est activé et correctement configuré dans `php.ini`.
    ```ini
    opcache.enable=1
    opcache.memory_consumption=128 ; Mo
    opcache.interned_strings_buffer=8 ; Mo
    opcache.max_accelerated_files=10000
    opcache.revalidate_freq=0 ; 0 pour la production (pas de revalidation)
    opcache.validate_timestamps=0 ; 0 pour la production
    ```
*   **Mise en Cache des Données** : Utilisation de systèmes de cache externes comme Redis ou Memcached pour stocker les résultats de requêtes coûteuses (base de données, appels à des services externes). Cela réduit la latence et la charge sur les services sous-jacents.
*   **Optimisation des Requêtes de Base de Données** : Indexation appropriée des tables, utilisation de requêtes optimisées, chargement paresseux (lazy loading) ou chargement anticipé (eager loading) des relations pour éviter le problème N+1.
*   **Compression Gzip** : Configurer le serveur web (Nginx, Apache) pour compresser les réponses HTTP (JSON, XML) avant de les envoyer au client, réduisant ainsi la taille des données transférées et améliorant la vitesse de chargement.
*   **Minimisation des Traitements Synchrones** : Décharger les tâches longues (envoi d'e-mails, traitement d'images) vers des files d'attente (queues) et des workers asynchrones (par exemple, avec RabbitMQ, Redis Queue, ou des services cloud comme AWS SQS).

#### Sécurité

La sécurité est primordiale pour une API. Une faille peut exposer des données sensibles ou permettre des accès non autorisés.

*   **Authentification et Autorisation Robustes** : Utiliser des mécanismes d'authentification éprouvés (JWT, OAuth2, API Keys) et des systèmes d'autorisation granulaires (RBAC - Role-Based Access Control, ABAC - Attribute-Based Access Control) pour contrôler précisément qui peut accéder à quelles ressources et effectuer quelles actions.
*   **Validation des Entrées** : **Ne jamais faire confiance aux données d'entrée du client.** Valider et nettoyer rigoureusement toutes les données reçues (paramètres de requête, corps de requête, en-têtes) pour prévenir les injections SQL, XSS, et autres vulnérabilités. Utiliser des bibliothèques de validation robustes.
*   **HTTPS (SSL/TLS)** : Toutes les communications avec l'API doivent impérativement se faire via HTTPS pour chiffrer les données en transit et protéger contre les écoutes clandestines et les attaques de l'homme du milieu (Man-in-the-Middle).
*   **Gestion des Secrets** : Les clés API, les secrets JWT, les identifiants de base de données ne doivent jamais être codés en dur dans le code. Utiliser des variables d'environnement, des services de gestion de secrets (Vault, AWS Secrets Manager) ou des fichiers de configuration sécurisés.
*   **OWASP API Security Top 10** : Se familiariser avec les 10 principales vulnérabilités de sécurité des API identifiées par l'OWASP et s'assurer que l'API y est résistante.
    1.  Broken Object Level Authorization
    2.  Broken User Authentication
    3.  Excessive Data Exposure
    4.  Lack of Resources & Rate Limiting
    5.  Broken Function Level Authorization
    6.  Unrestricted Access to Sensitive Business Flows
    7.  Server Side Request Forgery (SSRF)
    8.  Security Misconfiguration
    9.  Improper Inventory Management
    10. Unsafe Consumption of APIs

#### Scalabilité

Une API doit être conçue pour gérer une charge croissante sans dégradation significative des performances.

*   **Architecture Sans État (Stateless)** : Le principe RESTful du sans état est fondamental pour la scalabilité. Chaque requête est indépendante, ce qui permet de distribuer facilement les requêtes entre plusieurs instances de serveurs d'API.
*   **Load Balancing** : Utiliser un équilibreur de charge (load balancer) pour distribuer le trafic entrant entre plusieurs serveurs d'API, augmentant ainsi la capacité de traitement et la résilience.
*   **Bases de Données Distribuées/Réplication** : Pour les bases de données, envisager la réplication (lecture/écriture sur des serveurs différents) ou des solutions de bases de données distribuées (NoSQL, sharding) pour gérer de grands volumes de données et de requêtes.
*   **Microservices** : Pour les applications très complexes, décomposer l'API monolithique en un ensemble de services plus petits et indépendants (microservices) peut améliorer la scalabilité, la résilience et la facilité de développement.
*   **Conteneurisation (Docker) et Orchestration (Kubernetes)** : Empaqueter l'application PHP dans des conteneurs Docker facilite le déploiement, la gestion et la scalabilité horizontale sur des plateformes d'orchestration comme Kubernetes.

### 6. Bonnes Pratiques et Erreurs Courantes

Adopter les bonnes pratiques et éviter les erreurs courantes est essentiel pour construire des API REST maintenables, performantes et sécurisées.

#### Bonnes Pratiques

*   **Conventions de Nommage Claires et Cohérentes** :
    *   Utiliser des noms de ressources au pluriel (ex: `/articles`, `/utilisateurs`).
    *   Utiliser des noms de ressources significatifs et descriptifs.
    *   Utiliser le kebab-case pour les URI (ex: `/commentaires-article`).
    *   Utiliser le camelCase ou snake_case pour les champs JSON, de manière cohérente.
*   **Utilisation Appropriée des Verbes HTTP** : Respecter la sémantique des verbes HTTP (`GET` pour la lecture, `POST` pour la création, `PUT`/`PATCH` pour la mise à jour, `DELETE` pour la suppression). Ne pas utiliser `GET` pour modifier l'état du serveur.
*   **Codes de Statut HTTP Significatifs** : Retourner les codes de statut HTTP appropriés pour chaque réponse (200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 422 Unprocessable Entity, 500 Internal Server Error, etc.).
*   **Réponses JSON Cohérentes et Prévisibles** : Toujours renvoyer des réponses JSON structurées, même en cas d'erreur. Inclure des messages d'erreur clairs et des codes d'erreur si nécessaire.
    ```json
    // Réponse d'erreur standardisée
    {
        "status": "error",
        "message": "Le champ 'titre' est requis.",
        "code": 400,
        "errors": [
            {"field": "titre", "message": "Le titre ne peut pas être vide."}
        ]
    }
    ```
*   **Documentation de l'API** : Utiliser des outils comme OpenAPI (Swagger) pour documenter l'API. Une bonne documentation est cruciale pour les développeurs clients.
*   **Validation des Données Côté Serveur** : Toujours valider les données d'entrée côté serveur, même si une validation côté client est présente. Cela protège contre les requêtes malveillantes.
*   **Gestion des Erreurs Centralisée** : Implémenter un gestionnaire d'erreurs global pour intercepter les exceptions non gérées et renvoyer des réponses d'erreur JSON cohérentes.
*   **Utilisation de PSR (PHP Standard Recommendations)** : Adhérer aux standards PSR (PSR-1, PSR-2/PSR-12 pour le style de code, PSR-4 pour l'autoloading, PSR-7 pour les interfaces HTTP, PSR-15 pour les middlewares, PSR-17 pour les factories HTTP) pour assurer l'interopérabilité et la maintenabilité du code.

#### Erreurs Courantes à Éviter

*   **Ne pas utiliser HTTPS** : Exposer des données sensibles ou des tokens d'authentification en clair sur le réseau.
*   **Ignorer la validation des entrées** : Ouvrir la porte aux injections SQL, XSS et autres attaques.
*   **Ne pas gérer les erreurs correctement** : Renvoyer des traces de pile (stack traces) ou des messages d'erreur internes au client, exposant des informations sensibles sur l'infrastructure.
*   **Utiliser des verbes HTTP incorrectement** : Par exemple, utiliser `GET` pour supprimer une ressource, ce qui est dangereux et non idempotent.
*   **Manquer de versionnement** : Rendre les évolutions de l'API très difficiles et potentiellement casser les clients existants.
*   **Ne pas paginer les collections** : Renvoyer des ensembles de données massifs qui peuvent surcharger le serveur et le client.
*   **Ne pas implémenter de Rate Limiting** : Rendre l'API vulnérable aux attaques DoS et aux abus.
*   **Exposer des données sensibles inutilement** : Ne renvoyer que les données strictement nécessaires au client. Filtrer les champs sensibles (mots de passe hachés, clés API).
*   **Ignorer les performances** : Ne pas utiliser Opcache, ne pas mettre en cache les données, effectuer des requêtes de base de données inefficaces.

### 7. Recommandations de Production et Observabilité

Déployer une API REST en production nécessite une attention particulière à la configuration, à la surveillance et à la gestion des logs pour assurer sa stabilité, sa performance et sa sécurité.

#### Configuration `php.ini` pour la Production

Une configuration `php.ini` optimisée est cruciale. Voici quelques directives importantes :

*   `display_errors = Off` : Ne jamais afficher les erreurs PHP directement aux utilisateurs en production. Utiliser la journalisation.
*   `log_errors = On` : Activer la journalisation des erreurs.
*   `error_log = /var/log/php/error.log` : Spécifier un fichier de log accessible en écriture par le processus PHP.
*   `memory_limit = 256M` (ou plus) : Allouer suffisamment de mémoire pour les scripts PHP, en fonction des besoins de l'application.
*   `max_execution_time = 30` (ou plus) : Définir un temps d'exécution maximal pour les scripts. Pour les tâches longues, envisager des processus asynchrones.
*   `upload_max_filesize` et `post_max_size` : Ajuster pour les API qui gèrent des téléchargements de fichiers.
*   **Opcache** : Comme mentionné précédemment, s'assurer que Opcache est activé et configuré pour la production (`opcache.revalidate_freq=0`, `opcache.validate_timestamps=0`).

#### Journalisation (Logging)

Une journalisation efficace est essentielle pour le débogage, la surveillance et l'audit. Utiliser une bibliothèque de journalisation comme **Monolog** est fortement recommandé.

*   **Niveaux de Log** : Utiliser les niveaux de log appropriés (DEBUG, INFO, NOTICE, WARNING, ERROR, CRITICAL, ALERT, EMERGENCY) pour catégoriser les messages.
*   **Format des Logs** : Les logs devraient être structurés (par exemple, JSON) pour faciliter leur analyse par des outils de gestion de logs centralisés (ELK Stack, Grafana Loki).
*   **Journalisation des Requêtes** : Enregistrer les détails des requêtes entrantes (URI, méthode, en-têtes pertinents, adresse IP) et des réponses sortantes (code de statut, taille) pour l'audit et l'analyse des performances.

```php
declare(strict_types=1);

use Monolog\Logger;
use Monolog\Handler\StreamHandler;

// Configuration du logger
$logger = new Logger('api');
$logger->pushHandler(new StreamHandler(__DIR__ . '/../logs/api.log', Logger::INFO));

// Exemple d'utilisation
$logger->info('Requête reçue', [
    'method' => $request->getMethod(),
    'uri' => (string) $request->getUri(),
    'ip' => $request->getServerParams()['REMOTE_ADDR'] ?? 'N/A'
]);

try {
    // ... logique de l'API ...
} catch (Throwable $e) {
    $logger->error('Erreur API', [
        'message' => $e->getMessage(),
        'code' => $e->getCode(),
        'trace' => $e->getTraceAsString()
    ]);
    // ... renvoyer une réponse d'erreur ...
}
```

#### Monitoring et Alerting

Surveiller la santé et les performances de votre API en temps réel est vital.

*   **Métriques d'Application** : Collecter des métriques sur le temps de réponse, le taux d'erreurs, le nombre de requêtes par seconde, l'utilisation de la CPU/mémoire. Des outils comme Prometheus avec Grafana sont excellents pour cela.
*   **Santé des Services** : Mettre en place des endpoints de santé (`/health` ou `/status`) qui vérifient la connectivité à la base de données, aux services de cache, etc., et renvoient un statut (200 OK ou 503 Service Unavailable).
*   **Alerting** : Configurer des alertes (par e-mail, Slack, PagerDuty) pour les situations critiques : taux d'erreurs élevé, latence excessive, service indisponible.

#### Conteneurisation (Docker) et Orchestration

L'utilisation de Docker pour conteneuriser votre application PHP et FPM, et de Docker Compose ou Kubernetes pour l'orchestration, est une pratique moderne et hautement recommandée pour la production.

*   **Avantages** :
    *   **Portabilité** : L'application s'exécute de manière identique dans tous les environnements.
    *   **Isolation** : Les dépendances sont isolées, évitant les conflits.
    *   **Scalabilité Facile** : Facilite la mise à l'échelle horizontale en ajoutant de nouvelles instances de conteneurs.
    *   **Déploiement Simplifié** : Processus de déploiement cohérent et automatisé.

**Exemple de `Dockerfile` pour PHP-FPM :**

```dockerfile
# syntax=docker/dockerfile:1.4
FROM php:8.2-fpm-alpine

# Installer les dépendances système
RUN apk add --no-cache \
    git \
    zip \
    unzip \
    mysql-client \
    libzip-dev \
    icu-dev \
    libpng-dev \
    jpeg-dev \
    libwebp-dev \
    freetype-dev \
    oniguruma-dev

# Installer les extensions PHP
RUN docker-php-ext-install pdo pdo_mysql opcache zip bcmath intl exif gd

# Installer Composer
COPY --from=composer/composer:latest-bin /composer /usr/bin/composer

# Configurer PHP-FPM
COPY docker/php/php.ini /usr/local/etc/php/php.ini
COPY docker/php/www.conf /usr/local/etc/php-fpm.d/www.conf

# Définir le répertoire de travail
WORKDIR /var/www/html

# Copier le code de l'application
COPY . .

# Installer les dépendances Composer
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Exposer le port FastCGI
EXPOSE 9000

CMD ["php-fpm"]
```

**Exemple de `docker-compose.yml` :**

```yaml
version: '3.8'

services:
  nginx:
    image: nginx:stable-alpine
    ports:
      - "80:80"
    volumes:
      - .:/var/www/html
      - ./docker/nginx/default.conf:/etc/nginx/conf.d/default.conf
    depends_on:
      - php

  php:
    build:
      context: .
      dockerfile: Dockerfile
    volumes:
      - .:/var/www/html
    environment:
      DB_HOST: mysql
      DB_NAME: api_db
      DB_USER: user
      DB_PASS: password
      JWT_SECRET: super_secret_key_change_me

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root_password
      MYSQL_DATABASE: api_db
      MYSQL_USER: user
      MYSQL_PASSWORD: password
    volumes:
      - db_data:/var/lib/mysql

volumes:
  db_data:
```

### 8. Références Officielles

Pour approfondir les concepts et les implémentations, les ressources officielles et les bibliothèques majeures de l'écosystème PHP sont des points de départ essentiels.

*   **Documentation Officielle PHP** : La source la plus fiable pour toutes les fonctionnalités du langage.
    *   [php.net/manual/fr/](https://www.php.net/manual/fr/)
    *   [php.net/manual/fr/language.attributes.php](https://www.php.net/manual/fr/language.attributes.php) (Attributs)
    *   [php.net/manual/fr/language.types.declarations.php](https://www.php.net/manual/fr/language.types.declarations.php) (Déclarations de type)
    *   [php.net/manual/fr/language.oop5.properties.php#language.oop5.properties.readonly](https://www.php.net/manual/fr/language.oop5.properties.php#language.oop5.properties.readonly) (Propriétés Readonly)
    *   [php.net/manual/fr/control-structures.match.php](https://www.php.net/manual/fr/control-structures.match.php) (Expression Match)

*   **PSR (PHP Standard Recommendations)** : Standards qui assurent l'interopérabilité et la qualité du code PHP.
    *   [www.php-fig.org/psr/](https://www.php-fig.org/psr/)
    *   [PSR-7: HTTP Message Interfaces](https://www.php-fig.org/psr/psr-7/) (Requêtes et Réponses HTTP)
    *   [PSR-15: HTTP Handlers and Middleware](https://www.php-fig.org/psr/psr-15/) (Middlewares)

*   **Composer** : Le gestionnaire de dépendances pour PHP.
    *   [getcomposer.org/](https://getcomposer.org/)

*   **Frameworks et Micro-frameworks PHP pour API** :
    *   [slimframework.com/](https://slimframework.com/) (Micro-framework léger)
    *   [symfony.com/](https://symfony.com/) (Framework complet, inclut Symfony API Platform)
    *   [laravel.com/](https://laravel.com/) (Framework complet, inclut Laravel Sanctum/Passport pour API)

*   **Outils de Documentation d'API** :
    *   [swagger.io/specification/](https://swagger.io/specification/) (Spécification OpenAPI)
    *   [stoplight.io/open-source/elements/](https://stoplight.io/open-source/elements/) (Générateur de documentation à partir d'OpenAPI)

*   **Sécurité des API** :
    *   [owasp.org/www-project-api-security/](https://owasp.org/www-project-api-security/) (OWASP API Security Top 10)

*   **Gestion des Logs** :
    *   [seldaek.github.io/monolog/](https://seldaek.github.io/monolog/) (Monolog)

*   **Conteneurisation** :
    *   [docs.docker.com/](https://docs.docker.com/)
    *   [kubernetes.io/](https://kubernetes.io/)
