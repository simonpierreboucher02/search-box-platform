# PHP
## Database Development with PDO

### 1. Vue d'ensemble et Concepts Clés

Le développement de bases de données avec PHP est une tâche fondamentale pour la plupart des applications web modernes. PHP Data Objects (PDO) est une extension légère et cohérente pour l'accès aux bases de données en PHP. Elle fournit une interface d'abstraction de données, ce qui signifie qu'indépendamment de la base de données que vous utilisez (MySQL, PostgreSQL, SQLite, SQL Server, etc.), vous utilisez les mêmes fonctions pour exécuter des requêtes et récupérer des données. PDO ne fournit pas d'abstraction de base de données complète (comme un ORM), mais plutôt une couche d'abstraction pour l'accès aux données, permettant aux développeurs d'utiliser des fonctionnalités spécifiques à la base de données si nécessaire.

Les **concepts fondamentaux** de PDO incluent :

*   **DSN (Data Source Name)** : Une chaîne de caractères qui spécifie le type de base de données, l'hôte, le nom de la base de données et d'autres paramètres de connexion. Le format varie selon le pilote de base de données.
*   **Objets PDO** : Une instance de la classe `PDO` représente une connexion à la base de données. Cet objet est le point d'entrée pour toutes les opérations de base de données.
*   **Requêtes Préparées (Prepared Statements)** : Une fonctionnalité cruciale pour la sécurité et la performance. Les requêtes préparées permettent de séparer la logique SQL des données, prévenant ainsi les attaques par injection SQL. Le moteur de base de données peut également optimiser l'exécution des requêtes préparées.
*   **Gestion des Erreurs** : PDO offre plusieurs modes de gestion des erreurs : `PDO::ERRMODE_SILENT` (par défaut, nécessite une vérification manuelle), `PDO::ERRMODE_WARNING` (émet des avertissements PHP) et `PDO::ERRMODE_EXCEPTION` (lance des exceptions `PDOException`, le mode recommandé pour la robustesse).
*   **Modes de Récupération (Fetch Modes)** : Définissent la manière dont les résultats des requêtes sont retournés (par exemple, en tant qu'objets, tableaux associatifs, tableaux numériques). `PDO::FETCH_ASSOC` et `PDO::FETCH_OBJ` sont les plus couramment utilisés.

L'utilisation de PDO est considérée comme une **bonne pratique** en PHP pour l'interaction avec les bases de données en raison de sa sécurité, de sa flexibilité et de sa performance.

### 2. Fonctionnalités du Langage et Comportement au Runtime

PDO est une extension C compilée avec PHP, ce qui lui confère une excellente performance. Au runtime, lorsqu'une instance `PDO` est créée, PHP établit une connexion au serveur de base de données en utilisant les informations fournies dans le DSN. Cette connexion est maintenue tant que l'objet `PDO` existe ou jusqu'à ce qu'elle soit explicitement fermée. Si l'objet `PDO` est détruit (par exemple, à la fin du script ou par `unset()`), la connexion est automatiquement fermée.

Les requêtes préparées fonctionnent en deux phases : la **préparation** et l'**exécution**. Lors de la préparation, la requête SQL (avec des marqueurs de paramètres) est envoyée au serveur de base de données pour être analysée et compilée. Lors de l'exécution, les valeurs des paramètres sont envoyées séparément, ce qui empêche l'interprétation des données comme du code SQL. Cela garantit la sécurité contre l'injection SQL et permet au serveur de base de données de réutiliser le plan d'exécution de la requête, améliorant ainsi la performance pour les requêtes exécutées plusieurs fois avec des paramètres différents.

La gestion des ressources est essentielle. Les objets `PDOStatement` (retournés par `PDO::prepare()` ou `PDO::query()`) représentent une requête préparée ou un jeu de résultats. Il est important de libérer les ressources associées à ces objets une fois qu'ils ne sont plus nécessaires, bien que PHP gère la plupart de ces aspects automatiquement via le ramasse-miettes. Pour les jeux de résultats volumineux, il est possible de récupérer les données ligne par ligne pour minimiser l'utilisation de la mémoire.

### 3. Cas d'Usage et Workflows Courants

Voici des exemples de code PHP 8+ modernes, prêts pour la production, utilisant `declare(strict_types=1);` et des fonctionnalités comme la promotion de constructeur, les types d'intersection, les propriétés `readonly` et les `enums` si pertinent.

```php
declare(strict_types=1);

final class Database
{
    private PDO $pdo;

    public function __construct(
        private readonly string $dsn,
        private readonly string $username,
        private readonly string $password
    ) {
        try {
            $this->pdo = new PDO($this->dsn, $this->username, $this->password, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false, // Toujours désactiver pour de vraies requêtes préparées
            ]);
        } catch (PDOException $e) {
            // En production, loggez l'erreur et affichez un message générique
            error_log('Database connection failed: ' . $e->getMessage());
            throw new RuntimeException('Impossible de se connecter à la base de données.');
        }
    }

    public function getConnection(): PDO
    {
        return $this->pdo;
    }

    /**
     * Exécute une requête SELECT et retourne un tableau de résultats.
     * @param string $sql La requête SQL avec des marqueurs de paramètres.
     * @param array<string, mixed> $params Les paramètres à lier à la requête.
     * @return array<array<string, mixed>> Un tableau de lignes, chaque ligne étant un tableau associatif.
     */
    public function select(string $sql, array $params = []): array
    {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Exécute une requête INSERT, UPDATE ou DELETE et retourne le nombre de lignes affectées.
     * @param string $sql La requête SQL avec des marqueurs de paramètres.
     * @param array<string, mixed> $params Les paramètres à lier à la requête.
     * @return int Le nombre de lignes affectées.
     */
    public function execute(string $sql, array $params = []): int
    {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->rowCount();
    }

    /**
     * Exécute une requête INSERT et retourne le dernier ID inséré.
     * @param string $sql La requête SQL avec des marqueurs de paramètres.
     * @param array<string, mixed> $params Les paramètres à lier à la requête.
     * @return string|false Le dernier ID inséré ou false en cas d'échec.
     */
    public function insert(string $sql, array $params = []): string|false
    {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $this->pdo->lastInsertId();
    }
}

// --- Utilisation --- //

// Configuration de la base de données (idéalement via des variables d'environnement ou un fichier de configuration)
$dsn = 'mysql:host=localhost;dbname=mydatabase;charset=utf8mb4';
$username = 'user';
$password = 'password';

try {
    $db = new Database($dsn, $username, $password);
    $pdo = $db->getConnection();

    // Exemple d'insertion
    $userId = $db->insert(
        'INSERT INTO users (name, email) VALUES (:name, :email)',
        [':name' => 'Alice', ':email' => 'alice@example.com']
    );
    if ($userId) {
        echo "Nouvel utilisateur inséré avec l'ID : " . $userId . "\n";
    }

    // Exemple de sélection
    $users = $db->select('SELECT id, name, email FROM users WHERE id > :id', [':id' => 0]);
    echo "Utilisateurs :\n";
    foreach ($users as $user) {
        echo "- ID: {$user['id']}, Nom: {$user['name']}, Email: {$user['email']}\n";
    }

    // Exemple de mise à jour
    $affectedRows = $db->execute(
        'UPDATE users SET email = :new_email WHERE id = :id',
        [':new_email' => 'alice.updated@example.com', ':id' => $userId]
    );
    echo "Lignes affectées par la mise à jour : " . $affectedRows . "\n";

    // Exemple de suppression
    $affectedRows = $db->execute('DELETE FROM users WHERE id = :id', [':id' => $userId]);
    echo "Lignes affectées par la suppression : " . $affectedRows . "\n";

} catch (RuntimeException $e) {
    echo "Erreur : " . $e->getMessage() . "\n";
} catch (PDOException $e) {
    echo "Erreur PDO : " . $e->getMessage() . "\n";
}
```

### 4. Techniques Avancées

#### Transactions

Les transactions sont essentielles pour maintenir l'intégrité des données. Elles permettent de regrouper plusieurs opérations SQL en une seule unité logique : soit toutes les opérations réussissent (commit), soit aucune ne réussit (rollback). PDO offre des méthodes pour gérer les transactions :

```php
declare(strict_types=1);

final class TransactionalDatabase extends Database
{
    public function beginTransaction(): bool
    {
        return $this->getConnection()->beginTransaction();
    }

    public function commit(): bool
    {
        return $this->getConnection()->commit();
    }

    public function rollBack(): bool
    {
        return $this->getConnection()->rollBack();
    }

    /**
     * Exécute une série d'opérations dans une transaction.
     * @param callable $callback La fonction contenant les opérations à exécuter.
     * @return mixed Le résultat du callback.
     * @throws Throwable En cas d'échec de la transaction.
     */
    public function transactional(callable $callback): mixed
    {
        $this->beginTransaction();
        try {
            $result = $callback($this->getConnection());
            $this->commit();
            return $result;
        } catch (Throwable $e) {
            $this->rollBack();
            throw $e; // Re-lancer l'exception après le rollback
        }
    }
}

// --- Utilisation des transactions --- //

$dsn = 'mysql:host=localhost;dbname=mydatabase;charset=utf8mb4';
$username = 'user';
$password = 'password';

try {
    $db = new TransactionalDatabase($dsn, $username, $password);

    $db->transactional(function (PDO $pdo) use ($db) {
        // Opération 1
        $db->execute('INSERT INTO accounts (user_id, balance) VALUES (:user_id, :balance)', [':user_id' => 1, ':balance' => 100]);
        // Opération 2
        $db->execute('UPDATE users SET status = :status WHERE id = :id', [':status' => 'active', ':id' => 1]);
        // Si une erreur survient ici, tout sera annulé.
    });
    echo "Transaction réussie.\n";

    // Exemple de transaction qui échoue
    $db->transactional(function (PDO $pdo) use ($db) {
        $db->execute('INSERT INTO accounts (user_id, balance) VALUES (:user_id, :balance)', [':user_id' => 2, ':balance' => 200]);
        // Simuler une erreur : tentative d'insérer une valeur non valide
        $db->execute('INSERT INTO users (name, email) VALUES (:name, :email)', [':name' => 'Bob', ':email' => 'invalid-email']); // Supposons une contrainte d'email unique ou de format
    });

} catch (RuntimeException $e) {
    echo "Erreur : " . $e->getMessage() . "\n";
} catch (PDOException $e) {
    echo "Erreur PDO (transaction annulée) : " . $e->getMessage() . "\n";
} catch (Throwable $e) {
    echo "Erreur inattendue (transaction annulée) : " . $e->getMessage() . "\n";
}
```

#### Récupération de Données dans des Objets Personnalisés

PDO permet de récupérer directement les résultats de requêtes dans des instances de classes personnalisées, ce qui est très utile pour le mappage objet-relationnel simple.

```php
declare(strict_types=1);

class User
{
    public int $id;
    public string $name;
    public string $email;

    public function __construct(int $id, string $name, string $email)
    {
        $this->id = $id;
        $this->name = $name;
        $this->email = $email;
    }
}

// Dans la classe Database ou une classe de Repository
// ...

    /**
     * Récupère des utilisateurs sous forme d'objets User.
     * @return array<User> Un tableau d'objets User.
     */
    public function getUsersAsObjects(): array
    {
        $stmt = $this->pdo->prepare('SELECT id, name, email FROM users');
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_CLASS, User::class, [0, '', '']); // Les arguments du constructeur sont passés ici
    }

// --- Utilisation --- //

// ... après avoir initialisé $db ...

try {
    $users = $db->getUsersAsObjects();
    echo "Utilisateurs (objets) :\n";
    foreach ($users as $user) {
        echo "- ID: {$user->id}, Nom: {$user->name}, Email: {$user->email}\n";
    }
} catch (RuntimeException $e) {
    echo "Erreur : " . $e->getMessage() . "\n";
} catch (PDOException $e) {
    echo "Erreur PDO : " . $e->getMessage() . "\n";
}
```

#### Streaming de Résultats Volumineux

Pour les jeux de résultats très volumineux, il est préférable de ne pas charger toutes les données en mémoire en une seule fois. PDO permet de récupérer les résultats ligne par ligne.

```php
declare(strict_types=1);

// Dans la classe Database ou une classe de Repository
// ...

    /**
     * Récupère des lignes une par une pour des jeux de résultats volumineux.
     * @param string $sql La requête SQL.
     * @param array<string, mixed> $params Les paramètres.
     * @return Generator<array<string, mixed>> Un générateur de lignes.
     */
    public function fetchLargeResults(string $sql, array $params = []): Generator
    {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            yield $row;
        }
    }

// --- Utilisation --- //

// ... après avoir initialisé $db ...

try {
    echo "Traitement des résultats volumineux :\n";
    foreach ($db->fetchLargeResults('SELECT id, name, email FROM users') as $user) {
        // Traiter chaque ligne individuellement, sans charger tout en mémoire
        echo "- ID: {$user['id']}, Nom: {$user['name']}\n";
    }
} catch (RuntimeException $e) {
    echo "Erreur : " . $e->getMessage() . "\n";
} catch (PDOException $e) {
    echo "Erreur PDO : " . $e->getMessage() . "\n";
}
```

### 5. Considérations de Performance, Sécurité et Scalabilité

#### Sécurité

La **sécurité** est la préoccupation primordiale lors de l'interaction avec une base de données. L'utilisation de **requêtes préparées** est la défense la plus efficace contre les attaques par injection SQL. En désactivant `PDO::ATTR_EMULATE_PREPARES` (en le mettant à `false`), on s'assure que le pilote de base de données prépare réellement la requête côté serveur, plutôt que de l'émuler côté client PHP, ce qui est plus sûr.

*   **Injection SQL** : Toujours utiliser des requêtes préparées avec des marqueurs de paramètres (`:param` ou `?`) pour toutes les données fournies par l'utilisateur, y compris les clauses `WHERE`, `INSERT`, `UPDATE`. Ne jamais concaténer directement des variables dans les requêtes SQL.
*   **Gestion des Erreurs** : Configurer `PDO::ATTR_ERRMODE` à `PDO::ERRMODE_EXCEPTION` permet de capturer les erreurs de base de données via des exceptions, évitant ainsi la divulgation d'informations sensibles à l'utilisateur final et permettant une gestion centralisée des erreurs.
*   **Privilèges de la Base de Données** : Accorder aux utilisateurs de la base de données les privilèges minimaux nécessaires. Par exemple, un utilisateur d'application web ne devrait pas avoir de privilèges `DROP TABLE` ou `GRANT`.

#### Performance

*   **Requêtes Préparées** : En plus de la sécurité, les requêtes préparées améliorent la performance pour les requêtes exécutées plusieurs fois, car le serveur de base de données n'a pas besoin de réanalyser et de recompiler la requête à chaque exécution.
*   **Connexions Persistantes** : `PDO::ATTR_PERSISTENT => true` peut être utilisé pour réutiliser les connexions existantes. Cependant, cela doit être utilisé avec prudence car cela peut entraîner des problèmes de ressources et de sécurité si les connexions ne sont pas correctement gérées (par exemple, des transactions non terminées ou des états de session persistants). Pour la plupart des applications web, les connexions non persistantes sont préférables.
*   **Optimisation des Requêtes** : S'assurer que les requêtes SQL sont bien écrites et que les tables sont correctement indexées. Utiliser `EXPLAIN` pour analyser les plans d'exécution des requêtes.
*   **Récupération des Données** : Récupérer uniquement les colonnes nécessaires (`SELECT column1, column2 FROM ...`) plutôt que toutes les colonnes (`SELECT *`). Utiliser des modes de récupération appropriés (par exemple, `PDO::FETCH_ASSOC` est souvent plus rapide que `PDO::FETCH_OBJ` pour de très grands jeux de données).

#### Scalabilité

*   **Pool de Connexions** : Pour les applications à fort trafic, un pool de connexions (géré par un proxy comme ProxySQL ou un serveur d'applications) peut aider à gérer un grand nombre de connexions à la base de données.
*   **Réplication et Sharding** : À mesure que l'application évolue, la réplication (maître-esclave pour la lecture/écriture) et le sharding (partitionnement des données sur plusieurs serveurs) deviennent des stratégies essentielles. PDO ne gère pas cela directement, mais votre couche d'abstraction de base de données ou votre ORM peut s'intégrer à ces architectures.
*   **Mise en Cache** : Mettre en cache les résultats de requêtes fréquemment accédées (par exemple, avec Redis ou Memcached) peut réduire considérablement la charge sur la base de données.

### 6. Bonnes Pratiques et Erreurs Courantes

#### Bonnes Pratiques

*   **Utiliser un Wrapper ou un Repository** : Encapsuler l'objet `PDO` dans une classe `Database` ou un `Repository` (comme montré dans les exemples) pour centraliser la logique de connexion, la gestion des erreurs et l'exécution des requêtes. Cela rend le code plus propre, plus testable et plus facile à maintenir.
*   **Singleton Pattern (avec prudence)** : Pour s'assurer qu'il n'y a qu'une seule connexion à la base de données par requête HTTP, le pattern Singleton peut être utilisé pour l'objet `Database`. Cependant, il peut rendre les tests plus difficiles et masquer les dépendances. L'injection de dépendances est souvent une meilleure approche.
*   **Gestion des Erreurs Robuste** : Toujours utiliser `PDO::ERRMODE_EXCEPTION` et envelopper les appels PDO dans des blocs `try-catch` pour gérer les `PDOException` de manière élégante.
*   **Fermeture des Curseurs** : Bien que PHP gère la plupart des ressources, pour les requêtes qui retournent de grands jeux de résultats, il est bon de fermer explicitement le curseur avec `$stmt->closeCursor()` si vous n'avez pas récupéré toutes les lignes et que vous souhaitez exécuter une autre requête sur la même connexion.
*   **Utiliser des Marqueurs Nommés** : Préférer les marqueurs nommés (`:name`) aux marqueurs positionnels (`?`) pour une meilleure lisibilité et pour éviter les erreurs d'ordre des paramètres.
*   **Types de Données** : Utiliser `PDO::PARAM_INT`, `PDO::PARAM_STR`, etc., lors de la liaison de paramètres avec `bindValue()` ou `bindParam()` pour garantir que les données sont traitées avec le bon type par la base de données, bien que PDO fasse souvent un bon travail d'inférence.
*   **PSR (PHP Standard Recommendations)** : Bien que PDO lui-même ne soit pas directement couvert par un PSR spécifique pour son API, l'intégration de PDO dans une application devrait suivre les PSR pour l'autochargement (PSR-4), le style de code (PSR-12) et les interfaces de journalisation (PSR-3).

#### Erreurs Courantes

*   **Ne pas utiliser de requêtes préparées** : La plus grande erreur, ouvrant la porte aux injections SQL.
*   **Ne pas gérer les erreurs** : Ignorer les erreurs de base de données peut entraîner des comportements inattendus et des problèmes de sécurité.
*   **Utiliser `PDO::ATTR_EMULATE_PREPARES = true` en production** : Cela peut rendre les requêtes préparées moins sûres et moins performantes. Toujours le désactiver (`false`).
*   **Récupérer toutes les données en une seule fois pour de grands jeux de résultats** : Peut entraîner une consommation excessive de mémoire et des performances médiocres.
*   **Divulguer des informations sensibles** : Afficher les messages d'erreur bruts de la base de données à l'utilisateur final.
*   **Ne pas fermer les connexions (implicitement ou explicitement)** : Bien que PHP le fasse à la fin du script, une mauvaise gestion peut consommer des ressources serveur inutilement dans des contextes de longue durée (par exemple, scripts CLI).

### 7. Recommandations de Production et Observabilité

Pour un environnement de production, la configuration et la surveillance de l'interaction avec la base de données sont cruciales.

*   **Configuration `php.ini`** :
    *   `pdo_mysql.default_socket` ou `pdo_pgsql.default_socket` : Assurez-vous que le socket correct est configuré si vous utilisez des connexions via socket plutôt que TCP/IP.
    *   `pdo_mysql.default_port` : Vérifiez le port par défaut si vous utilisez MySQL.
    *   `display_errors = Off` : Ne jamais afficher les erreurs PHP (y compris les `PDOException` non capturées) directement aux utilisateurs en production. Les erreurs doivent être journalisées.
*   **Journalisation (Logging)** : Toutes les `PDOException` doivent être capturées et journalisées dans un fichier de log sécurisé (par exemple, via Monolog ou la fonction `error_log()` de PHP). Les logs doivent inclure le message d'erreur, le code d'erreur SQL et la trace de la pile pour faciliter le débogage.
*   **Monitoring** :
    *   **Connexions à la base de données** : Surveiller le nombre de connexions actives à la base de données. Des pics inattendus peuvent indiquer des problèmes de fuite de connexion ou des attaques.
    *   **Performance des requêtes** : Utiliser des outils de monitoring de base de données (comme `mysqldump --slow-query-log` pour MySQL, `pg_stat_statements` pour PostgreSQL) pour identifier les requêtes lentes et les optimiser.
    *   **Temps de réponse** : Surveiller le temps de réponse des requêtes de base de données pour détecter les goulots d'étranglement.
*   **Conteneurisation (Docker, Kubernetes)** : Lors de l'utilisation de conteneurs, les informations de connexion à la base de données (DSN, nom d'utilisateur, mot de passe) doivent être gérées via des variables d'environnement ou des secrets, et non codées en dur dans l'application. Cela améliore la sécurité et la flexibilité du déploiement.

### 8. Références Officielles

*   **Documentation Officielle PHP - PDO** : [https://www.php.net/manual/fr/book.pdo.php](https://www.php.net/manual/fr/book.pdo.php)
*   **Documentation Officielle PHP - PDOStatement** : [https://www.php.net/manual/fr/class.pdostatement.php](https://www.php.net/manual/fr/class.pdostatement.php)
*   **Documentation Officielle PHP - PDOException** : [https://www.php.net/manual/fr/class.pdoexception.php](https://www.php.net/manual/fr/class.pdoexception.php)
*   **OWASP Top 10** (pour la sécurité des applications web, y compris l'injection SQL) : [https://owasp.org/www-project-top-ten/](https://owasp.org/www-project-top-ten/)
*   **PSR (PHP Standard Recommendations)** : [https://www.php-fig.org/psr/](https://www.php-fig.org/psr/)
