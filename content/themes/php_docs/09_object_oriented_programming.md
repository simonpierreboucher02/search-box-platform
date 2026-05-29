# PHP
## Programmation Orientée Objet

### 1. Vue d'ensemble et Concepts Clés

La **Programmation Orientée Objet (POO)** est un paradigme de programmation qui organise le développement logiciel autour des **objets** plutôt que des fonctions et de la logique. En PHP, la POO est un pilier fondamental pour la création d'applications robustes, maintenables et évolutives. Elle permet de modéliser des entités du monde réel en utilisant des concepts tels que les classes, les objets, l'encapsulation, l'héritage et le polymorphisme.

Un **objet** est une instance d'une **classe**. Une **classe** est un plan ou un modèle qui décrit les propriétés (attributs) et les comportements (méthodes) que les objets de ce type posséderont. Par exemple, une classe `Voiture` pourrait définir des attributs comme `couleur` et `marque`, et des méthodes comme `démarrer()` et `arrêter()`.

L'**encapsulation** est le principe de regrouper les données (attributs) et les méthodes qui opèrent sur ces données au sein d'une seule unité (la classe), tout en cachant les détails d'implémentation à l'extérieur. Cela est généralement réalisé en utilisant des modificateurs de visibilité (`public`, `protected`, `private`) pour contrôler l'accès aux membres de la classe.

L'**héritage** permet à une classe (classe enfant ou sous-classe) d'acquérir les propriétés et les méthodes d'une autre classe (classe parent ou super-classe). Cela favorise la réutilisation du code et établit une relation 
« est-un ». PHP ne supporte pas l'héritage multiple de classes, mais il supporte l'héritage d'interfaces et l'utilisation de traits.

Le **polymorphisme** permet à des objets de différentes classes d'être traités comme des objets d'une classe commune. Cela signifie qu'une même méthode peut avoir des implémentations différentes dans des classes différentes, mais être appelée de manière uniforme. En PHP, le polymorphisme est souvent réalisé via l'héritage et les interfaces.

Les **interfaces** définissent un contrat que les classes doivent respecter. Une classe qui implémente une interface doit fournir une implémentation pour toutes les méthodes déclarées dans cette interface. Les interfaces garantissent une certaine structure et un comportement cohérent entre différentes classes.

Les **traits** sont un mécanisme de réutilisation de code en PHP qui permet à une classe d'utiliser des méthodes définies dans un trait, sans avoir recours à l'héritage. Ils résolvent les limitations de l'héritage simple en permettant une composition horizontale de comportements.

Les **classes abstraites** sont des classes qui ne peuvent pas être instanciées directement. Elles sont conçues pour être héritées par d'autres classes et peuvent contenir des méthodes abstraites (sans implémentation) qui doivent être implémentées par les classes enfants. Elles servent de base commune pour un ensemble de classes liées.

**Tableau 1: Concepts Clés de la POO en PHP**

| Concept         | Description                                                                                                                                                              |
| :-------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Classe**      | Modèle ou plan pour créer des objets, définissant leurs propriétés et comportements.                                                                                     |
| **Objet**       | Instance concrète d'une classe, représentant une entité spécifique.                                                                                                      |
| **Encapsulation** | Regroupement des données et des méthodes au sein d'une classe, contrôlant l'accès aux membres.                                                                           |
| **Héritage**    | Mécanisme permettant à une classe d'acquérir les propriétés et méthodes d'une autre classe, favorisant la réutilisation.                                                 |
| **Polymorphisme** | Capacité d'objets de différentes classes à être traités de manière uniforme via une interface commune ou un héritage.                                                     |
| **Interface**   | Contrat définissant un ensemble de méthodes qu'une classe doit implémenter, garantissant une structure.                                                                 |
| **Trait**       | Mécanisme de réutilisation de code permettant d'ajouter des comportements à une classe sans héritage.                                                                    |
| **Classe Abstraite** | Classe qui ne peut pas être instanciée directement, servant de base pour d'autres classes et pouvant contenir des méthodes abstraites.                                 |

### 2. Fonctionnalités du Langage et Comportement au Runtime

Le moteur Zend, cœur de PHP, gère l'exécution du code, la gestion de la mémoire et le cycle de vie des objets. Comprendre son fonctionnement est crucial pour écrire du code POO performant et sans fuites de mémoire.

#### 2.1. Cycle de Vie des Objets

Le cycle de vie d'un objet en PHP commence par son **instanciation** via l'opérateur `new`. À ce moment, le constructeur (`__construct()`) de la classe est appelé, permettant d'initialiser l'état de l'objet. L'objet réside ensuite en mémoire tant qu'il est référencé. Lorsque toutes les références à un objet sont supprimées ou sortent de portée, l'objet devient éligible à la **collecte de déchets**. Le destructeur (`__destruct()`) est alors appelé, permettant de libérer les ressources externes (fichiers, connexions de base de données) que l'objet aurait pu maintenir.

PHP utilise un mécanisme de **comptage de références** pour la gestion de la mémoire. Chaque fois qu'une variable référence un objet, le compteur de références de cet objet est incrémenté. Lorsqu'une référence est supprimée, le compteur est décrémenté. Si le compteur atteint zéro, l'objet est détruit. Pour gérer les références circulaires, PHP dispose d'un **collecteur de cycles** qui identifie et nettoie les objets qui se référencent mutuellement et qui ne sont plus accessibles depuis le programme principal.

#### 2.2. Gestion de la Mémoire

La gestion de la mémoire en PHP est principalement automatique grâce au comptage de références et au collecteur de cycles. Cependant, il est important de noter que les objets peuvent consommer des quantités significatives de mémoire, surtout s'ils contiennent de grandes structures de données ou des ressources externes. Une mauvaise gestion des références peut entraîner des fuites de mémoire, bien que le collecteur de cycles atténue ce problème pour les références circulaires.

#### 2.3. JIT (Just-In-Time Compiler) en PHP 8+

Avec PHP 8, un **compilateur JIT (Just-In-Time)** a été introduit, offrant des améliorations de performance significatives pour certaines charges de travail. Le JIT compile des parties du code PHP en code machine natif au moment de l'exécution, ce qui peut accélérer les opérations intensives en CPU, comme les calculs mathématiques ou les boucles complexes. Pour les applications web typiques, l'impact du JIT peut être moins prononcé car la plupart du temps est passé à des opérations d'E/S (base de données, réseau). Cependant, pour les applications CLI ou les microservices avec des logiques métier complexes, le JIT peut apporter des gains notables.

Le JIT fonctionne en identifiant les 
parties du code qui sont exécutées fréquemment (hot paths) et en les compilant en code machine. Il existe deux modes JIT : **Tracing JIT** (optimise les séquences d'opérations) et **Function JIT** (optimise des fonctions entières). Le choix du mode et la configuration du JIT peuvent être ajustés via le fichier `php.ini`.

#### 2.4. Visibilité et Accès aux Membres

Les modificateurs de visibilité (`public`, `protected`, `private`) contrôlent l'accès aux propriétés et méthodes des classes :

*   **`public`** : Les membres sont accessibles de partout (à l'intérieur et à l'extérieur de la classe, ainsi que dans les classes héritées).
*   **`protected`** : Les membres sont accessibles à l'intérieur de la classe et dans les classes qui en héritent.
*   **`private`** : Les membres sont accessibles uniquement à l'intérieur de la classe où ils sont définis.

```php
declare(strict_types=1);

class CompteBancaire
{
    private float $solde;

    public function __construct(float $soldeInitial)
    {
        if ($soldeInitial < 0) {
            throw new InvalidArgumentException("Le solde initial ne peut pas être négatif.");
        }
        $this->solde = $soldeInitial;
    }

    public function deposer(float $montant): void
    {
        if ($montant <= 0) {
            throw new InvalidArgumentException("Le montant du dépôt doit être positif.");
        }
        $this->solde += $montant;
    }

    public function retirer(float $montant): void
    {
        if ($montant <= 0) {
            throw new InvalidArgumentException("Le montant du retrait doit être positif.");
        }
        if ($this->solde < $montant) {
            throw new RuntimeException("Fonds insuffisants.");
        }
        $this->solde -= $montant;
    }

    public function getSolde(): float
    {
        return $this->solde;
    }
}

$compte = new CompteBancaire(1000.0);
$compte->deposer(200.0);
// echo $compte->solde; // Erreur: Accès à une propriété privée
echo "Solde actuel : " . $compte->getSolde() . "\n"; // Affiche 1200
```

#### 2.5. Propriétés et Méthodes Statiques

Les propriétés et méthodes statiques appartiennent à la classe elle-même plutôt qu'à une instance spécifique de la classe. Elles sont accessibles directement via le nom de la classe, sans avoir besoin d'instancier un objet. Elles sont utiles pour les utilitaires ou les compteurs qui ne dépendent pas de l'état d'un objet.

```php
declare(strict_types=1);

class UtilitaireMath
{
    public static float $PI = 3.14159;

    public static function cercleCirconference(float $rayon): float
    {
        return 2 * self::$PI * $rayon;
    }

    public static function cercleAire(float $rayon): float
    {
        return self::$PI * $rayon * $rayon;
    }
}

echo "Circonférence d'un cercle de rayon 5 : " . UtilitaireMath::cercleCirconference(5.0) . "\n";
echo "Aire d'un cercle de rayon 5 : " . UtilitaireMath::cercleAire(5.0) . "\n";
```

#### 2.6. Constantes de Classe

Les constantes de classe sont des valeurs fixes qui appartiennent à une classe et ne peuvent pas être modifiées. Elles sont déclarées avec le mot-clé `const` et sont accessibles via le nom de la classe.

```php
declare(strict_types=1);

class StatutCommande
{
    public const EN_ATTENTE = 'en_attente';
    public const TRAITEE = 'traitée';
    public const EXPEDIEE = 'expédiée';
    public const LIVREE = 'livrée';

    public static function estValide(string $statut): bool
    {
        return in_array($statut, [
            self::EN_ATTENTE,
            self::TRAITEE,
            self::EXPEDIEE,
            self::LIVREE
        ], true);
    }
}

echo "Statut par défaut : " . StatutCommande::EN_ATTENTE . "\n";
var_dump(StatutCommande::estValide('traitée')); // true
var_dump(StatutCommande::estValide('annulée')); // false
```

### 3. Cas d'Usage et Workflows Courants

Cette section présente des exemples de code complets, réels et prêts pour la production, illustrant l'application des principes de la POO avec la syntaxe moderne de PHP 8+.

#### 3.1. Promotion de Constructeur et Propriétés `readonly`

La promotion de constructeur (introduite en PHP 8.0) simplifie la déclaration des propriétés de classe en les définissant directement dans la signature du constructeur. Combinée avec le mot-clé `readonly` (PHP 8.1), elle permet de créer des objets immuables, dont les propriétés ne peuvent pas être modifiées après l'initialisation.

```php
declare(strict_types=1);

class Produit
{
    public function __construct(
        public readonly string $nom,
        public readonly float $prix,
        public readonly string $devise = 'EUR'
    ) {}

    public function getPrixFormate(): string
    {
        return sprintf('%.2f %s', $this->prix, $this->devise);
    }
}

$livre = new Produit(nom: 'Le Seigneur des Anneaux', prix: 25.99);
echo $livre->nom . ' : ' . $livre->getPrixFormate() . "\n";

// $livre->prix = 30.00; // Erreur fatale: Cannot modify readonly property Produit::$prix

class PanierItem
{
    public function __construct(
        public readonly Produit $produit,
        public readonly int $quantite
    ) {
        if ($quantite <= 0) {
            throw new InvalidArgumentException('La quantité doit être supérieure à zéro.');
        }
    }

    public function getTotal(): float
    {
        return $this->produit->prix * $this->quantite;
    }
}

$item = new PanierItem(produit: $livre, quantite: 2);
echo 'Total pour ' . $item->quantite . 'x ' . $item->produit->nom . ' : ' . $item->getTotal() . "\n";
```

#### 3.2. Enums (Énumérations)

Les énumérations (Enums), introduites en PHP 8.1, permettent de définir un ensemble fini de cas nommés. Elles améliorent la lisibilité et la sécurité du code en remplaçant les constantes magiques par des types de données explicites.

```php
declare(strict_types=1);

enum StatutCommande: string
{
    case EN_ATTENTE = 'pending';
    case TRAITEE = 'processed';
    case EXPEDIEE = 'shipped';
    case LIVREE = 'delivered';

    public function estFinal(): bool
    {
        return match ($this) {
            self::LIVREE => true,
            default => false,
        };
    }
}

function traiterCommande(StatutCommande $statut): void
{
    echo "Traitement de la commande avec le statut : " . $statut->value . "\n";
    if ($statut->estFinal()) {
        echo "La commande est dans un état final.\n";
    } else {
        echo "La commande est toujours en cours de traitement.\n";
    }
}

traiterCommande(StatutCommande::EN_ATTENTE);
traiterCommande(StatutCommande::LIVREE);

// Accès aux valeurs via le nom de cas
echo "Statut expédié : " . StatutCommande::EXPEDIEE->value . "\n";

// Création à partir d'une valeur string
$statutDepuisString = StatutCommande::from('shipped');
var_dump($statutDepuisString === StatutCommande::EXPEDIEE); // true
```

#### 3.3. Attributs (Annotations)

Les attributs (introduits en PHP 8.0) fournissent un moyen de joindre des métadonnées structurées et déclaratives aux classes, méthodes, fonctions, propriétés, constantes de classe et paramètres. Ils sont souvent utilisés par les frameworks pour la configuration ou la validation.

```php
declare(strict_types=1);

#[Attribute(Attribute::TARGET_PROPERTY)]
class ValideLongueur
{
    public function __construct(
        public readonly int $min,
        public readonly int $max
    ) {}
}

class Utilisateur
{
    #[ValideLongueur(min: 3, max: 50)]
    public string $nomUtilisateur;

    #[ValideLongueur(min: 8, max: 255)]
    public string $motDePasse;

    public function __construct(string $nomUtilisateur, string $motDePasse)
    {
        $this->nomUtilisateur = $nomUtilisateur;
        $this->motDePasse = $motDePasse;
    }
}

// Exemple d'utilisation (un framework pourrait lire ces attributs via la Reflection API)
$reflectionClass = new ReflectionClass(Utilisateur::class);
foreach ($reflectionClass->getProperties() as $property) {
    $attributes = $property->getAttributes(ValideLongueur::class);
    foreach ($attributes as $attribute) {
        $instance = $attribute->newInstance();
        echo sprintf(
            "Propriété '%s' a une longueur valide entre %d et %d.\n",
            $property->getName(),
            $instance->min,
            $instance->max
        );
    }
}
```

#### 3.4. Types d'Intersection

Les types d'intersection (introduits en PHP 8.1) permettent de spécifier qu'une variable doit satisfaire *toutes* les déclarations de type données. C'est l'équivalent d'un `AND` logique entre les types, contrairement aux types d'union qui sont un `OR` logique.

```php
declare(strict_types=1);

interface LoggerInterface
{
    public function log(string $message): void;
}

interface AuthenticatorInterface
{
    public function authenticate(string $user, string $password): bool;
}

class ServiceSecurise implements LoggerInterface, AuthenticatorInterface
{
    public function log(string $message): void
    {
        echo "LOG: " . $message . "\n";
    }

    public function authenticate(string $user, string $password): bool
    {
        echo "Authentification de l'utilisateur '" . $user . "'...\n";
        return $user === 'admin' && $password === 'password';
    }
}

function executerOperationSecurisee(LoggerInterface&AuthenticatorInterface $service): void
{
    if ($service->authenticate('admin', 'password')) {
        $service->log('Opération sécurisée exécutée avec succès.');
    } else {
        $service->log('Échec de l\'authentification pour l\'opération sécurisée.');
    }
}

$service = new ServiceSecurise();
executerOperationSecurisee($service);
```

#### 3.5. Expression `match`

L'expression `match` (introduite en PHP 8.0) est une alternative plus concise et plus sûre à l'instruction `switch` pour les comparaisons strictes. Elle supporte les expressions et retourne une valeur, ce qui la rend très utile pour les affectations conditionnelles.

```php
declare(strict_types=1);

enum JourSemaine: string
{
    case LUNDI = 'lundi';
    case MARDI = 'mardi';
    case MERCREDI = 'mercredi';
    case JEUDI = 'jeudi';
    case VENDREDI = 'vendredi';
    case SAMEDI = 'samedi';
    case DIMANCHE = 'dimanche';
}

function getTypeJour(JourSemaine $jour): string
{
    return match ($jour) {
        JourSemaine::SAMEDI, JourSemaine::DIMANCHE => 'Week-end',
        JourSemaine::LUNDI, JourSemaine::MARDI, JourSemaine::MERCREDI, JourSemaine::JEUDI, JourSemaine::VENDREDI => 'Jour de semaine',
    };
}

echo "Lundi est un : " . getTypeJour(JourSemaine::LUNDI) . "\n";
echo "Samedi est un : " . getTypeJour(JourSemaine::SAMEDI) . "\n";

// L'expression match peut aussi retourner des valeurs plus complexes
function getMessageBienvenue(string $role): string
{
    return match ($role) {
        'admin' => 'Bienvenue, administrateur !',
        'editeur' => 'Bonjour, éditeur de contenu.',
        'visiteur' => 'Salut, visiteur !',
        default => 'Bienvenue sur notre site.',
    };
}

echo getMessageBienvenue('admin') . "\n";
echo getMessageBienvenue('guest') . "\n";
```

#### 3.6. Interfaces et Implémentations Multiples

Les interfaces définissent un contrat que les classes doivent respecter. Une classe peut implémenter plusieurs interfaces, ce qui permet de combiner différents comportements sans les contraintes de l'héritage multiple.

```php
declare(strict_types=1);

interface Stockable
{
    public function getQuantiteStock(): int;
    public function ajouterStock(int $quantite): void;
    public function retirerStock(int $quantite): void;
}

interface Vendable
{
    public function getPrix(): float;
    public function vendre(int $quantite): void;
}

class Livre implements Stockable, Vendable
{
    private int $quantiteStock;
    private float $prix;

    public function __construct(int $quantiteStock, float $prix)
    {
        if ($quantiteStock < 0 || $prix < 0) {
            throw new InvalidArgumentException("La quantité en stock et le prix ne peuvent pas être négatifs.");
        }
        $this->quantiteStock = $quantiteStock;
        $this->prix = $prix;
    }

    public function getQuantiteStock(): int
    {
        return $this->quantiteStock;
    }

    public function ajouterStock(int $quantite): void
    {
        if ($quantite <= 0) {
            throw new InvalidArgumentException("La quantité à ajouter doit être positive.");
        }
        $this->quantiteStock += $quantite;
    }

    public function retirerStock(int $quantite): void
    {
        if ($quantite <= 0) {
            throw new InvalidArgumentException("La quantité à retirer doit être positive.");
        }
        if ($this->quantiteStock < $quantite) {
            throw new RuntimeException("Stock insuffisant.");
        }
        $this->quantiteStock -= $quantite;
    }

    public function getPrix(): float
    {
        return $this->prix;
    }

    public function vendre(int $quantite): void
    {
        $this->retirerStock($quantite);
        echo "Vente de " . $quantite . " livres effectuée. Nouveau stock : " . $this->getQuantiteStock() . "\n";
    }
}

$monLivre = new Livre(quantiteStock: 100, prix: 15.50);
echo "Stock initial : " . $monLivre->getQuantiteStock() . "\n";
$monLivre->vendre(10);
$monLivre->ajouterStock(50);
echo "Stock après ajout : " . $monLivre->getQuantiteStock() . "\n";
#### 3.7. Classes Anonymes

Les classes anonymes (introduites en PHP 7.0) permettent de créer des objets simples et à usage unique sans avoir à définir une classe formelle. Elles sont particulièrement utiles pour implémenter des interfaces ou étendre des classes abstraites pour des besoins spécifiques et locaux.

```php
declare(strict_types=1);

interface Logger
{
    public function log(string $message): void;
}

class Application
{
    private Logger $logger;

    public function __construct(Logger $logger)
    {
        $this->logger = $logger;
    }

    public function run(): void
    {
        $this->logger->log("L'application a démarré.");
        // ... logique de l'application ...
        $this->logger->log("L'application s'est terminée.");
    }
}

$app = new Application(new class implements Logger {
    public function log(string $message): void
    {
        echo "[ANONYMOUS_LOGGER] " . $message . "\n";
    }
});

$app->run();
```

#### 3.8. Design Pattern Factory (Fabrique)

Le design pattern **Factory** (Fabrique) est un pattern de création qui fournit une interface pour créer des objets dans une super-classe, mais permet aux sous-classes de modifier le type d'objets qui seront créés. Cela favorise la flexibilité et la modularité du code en découplant la création d'objets de leur utilisation.

```php
declare(strict_types=1);

interface Transport
{
    public function livrer(): string;
}

class Camion implements Transport
{
    public function livrer(): string
    {
        return "Livraison par camion sur route.";
    }
}

class Bateau implements Transport
{
    public function livrer(): string
    {
        return "Livraison par bateau sur mer.";
    }
}

abstract class Logistique
{
    abstract public function creerTransport(): Transport;

    public function planifierLivraison(): string
    {
        $transport = $this->creerTransport();
        return "Logistique: " . $transport->livrer();
    }
}

class LogistiqueRoutiere extends Logistique
{
    public function creerTransport(): Transport
    {
        return new Camion();
    }
}

class LogistiqueMaritime extends Logistique
{
    public function creerTransport(): Transport
    {
        return new Bateau();
    }
}

$logistiqueRoutiere = new LogistiqueRoutiere();
echo $logistiqueRoutiere->planifierLivraison() . "\n";

$logistiqueMaritime = new LogistiqueMaritime();
echo $logistiqueMaritime->planifierLivraison() . "\n";
```

### 4. Techniques Avancées

Cette section explore des fonctionnalités avancées de la POO en PHP, des patterns d'architecture et des intégrations complexes qui permettent de construire des applications sophistiquées et maintenables.

#### 4.1. Injection de Dépendances (DI) et Conteneurs de DI

L'**Injection de Dépendances (DI)** est un pattern de conception qui permet de gérer les dépendances entre les objets. Au lieu qu'un objet crée ses propres dépendances, celles-ci lui sont fournies (injectées) de l'extérieur. Cela favorise le découplage, la testabilité et la flexibilité du code.

Un **Conteneur d'Injection de Dépendances (DIC)** est un outil qui automatise la gestion des dépendances. Il est responsable de la création des objets et de l'injection de leurs dépendances. Les frameworks PHP modernes (Symfony, Laravel) intègrent des DIC robustes.

```php
declare(strict_types=1);

interface DatabaseConnection
{
    public function query(string $sql): array;
}

class MySqlConnection implements DatabaseConnection
{
    public function query(string $sql): array
    {
        echo "Exécution de la requête MySQL: " . $sql . "\n";
        return [['id' => 1, 'name' => 'Test']]; // Données fictives
    }
}

class UserService
{
    private DatabaseConnection $dbConnection;

    // Injection de dépendances via le constructeur
    public function __construct(DatabaseConnection $dbConnection)
    {
        $this->dbConnection = $dbConnection;
    }

    public function getUsers(): array
    {
        return $this->dbConnection->query("SELECT * FROM users");
    }
}

// Sans conteneur de DI, on instancie manuellement
$mysqlConnection = new MySqlConnection();
$userService = new UserService($mysqlConnection);
print_r($userService->getUsers());

// Avec un conteneur de DI (conceptuel)
// $container->set(DatabaseConnection::class, MySqlConnection::class);
// $container->set(UserService::class, function($container) {
//     return new UserService($container->get(DatabaseConnection::class));
// });
// $userService = $container->get(UserService::class);
```

#### 4.2. Design Patterns (Stratégie, Observateur, Décorateur)

Les **Design Patterns** sont des solutions réutilisables à des problèmes courants de conception logicielle. En POO, ils offrent des approches éprouvées pour structurer le code et résoudre des défis architecturaux.

##### 4.2.1. Pattern Stratégie

Le pattern **Stratégie** permet de définir une famille d'algorithmes, d'encapsuler chacun d'eux et de les rendre interchangeables. La stratégie permet à l'algorithme de varier indépendamment des clients qui l'utilisent.

```php
declare(strict_types=1);

interface PaymentStrategy
{
    public function pay(float $amount): bool;
}

class CreditCardPayment implements PaymentStrategy
{
    public function pay(float $amount): bool
    {
        echo "Paiement de " . $amount . " EUR par carte de crédit.\n";
        // Logique de traitement du paiement par carte de crédit
        return true;
    }
}

class PaypalPayment implements PaymentStrategy
{
    public function pay(float $amount): bool
    {
        echo "Paiement de " . $amount . " EUR par PayPal.\n";
        // Logique de traitement du paiement par PayPal
        return true;
    }
}

class Order
{
    private PaymentStrategy $paymentStrategy;

    public function setPaymentStrategy(PaymentStrategy $strategy): void
    {
        $this->paymentStrategy = $strategy;
    }

    public function processOrder(float $amount): bool
    {
        return $this->paymentStrategy->pay($amount);
    }
}

$order = new Order();

$order->setPaymentStrategy(new CreditCardPayment());
$order->processOrder(100.50);

$order->setPaymentStrategy(new PaypalPayment());
$order->processOrder(50.00);
```

##### 4.2.2. Pattern Observateur

Le pattern **Observateur** (Observer) définit une dépendance un-à-plusieurs entre des objets, de sorte que lorsqu'un objet change d'état, tous ses dépendants sont avertis et mis à jour automatiquement. C'est la base de nombreux systèmes d'événements.

```php
declare(strict_types=1);

interface Observer
{
    public function update(Subject $subject): void;
}

interface Subject
{
    public function attach(Observer $observer): void;
    public function detach(Observer $observer): void;
    public function notify(): void;
}

class Product implements Subject
{
    private array $observers = [];
    private string $name;
    private float $price;

    public function __construct(string $name, float $price)
    {
        $this->name = $name;
        $this->price = $price;
    }

    public function attach(Observer $observer): void
    {
        $this->observers[] = $observer;
    }

    public function detach(Observer $observer): void
    {
        foreach ($this->observers as $key => $obs) {
            if ($obs === $observer) {
                unset($this->observers[$key]);
                return;
            }
            
        }
    }

    public function notify(): void
    {
        foreach ($this->observers as $observer) {
            $observer->update($this);
        }
    }

    public function setPrice(float $newPrice): void
    {
        if ($this->price !== $newPrice) {
            $this->price = $newPrice;
            $this->notify(); // Notifie les observateurs du changement de prix
        }
    }

    public function getPrice(): float
    {
        return $this->price;
    }

    public function getName(): string
    {
        return $this->name;
    }
}

class PriceDisplay implements Observer
{
    public function update(Subject $subject): void
    {
        if ($subject instanceof Product) {
            echo "Affichage du prix: Le prix de " . $subject->getName() . " a changé à " . $subject->getPrice() . " EUR.\n";
        }
    }
}

class EmailNotifier implements Observer
{
    public function update(Subject $subject): void
    {
        if ($subject instanceof Product) {
            echo "Notification par email: Le prix de " . $subject->getName() . " est maintenant de " . $subject->getPrice() . " EUR.\n";
        }
    }
}

$product = new Product("Ordinateur Portable", 1200.00);

$priceDisplay = new PriceDisplay();
$emailNotifier = new EmailNotifier();

$product->attach($priceDisplay);
$product->attach($emailNotifier);

$product->setPrice(1150.00); // Les observateurs sont notifiés
$product->setPrice(1150.00); // Pas de notification si le prix ne change pas

$product->detach($emailNotifier);
$product->setPrice(1100.00); // Seul PriceDisplay est notifié
```

##### 4.2.3. Pattern Décorateur

Le pattern **Décorateur** permet d'ajouter dynamiquement de nouvelles responsabilités à un objet. Il offre une alternative flexible à l'héritage pour étendre les fonctionnalités.

```php
declare(strict_types=1);

interface Coffee
{
    public function getCost(): float;
    public function getDescription(): string;
}

class SimpleCoffee implements Coffee
{
    public function getCost(): float
    {
        return 5.0;
    }

    public function getDescription(): string
    {
        return "Café simple";
    }
}

abstract class CoffeeDecorator implements Coffee
{
    protected Coffee $coffee;

    public function __construct(Coffee $coffee)
    {
        $this->coffee = $coffee;
    }

    abstract public function getCost(): float;
    abstract public function getDescription(): string;
}

class MilkDecorator extends CoffeeDecorator
{
    public function getCost(): float
    {
        return $this->coffee->getCost() + 1.5;
    }

    public function getDescription(): string
    {
        return $this->coffee->getDescription() . ", avec du lait";
    }
}

class SugarDecorator extends CoffeeDecorator
{
    public function getCost(): float
    {
        return $this->coffee->getCost() + 0.5;
    }

    public function getDescription(): string
    {
        return $this->coffee->getDescription() . ", avec du sucre";
    }
}

$coffee = new SimpleCoffee();
echo $coffee->getDescription() . ": " . $coffee->getCost() . " EUR\n";

$coffeeWithMilk = new MilkDecorator($coffee);
echo $coffeeWithMilk->getDescription() . ": " . $coffeeWithMilk->getCost() . " EUR\n";

$coffeeWithMilkAndSugar = new SugarDecorator($coffeeWithMilk);
echo $coffeeWithMilkAndSugar->getDescription() . ": " . $coffeeWithMilkAndSugar->getCost() . " EUR\n";
```

#### 4.3. Réflexion (Reflection API)

L'**API de Réflexion** de PHP permet d'examiner ou de modifier la structure d'une classe, d'une interface, d'une fonction, d'une méthode ou d'une propriété au moment de l'exécution. Elle est souvent utilisée par les frameworks pour l'auto-configuration, l'introspection et la manipulation dynamique du code.

```php
declare(strict_types=1);

class MyClass
{
    public const MY_CONSTANT = 'une valeur constante';

    public string $publicProperty = 'propriété publique';
    protected int $protectedProperty = 123;
    private bool $privateProperty = true;

    public function __construct(string $arg1, int $arg2) {}

    public function publicMethod(string $param1): void
    {
        echo "Méthode publique appelée avec: " . $param1 . "\n";
    }

    protected function protectedMethod(): void {}
    private function privateMethod(): void {}
}

$reflectionClass = new ReflectionClass(MyClass::class);

echo "Nom de la classe: " . $reflectionClass->getName() . "\n";

echo "\nConstantes:\n";
foreach ($reflectionClass->getConstants() as $name => $value) {
    echo "- " . $name . ": " . $value . "\n";
}

echo "\nPropriétés:\n";
foreach ($reflectionClass->getProperties() as $property) {
    echo "- " . $property->getName() . " (Visibilité: " . (
        $property->isPublic() ? 'public' :
        ($property->isProtected() ? 'protected' : 'private')
    ) . ")\n";
}

echo "\nMéthodes:\n";
foreach ($reflectionClass->getMethods() as $method) {
    echo "- " . $method->getName() . " (Visibilité: " . (
        $method->isPublic() ? 'public' :
        ($method->isProtected() ? 'protected' : 'private')
    ) . ")\n";
}

// Accéder aux paramètres du constructeur
$constructor = $reflectionClass->getConstructor();
if ($constructor) {
    echo "\nParamètres du constructeur:\n";
    foreach ($constructor->getParameters() as $parameter) {
        echo "- " . $parameter->getName() . " (Type: " . ($parameter->getType() ? $parameter->getType()->getName() : 'mixed') . ")\n";
    }
}

// Instancier un objet via la réflexion
$instance = $reflectionClass->newInstanceArgs(['valeur1', 42]);
$instance->publicMethod('test');

// Accéder et modifier une propriété privée (à utiliser avec prudence)
$privateProperty = $reflectionClass->getProperty('privateProperty');
$privateProperty->setAccessible(true);
$privateProperty->setValue($instance, false);
var_dump($privateProperty->getValue($instance));
```

#### 4.4. Générateurs (Generators)

Les **générateurs** permettent d'implémenter des itérateurs de manière simple et efficace, sans avoir à créer une classe qui implémente l'interface `Iterator`. Ils sont particulièrement utiles pour traiter de grandes collections de données sans charger toute la collection en mémoire.

```php
declare(strict_types=1);

function generateRange(int $start, int $end): Generator
{
    for ($i = $start; $i <= $end; $i++) {
        yield $i;
    }
}

echo "\nUtilisation d'un générateur pour une plage de nombres:\n";
foreach (generateRange(1, 5) as $number) {
    echo $number . " ";
}
echo "\n";

function readFileByLine(string $filePath): Generator
{
    $file = fopen($filePath, 'r');
    if (!$file) {
        throw new RuntimeException("Impossible d'ouvrir le fichier: " . $filePath);
    }

    while (!feof($file)) {
        $line = fgets($file);
        if ($line !== false) {
            yield trim($line);
        }
    }
    fclose($file);
}

// Créer un fichier temporaire pour l'exemple
file_put_contents('temp_file.txt', "Ligne 1\nLigne 2\nLigne 3\n");

echo "\nLecture d'un fichier ligne par ligne avec un générateur:\n";
try {
    foreach (readFileByLine('temp_file.txt') as $line) {
        echo "- " . $line . "\n";
    }
} catch (RuntimeException $e) {
    echo "Erreur: " . $e->getMessage() . "\n";
}

unlink('temp_file.txt'); // Supprimer le fichier temporaire
```

#### 4.5. Attributs et Intégration avec les Frameworks

Les attributs, bien que puissants en eux-mêmes, trouvent leur pleine utilité lorsqu'ils sont intégrés dans des frameworks. Ils permettent de configurer des routes, de valider des données, de définir des permissions, etc., de manière déclarative.

Par exemple, dans Symfony, vous pouvez définir des routes et des exigences de validation directement sur les méthodes de contrôleur en utilisant des attributs:

```php
declare(strict_types=1);

use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Validator\Constraints as Assert;

class ProductController
{
    #[Route('/products/{id}', methods: ['GET'])]
    public function show(int $id): Response
    {
        // ... logique pour afficher un produit ...
        return new Response('Affichage du produit ' . $id);
    }

    #[Route('/products', methods: ['POST'])]
    public function create(
        #[Assert\NotBlank]
        #[Assert\Length(min: 3, max: 255)]
        string $name,
        #[Assert\PositiveOrZero]
        float $price
    ): Response
    {
        // ... logique pour créer un produit ...
        return new Response(sprintf('Produit %s créé avec un prix de %.2f', $name, $price));
    }
}
```

Ce type d'intégration réduit le besoin de fichiers de configuration externes et rend le code plus expressif et plus facile à comprendre.
### 5. Considérations de Performance, Sécurité et Scalabilité

L'application des principes de la POO en PHP doit s'accompagner d'une attention particulière aux aspects de performance, de sécurité et de scalabilité pour garantir des systèmes robustes et efficaces.

#### 5.1. Performance

L'optimisation des performances en PHP est cruciale, surtout pour les applications orientées objet qui peuvent introduire une certaine surcharge due à l'abstraction. Plusieurs techniques et outils peuvent être utilisés :

*   **Opcache** : L'extension Opcache de PHP met en cache le bytecode précompilé des scripts PHP en mémoire partagée. Cela élimine la nécessité de recompiler les scripts à chaque requête, réduisant considérablement le temps de traitement. Il est essentiel d'activer et de configurer Opcache en production.

    ```ini
    ; php.ini configuration for Opcache
    opcache.enable=1
    opcache.memory_consumption=128 ; Mo
    opcache.interned_strings_buffer=8 ; Mo
    opcache.max_accelerated_files=10000
    opcache.revalidate_freq=0 ; 0 pour la production (ne pas vérifier les horodatages)
    opcache.validate_timestamps=0 ; Désactiver en production pour de meilleures performances
    ```

*   **JIT (Just-In-Time Compiler)** : Introduit en PHP 8, le JIT peut améliorer les performances des applications intensives en CPU en compilant le bytecode en code machine natif. Bien que son impact sur les applications web typiques puisse être limité, il est bénéfique pour les tâches de calcul lourd ou les microservices.

    ```ini
    ; php.ini configuration for JIT (PHP 8+)
    opcache.jit_buffer_size=100M ; Allouer de la mémoire pour le JIT
    opcache.jit=1255 ; Mode de compilation agressif (peut varier selon les besoins)
    ```

*   **Mise en Cache (Caching)** : Utiliser des systèmes de cache pour les données fréquemment accédées ou les résultats de calculs coûteux. Des outils comme Redis ou Memcached peuvent stocker des objets sérialisés, des résultats de requêtes de base de données ou des fragments de pages HTML. Les frameworks POO offrent souvent des intégrations faciles avec ces systèmes.

*   **Optimisation du Code POO** : Bien que la POO favorise la modularité, une utilisation excessive d'objets ou une hiérarchie de classes trop profonde peut entraîner une surcharge. Il est important de concevoir des classes efficaces, d'éviter les boucles inutiles et d'optimiser les algorithmes. L'utilisation de `final` pour les classes et méthodes qui ne sont pas destinées à être étendues ou surchargées peut permettre au moteur PHP d'effectuer des optimisations.

#### 5.2. Sécurité

La sécurité est primordiale dans toute application PHP, et la POO peut aider à structurer le code de manière à réduire les vulnérabilités. Voici des considérations clés :

*   **OWASP Top 10** : Se familiariser avec les dix principales vulnérabilités de sécurité identifiées par l'OWASP (Open Web Application Security Project) est un point de départ essentiel. Les applications POO doivent être conçues pour prévenir ces attaques.

*   **Injection SQL** : Utiliser des requêtes préparées avec des paramètres liés via PDO ou des ORM (Object-Relational Mappers) pour prévenir les injections SQL. Ne jamais concaténer directement les entrées utilisateur dans les requêtes SQL.

    ```php
    declare(strict_types=1);

    class UserRepository
    {
        private PDO $pdo;

        public function __construct(PDO $pdo)
        {
            $this->pdo = $pdo;
        }

        public function findUserById(int $id): ?array
        {
            $stmt = $this->pdo->prepare("SELECT * FROM users WHERE id = :id");
            $stmt->bindParam(":id", $id, PDO::PARAM_INT);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return $result ?: null;
        }
    }

    // Exemple d'utilisation (nécessite une instance PDO configurée)
    // $pdo = new PDO("mysql:host=localhost;dbname=test", "user", "password");
    // $userRepo = new UserRepository($pdo);
    // $user = $userRepo->findUserById(1);
    // if ($user) {
    //     echo "Utilisateur trouvé: " . $user["name"] . "\n";
    // }
    ```

*   **Protection CSRF (Cross-Site Request Forgery)** : Implémenter des jetons CSRF pour toutes les requêtes qui modifient l'état de l'application (POST, PUT, DELETE). Les frameworks PHP fournissent généralement des mécanismes intégrés pour cela.

*   **Protection XSS (Cross-Site Scripting)** : Toujours échapper les sorties utilisateur avant de les afficher dans le navigateur pour prévenir les attaques XSS. Utiliser `htmlspecialchars()` ou les fonctions d'échappement fournies par les moteurs de templates.

*   **Gestion des Sessions** : Configurer correctement les sessions PHP (durée de vie, `httponly`, `secure`, `samesite`) et régénérer l'ID de session après l'authentification pour prévenir la fixation de session.

*   **Validation des Entrées** : Valider et filtrer toutes les entrées utilisateur (formulaires, URL, en-têtes) côté serveur. Ne jamais faire confiance aux données provenant du client.

*   **Principes de Moindre Privilège** : Les objets et les processus ne devraient avoir que les permissions nécessaires pour accomplir leur tâche. Cela limite l'impact d'une éventuelle compromission.

#### 5.3. Scalabilité

La scalabilité d'une application POO en PHP implique sa capacité à gérer une charge croissante d'utilisateurs et de données. Voici des stratégies clés :

*   **Architecture sans État (Stateless)** : Concevoir des applications où chaque requête est traitée indépendamment des requêtes précédentes. Cela facilite la mise à l'échelle horizontale en ajoutant de nouveaux serveurs web.

*   **Mise en Cluster et Équilibrage de Charge** : Utiliser des équilibreurs de charge (load balancers) pour distribuer le trafic entre plusieurs serveurs PHP. Cela répartit la charge et assure la haute disponibilité.

*   **Bases de Données Scalables** : Choisir des solutions de base de données adaptées à la scalabilité (ex: réplication, sharding, bases de données NoSQL pour certains cas d'usage). Optimiser les requêtes et les index.

*   **Files d'Attente de Messages (Message Queues)** : Décharger les tâches longues ou intensives en ressources (envoi d'emails, traitement d'images) vers des files d'attente (ex: RabbitMQ, Apache Kafka). Des workers PHP peuvent traiter ces tâches en arrière-plan, évitant de bloquer les requêtes web.

*   **Microservices** : Pour les applications très complexes, adopter une architecture de microservices peut améliorer la scalabilité en décomposant l'application en services plus petits et indépendants qui peuvent être développés, déployés et mis à l'échelle séparément. La POO est un excellent paradigme pour concevoir ces services.

*   **Optimisation des Ressources** : Minimiser l'utilisation de la mémoire et du CPU par requête. Cela inclut l'optimisation du code, l'utilisation efficace des structures de données et la libération des ressources inutilisées. Les outils de profilage (Xdebug, Blackfire) sont essentiels pour identifier les goulots d'étranglement.
### 6. Bonnes Pratiques et Erreurs Courantes

Adopter de bonnes pratiques de programmation orientée objet en PHP est essentiel pour écrire du code propre, maintenable, évolutif et collaboratif. Éviter les erreurs courantes permet de prévenir les problèmes de performance, de sécurité et de stabilité.

#### 6.1. Principes SOLID

Les principes **SOLID** sont un ensemble de cinq principes de conception logicielle qui visent à rendre les conceptions orientées objet plus compréhensibles, flexibles et maintenables. Ils sont largement reconnus comme des fondations pour une bonne architecture POO.

*   **S - Single Responsibility Principle (SRP)** : Une classe ne devrait avoir qu'une seule raison de changer, c'est-à-dire qu'elle ne devrait avoir qu'une seule responsabilité. Cela favorise le découplage et la cohésion.

*   **O - Open/Closed Principle (OCP)** : Les entités logicielles (classes, modules, fonctions, etc.) devraient être ouvertes à l'extension, mais fermées à la modification. Cela signifie que le comportement d'une entité peut être étendu sans modifier son code source.

*   **L - Liskov Substitution Principle (LSP)** : Les objets d'un programme devraient pouvoir être remplacés par des instances de leurs sous-types sans altérer la justesse du programme. En d'autres termes, si `S` est un sous-type de `T`, alors les objets de type `T` peuvent être remplacés par des objets de type `S` sans casser le programme.

*   **I - Interface Segregation Principle (ISP)** : Les clients ne devraient pas être forcés de dépendre d'interfaces qu'ils n'utilisent pas. Il est préférable d'avoir de nombreuses interfaces spécifiques plutôt qu'une seule interface générale.

*   **D - Dependency Inversion Principle (DIP)** : Les modules de haut niveau ne devraient pas dépendre des modules de bas niveau. Les deux devraient dépendre d'abstractions. Les abstractions ne devraient pas dépendre des détails. Les détails devraient dépendre des abstractions. Cela est souvent réalisé par l'injection de dépendances.

#### 6.2. Standards de Codage (PSR)

Les **PSR (PHP Standard Recommendations)** sont des recommandations de codage publiées par le PHP Framework Interop Group (PHP-FIG). Elles visent à promouvoir l'interopérabilité et la cohérence du code PHP. Adopter les PSR est une bonne pratique essentielle pour tout projet PHP moderne.

*   **PSR-1: Basic Coding Standard** : Règles de base pour le codage, comme les balises PHP, l'encodage, les constantes de classe, les propriétés et les méthodes.
*   **PSR-2: Coding Style Guide** (déprécié au profit de PSR-12) : Guide de style de codage détaillé.
*   **PSR-4: Autoloader** : Spécification pour l'autoloading des classes, permettant de charger automatiquement les classes sans `require` ou `include` manuel.
*   **PSR-12: Extended Coding Style** : Remplacement de PSR-2, fournissant un guide de style de codage étendu et plus moderne.
*   **PSR-14: Event Dispatcher** : Standard pour les systèmes de dispatch d'événements.
*   **PSR-15: HTTP Handlers** : Standard pour les gestionnaires de requêtes HTTP.
*   **PSR-17: HTTP Factories** : Standard pour les fabriques d'objets HTTP.
*   **PSR-18: HTTP Client** : Standard pour les clients HTTP.

L'utilisation d'outils comme PHP_CodeSniffer ou PHP-CS-Fixer permet d'automatiser la vérification et la correction du respect de ces standards.

#### 6.3. Erreurs Courantes à Éviter

*   **God Object (Objet Dieu)** : Une classe qui connaît ou fait trop de choses. Cela viole le SRP et rend la classe difficile à maintenir et à tester. Il est préférable de décomposer les responsabilités en classes plus petites et plus spécifiques.

*   **Héritage Abusif** : Utiliser l'héritage pour la réutilisation de code là où la composition serait plus appropriée. L'héritage crée un couplage fort et peut conduire à des hiérarchies de classes rigides. Préférer la composition (`has-a`) à l'héritage (`is-a`) lorsque c'est possible.

*   **Ignorer les Exceptions** : Ne pas gérer les exceptions de manière appropriée peut masquer des erreurs critiques et rendre le débogage difficile. Toujours capturer les exceptions pertinentes et les gérer ou les relancer de manière significative.

*   **Dépendances Fortes (Tight Coupling)** : Des classes fortement couplées sont difficiles à tester et à modifier indépendamment. Utiliser l'injection de dépendances et les interfaces pour réduire le couplage et favoriser le découplage.

*   **Manque de Typage Fort** : En PHP, le typage fort (`declare(strict_types=1);`, déclarations de type pour les propriétés, arguments et retours) améliore la lisibilité, la robustesse et permet aux IDE de fournir une meilleure assistance. Ne pas l'utiliser est une occasion manquée de prévenir de nombreuses erreurs.

*   **Surcharge de Méthodes Magiques** : Abuser des méthodes magiques (`__get`, `__set`, `__call`, etc.) peut rendre le code difficile à comprendre et à déboguer. Les utiliser avec parcimonie et uniquement lorsque leur bénéfice est clair.

*   **Mauvaise Gestion de la Visibilité** : Rendre toutes les propriétés `public` viole le principe d'encapsulation. Utiliser `private` ou `protected` pour les propriétés et méthodes internes à la classe, et `public` uniquement pour l'interface publique de la classe.

*   **Ne pas Utiliser les Outils Modernes** : Ignorer les fonctionnalités de PHP 8+ (Enums, Attributs, `readonly`, promotion de constructeur, `match`) c'est se priver d'améliorations significatives en termes de lisibilité, de sécurité et de concision du code.

**Tableau 2: Bonnes Pratiques et Erreurs Courantes en POO PHP**

| Catégorie        | Bonne Pratique                                     | Erreur Courante                                                              |
| :--------------- | :------------------------------------------------- | :--------------------------------------------------------------------------- |
| **Conception**   | Appliquer les principes SOLID                      | Créer des God Objects, héritage abusif                                       |
| **Codage**       | Respecter les PSR (PSR-1, PSR-4, PSR-12)           | Manque de typage fort, surcharge de méthodes magiques                        |
| **Dépendances**  | Utiliser l'Injection de Dépendances                | Couplage fort entre les classes                                              |
| **Gestion Erreurs** | Gérer les exceptions de manière appropriée         | Ignorer les exceptions, masquer les erreurs                                  |
| **Visibilité**   | Encapsuler les propriétés (`private`, `protected`) | Rendre toutes les propriétés `public`                                        |
| **Modernité**    | Adopter les fonctionnalités de PHP 8+              | Ne pas utiliser les Enums, Attributs, `readonly`, `match`                    |

### 7. Recommandations de Production et Observabilité

Pour qu'une application PHP orientée objet soit fiable et performante en production, il est crucial de mettre en place des configurations adéquates et des outils d'observabilité. Cela inclut la gestion des logs, le monitoring et, de plus en plus, la conteneurisation.

#### 7.1. Configuration `php.ini` pour la Production

Le fichier `php.ini` doit être optimisé pour l'environnement de production afin d'améliorer la sécurité et les performances. Voici quelques directives essentielles :

*   **`display_errors = Off`** : Ne jamais afficher les erreurs directement aux utilisateurs finaux en production. Les erreurs doivent être loguées.
*   **`log_errors = On`** : Activer la journalisation des erreurs.
*   **`error_log = /var/log/php/error.log`** : Spécifier un chemin de fichier de log d'erreurs accessible en écriture par le processus PHP.
*   **`memory_limit`** : Ajuster la limite de mémoire allouée à chaque script PHP en fonction des besoins de l'application. Une valeur trop basse peut entraîner des erreurs de mémoire, une valeur trop haute peut masquer des fuites de mémoire ou permettre des attaques par déni de service.
*   **`max_execution_time`** : Définir le temps maximum d'exécution d'un script. Les scripts longs devraient être exécutés via des processus en arrière-plan ou des files d'attente.
*   **`opcache.enable = 1`** et **`opcache.validate_timestamps = 0`** : Comme mentionné précédemment, Opcache est indispensable. `validate_timestamps = 0` est crucial en production pour éviter les vérifications de fichiers coûteuses.
*   **`session.cookie_httponly = 1`** : Empêche l'accès aux cookies de session via JavaScript, réduisant les risques de vol de session par XSS.
*   **`session.cookie_secure = 1`** : Assure que les cookies de session ne sont envoyés que via HTTPS.
*   **`session.cookie_samesite = 'Lax'` ou `'Strict'`** : Protège contre les attaques CSRF.

#### 7.2. Logs et Journalisation

Une journalisation efficace est la pierre angulaire de l'observabilité. Les applications POO devraient utiliser une bibliothèque de journalisation structurée comme Monolog, qui permet d'envoyer les logs à diverses destinations (fichiers, bases de données, services de monitoring).

*   **Niveaux de Log** : Utiliser des niveaux de log appropriés (DEBUG, INFO, NOTICE, WARNING, ERROR, CRITICAL, ALERT, EMERGENCY) pour filtrer et prioriser les informations.
*   **Logs Structurés** : Journaliser les informations dans un format structuré (JSON par exemple) pour faciliter l'analyse par des outils de centralisation des logs (ELK Stack, Grafana Loki).
*   **Contexte** : Inclure des informations contextuelles pertinentes (ID de requête, ID utilisateur, trace de pile) dans les logs pour faciliter le débogage.

```php
declare(strict_types=1);

use Monolog\Logger;
use Monolog\Handler\StreamHandler;

// Assurez-vous que Monolog est installé via Composer
// composer require monolog/monolog

class MonologFactory
{
    public static function createLogger(string $name, string $logFile): Logger
    {
        $logger = new Logger($name);
        $logger->pushHandler(new StreamHandler($logFile, Logger::DEBUG));
        return $logger;
    }
}

$logger = MonologFactory::createLogger("MyApp", "/var/log/myapp/application.log");

$logger->info("L'application a démarré.", ["user_id" => 123, "request_id" => "abc-123"]);
$logger->warning("Une fonctionnalité est dépréciée.", ["feature" => "old_api"]);

try {
    throw new RuntimeException("Erreur critique lors du traitement.");
} catch (RuntimeException $e) {
    $logger->error($e->getMessage(), [
        "exception" => get_class($e),
        "file" => $e->getFile(),
        "line" => $e->getLine(),
        "trace" => $e->getTraceAsString()
    ]);
}
```

#### 7.3. Monitoring et Alerting

Le monitoring permet de surveiller la santé et les performances de l'application en temps réel. L'alerting assure que les équipes sont informées des problèmes critiques.

*   **Métriques Applicatives** : Collecter des métriques spécifiques à l'application (temps de réponse des requêtes, nombre d'erreurs, utilisation de la mémoire, requêtes de base de données lentes) à l'aide d'outils comme Prometheus, Grafana, ou New Relic.
*   **Santé du Serveur** : Surveiller les métriques système (utilisation CPU, mémoire, disque, réseau) des serveurs hébergeant l'application PHP.
*   **Traces Distribuées** : Pour les architectures de microservices, les traces distribuées (par exemple avec OpenTelemetry) sont essentielles pour suivre le flux d'une requête à travers plusieurs services et identifier les goulots d'étranglement.
*   **Alertes** : Configurer des alertes basées sur des seuils de métriques ou des patterns de logs pour notifier les équipes via Slack, email, PagerDuty, etc.

#### 7.4. Conteneurisation (Docker)

La conteneurisation avec Docker est devenue une pratique standard pour le déploiement d'applications PHP modernes. Elle offre de nombreux avantages pour la production :

*   **Environnements Cohérents** : Docker garantit que l'environnement de développement, de test et de production est identique, éliminant les problèmes de 
« « ça marche sur ma machine ».
*   **Isolation** : Chaque application ou service s'exécute dans son propre conteneur isolé, ce qui améliore la sécurité et la stabilité.
*   **Déploiement Facilité** : Les conteneurs peuvent être déployés rapidement et de manière cohérente sur n'importe quel environnement supportant Docker.
*   **Scalabilité** : Orchestrateurs de conteneurs comme Kubernetes permettent de gérer et de scaler automatiquement les applications conteneurisées.

Un `Dockerfile` typique pour une application PHP pourrait ressembler à ceci :

```dockerfile
# Dockerfile pour une application PHP 8.x FPM

# Utiliser une image PHP FPM officielle comme base
FROM php:8.3-fpm-alpine

# Installer les dépendances système nécessaires
RUN apk add --no-cache \
    git \
    zip \
    unzip \
    libpq-dev \
    libjpeg-turbo-dev \
    libpng-dev \
    freetype-dev \
    icu-dev

# Installer les extensions PHP requises
RUN docker-php-ext-install -j$(nproc) pdo pdo_pgsql opcache intl gd

# Installer Composer
COPY --from=composer/composer:latest-bin /composer /usr/bin/composer

# Définir le répertoire de travail
WORKDIR /var/www/html

# Copier le code de l'application
COPY . .

# Installer les dépendances Composer
RUN composer install --no-dev --optimize-autoloader

# Configurer FPM pour la production
COPY docker/php/php-fpm.conf /usr/local/etc/php-fpm.d/zz-docker.conf
COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-php.ini

# Exposer le port FPM
EXPOSE 9000

# Démarrer PHP-FPM
CMD ["php-fpm"]
```

Ce `Dockerfile` installe PHP-FPM, les extensions nécessaires, Composer, copie le code de l'application, installe les dépendances et configure PHP pour la production. Il est ensuite utilisé pour construire une image Docker qui peut être déployée. L'utilisation de conteneurs s'intègre parfaitement avec les principes de la POO en permettant de déployer des services bien définis et isolés, facilitant ainsi les architectures microservices.
### 8. Références Officielles

Pour approfondir les concepts de la Programmation Orientée Objet en PHP, il est recommandé de consulter les ressources officielles et les documentations des projets majeurs de l'écosystème.

*   **Documentation Officielle PHP**
    *   [Classes et Objets](https://www.php.net/manual/fr/language.oop5.php)
    *   [Visibilité](https://www.php.net/manual/fr/language.oop5.visibility.php)
    *   [Héritage](https://www.php.net/manual/fr/language.oop5.inheritance.php)
    *   [Interfaces](https://www.php.net/manual/fr/language.oop5.interfaces.php)
    *   [Traits](https://www.php.net/manual/fr/language.oop5.traits.php)
    *   [Classes Abstraites](https://www.php.net/manual/fr/language.oop5.abstract.php)
    *   [Fonctionnalités de PHP 8+](https://www.php.net/manual/fr/migration80.php), [PHP 8.1](https://www.php.net/manual/fr/migration81.php), [PHP 8.2](https://www.php.net/manual/fr/migration82.php), [PHP 8.3](https://www.php.net/manual/fr/migration83.php)

*   **RFCs (Requests for Comments) PHP**
    *   [RFC: Attributes v2 (PHP 8.0)](https://wiki.php.net/rfc/attributes_v2)
    *   [RFC: Enums (PHP 8.1)](https://wiki.php.net/rfc/enumerations)
    *   [RFC: Readonly properties (PHP 8.1)](https://wiki.php.net/rfc/readonly_properties_v2)
    *   [RFC: Intersection Types (PHP 8.1)](https://wiki.php.net/rfc/intersection_types)
    *   [RFC: Match expression (PHP 8.0)](https://wiki.php.net/rfc/match_expression_v2)

*   **Standards PHP (PSR)**
    *   [PHP-FIG - Standards](https://www.php-fig.org/psr/)
    *   [PSR-1: Basic Coding Standard](https://www.php-fig.org/psr/psr-1/)
    *   [PSR-4: Autoloader](https://www.php-fig.org/psr/psr-4/)
    *   [PSR-12: Extended Coding Style](https://www.php-fig.org/psr/psr-12/)

*   **Design Patterns**
    *   [Design Patterns: Elements of Reusable Object-Oriented Software](https://www.amazon.com/Design-Patterns-Elements-Reusable-Object-Oriented/dp/0201633612) (Livre du 
Gang of Four)

*   **OWASP Top 10**
    *   [OWASP Top 10 - 2021](https://owasp.org/www-project-top-ten/)

*   **Monolog**
    *   [Monolog GitHub Repository](https://github.com/Seldaek/monolog)

*   **Docker**
    *   [Docker Documentation](https://docs.docker.com/)

*   **PHP The Right Way**
    *   [PHP The Right Way - Object Oriented Programming](https://phptherightway.com/#object_oriented_programming)
