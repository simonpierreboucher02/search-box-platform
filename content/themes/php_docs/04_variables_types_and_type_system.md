# PHP
## Variables, Types, and Type System

### 1. Vue d'ensemble et Concepts Clés

Le système de types de PHP a considérablement évolué, passant d'un langage faiblement typé et dynamique à un langage offrant des capacités de typage statique progressif robustes. Cette évolution permet aux développeurs de créer des applications plus fiables, maintenables et performantes. Les **variables** sont des conteneurs nommés pour stocker des valeurs, tandis que les **types** définissent la nature de ces valeurs (entier, chaîne de caractères, objet, etc.). Le **système de types** est l'ensemble des règles qui régissent la manière dont les types sont déclarés, utilisés et interagissent au sein du langage.

PHP est un langage à typage dynamique, ce qui signifie que le type d'une variable est déterminé à l'exécution et peut changer. Cependant, avec l'introduction des déclarations de type (type hints) et du mode `strict_types`, PHP offre une flexibilité permettant d'opter pour un comportement de typage plus strict, se rapprochant des langages à typage statique. Cela favorise la détection précoce des erreurs et améliore la clarté du code.

Les types primitifs en PHP incluent `bool`, `int`, `float`, `string`, `array`, `object`, `resource`, et `null`. PHP 7 a introduit les déclarations de type scalaire (`int`, `float`, `string`, `bool`) et PHP 7.1 a ajouté les types `void` et `iterable`. PHP 7.4 a apporté les propriétés typées, et PHP 8.0 a introduit les types d'union, les types `mixed` et `static`. PHP 8.1 a ajouté le type `never` et les types d'intersection ont été introduits avec PHP 8.1. Ces ajouts successifs renforcent la capacité du langage à exprimer des contrats de code précis.

| Type Primitif | Description | Exemple |
| :------------ | :---------- | :------ |
| `bool`        | Valeur booléenne (vrai/faux) | `true`, `false` |
| `int`         | Nombre entier | `1`, `-100`, `0b10`, `0xFF` |
| `float`       | Nombre à virgule flottante | `1.23`, `0.0`, `1.2e3` |
| `string`      | Chaîne de caractères | `"Hello"`, `'World'` |
| `array`       | Tableau ordonné ou associatif | `[1, 2, 3]`, `['a' => 1]` |
| `object`      | Instance d'une classe | `new MyClass()` |
| `resource`    | Référence à une ressource externe | `fopen('file.txt', 'r')` |
| `null`        | Absence de valeur | `null` |

### 2. Fonctionnalités du Langage et Comportement au Runtime

Le comportement des variables et des types en PHP est intrinsèquement lié à son modèle d'exécution. PHP utilise un modèle "Copy-on-Write" (copie à l'écriture) pour optimiser la gestion de la mémoire. Lorsqu'une variable est assignée à une autre, PHP ne copie pas immédiatement la valeur sous-jacente. Au lieu de cela, les deux variables pointent vers la même zone mémoire. La copie n'intervient que si l'une des variables est modifiée. Ce mécanisme réduit la consommation de mémoire et améliore les performances pour les opérations de passage de paramètres ou d'assignation.

Le moteur Zend, cœur de PHP, compile le code source en opcodes (code intermédiaire) qui sont ensuite exécutés par une machine virtuelle. L'extension Opcache, activée par défaut depuis PHP 5.5, met en cache ces opcodes compilés, évitant ainsi la recompilation à chaque requête et améliorant significativement les performances. Le Just-In-Time (JIT) compiler, introduit avec PHP 8, va plus loin en convertissant les parties les plus fréquemment exécutées des opcodes en code machine natif, offrant des gains de performance supplémentaires pour les charges de travail intensives en CPU.

Le mode `declare(strict_types=1);` est crucial pour un typage fort. Placé au début d'un fichier PHP, il force le moteur à respecter strictement les déclarations de type pour les paramètres de fonction, les valeurs de retour et les propriétés. Sans `strict_types=1`, PHP tente des conversions de type implicites, ce qui peut masquer des erreurs logiques. Par exemple, une fonction attendant un `int` acceptera un `string` contenant un nombre et le convertira. Avec `strict_types=1`, cela déclenchera une `TypeError`.

```php
declare(strict_types=1);

function sum(int $a, int $b): int
{
    return $a + $b;
}

try {
    echo sum(5, 10); // Affiche 15
    echo sum(5, '10'); // TypeError si strict_types=1, sinon affiche 15
} catch (TypeError $e) {
    echo "Erreur de type: " . $e->getMessage();
}
```

### 3. Cas d'Usage et Workflows Courants

L'utilisation des types en PHP 8+ est essentielle pour la robustesse et la lisibilité du code. Voici des exemples concrets illustrant les fonctionnalités modernes.

#### Promotion de Constructeur

Simplifie la déclaration des propriétés de classe et leur assignation via le constructeur.

```php
declare(strict_types=1);

class Product
{
    public function __construct(
        public readonly string $name,
        public float $price,
        private int $stock
    ) {}

    public function getStock(): int
    {
        return $this->stock;
    }

    public function setStock(int $stock): void
    {
        if ($stock < 0) {
            throw new \InvalidArgumentException("Le stock ne peut pas être négatif.");
        }
        $this->stock = $stock;
    }
}

$product = new Product(name: "Laptop", price: 1200.50, stock: 50);
echo "Produit: " . $product->name . ", Prix: " . $product->price . ", Stock: " . $product->getStock() . "\n";

// $product->name = "New Name"; // Erreur: Cannot modify readonly property Product::$name
$product->price = 1150.00;
$product->setStock(45);
echo "Nouveau prix: " . $product->price . ", Nouveau stock: " . $product->getStock() . "\n";
```

#### Types d'Union et d'Intersection

Les types d'union (`TypeA|TypeB`) permettent d'indiquer qu'une variable peut accepter plusieurs types. Les types d'intersection (`TypeA&TypeB`) exigent qu'une variable implémente toutes les interfaces ou étende toutes les classes spécifiées.

```php
declare(strict_types=1);

// Type d'Union
function formatValue(string|int|float $value): string
{
    if (is_string($value)) {
        return strtoupper($value);
    } elseif (is_int($value) || is_float($value)) {
        return number_format($value, 2, ',', ' ');
    }
    return (string) $value; // Fallback, bien que les types d'union devraient couvrir
}

echo formatValue("hello") . "\n"; // HELLO
echo formatValue(123) . "\n"; // 123,00
echo formatValue(45.678) . "\n"; // 45,68

// Type d'Intersection (PHP 8.1+)
interface LoggerInterface { public function log(string $message): void; }
interface NotifierInterface { public function notify(string $message): void; }

class Service implements LoggerInterface, NotifierInterface
{
    public function log(string $message): void { echo "Log: " . $message . "\n"; }
    public function notify(string $message): void { echo "Notification: " . $message . "\n"; }
}

function process(LoggerInterface & NotifierInterface $handler): void
{
    $handler->log("Traitement démarré.");
    $handler->notify("Le processus est en cours.");
}

$service = new Service();
process($service);
```

#### Enums

Les énumérations (Enums), introduites en PHP 8.1, fournissent un moyen sûr et expressif de définir un ensemble de valeurs possibles.

```php
declare(strict_types=1);

enum UserStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
    case Pending = 'pending';
    case Banned = 'banned';

    public function isAllowedToLogin(): bool
    {
        return match ($this) {
            self::Active, self::Pending => true,
            self::Inactive, self::Banned => false,
        };
    }
}

function checkUserAccess(UserStatus $status): string
{
    return match ($status) {
        UserStatus::Active => "Accès autorisé.",
        UserStatus::Inactive => "Compte inactif.",
        UserStatus::Pending => "En attente d'activation.",
        UserStatus::Banned => "Compte banni.",
    };
}

$user1Status = UserStatus::Active;
$user2Status = UserStatus::Banned;

echo checkUserAccess($user1Status) . " - Peut se connecter: " . ($user1Status->isAllowedToLogin() ? "Oui" : "Non") . "\n";
echo checkUserAccess($user2Status) . " - Peut se connecter: " . ($user2Status->isAllowedToLogin() ? "Oui" : "Non") . "\n";
```

#### Attributes (PHP 8.0+)

Les attributs permettent d'ajouter des métadonnées structurées aux classes, méthodes, fonctions, propriétés, constantes de classe et paramètres. Ils sont similaires aux annotations dans d'autres langages.

```php
declare(strict_types=1);

#[Attribute(\Attribute::TARGET_PROPERTY | \Attribute::TARGET_PARAMETER)]
class MaxLength
{
    public function __construct(public int $length) {}
}

class UserProfile
{
    public function __construct(
        #[MaxLength(50)]
        public string $firstName,
        #[MaxLength(50)]
        public string $lastName,
        #[MaxLength(255)]
        public string $email
    ) {}
}

// Utilisation via la réflexion pour valider
function validate(object $object): void
{
    $reflectionClass = new \ReflectionClass($object);
    foreach ($reflectionClass->getProperties() as $property) {
        foreach ($property->getAttributes(MaxLength::class) as $attribute) {
            $maxLength = $attribute->newInstance();
            $value = $property->getValue($object);
            if (strlen($value) > $maxLength->length) {
                throw new \InvalidArgumentException(
                    sprintf("La propriété '%s' dépasse la longueur maximale de %d caractères.", $property->getName(), $maxLength->length)
                );
            }
        }
    }
}

try {
    $user = new UserProfile("John", "Doe", "john.doe@example.com");
    validate($user);
    echo "Profil utilisateur valide.\n";

    $longNameUser = new UserProfile("ThisNameIsWayTooLongForAFirstNameField", "Doe", "john.doe@example.com");
    validate($longNameUser);
} catch (\InvalidArgumentException $e) {
    echo "Erreur de validation: " . $e->getMessage() . "\n";
}
```

### 4. Techniques Avancées

L'exploitation avancée du système de types de PHP permet de construire des architectures robustes et flexibles.

#### Génériques (via PHPDoc)

Bien que PHP ne supporte pas nativement les génériques comme Java ou C#, il est possible de les simuler et de les documenter via PHPDoc pour améliorer l'analyse statique du code.

```php
declare(strict_types=1);

/**
 * @template T
 */
class Collection
{
    /** @var array<T> */
    private array $items = [];

    /**
     * @param T $item
     */
    public function add(mixed $item): void
    {
        $this->items[] = $item;
    }

    /**
     * @return array<T>
     */
    public function all(): array
    {
        return $this->items;
    }
}

$stringCollection = new Collection();
$stringCollection->add("un");
$stringCollection->add("deux");
// $stringCollection->add(3); // Une analyse statique (Psalm, PHPStan) alerterait ici

/** @var Collection<int> $intCollection */
$intCollection = new Collection();
$intCollection->add(1);
$intCollection->add(2);

var_dump($stringCollection->all());
var_dump($intCollection->all());
```

#### Variance des Types (Covariance et Contravariance)

La variance des types concerne la manière dont les types de paramètres et de retour peuvent être modifiés dans les classes héritées ou les implémentations d'interfaces.

*   **Covariance** (PHP 7.4+): Permet à un type de retour de méthode dans une classe enfant d'être un sous-type du type de retour de la méthode parente.
*   **Contravariance** (PHP 7.4+): Permet à un type de paramètre de méthode dans une classe enfant d'être un super-type du type de paramètre de la méthode parente.

```php
declare(strict_types=1);

interface Animal {}
class Dog implements Animal {}
class Puppy extends Dog {}

interface Food {}
class DogFood implements Food {}
class GenericFood implements Food {}

class Producer
{
    public function produceAnimal(): Animal { return new Dog(); }
    public function feedAnimal(DogFood $food): void { /* ... */ }
}

class DogProducer extends Producer
{
    // Covariance: Puppy est un sous-type de Animal
    public function produceAnimal(): Puppy { return new Puppy(); }

    // Contravariance: GenericFood est un super-type de DogFood
    public function feedAnimal(GenericFood $food): void { /* ... */ }
}

$dogProducer = new DogProducer();
$puppy = $dogProducer->produceAnimal(); // $puppy est de type Puppy
$dogProducer->feedAnimal(new GenericFood());
```

#### Types `mixed`, `never`, `static`

*   **`mixed`** (PHP 8.0+): Indique qu'un paramètre, une propriété ou une valeur de retour peut être de n'importe quel type. C'est l'équivalent de `array|bool|callable|int|float|object|resource|string|null`.
*   **`never`** (PHP 8.1+): Utilisé comme type de retour, indique que la fonction ou méthode ne retourne jamais de valeur et termine l'exécution du script (par exemple, en lançant une exception ou en appelant `die()`).
*   **`static`** (PHP 8.0+): Utilisé comme type de retour, indique que la méthode retourne une instance de la classe sur laquelle elle a été appelée (Late Static Binding).

```php
declare(strict_types=1);

function processMixed(mixed $data): mixed
{
    if (is_string($data)) {
        return strrev($data);
    }
    if (is_int($data)) {
        return $data * 2;
    }
    return $data;
}

echo processMixed("hello") . "\n"; // olleh
echo processMixed(10) . "\n"; // 20

class HttpError
{
    public function abort(string $message): never
    {
        http_response_code(500);
        die("Erreur: " . $message);
    }
}

// (new HttpError())->abort("Une erreur critique est survenue.");

class Factory
{
    public static function create(): static
    {
        return new static();
    }
}

class SpecificFactory extends Factory {}

$instance = SpecificFactory::create();
var_dump($instance instanceof SpecificFactory); // true
```

### 5. Considérations de Performance, Sécurité et Scalabilité

L'optimisation des performances, la sécurisation du code et la capacité à passer à l'échelle sont des aspects cruciaux influencés par la gestion des variables et des types.

#### Performance

*   **Opcache**: Assurez-vous que l'extension Opcache est correctement configurée et activée. Elle réduit le temps de compilation du code PHP en bytecode.
*   **JIT**: Pour les applications intensives en CPU, le JIT de PHP 8 peut offrir des gains significatifs. Son activation et sa configuration (`opcache.jit_buffer_size`, `opcache.jit`) doivent être évaluées en fonction du profil de l'application.
*   **Typage Strict**: L'utilisation de `declare(strict_types=1);` et de déclarations de type précises permet au moteur Zend d'effectuer des optimisations à l'exécution, car il a plus d'informations sur les types attendus, réduisant ainsi les vérifications dynamiques.
*   **Pass-by-reference**: Évitez le passage par référence (`&`) sauf si absolument nécessaire. Bien que cela puisse sembler économiser de la mémoire, cela peut empêcher le mécanisme Copy-on-Write et rendre le code plus difficile à analyser et optimiser.

#### Sécurité

*   **Validation des Entrées**: Toujours valider et nettoyer toutes les entrées utilisateur, quel que soit leur type. Les déclarations de type protègent contre les erreurs de type internes, mais pas contre les données malveillantes. Utilisez des fonctions comme `filter_var()`, `htmlspecialchars()`, ou des bibliothèques de validation.
*   **Typage Fort**: Le typage strict (`strict_types=1`) et les déclarations de type réduisent la surface d'attaque en rendant les injections de type plus difficiles et en forçant des contrats clairs. Cela aide à prévenir des vulnérabilités comme les injections SQL ou XSS en s'assurant que les données sont du type attendu avant traitement.
*   **`readonly` Properties**: Les propriétés `readonly` (PHP 8.1+) garantissent l'immuabilité après l'initialisation, ce qui peut renforcer la sécurité des objets de valeur et prévenir les modifications inattendues.
*   **Enums**: Les Enums offrent un moyen sûr de gérer des états ou des options limitées, évitant les erreurs dues à des chaînes de caractères arbitraires et non validées.

#### Scalabilité

*   **Clarté du Code**: Un code bien typé est plus facile à comprendre, à maintenir et à faire évoluer par une équipe. Cela réduit les coûts de développement et d'intégration à mesure que l'application grandit.
*   **Analyse Statique**: L'utilisation de types permet aux outils d'analyse statique (PHPStan, Psalm) de détecter un grand nombre d'erreurs avant l'exécution, ce qui est crucial pour les grandes bases de code et les équipes importantes.
*   **Contrats d'Interface**: Les interfaces et les types d'intersection permettent de définir des contrats clairs pour les composants, facilitant la substitution et l'extension de fonctionnalités sans introduire de régressions.

### 6. Bonnes Pratiques et Erreurs Courantes

Adopter de bonnes pratiques et comprendre les erreurs courantes est essentiel pour tirer pleinement parti du système de types de PHP.

#### Bonnes Pratiques

*   **Toujours utiliser `declare(strict_types=1);`**: Placez-le au début de chaque fichier PHP pour activer le mode de typage strict. Cela évite les conversions de type implicites inattendues et rend le code plus prévisible.
*   **Déclarer tous les types possibles**: Utilisez les déclarations de type pour les paramètres de fonction, les valeurs de retour, les propriétés de classe et les constantes de classe. Cela agit comme une documentation vivante et permet une validation automatique.
*   **Utiliser les types d'union et d'intersection avec discernement**: Ils sont puissants pour exprimer des contraintes complexes, mais une utilisation excessive peut rendre le code difficile à lire. Préférez des types plus spécifiques lorsque c'est possible.
*   **Favoriser les Enums pour les états fixes**: Pour les ensembles de valeurs discrètes (statuts, rôles, types), les Enums sont plus sûrs et plus expressifs que les constantes de classe ou les chaînes de caractères magiques.
*   **Utiliser `readonly` pour l'immuabilité**: Marquez les propriétés qui ne doivent pas changer après l'initialisation comme `readonly` pour garantir l'intégrité des données.
*   **Exploiter les outils d'analyse statique**: Intégrez PHPStan ou Psalm dans votre pipeline CI/CD. Ils détectent les erreurs de type et les problèmes potentiels bien avant l'exécution, agissant comme un filet de sécurité supplémentaire.
*   **Documentation PHPDoc**: Même avec des déclarations de type complètes, PHPDoc reste utile pour les descriptions, les exemples, et la simulation de génériques.
*   **PSR (PHP Standard Recommendations)**: Suivez les standards de codage (PSR-1, PSR-12) pour la cohérence et la lisibilité du code. Bien que non directement liés aux types, ils contribuent à un environnement de développement sain.

#### Erreurs Courantes

*   **Oublier `declare(strict_types=1);`**: Laisser PHP effectuer des conversions de type implicites peut entraîner des bugs difficiles à diagnostiquer, surtout lorsque des données inattendues sont passées entre des modules.
*   **Abuser de `mixed`**: Bien que `mixed` soit utile dans certains cas (par exemple, pour des fonctions de sérialisation/désérialisation), son utilisation excessive annule les avantages du typage fort et peut masquer des erreurs.
*   **Ne pas valider les entrées externes**: Les déclarations de type protègent l'intégrité interne de votre application, mais ne remplacent pas la validation des données provenant de sources non fiables (requêtes HTTP, bases de données, fichiers).
*   **Confondre `null` et l'absence de type**: Un type `?Type` (nullable) signifie que la variable peut être `Type` ou `null`. L'absence de déclaration de type signifie que la variable peut être de n'importe quel type et que PHP tentera des conversions.
*   **Ignorer les `TypeError`**: Les `TypeError` sont des signaux importants que quelque chose ne va pas avec les types de données. Les ignorer ou les attraper sans traitement approprié peut masquer des problèmes fondamentaux.
*   **Mauvaise utilisation de la variance**: Une compréhension incorrecte de la covariance et de la contravariance peut entraîner des erreurs de type à l'exécution ou des violations de contrat d'interface.

### 7. Recommandations de Production et Observabilité

Pour un déploiement en production, une configuration adéquate et des outils d'observabilité sont essentiels pour garantir la stabilité et les performances.

#### Configuration `php.ini`

*   **`display_errors = Off`**: Ne jamais afficher les erreurs directement aux utilisateurs en production. Utilisez `log_errors = On`.
*   **`log_errors = On`**: Activez la journalisation des erreurs. Configurez `error_log` pour diriger les logs vers un fichier ou un service de journalisation centralisé.
*   **`error_reporting = E_ALL`**: Enregistrez toutes les erreurs, avertissements et notices pour une visibilité maximale sur les problèmes.
*   **`opcache.enable = 1`**: Assurez-vous que Opcache est activé. Configurez `opcache.memory_consumption` et `opcache.max_accelerated_files` en fonction de la taille de votre application.
*   **`opcache.jit = 1235` (ou autre valeur)**: Si vous utilisez PHP 8+, évaluez l'activation du JIT. Les valeurs comme `1235` (profiling) ou `1255` (full JIT) sont courantes. Testez l'impact sur vos charges de travail spécifiques.
*   **`memory_limit`**: Ajustez la limite de mémoire pour éviter les erreurs de mémoire insuffisante, mais ne la définissez pas trop haut pour éviter qu'un script défectueux ne consomme toutes les ressources.
*   **`max_execution_time`**: Définissez un temps d'exécution maximal raisonnable pour éviter les scripts bloqués.

#### Logs et Monitoring

*   **Journalisation Structurée**: Utilisez une bibliothèque de journalisation comme Monolog pour produire des logs structurés (JSON, par exemple). Cela facilite l'analyse par des outils de monitoring.
*   **Collecte de Métriques**: Intégrez des bibliothèques de métriques (par exemple, Prometheus client) pour exposer des données sur les performances de votre application (temps de réponse, erreurs, utilisation de la mémoire).
*   **APM (Application Performance Monitoring)**: Des outils comme New Relic, Datadog, ou Blackfire peuvent fournir une visibilité approfondie sur les performances de votre application PHP, y compris l'analyse des appels de fonction et l'utilisation des ressources.
*   **Gestion Centralisée des Logs**: Utilisez des solutions comme ELK Stack (Elasticsearch, Logstash, Kibana) ou Grafana Loki pour agréger, rechercher et visualiser les logs de toutes vos instances PHP.

#### Conteneurisation (Docker, Kubernetes)

*   **Images PHP Officielles**: Utilisez les images Docker officielles de PHP comme base pour vos conteneurs. Elles sont bien maintenues et optimisées.
*   **Fichiers `Dockerfile` optimisés**: Créez des `Dockerfile` multi-étapes pour réduire la taille des images finales. Installez uniquement les extensions PHP nécessaires.
*   **Gestion des Variables d'Environnement**: Utilisez les variables d'environnement pour la configuration sensible (mots de passe de base de données, clés API) plutôt que de les coder en dur ou de les stocker dans le code source.
*   **Orchestration**: Des plateformes comme Kubernetes facilitent le déploiement, la mise à l'échelle et la gestion des applications PHP conteneurisées, en gérant automatiquement la répartition de charge et la résilience.

### 8. Références Officielles

Pour une compréhension approfondie et les informations les plus à jour, consultez les ressources officielles de PHP et les RFCs (Request for Comments) qui détaillent les évolutions du langage.

*   **Documentation Officielle PHP**: La source la plus fiable pour toutes les informations sur PHP, y compris les variables, les types et le système de types.
    *   [Types PHP](https://www.php.net/manual/fr/language.types.php)
    *   [Déclarations de type](https://www.php.net/manual/fr/language.types.declarations.php)
    *   [Opcache](https://www.php.net/manual/fr/book.opcache.php)
    *   [JIT](https://www.php.net/manual/fr/opcache.jit.php)

*   **RFCs (Request for Comments)**: Les RFCs sont les propositions formelles pour les nouvelles fonctionnalités de PHP. Elles fournissent des détails techniques approfondis sur les décisions de conception.
    *   [Typed Properties 2.0 (PHP 7.4)](https://wiki.php.net/rfc/typed_properties_v2)
    *   [Union Types 2.0 (PHP 8.0)](https://wiki.php.net/rfc/union_types_v2)
    *   [Attributes v2 (PHP 8.0)](https://wiki.php.net/rfc/attributes_v2)
    *   [Enums (PHP 8.1)](https://wiki.php.net/rfc/enumerations)
    *   [Readonly Properties (PHP 8.1)](https://wiki.php.net/rfc/readonly_properties)
    *   [Intersection Types (PHP 8.1)](https://wiki.php.net/rfc/intersection_types)
    *   [Type `never` (PHP 8.1)](https://wiki.php.net/rfc/never_type)

*   **Standards PHP (PSR)**: Les recommandations de la PHP Framework Interop Group (PHP-FIG) pour la standardisation du code PHP.
    *   [PSR-1: Basic Coding Standard](https://www.php-fig.org/psr/psr-1/)
    *   [PSR-12: Extended Coding Style](https://www.php-fig.org/psr/psr-12/)

*   **Outils d'Analyse Statique**: Les sites officiels des outils d'analyse statique pour PHP.
    *   [PHPStan](https://phpstan.org/)
    *   [Psalm](https://psalm.dev/)
