# PHP
## Arrays and Data Structures

## 1. Vue d'ensemble et Concepts Clés

En PHP, le concept de **tableau** est fondamental et représente une structure de données extrêmement polyvalente. Contrairement à de nombreux autres langages de programmation où les tableaux sont des collections homogènes d'éléments indexés numériquement, les tableaux PHP sont des **cartes ordonnées** (ordered maps). Cela signifie qu'ils peuvent associer des **valeurs** à des **clés**, où les clés peuvent être des entiers ou des chaînes de caractères. Cette flexibilité permet aux tableaux PHP de fonctionner comme des listes (vecteurs), des tables de hachage (dictionnaires), des collections, des piles, des files d'attente, et même des arbres multidimensionnels.

Historiquement, le tableau PHP a été la structure de données 
générique pour presque toutes les utilisations. Cependant, cette flexibilité a un coût en termes de complexité et parfois de performance. Avec PHP 7 et les versions ultérieures, des optimisations significatives ont été apportées à l'implémentation interne des tableaux, mais le concept de base reste le même : un tableau PHP est une structure de données adaptative qui peut se comporter comme un tableau dense (packed array) ou une table de hachage (hash table) selon les données qu'il contient [1] [3].

Les **structures de données spécialisées** de l'extension `Ds` (Data Structures), introduite avec PHP 7, offrent des alternatives plus performantes et avec une sémantique plus claire pour des cas d'usage spécifiques, tels que les listes, les piles, les files d'attente, les cartes et les ensembles [2]. Ces structures sont conçues pour être plus efficaces en termes de mémoire et de temps d'exécution pour leurs opérations dédiées, contrairement au tableau PHP générique.

## 2. Fonctionnalités du Langage et Comportement au Runtime

### Implémentation Interne des Tableaux PHP

Un tableau PHP est une `zend_array` en interne, qui est une structure de données adaptative. Il peut basculer entre différentes représentations internes en fonction des données stockées. Les deux représentations principales sont :

*   **Tableaux denses (Packed Arrays)** : Utilisés lorsque les clés sont des entiers consécutifs, commençant à 0 (par exemple, `[0 => 'a', 1 => 'b', 2 => 'c']`). Dans ce cas, les éléments sont stockés de manière contiguë en mémoire, permettant un accès très rapide, similaire à un tableau C. L'accès aux éléments se fait par un décalage direct [3].
*   **Tables de hachage (Hash Tables)** : Utilisées lorsque les clés ne sont pas des entiers consécutifs, ou lorsque des clés de chaîne sont présentes (par exemple, `['a' => 1, 'b' => 2]` ou `[0 => 'a', 5 => 'b']`). Dans cette configuration, PHP utilise une table de hachage pour mapper les clés aux valeurs. Cela implique un calcul de hachage pour la clé et une résolution des collisions si plusieurs clés ont le même hachage. Bien que plus flexible, cette approche est généralement moins performante que les tableaux denses pour l'accès séquentiel [3].

PHP 7 a apporté des améliorations significatives à l'implémentation des tables de hachage, les rendant plus rapides et plus efficaces en mémoire. Cependant, la nature adaptative du tableau PHP signifie qu'il peut y avoir des surcoûts lors des conversions entre ces représentations, ou lors de l'ajout/suppression d'éléments qui modifient la structure sous-jacente.

### Gestion de la Mémoire et Cycle de Vie

Les tableaux PHP sont gérés par le système de gestion de mémoire de PHP, qui utilise un mécanisme de comptage de références (reference counting) pour déterminer quand une variable peut être libérée. Lorsqu'un tableau est créé, de la mémoire est allouée pour stocker ses éléments. Si un tableau est copié, PHP utilise le mécanisme de 
**Copy-on-Write (CoW)**. Cela signifie que la copie ne duplique pas immédiatement les données en mémoire ; au lieu de cela, les deux variables pointent vers la même structure de données. La copie réelle n'est effectuée que si l'une des variables est modifiée. Cela permet d'économiser de la mémoire et d'améliorer les performances lors du passage de tableaux à des fonctions ou de leur assignation à de nouvelles variables.

### L'Extension Data Structures (Ds)

L'extension `Ds` fournit des structures de données spécialisées qui sont souvent plus performantes que les tableaux PHP pour des cas d'usage spécifiques. Ces structures incluent :

*   **Vector** : Une séquence de valeurs dans un tampon contigu qui s'agrandit et se réduit automatiquement. C'est la structure séquentielle la plus efficace, idéale pour les listes où l'accès par index est fréquent.
*   **Deque** : Une file d'attente à double extrémité, permettant des insertions et des suppressions rapides aux deux extrémités.
*   **Map** : Une collection séquentielle de paires clé-valeur, similaire à un tableau associatif, mais avec des performances et une efficacité mémoire optimisées.
*   **Set** : Une collection de valeurs uniques, utile pour vérifier l'appartenance ou éliminer les doublons.
*   **Stack** : Une structure LIFO (Last In, First Out).
*   **Queue** : Une structure FIFO (First In, First Out).
*   **PriorityQueue** : Une file d'attente où les éléments sont retirés en fonction de leur priorité.

Ces structures sont conçues pour être plus prévisibles en termes de performances et d'utilisation de la mémoire que les tableaux PHP génériques [2].

## 3. Cas d'Usage et Workflows Courants

L'utilisation moderne de PHP 8+ encourage l'utilisation de types stricts, de classes immuables et de structures de données appropriées. Voici des exemples de code illustrant l'utilisation des tableaux et des structures de données `Ds` dans des scénarios réels.

### Utilisation Avancée des Tableaux PHP

Les tableaux PHP restent indispensables pour de nombreuses tâches, notamment la manipulation de données JSON, la configuration et les structures de données simples.

```php
<?php
declare(strict_types=1);

namespace App\DataStructures;

/**
 * Exemple d'utilisation moderne des tableaux PHP 8+.
 */
class UserProcessor
{
    /**
     * @param array<int, array{id: int, name: string, role: string}> $users
     */
    public function __construct(
        private readonly array $users
    ) {}

    /**
     * Filtre et transforme les utilisateurs en utilisant les fonctions de tableau.
     *
     * @return array<int, string>
     */
    public function getAdminNames(): array
    {
        $admins = array_filter(
            $this->users,
            fn(array $user): bool => $user['role'] === 'admin'
        );

        return array_map(
            fn(array $user): string => strtoupper($user['name']),
            $admins
        );
    }

    /**
     * Utilisation de l'expression match avec des tableaux.
     */
    public function processUserAction(string $action, array $payload): string
    {
        return match ($action) {
            'create' => "Création de l'utilisateur {$payload['name']}",
            'delete' => "Suppression de l'utilisateur ID {$payload['id']}",
            default => throw new \InvalidArgumentException("Action non supportée: $action"),
        };
    }
}

$usersData = [
    ['id' => 1, 'name' => 'Alice', 'role' => 'admin'],
    ['id' => 2, 'name' => 'Bob', 'role' => 'user'],
    ['id' => 3, 'name' => 'Charlie', 'role' => 'admin'],
];

$processor = new UserProcessor($usersData);
// Résultat: ['ALICE', 'CHARLIE']
print_r($processor->getAdminNames());
```

### Utilisation de l'Extension Ds pour des Performances Optimales

Pour des collections de données plus complexes ou nécessitant des performances spécifiques, l'extension `Ds` est recommandée.

```php
<?php
declare(strict_types=1);

namespace App\Services;

use Ds\Vector;
use Ds\Set;
use Ds\Map;

/**
 * Exemple d'utilisation des structures de données Ds.
 */
class DataManager
{
    /**
     * Utilisation d'un Vector pour une liste performante.
     *
     * @param Vector<int> $numbers
     * @return Vector<int>
     */
    public function processNumbers(Vector $numbers): Vector
    {
        // Les Vectors sont mutables et performants pour les ajouts en fin de liste
        $numbers->push(42);
        
        // Filtrage et transformation fluides
        return $numbers->filter(fn(int $n): bool => $n % 2 === 0)
                       ->map(fn(int $n): int => $n * 2);
    }

    /**
     * Utilisation d'un Set pour garantir l'unicité.
     *
     * @param array<string> $tags
     * @return Set<string>
     */
    public function getUniqueTags(array $tags): Set
    {
        $set = new Set($tags);
        $set->add('php8'); // Ajout d'un nouvel élément
        return $set;
    }

    /**
     * Utilisation d'une Map pour des associations clé-valeur typées.
     *
     * @return Map<string, int>
     */
    public function getConfiguration(): Map
    {
        $map = new Map();
        $map->put('timeout', 30);
        $map->put('retries', 3);
        return $map;
    }
}

$manager = new DataManager();

$vector = new Vector([1, 2, 3, 4, 5]);
// Résultat: Vector([4, 8, 84])
print_r($manager->processNumbers($vector));

$tags = ['web', 'api', 'web', 'database'];
// Résultat: Set(['web', 'api', 'database', 'php8'])
print_r($manager->getUniqueTags($tags));
```

## 4. Techniques Avancées

### Déstructuration de Tableaux

PHP 7.1 a introduit la syntaxe courte de déstructuration de tableaux `[]`, qui permet d'extraire facilement des valeurs d'un tableau dans des variables distinctes. Cette fonctionnalité est particulièrement utile lors du retour de multiples valeurs depuis une fonction ou lors de l'itération sur des tableaux multidimensionnels [1].

```php
<?php
declare(strict_types=1);

$user = ['id' => 123, 'name' => 'John Doe', 'email' => 'john@example.com'];

// Déstructuration avec clés
['id' => $id, 'name' => $name] = $user;

echo "ID: $id, Name: $name\n";

// Déstructuration dans une boucle foreach
$users = [
    ['id' => 1, 'name' => 'Alice'],
    ['id' => 2, 'name' => 'Bob'],
];

foreach ($users as ['id' => $userId, 'name' => $userName]) {
    echo "User $userId is $userName\n";
}
```

### Tableaux Immuables et Objets Value

Dans les architectures modernes, il est souvent préférable d'utiliser des objets immuables plutôt que des tableaux associatifs pour représenter des structures de données complexes. Cela garantit la sécurité des types et évite les modifications accidentelles. PHP 8.1 a introduit les classes `readonly`, qui facilitent la création de tels objets.

```php
<?php
declare(strict_types=1);

/**
 * Remplacement d'un tableau associatif par un objet immuable.
 */
readonly class UserProfile
{
    public function __construct(
        public int $id,
        public string $username,
        public string $email,
    ) {}
}

$profile = new UserProfile(1, 'johndoe', 'john@example.com');
// $profile->username = 'jane'; // Erreur fatale : Cannot modify readonly property
```

## 5. Considérations de Performance, Sécurité et Scalabilité

### Optimisation des Performances

*   **Pré-allocation de la taille des tableaux** : Si vous connaissez la taille finale d'un tableau, il est plus efficace de l'allouer à l'avance pour éviter les réallocations de mémoire coûteuses lors de l'ajout d'éléments. Bien que PHP ne fournisse pas de fonction directe pour cela au niveau de l'utilisateur, l'utilisation de `SplFixedArray` ou des structures `Ds` comme `Vector` peut offrir un meilleur contrôle sur l'allocation de mémoire.
*   **Utilisation de l'extension Ds** : Pour les opérations intensives sur les données, l'extension `Ds` offre des performances nettement supérieures aux tableaux PHP standard, en particulier pour les grandes collections et les opérations spécifiques comme les files d'attente ou les ensembles [2].
*   **Opcache et JIT** : Assurez-vous que l'Opcache est activé en production. PHP 8 a introduit un compilateur Just-In-Time (JIT) qui peut améliorer considérablement les performances des applications CPU-intensives, y compris celles qui manipulent de grandes structures de données.

### Sécurité

*   **Validation des données** : Ne faites jamais confiance aux données provenant de sources externes (utilisateurs, API, bases de données) lorsqu'elles sont utilisées comme clés de tableau ou valeurs. Validez et nettoyez toujours les données pour éviter les vulnérabilités telles que l'injection de code ou les attaques XSS.
*   **Protection contre les attaques par déni de service (DoS)** : Les tables de hachage peuvent être vulnérables aux attaques par collision de hachage, où un attaquant fournit des clés spécialement conçues pour provoquer des collisions massives, entraînant une dégradation des performances (DoS). PHP a mis en place des mesures d'atténuation, mais il est important de limiter la taille des requêtes entrantes (par exemple, via `max_input_vars` dans `php.ini`).

### Scalabilité

*   **Gestion de la mémoire** : Lors du traitement de grands ensembles de données, soyez conscient de l'utilisation de la mémoire. Les tableaux PHP peuvent consommer beaucoup de mémoire en raison de leur structure interne complexe. Envisagez d'utiliser des générateurs (`yield`) pour traiter les données de manière itérative sans charger l'ensemble de la collection en mémoire.
*   **Conteneurisation** : Dans un environnement conteneurisé (comme Docker), configurez correctement les limites de mémoire pour éviter que les processus PHP ne soient tués par le système d'exploitation (OOM killer) en cas de consommation excessive de mémoire par de grandes structures de données.

## 6. Bonnes Pratiques et Erreurs Courantes

### Bonnes Pratiques

*   **Utiliser des types stricts** : Toujours déclarer `declare(strict_types=1);` au début de vos fichiers PHP pour garantir que les types de données sont respectés, en particulier lors de la manipulation de tableaux et de structures de données.
*   **Préférer les objets aux tableaux associatifs complexes** : Pour les structures de données complexes avec un schéma défini, utilisez des classes (idéalement `readonly`) plutôt que des tableaux associatifs. Cela améliore la lisibilité, la maintenabilité et la sécurité des types.
*   **Choisir la bonne structure de données** : Évaluez vos besoins en termes de performances et de sémantique. Si vous avez besoin d'une liste simple, un tableau PHP ou un `Ds\Vector` est approprié. Si vous avez besoin de garantir l'unicité, utilisez un `Ds\Set`.
*   **Documenter les types de tableaux** : Utilisez des annotations PHPDoc (par exemple, `@param array<int, string>`) pour spécifier le type des clés et des valeurs dans vos tableaux, ce qui aide les outils d'analyse statique (comme PHPStan ou Psalm) à détecter les erreurs.

### Erreurs Courantes

*   **Confusion entre clés entières et chaînes** : PHP convertit automatiquement les chaînes contenant des entiers valides en entiers lorsqu'elles sont utilisées comme clés de tableau. Cela peut entraîner des comportements inattendus si vous vous attendez à ce que la clé reste une chaîne [1].
*   **Modification de tableaux pendant l'itération** : Modifier un tableau (ajouter ou supprimer des éléments) pendant que vous l'itérez avec `foreach` peut entraîner des résultats imprévisibles. Si vous devez modifier la collection, envisagez d'itérer sur une copie ou d'utiliser des structures de données appropriées.
*   **Utilisation excessive de `array_merge` dans des boucles** : L'utilisation de `array_merge` à l'intérieur d'une boucle pour construire un grand tableau est très inefficace car elle crée un nouveau tableau à chaque itération. Utilisez plutôt l'opérateur d'ajout `[]` ou `array_push`.

## 7. Recommandations de Production et Observabilité

### Configuration `php.ini`

*   `memory_limit` : Ajustez cette valeur en fonction des besoins de votre application. Le traitement de grandes structures de données peut nécessiter une limite de mémoire plus élevée.
*   `max_input_vars` : Limite le nombre de variables d'entrée (comme les paramètres POST ou GET) pour prévenir les attaques par collision de hachage. La valeur par défaut (1000) est généralement suffisante, mais peut nécessiter un ajustement pour les formulaires très complexes.
*   `opcache.enable` : Doit toujours être activé en production pour améliorer les performances globales.
*   `opcache.jit` : Envisagez d'activer le JIT (`opcache.jit=tracing`) si votre application effectue des calculs intensifs sur des structures de données.

### Logs et Monitoring

*   **Surveillance de la mémoire** : Surveillez l'utilisation de la mémoire de vos processus PHP. Des fuites de mémoire ou une utilisation excessive peuvent indiquer des problèmes dans la gestion de vos structures de données.
*   **Profilage** : Utilisez des outils de profilage comme Blackfire ou Xdebug pour identifier les goulots d'étranglement liés à la manipulation de tableaux ou de structures de données.

## 8. Références Officielles

[1] Documentation officielle PHP - Arrays : https://www.php.net/manual/en/language.types.array.php
[2] Documentation officielle PHP - Data Structures (Ds) : https://www.php.net/manual/en/book.ds.php
[3] Zend - PHP Arrays : https://www.zend.com/resources/php-extensions/php-arrays
[4] Efficient data structures for PHP 7 : https://medium.com/@rtheunissen/efficient-data-structures-for-php-7-9dda7af674cd
