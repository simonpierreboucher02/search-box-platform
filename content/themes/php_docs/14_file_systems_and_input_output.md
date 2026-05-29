# PHP
## File Systems and Input/Output

## 1. Vue d'ensemble et Concepts Clés

La gestion des **systèmes de fichiers** et des **opérations d'entrée/sortie (I/O)** est une composante fondamentale de toute application logicielle, permettant l'interaction avec le stockage persistant et les flux de données externes. En PHP, un langage de script côté serveur, cette capacité est cruciale pour des tâches allant de la lecture de fichiers de configuration à la manipulation d'images, en passant par la gestion de bases de données et la communication réseau. La compréhension approfondie de ces mécanismes est essentielle pour développer des applications robustes, performantes et sécurisées.

Les **concepts clés** en matière de systèmes de fichiers et d'I/O en PHP incluent :

*   **Fichiers et Répertoires** : Les unités de base du système de fichiers. Un fichier est une collection nommée d'informations, tandis qu'un répertoire (ou dossier) est un conteneur pour d'autres fichiers et répertoires.
*   **Chemins d'Accès** : La manière de localiser un fichier ou un répertoire dans la hiérarchie du système de fichiers. Les chemins peuvent être **absolus** (commençant à la racine du système de fichiers) ou **relatifs** (par rapport au répertoire de travail actuel).
*   **Descripteurs de Fichier (File Handles)** : Une ressource abstraite retournée par PHP lors de l'ouverture d'un fichier ou d'un flux. Ce descripteur est utilisé pour toutes les opérations ultérieures (lecture, écriture, fermeture).
*   **Flux (Streams)** : Une abstraction unifiée pour accéder à différents types de ressources I/O, y compris les fichiers locaux, les connexions réseau, les données compressées, et même les données en mémoire. PHP utilise des wrappers de flux pour étendre les fonctionnalités de base des I/O.
*   **Permissions** : Les droits d'accès qui régissent qui peut lire, écrire ou exécuter un fichier ou un répertoire. Ces permissions sont cruciales pour la sécurité et sont généralement gérées au niveau du système d'exploitation (par exemple, via les modes `chmod` sur les systèmes Unix-like).
*   **Verrouillage de Fichier (File Locking)** : Un mécanisme pour contrôler l'accès concurrent aux fichiers, empêchant les problèmes de corruption de données lorsque plusieurs processus tentent d'écrire simultanément dans le même fichier.
*   **Opérations Synchrones vs. Asynchrones** : La plupart des opérations I/O en PHP sont synchrones (bloquantes), ce qui signifie que le script attend la fin de l'opération avant de continuer. Des extensions comme `Swoole` ou `ReactPHP` permettent des I/O asynchrones (non bloquantes) pour des performances accrues dans certains contextes.

La manipulation des fichiers et des répertoires en PHP s'appuie sur une riche collection de fonctions natives, réparties entre des fonctions de bas niveau (pour un contrôle fin) et des fonctions de haut niveau (pour une utilisation simplifiée). Il est impératif de toujours gérer les erreurs potentielles lors des opérations I/O, car elles sont sujettes à des échecs dus à des problèmes de permissions, d'espace disque, de réseau, etc.

## 2. Fonctionnalités du Langage et Comportement au Runtime

PHP offre un ensemble complet de fonctions pour interagir avec le système de fichiers et gérer les flux I/O. Ces fonctions sont principalement implémentées en C au sein du moteur Zend, garantissant une performance native. Le comportement au runtime de ces opérations est généralement synchrone et bloquant, ce qui signifie que l'exécution du script est suspendue jusqu'à ce que l'opération I/O soit terminée.

### Fonctions de Fichier et Répertoire

PHP fournit une pléthore de fonctions pour manipuler les fichiers et les répertoires. Elles peuvent être catégorisées comme suit :

*   **Vérification et Information** : `file_exists()`, `is_file()`, `is_dir()`, `is_readable()`, `is_writable()`, `filesize()`, `filemtime()`, `pathinfo()`.
*   **Lecture et Écriture** : `file_get_contents()`, `file_put_contents()`, `fopen()`, `fread()`, `fwrite()`, `fclose()`.
*   **Manipulation** : `copy()`, `rename()`, `unlink()` (supprimer un fichier), `mkdir()` (créer un répertoire), `rmdir()` (supprimer un répertoire vide).
*   **Navigation** : `scandir()`, `glob()`, `opendir()`, `readdir()`, `closedir()`.

Ces fonctions interagissent directement avec les appels système du système d'exploitation sous-jacent. Par exemple, `fopen()` utilise l'appel système `open()`, `fread()` utilise `read()`, etc. La gestion des ressources (descripteurs de fichier) est cruciale ; il est impératif de toujours fermer les descripteurs ouverts avec `fclose()` pour libérer les ressources système et éviter les fuites de mémoire ou les verrous de fichier persistants.

### Flux (Streams) et Wrappers

Le système de flux de PHP est une abstraction puissante qui permet d'utiliser les mêmes fonctions (comme `fopen()`, `fread()`, `fwrite()`) pour interagir avec diverses sources de données. Un **wrapper de flux** est un code qui indique comment gérer un protocole ou une encodage spécifique. PHP est livré avec plusieurs wrappers intégrés :

*   `file://` : Accès au système de fichiers local.
*   `http://` / `https://` : Accès aux URL via HTTP/HTTPS.
*   `ftp://` / `ftps://` : Accès aux serveurs FTP.
*   `php://` : Accès à divers flux I/O intégrés (par exemple, `php://input`, `php://output`, `php://memory`, `php://temp`).
*   `data://` : Accès aux données encodées en base64 directement dans le flux.
*   `zip://` : Accès aux fichiers dans des archives ZIP.

L'utilisation des flux permet une grande flexibilité. Par exemple, `file_get_contents('http://example.com/file.txt')` utilise le wrapper `http://` pour récupérer le contenu d'une ressource distante comme s'il s'agissait d'un fichier local. Les développeurs peuvent également créer leurs propres wrappers de flux personnalisés pour gérer des protocoles ou des sources de données spécifiques.

### Comportement au Runtime et Gestion des Erreurs

Les opérations I/O sont intrinsèquement sujettes aux erreurs. PHP gère ces erreurs de plusieurs manières :

*   **Valeurs de Retour** : La plupart des fonctions I/O retournent `false` en cas d'échec. Il est crucial de toujours vérifier ces valeurs de retour.
*   **Erreurs et Avertissements** : En cas d'échec, PHP peut émettre des avertissements (`E_WARNING`) ou des erreurs (`E_NOTICE`). L'utilisation de l'opérateur `@` pour supprimer les avertissements est généralement une mauvaise pratique, car elle masque les problèmes potentiels.
*   **Exceptions** : Certaines fonctions modernes ou bibliothèques peuvent lever des exceptions en cas d'erreur, ce qui est une approche plus robuste pour la gestion des erreurs.

```php
declare(strict_types=1);

function readFileContents(string $filePath): ?string
{
    if (!file_exists($filePath)) {
        // Gérer le cas où le fichier n'existe pas
        error_log(sprintf('Fichier non trouvé : %s', $filePath));
        return null;
    }

    if (!is_readable($filePath)) {
        // Gérer le cas où le fichier n'est pas lisible
        error_log(sprintf('Fichier non lisible : %s', $filePath));
        return null;
    }

    $contents = file_get_contents($filePath);

    if ($contents === false) {
        // Gérer les autres erreurs de lecture (permissions, etc.)
        error_log(sprintf('Erreur de lecture du fichier : %s', $filePath));
        return null;
    }

    return $contents;
}

// Exemple d'utilisation
$content = readFileContents('non_existent_file.txt');
if ($content === null) {
    echo "Impossible de lire le fichier.\n";
} else {
    echo "Contenu du fichier : " . $content . "\n";
}
```

Le moteur Zend gère également un cache interne pour les informations sur les fichiers (par exemple, `stat` cache), ce qui peut améliorer les performances en évitant des appels système répétés. Cependant, cela peut aussi entraîner des problèmes si les fichiers sont modifiés par d'autres processus et que le cache n'est pas invalidé (`clearstatcache()`).

## 3. Cas d'Usage et Workflows Courants

Les opérations de système de fichiers et d'I/O sont omniprésentes dans les applications PHP. Voici quelques cas d'usage courants avec des exemples de code modernes et prêts pour la production.

### 3.1. Lecture et Écriture de Fichiers de Configuration

Il est courant de stocker des configurations dans des fichiers (JSON, YAML, INI, PHP). L'exemple suivant montre comment lire et écrire un fichier de configuration JSON.

```php
declare(strict_types=1);

final class ConfigManager
{
    private string $configFilePath;

    public function __construct(string $configFilePath)
    {
        $this->configFilePath = $configFilePath;
    }

    /**
     * Lit le fichier de configuration JSON et retourne un tableau associatif.
     * @return array<string, mixed>
     * @throws \RuntimeException Si le fichier n'existe pas, n'est pas lisible ou est invalide.
     */
    public function loadConfig(): array
    {
        if (!file_exists($this->configFilePath)) {
            throw new \RuntimeException(sprintf('Le fichier de configuration n\'existe pas : %s', $this->configFilePath));
        }
        if (!is_readable($this->configFilePath)) {
            throw new \RuntimeException(sprintf('Le fichier de configuration n\'est pas lisible : %s', $this->configFilePath));
        }

        $contents = file_get_contents($this->configFilePath);
        if ($contents === false) {
            throw new \RuntimeException(sprintf('Impossible de lire le fichier de configuration : %s', $this->configFilePath));
        }

        $config = json_decode($contents, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new \RuntimeException(sprintf('Fichier de configuration JSON invalide : %s', json_last_error_msg()));
        }

        return is_array($config) ? $config : [];
    }

    /**
     * Écrit un tableau associatif dans un fichier de configuration JSON.
     * @param array<string, mixed> $config
     * @throws \RuntimeException Si le fichier n'est pas inscriptible ou l'écriture échoue.
     */
    public function saveConfig(array $config): void
    {
        $jsonContents = json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        if ($jsonContents === false) {
            throw new \RuntimeException(sprintf('Impossible d\'encoder la configuration en JSON : %s', json_last_error_msg()));
        }

        // Assurez-vous que le répertoire existe
        $dir = dirname($this->configFilePath);
        if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
            throw new \RuntimeException(sprintf('Impossible de créer le répertoire de configuration : %s', $dir));
        }

        if (file_put_contents($this->configFilePath, $jsonContents) === false) {
            throw new \RuntimeException(sprintf('Impossible d\'écrire dans le fichier de configuration : %s', $this->configFilePath));
        }
    }
}

// Utilisation
$configFilePath = __DIR__ . '/app_config.json';
$configManager = new ConfigManager($configFilePath);

try {
    // Créer un fichier de configuration initial si non existant
    if (!file_exists($configFilePath)) {
        $initialConfig = [
            'database' => [
                'host' => 'localhost',
                'port' => 3306,
                'name' => 'mydb'
            ],
            'app_name' => 'My Application',
            'debug_mode' => true
        ];
        $configManager->saveConfig($initialConfig);
        echo "Fichier de configuration initial créé.\n";
    }

    $config = $configManager->loadConfig();
    echo "Configuration chargée :\n";
    print_r($config);

    // Modifier et sauvegarder la configuration
    $config['debug_mode'] = false;
    $config['new_setting'] = 'value';
    $configManager->saveConfig($config);
    echo "Configuration mise à jour et sauvegardée.\n";

    $updatedConfig = $configManager->loadConfig();
    echo "Configuration après mise à jour :\n";
    print_r($updatedConfig);

} catch (\RuntimeException $e) {
    error_log('Erreur de gestion de configuration : ' . $e->getMessage());
    echo "Une erreur est survenue : " . $e->getMessage() . "\n";
}

// Nettoyage (optionnel)
// unlink($configFilePath);
```

### 3.2. Traitement de Fichiers Téléchargés (Uploads)

La gestion des fichiers téléchargés via des formulaires HTML est un cas d'usage très fréquent. PHP fournit des variables superglobales (`$_FILES`) et des fonctions dédiées pour cela.

```php
declare(strict_types=1);

final class FileUploader
{
    private string $uploadDirectory;
    private array $allowedMimeTypes;
    private int $maxFileSize;

    /**
     * @param string $uploadDirectory Le répertoire où stocker les fichiers téléchargés.
     * @param array<string> $allowedMimeTypes Les types MIME autorisés (ex: ['image/jpeg', 'image/png']).
     * @param int $maxFileSize La taille maximale du fichier en octets.
     */
    public function __construct(string $uploadDirectory, array $allowedMimeTypes, int $maxFileSize)
    {
        $this->uploadDirectory = rtrim($uploadDirectory, '/\\') . DIRECTORY_SEPARATOR;
        $this->allowedMimeTypes = $allowedMimeTypes;
        $this->maxFileSize = $maxFileSize;

        if (!is_dir($this->uploadDirectory) && !mkdir($this->uploadDirectory, 0755, true)) {
            throw new \RuntimeException(sprintf('Impossible de créer le répertoire de téléchargement : %s', $this->uploadDirectory));
        }
        if (!is_writable($this->uploadDirectory)) {
            throw new \RuntimeException(sprintf('Le répertoire de téléchargement n\'est pas inscriptible : %s', $this->uploadDirectory));
        }
    }

    /**
     * Gère le téléchargement d'un fichier.
     * @param array<string, mixed> $fileData Les données du fichier depuis $_FILES (ex: $_FILES['my_file']).
     * @return string Le chemin complet du fichier téléchargé.
     * @throws \RuntimeException En cas d'erreur de téléchargement ou de validation.
     */
    public function upload(array $fileData): string
    {
        if (!isset($fileData['error']) || is_array($fileData['error'])) {
            throw new \RuntimeException('Paramètres d\'upload invalides.');
        }

        switch ($fileData['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_NO_FILE:
                throw new \RuntimeException('Aucun fichier envoyé.');
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new \RuntimeException('Taille de fichier dépassée.');
            default:
                throw new \RuntimeException('Erreur d\'upload inconnue.');
        }

        if ($fileData['size'] > $this->maxFileSize) {
            throw new \RuntimeException('Taille de fichier dépassée.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($fileData['tmp_name']);

        if ($mimeType === false || !in_array($mimeType, $this->allowedMimeTypes, true)) {
            throw new \RuntimeException('Type de fichier invalide.');
        }

        // Générer un nom de fichier unique et sécurisé
        $fileName = sha1_file($fileData['tmp_name']) . '.' . pathinfo($fileData['name'], PATHINFO_EXTENSION);
        $destination = $this->uploadDirectory . $fileName;

        if (!move_uploaded_file($fileData['tmp_name'], $destination)) {
            throw new \RuntimeException('Échec du déplacement du fichier téléchargé.');
        }

        return $destination;
    }
}

// Exemple d'utilisation (dans un contexte de requête HTTP POST avec un formulaire)
/*
<form action="upload.php" method="post" enctype="multipart/form-data">
    <input type="file" name="document_file">
    <input type="submit" value="Upload">
</form>
*/

// Dans upload.php
// declare(strict_types=1);
// if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['document_file'])) {
//     try {
//         $uploader = new FileUploader(
//             __DIR__ . '/uploads',
//             ['application/pdf', 'text/plain', 'image/jpeg', 'image/png'],
//             10 * 1024 * 1024 // 10 MB
//         );
//         $uploadedFilePath = $uploader->upload($_FILES['document_file']);
//         echo "Fichier téléchargé avec succès : " . $uploadedFilePath . "\n";
//     } catch (\RuntimeException $e) {
//         echo "Erreur lors du téléchargement : " . $e->getMessage() . "\n";
//     }
// } else {
//     echo "Veuillez soumettre un fichier via le formulaire.\n";
// }
```

### 3.3. Itération sur les Répertoires et Traitement de Fichiers

Parcourir les répertoires pour trouver et traiter des fichiers est une tâche courante, par exemple pour générer des miniatures d'images ou indexer des documents.

```php
declare(strict_types=1);

final class DirectoryProcessor
{
    private string $baseDirectory;

    public function __construct(string $baseDirectory)
    {
        if (!is_dir($baseDirectory)) {
            throw new \InvalidArgumentException(sprintf('Le répertoire de base n\'existe pas : %s', $baseDirectory));
        }
        $this->baseDirectory = $baseDirectory;
    }

    /**
     * Parcourt récursivement un répertoire et applique un callback à chaque fichier.
     * @param callable(string $filePath): void $callback La fonction à exécuter pour chaque fichier.
     * @throws \RuntimeException Si le répertoire ne peut pas être ouvert.
     */
    public function processFilesRecursively(callable $callback): void
    {
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($this->baseDirectory, \FilesystemIterator::SKIP_DOTS),
            \RecursiveIteratorIterator::LEAVES_ONLY
        );

        foreach ($iterator as $file) {
            if ($file->isFile()) {
                $callback($file->getPathname());
            }
        }
    }

    /**
     * Trouve tous les fichiers avec une extension donnée dans un répertoire.
     * @param string $extension L'extension de fichier (ex: 'log', 'txt').
     * @return array<string> Une liste de chemins de fichiers correspondants.
     */
    public function findFilesByExtension(string $extension): array
    {
        $foundFiles = [];
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($this->baseDirectory, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && $file->getExtension() === $extension) {
                $foundFiles[] = $file->getPathname();
            }
        }
        return $foundFiles;
    }
}

// Utilisation
$baseDir = __DIR__ . '/data';

// Créer des fichiers de test
if (!is_dir($baseDir)) {
    mkdir($baseDir, 0755, true);
    file_put_contents($baseDir . '/file1.txt', 'Contenu du fichier 1.');
    file_put_contents($baseDir . '/image.jpg', 'Contenu image.');
    mkdir($baseDir . '/sub_dir', 0755);
    file_put_contents($baseDir . '/sub_dir/file2.txt', 'Contenu du fichier 2.');
    file_put_contents($baseDir . '/sub_dir/log.log', 'Log entry.');
}

try {
    $processor = new DirectoryProcessor($baseDir);

    echo "\nTraitement récursif des fichiers :\n";
    $processor->processFilesRecursively(function (string $filePath): void {
        echo sprintf("  Fichier trouvé : %s (Taille: %d octets)\n", $filePath, filesize($filePath));
    });

    echo "\nRecherche de fichiers .txt :\n";
    $txtFiles = $processor->findFilesByExtension('txt');
    foreach ($txtFiles as $file) {
        echo "  Fichier TXT : " . $file . "\n";
    }

} catch (\InvalidArgumentException | \RuntimeException $e) {
    error_log('Erreur de traitement de répertoire : ' . $e->getMessage());
    echo "Une erreur est survenue : " . $e->getMessage() . "\n";
}

// Nettoyage (optionnel)
// function deleteDir(string $dirPath): void {
//     if (!is_dir($dirPath)) { return; }
//     $files = glob($dirPath . '/*', GLOB_MARK);
//     foreach ($files as $file) {
//         if (is_dir($file)) { deleteDir($file); } else { unlink($file); }
//     }
//     rmdir($dirPath);
// }
// deleteDir($baseDir);
```

### 3.4. Gestion des Flux Réseau (Sockets)

PHP peut interagir avec des sockets réseau pour des communications client-serveur de bas niveau, bien que des bibliothèques HTTP ou des clients de base de données soient généralement préférés pour des cas d'usage spécifiques.

```php
declare(strict_types=1);

final class SimpleTcpClient
{
    private string $host;
    private int $port;

    public function __construct(string $host, int $port)
    {
        $this->host = $host;
        $this->port = $port;
    }

    /**
     * Envoie un message à un serveur TCP et reçoit une réponse.
     * @param string $message Le message à envoyer.
     * @return string La réponse du serveur.
     * @throws \RuntimeException En cas d'erreur de connexion ou de communication.
     */
    public function sendMessage(string $message): string
    {
        $socket = @fsockopen($this->host, $this->port, $errno, $errstr, 10);
        if ($socket === false) {
            throw new \RuntimeException(sprintf('Impossible de se connecter au serveur TCP %s:%d : [%d] %s', $this->host, $this->port, $errno, $errstr));
        }

        try {
            fwrite($socket, $message . "\n");
            $response = '';
            while (!feof($socket)) {
                $response .= fread($socket, 1024);
            }
            return trim($response);
        } finally {
            fclose($socket);
        }
    }
}

// Exemple d'utilisation (nécessite un serveur TCP simple écoutant sur localhost:8000)
/*
// Pour tester, vous pouvez utiliser un serveur Python simple:
// python -m http.server 8000
// Ou un serveur PHP simple:
// php -S localhost:8000
*/

// $client = new SimpleTcpClient('localhost', 8000);
// try {
//     $response = $client->sendMessage('Hello from PHP!');
//     echo "Réponse du serveur : " . $response . "\n";
// } catch (\RuntimeException $e) {
//     echo "Erreur client TCP : " . $e->getMessage() . "\n";
// }
```

## 4. Techniques Avancées

Au-delà des opérations de base, PHP offre des techniques avancées pour une gestion plus fine et plus performante des I/O.

### 4.1. Wrappers de Flux Personnalisés

Les wrappers de flux personnalisés permettent d'intercepter les opérations de fichier et de les rediriger vers une logique métier spécifique. Cela peut être utile pour accéder à des données stockées dans une base de données, un cache, ou un service externe comme s'il s'agissait de fichiers locaux.

Pour créer un wrapper, il faut implémenter l'interface `php_user_filter` ou enregistrer une classe avec `stream_wrapper_register()` qui implémente les méthodes `stream_open`, `stream_read`, `stream_write`, `stream_close`, etc.

```php
declare(strict_types=1);

final class DatabaseStreamWrapper
{
    public mixed $context;
    private mixed $resource;
    private string $data;
    private int $position;

    /**
     * Ouvre le flux.
     * @param string $path Le chemin du flux (ex: 
db://table/id).
     * @param string $mode Le mode d'ouverture (ex: 'r', 'w').
     * @param int $options Options supplémentaires.
     * @param ?string &$opened_path Le chemin réel qui a été ouvert.
     * @return bool Vrai en cas de succès, faux sinon.
     */
    public function stream_open(string $path, string $mode, int $options, ?string &$opened_path): bool
    {
        $url = parse_url($path);
        if ($url === false || !isset($url["host"]) || !isset($url["path"])) {
            return false;
        }

        $table = $url["host"];
        $id = trim($url["path"], '/');

        // Simuler la récupération de données depuis une base de données
        // En production, cela impliquerait une connexion PDO ou autre ORM
        $mockDb = [
            'users' => [
                '1' => '{"id":1,"name":"Alice"}',
                '2' => '{"id":2,"name":"Bob"}',
            ],
            'products' => [
                '101' => '{"id":101,"product":"Laptop"}',
            ],
        ];

        if (isset($mockDb[$table][$id])) {
            $this->data = $mockDb[$table][$id];
            $this->position = 0;
            $opened_path = $path;
            return true;
        }

        return false;
    }

    /**
     * Lit des données du flux.
     * @param int $count Le nombre d'octets à lire.
     * @return string Les données lues.
     */
    public function stream_read(int $count): string
    {
        $ret = substr($this->data, $this->position, $count);
        $this->position += strlen($ret);
        return $ret;
    }

    /**
     * Retourne la position actuelle du pointeur de lecture/écriture.
     * @return int La position actuelle.
     */
    public function stream_tell(): int
    {
        return $this->position;
    }

    /**
     * Vérifie si le pointeur de fichier est à la fin du flux.
     * @return bool Vrai si à la fin, faux sinon.
     */
    public function stream_eof(): bool
    {
        return $this->position >= strlen($this->data);
    }

    /**
     * Déplace le pointeur de lecture/écriture.
     * @param int $offset Le décalage.
     * @param int $whence La position de départ (SEEK_SET, SEEK_CUR, SEEK_END).
     * @return bool Vrai en cas de succès, faux sinon.
     */
    public function stream_seek(int $offset, int $whence = SEEK_SET): bool
    {
        switch ($whence) {
            case SEEK_SET:
                if ($offset >= 0 && $offset < strlen($this->data)) {
                    $this->position = $offset;
                    return true;
                }
                break;
            case SEEK_CUR:
                if ($this->position + $offset >= 0 && $this->position + $offset < strlen($this->data)) {
                    $this->position += $offset;
                    return true;
                }
                break;
            case SEEK_END:
                if (strlen($this->data) + $offset >= 0 && strlen($this->data) + $offset < strlen($this->data)) {
                    $this->position = strlen($this->data) + $offset;
                    return true;
                }
                break;
        }
        return false;
    }

    /**
     * Retourne les statistiques du flux.
     * @return array<string, mixed> Les statistiques.
     */
    public function stream_stat(): array
    {
        return [
            'size' => strlen($this->data),
            'mode' => 0777, // Permissions simulées
            // ... autres stats pertinentes
        ];
    }

    /**
     * Ferme le flux.
     */
    public function stream_close(): void
    {
        // Pas de ressource externe à fermer dans cet exemple simple
    }
}

// Enregistrement du wrapper
stream_wrapper_register("db", "DatabaseStreamWrapper");

// Utilisation
try {
    $userData = file_get_contents("db://users/1");
    echo "\nDonnées utilisateur 1 : " . $userData . "\n";

    $productData = file_get_contents("db://products/101");
    echo "Données produit 101 : " . $productData . "\n";

    // Tentative de lire un ID inexistant
    $nonExistentData = file_get_contents("db://users/99");
    if ($nonExistentData === false) {
        echo "Données utilisateur 99 non trouvées (attendu).\n";
    }

} catch (\Throwable $e) {
    error_log("Erreur lors de l'utilisation du wrapper de flux : " . $e->getMessage());
    echo "Une erreur est survenue : " . $e->getMessage() . "\n";
}
```

### 4.2. Verrouillage de Fichier (File Locking)

Le verrouillage de fichier est essentiel dans les environnements multi-processus ou multi-threadés pour éviter les conditions de concurrence et la corruption de données lors de l'écriture dans des fichiers partagés. PHP utilise la fonction `flock()`.

```php
declare(strict_types=1);

final class FileLocker
{
    private string $filePath;

    public function __construct(string $filePath)
    {
        $this->filePath = $filePath;
    }

    /**
     * Écrit du contenu dans un fichier avec un verrou exclusif.
     * @param string $content Le contenu à écrire.
     * @return bool Vrai en cas de succès, faux sinon.
     */
    public function writeExclusive(string $content): bool
    {
        $fileHandle = fopen($this->filePath, 'c+'); // 'c+' pour créer si n'existe pas, lire/écrire
        if ($fileHandle === false) {
            error_log(sprintf('Impossible d\'ouvrir le fichier pour écriture exclusive : %s', $this->filePath));
            return false;
        }

        // Tente d'obtenir un verrou exclusif (bloquant)
        if (!flock($fileHandle, LOCK_EX)) {
            fclose($fileHandle);
            error_log(sprintf('Impossible d\'obtenir un verrou exclusif sur le fichier : %s', $this->filePath));
            return false;
        }

        try {
            ftruncate($fileHandle, 0); // Tronquer le fichier à 0 octets
            rewind($fileHandle); // Remettre le pointeur au début
            fwrite($fileHandle, $content);
            return true;
        } finally {
            flock($fileHandle, LOCK_UN); // Libérer le verrou
            fclose($fileHandle);
        }
    }

    /**
     * Lit le contenu d'un fichier avec un verrou partagé.
     * @return ?string Le contenu du fichier, ou null en cas d'échec.
     */
    public function readShared(): ?string
    {
        $fileHandle = fopen($this->filePath, 'r');
        if ($fileHandle === false) {
            error_log(sprintf('Impossible d\'ouvrir le fichier pour lecture partagée : %s', $this->filePath));
            return null;
        }

        // Tente d'obtenir un verrou partagé (bloquant)
        if (!flock($fileHandle, LOCK_SH)) {
            fclose($fileHandle);
            error_log(sprintf('Impossible d\'obtenir un verrou partagé sur le fichier : %s', $this->filePath));
            return null;
        }

        try {
            $contents = stream_get_contents($fileHandle);
            return $contents !== false ? $contents : null;
        } finally {
            flock($fileHandle, LOCK_UN); // Libérer le verrou
            fclose($fileHandle);
        }
    }
}

// Utilisation
$lockFilePath = __DIR__ . '/shared_data.txt';
$locker = new FileLocker($lockFilePath);

// Simuler deux processus écrivant et lisant
// Processus 1
$locker->writeExclusive('Données du processus 1: ' . date('Y-m-d H:i:s'));
echo "Processus 1 a écrit.\n";

// Processus 2 (peut être exécuté dans un script séparé ou après un court délai)
// $locker->writeExclusive('Données du processus 2: ' . date('Y-m-d H:i:s'));
// echo "Processus 2 a écrit.\n";

$readContent = $locker->readShared();
echo "Contenu lu : " . ($readContent ?? 'Erreur de lecture') . "\n";

// Nettoyage (optionnel)
// unlink($lockFilePath);
```

### 4.3. I/O Non Bloquantes (Asynchrones)

Bien que PHP soit principalement synchrone, il est possible de réaliser des I/O non bloquantes, notamment pour les opérations réseau, en utilisant `stream_set_blocking(false)` et en combinant avec `stream_select()` pour multiplexer les opérations sur plusieurs flux. Des bibliothèques comme `ReactPHP` ou des extensions comme `Swoole` offrent des solutions plus complètes pour la programmation asynchrone.

```php
declare(strict_types=1);

final class NonBlockingTcpClient
{
    private string $host;
    private int $port;

    public function __construct(string $host, int $port)
    {
        $this->host = $host;
        $this->port = $port;
    }

    /**
     * Envoie un message à un serveur TCP de manière non bloquante.
     * @param string $message Le message à envoyer.
     * @return string La réponse du serveur.
     * @throws \RuntimeException En cas d'erreur de connexion ou de communication.
     */
    public function sendNonBlockingMessage(string $message): string
    {
        $socket = @stream_socket_client(sprintf('tcp://%s:%d', $this->host, $this->port), $errno, $errstr, 30);
        if ($socket === false) {
            throw new \RuntimeException(sprintf('Impossible de se connecter au serveur TCP : [%d] %s', $errno, $errstr));
        }

        stream_set_blocking($socket, false); // Rendre le socket non bloquant

        fwrite($socket, $message . "\n");

        $read = [$socket];
        $write = null;
        $except = null;
        $response = '';

        // Attendre que le socket soit prêt à lire pendant un certain temps
        $selectResult = stream_select($read, $write, $except, 5); // Timeout de 5 secondes

        if ($selectResult === false) {
            fclose($socket);
            throw new \RuntimeException('Erreur lors de la sélection du flux.');
        } elseif ($selectResult === 0) {
            fclose($socket);
            throw new \RuntimeException('Timeout de lecture du serveur.');
        } else {
            // Le socket est prêt à lire
            while (!feof($socket)) {
                $chunk = fread($socket, 1024);
                if ($chunk === false || $chunk === '') {
                    break; // Plus de données ou erreur de lecture
                }
                $response .= $chunk;
            }
        }

        fclose($socket);
        return trim($response);
    }
}

// Exemple d'utilisation (nécessite un serveur TCP simple)
// $client = new NonBlockingTcpClient('localhost', 8000);
// try {
//     $response = $client->sendNonBlockingMessage('Hello non-blocking!');
//     echo "Réponse non bloquante du serveur : " . $response . "\n";
// } catch (\RuntimeException $e) {
//     echo "Erreur client TCP non bloquant : " . $e->getMessage() . "\n";
// }
```

## 5. Considérations de Performance, Sécurité et Scalabilité

Les opérations I/O sont souvent des goulots d'étranglement en termes de performance et présentent des risques de sécurité importants si elles ne sont pas gérées correctement. Une bonne conception est cruciale pour la scalabilité.

### 5.1. Performance

*   **Mise en Cache (Caching)** : Pour les lectures fréquentes de fichiers statiques (configurations, templates), utilisez des mécanismes de cache (APCu, Redis, Memcached) pour stocker le contenu en mémoire et éviter les lectures disque répétées. PHP Opcache met en cache le bytecode PHP compilé, réduisant ainsi les I/O disque pour la lecture des fichiers `.php`.
*   **Opérations en Bloc** : Préférez `file_get_contents()` et `file_put_contents()` pour les petits fichiers, car ils sont optimisés pour des opérations en une seule fois. Pour les fichiers plus grands, utilisez `fopen()`, `fread()`, `fwrite()` avec des tampons (`buffer`) pour lire/écrire par morceaux, ce qui réduit la consommation de mémoire.
*   **Chemins Absolus** : Utilisez toujours des chemins absolus (`__DIR__`, `__FILE__`) pour éviter les recherches de chemins relatifs, qui peuvent être coûteuses et sujettes à des erreurs de contexte.
*   **Minimiser les Appels Système** : Chaque opération I/O implique un appel système, qui est coûteux. Regroupez les opérations lorsque c'est possible. Par exemple, utilisez `scandir()` une fois plutôt que `opendir()` + `readdir()` + `closedir()` dans une boucle si vous avez juste besoin de la liste des fichiers.
*   **JIT (Just-In-Time Compilation)** : Avec PHP 8+, le JIT peut améliorer les performances des opérations I/O intensives en CPU (par exemple, le traitement de données après lecture), mais son impact direct sur les I/O disque est limité.

### 5.2. Sécurité

Les opérations I/O sont une source majeure de vulnérabilités si elles ne sont pas sécurisées. Les risques incluent l'inclusion de fichiers à distance, la traversée de répertoire, l'exécution de code arbitraire, et la divulgation d'informations.

*   **Validation des Entrées** : Ne faites jamais confiance aux entrées utilisateur (noms de fichiers, chemins, contenu). Validez et nettoyez toujours toutes les données avant de les utiliser dans des opérations de système de fichiers.
    *   **Noms de Fichiers** : Utilisez `basename()` pour extraire le nom de fichier sans le chemin, et filtrez les caractères non alphanumériques ou les caractères spéciaux (`..`, `/`, `\`).
    *   **Chemins** : N'autorisez jamais les chemins relatifs fournis par l'utilisateur. Utilisez `realpath()` pour résoudre les chemins en chemins absolus canoniques et vérifiez qu'ils se trouvent dans un répertoire autorisé (`chroot` ou un répertoire de base défini).
*   **Permissions** : Appliquez le principe du moindre privilège. Les fichiers et répertoires doivent avoir les permissions minimales nécessaires pour fonctionner. Le serveur web (utilisateur `www-data` ou similaire) ne devrait avoir des droits d'écriture que sur les répertoires de cache, de téléchargement, et de logs, jamais sur le code source de l'application.
*   **Inclusion de Fichiers** : Soyez extrêmement prudent avec `include`, `require`, `include_once`, `require_once` lorsque le chemin du fichier est basé sur une entrée utilisateur. Cela peut mener à des vulnérabilités d'inclusion de fichiers locaux (LFI) ou distants (RFI).
*   **Téléchargement de Fichiers (Uploads)** :
    *   **Vérification du Type MIME** : Ne vous fiez pas uniquement à l'extension de fichier. Utilisez `finfo_open()` ou l'extension `fileinfo` pour vérifier le type MIME réel du fichier.
    *   **Renommage** : Renommez toujours les fichiers téléchargés avec un nom unique et non prévisible (par exemple, un hachage SHA-256) pour éviter les attaques d'exécution de script.
    *   **Stockage** : Stockez les fichiers téléchargés en dehors de la racine web (`document root`) si possible, ou dans un répertoire où l'exécution de scripts est désactivée.
    *   **Analyse Antivirus** : Si possible, analysez les fichiers téléchargés avec un antivirus.
*   **Sécurisation des Flux** : Utilisez `https://` pour les communications réseau sensibles. Vérifiez les certificats SSL/TLS.

### 5.3. Scalabilité

*   **Stockage Distant** : Pour les applications distribuées ou à haute disponibilité, le stockage local n'est pas suffisant. Utilisez des solutions de stockage objet (Amazon S3, Google Cloud Storage) ou des systèmes de fichiers distribués (NFS, GlusterFS) pour les fichiers partagés.
*   **Bases de Données** : Pour les données structurées, les bases de données sont généralement plus scalables et performantes que les fichiers plats, offrant des fonctionnalités d'indexation, de requêtes complexes et de gestion de la concurrence.
*   **Files d'Attente de Messages** : Pour les opérations I/O longues (traitement d'images, envoi d'e-mails), utilisez des files d'attente de messages (RabbitMQ, Kafka, SQS) pour décharger ces tâches vers des processus worker asynchrones, évitant ainsi de bloquer la requête HTTP principale.
*   **CDN (Content Delivery Network)** : Pour les actifs statiques (images, CSS, JS), utilisez un CDN pour distribuer le contenu géographiquement et réduire la charge sur le serveur d'origine.

## 6. Bonnes Pratiques et Erreurs Courantes

### Bonnes Pratiques

*   **Gestion des Erreurs** : Vérifiez toujours les valeurs de retour des fonctions I/O et utilisez des exceptions pour une gestion d'erreur robuste, surtout dans le code orienté objet.
*   **Fermeture des Descripteurs** : Fermez toujours les descripteurs de fichier (`fclose()`) dès que vous avez terminé de les utiliser pour libérer les ressources système.
*   **Utilisation des Constantes** : Utilisez les constantes PHP (`DIRECTORY_SEPARATOR`, `PATHINFO_EXTENSION`, `LOCK_EX`) pour une meilleure lisibilité et portabilité.
*   **Chemins Absolus** : Préférez les chemins absolus pour éviter les ambiguïtés et les problèmes de contexte.
*   **Encapsulation** : Encapsulez la logique I/O complexe dans des classes dédiées (par exemple, un `FileManager`, `Uploader`, `Logger`) pour améliorer la maintenabilité et la testabilité.
*   **Utilisation des Flux** : Exploitez la puissance des flux et de leurs wrappers pour une abstraction flexible des sources de données.
*   **Testabilité** : Concevez votre code I/O de manière à pouvoir le tester facilement, par exemple en injectant des dépendances pour les opérations de fichier ou en utilisant des systèmes de fichiers virtuels pour les tests unitaires.
*   **PSR (PHP Standard Recommendations)** : Suivez les standards de codage PSR pour la cohérence et la lisibilité du code.

### Erreurs Courantes

*   **Oubli de `fclose()`** : Ne pas fermer les descripteurs de fichier peut entraîner des fuites de ressources et des verrous persistants.
*   **Confiance Aveugle aux Entrées Utilisateur** : Utiliser directement les chemins ou noms de fichiers fournis par l'utilisateur sans validation ni nettoyage.
*   **Mauvaise Gestion des Permissions** : Accorder des permissions trop larges aux fichiers et répertoires, augmentant les risques de sécurité.
*   **Utilisation de `@` pour Supprimer les Erreurs** : Masquer les erreurs I/O avec l'opérateur de suppression d'erreurs (`@`) au lieu de les gérer correctement.
*   **Opérations I/O Bloquantes dans les Requêtes Web** : Effectuer des opérations I/O longues et bloquantes directement dans le thread principal d'une requête HTTP, ce qui dégrade les performances et l'expérience utilisateur.
*   **Non-gestion des Conditions de Concurrence** : Ne pas utiliser de verrouillage de fichier (`flock()`) lors de l'écriture dans des fichiers partagés, ce qui peut entraîner une corruption des données.
*   **Dépendance au Répertoire de Travail Actuel** : Ne pas utiliser de chemins absolus, ce qui peut entraîner des comportements inattendus lorsque le script est exécuté depuis différents répertoires.

## 7. Recommandations de Production et Observabilité

Pour des applications PHP en production, une configuration et une surveillance adéquates des opérations I/O sont essentielles.

### 7.1. Configuration `php.ini`

Plusieurs directives `php.ini` sont pertinentes pour les I/O :

*   `upload_max_filesize` et `post_max_size` : Définissent la taille maximale des fichiers téléchargeables. Assurez-vous qu'elles sont suffisamment grandes pour vos besoins, mais pas excessivement pour éviter les attaques par déni de service.
*   `file_uploads` : Active ou désactive les téléchargements de fichiers via HTTP.
*   `allow_url_fopen` et `allow_url_include` : Contrôlent si PHP peut ouvrir des URL comme des fichiers. `allow_url_fopen` est souvent nécessaire pour les communications HTTP, mais `allow_url_include` devrait être désactivé pour des raisons de sécurité, sauf si absolument nécessaire et avec une extrême prudence.
*   `open_basedir` : Restreint les fichiers qui peuvent être ouverts par PHP à un ensemble de répertoires spécifiés. C'est une mesure de sécurité importante pour empêcher l'accès à des fichiers en dehors de la racine de l'application.
*   `error_log` et `log_errors` : Configurent l'emplacement et l'activation des logs d'erreurs PHP. Les erreurs I/O doivent être loguées pour faciliter le débogage.

### 7.2. Logs et Monitoring

*   **Journalisation des Erreurs** : Configurez PHP pour journaliser toutes les erreurs (y compris les avertissements I/O) dans un fichier de log dédié. Utilisez des bibliothèques de journalisation comme Monolog pour une gestion plus avancée des logs.
*   **Surveillance des Ressources** : Surveillez l'utilisation du disque (espace libre, IOPS), l'utilisation de la mémoire et l'activité réseau sur le serveur. Des outils comme `iostat`, `vmstat`, `htop` peuvent fournir des informations précieuses.
*   **Tracer les Opérations I/O** : Pour les problèmes de performance, des outils de traçage de bas niveau (par exemple, `strace` sur Linux) peuvent aider à identifier les appels système I/O coûteux.

### 7.3. Conteneurisation (Docker)

Lors de l'exécution d'applications PHP dans des conteneurs Docker, la gestion des I/O a des implications spécifiques :

*   **Volumes Persistants** : Les données qui doivent persister au-delà de la durée de vie d'un conteneur (téléchargements, logs, configurations) doivent être stockées dans des volumes Docker ou des montages de bind. Ne stockez jamais de données importantes directement dans le système de fichiers du conteneur, car elles seraient perdues à la recréation du conteneur.
*   **Images Légères** : Utilisez des images Docker de base légères (par exemple, `php:8.x-fpm-alpine`) pour réduire la taille des images et les temps de démarrage.
*   **Configuration Externe** : Montez les fichiers `php.ini` et les configurations d'application en tant que volumes pour faciliter la gestion et les mises à jour sans reconstruire l'image du conteneur.

## 8. Références Officielles

*   **Documentation PHP - Fonctions de système de fichiers** : [https://www.php.net/manual/fr/book.filesystem.php](https://www.php.net/manual/fr/book.filesystem.php)
*   **Documentation PHP - Flux (Streams)** : [https://www.php.net/manual/fr/book.stream.php](https://www.php.net/manual/fr/book.stream.php)
*   **Documentation PHP - Gestion des téléchargements de fichiers** : [https://www.php.net/manual/fr/features.file-upload.php](https://www.php.net/manual/fr/features.file-upload.php)
*   **Documentation PHP - `flock()`** : [https://www.php.net/manual/fr/function.flock.php](https://www.php.net/manual/fr/function.flock.php)
*   **OWASP Top 10** : [https://owasp.org/www-project-top-ten/](https://owasp.org/www-project-top-ten/)
*   **PSR (PHP Standard Recommendations)** : [https://www.php-fig.org/psr/](https://www.php-fig.org/psr/)
*   **Monolog (bibliothèque de journalisation)** : [https://github.com/Seldaek/monolog](https://github.com/Seldaek/monolog)
*   **ReactPHP (bibliothèque pour I/O asynchrones)** : [https://reactphp.org/](https://reactphp.org/)
*   **Swoole (extension pour I/O asynchrones)** : [https://www.swoole.co.uk/](https://www.swoole.co.uk/)
