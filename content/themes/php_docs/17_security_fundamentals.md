# PHP
## Security Fundamentals

### 1. Vue d'ensemble et Concepts Clés

La sécurité des applications web développées en PHP repose sur une compréhension approfondie des vecteurs d'attaque potentiels et sur l'application rigoureuse de principes de défense en profondeur. Historiquement perçu comme vulnérable en raison de sa flexibilité et de sa courbe d'apprentissage accessible, PHP a considérablement évolué. Les versions modernes (PHP 8.x) intègrent des mécanismes robustes de typage, de cryptographie et de gestion des erreurs qui facilitent la création d'applications hautement sécurisées.

Le concept fondamental de la sécurité en PHP se résume souvent à l'adage : **"Filtrer les entrées, échapper les sorties"** (Filter In, Escape Out). Toute donnée provenant de l'extérieur du script (formulaires utilisateur, paramètres d'URL, en-têtes HTTP, cookies, ou même bases de données et API externes) doit être considérée comme non fiable. La validation des entrées garantit que les données correspondent au format attendu, tandis que l'échappement des sorties prévient l'interprétation malveillante de ces données par le navigateur ou le système cible.

Parmi les terminologies et concepts clés, nous retrouvons :
- **Injection SQL (SQLi)** : L'altération de requêtes de base de données par l'insertion de code SQL malveillant.
- **Cross-Site Scripting (XSS)** : L'injection de scripts exécutables dans le navigateur d'un utilisateur à son insu.
- **Cross-Site Request Forgery (CSRF)** : L'exploitation de la session active d'un utilisateur pour lui faire exécuter des actions non désirées.
- **Session Hijacking et Fixation** : Le vol ou l'imposition d'un identifiant de session pour usurper l'identité d'un utilisateur légitime.
- **Injection de Commandes (Command Injection)** : L'exécution de commandes système arbitraires via des fonctions PHP mal sécurisées.

La sécurité ne se limite pas au code applicatif ; elle englobe également la configuration de l'environnement d'exécution, la gestion des dépendances et l'architecture globale du système.

### 2. Fonctionnalités du Langage et Comportement au Runtime

Le comportement au runtime de PHP est fortement influencé par sa configuration, principalement définie dans le fichier `php.ini`. Une configuration inadéquate peut exposer l'application à des risques majeurs, indépendamment de la qualité du code source.

La gestion de la mémoire en PHP est automatique, gérée par un ramasse-miettes (Garbage Collector) qui libère les ressources allouées aux variables lorsqu'elles ne sont plus référencées. Cependant, des limites strictes doivent être imposées pour prévenir les attaques par déni de service (DoS) visant à épuiser la mémoire du serveur. Les directives `memory_limit`, `post_max_size` et `upload_max_filesize` sont cruciales pour contrôler la consommation de ressources.

L'isolation de l'environnement d'exécution est une autre fonctionnalité vitale. La directive `open_basedir` restreint les fichiers que PHP est autorisé à ouvrir à une arborescence de répertoires spécifique, limitant ainsi l'impact d'une vulnérabilité d'inclusion de fichier local (LFI). De plus, la désactivation des fonctions dangereuses via `disable_functions` (telles que `exec`, `shell_exec`, `system`, `passthru`, `eval`) réduit considérablement la surface d'attaque en empêchant l'exécution de commandes système, même si un attaquant parvient à injecter du code PHP.

Avec l'introduction du compilateur à la volée (JIT - Just-In-Time) dans PHP 8, le code est compilé en langage machine pour améliorer les performances. Bien que le JIT n'introduise pas de vulnérabilités directes, il modifie le comportement d'exécution en mémoire. Il est essentiel de s'assurer que les extensions de sécurité, telles que Snuffleupagus, sont compatibles avec la configuration JIT utilisée.

Enfin, la gestion des erreurs au runtime doit être strictement contrôlée. En environnement de production, la directive `display_errors` doit impérativement être définie sur `Off` pour éviter la fuite d'informations sensibles (chemins de fichiers, requêtes SQL, variables d'environnement) via les traces de pile (stack traces). Les erreurs doivent être redirigées vers des fichiers journaux sécurisés via `log_errors`.

### 3. Cas d'Usage et Workflows Courants

L'implémentation de la sécurité dans les workflows quotidiens nécessite l'utilisation des fonctionnalités modernes de PHP 8.x. Le code suivant illustre un service d'authentification robuste, utilisant le typage strict, la promotion de constructeur, les classes en lecture seule (`readonly`), et les requêtes préparées avec PDO.

```php
<?php

declare(strict_types=1);

namespace App\Security;

use PDO;
use PDOException;
use RuntimeException;

/**
 * Représente un utilisateur authentifié.
 */
readonly class AuthenticatedUser
{
    public function __construct(
        public int $id,
        public string $username,
        public string $email
    ) {}
}

/**
 * Service gérant l'authentification sécurisée des utilisateurs.
 */
class AuthenticationService
{
    public function __construct(
        private PDO $databaseConnection
    ) {}

    /**
     * Tente d'authentifier un utilisateur avec son email et son mot de passe.
     *
     * @param string $email L'adresse email de l'utilisateur.
     * @param string $plainTextPassword Le mot de passe en clair fourni par l'utilisateur.
     * @return AuthenticatedUser|null Retourne l'utilisateur si l'authentification réussit, null sinon.
     */
    public function authenticate(string $email, string $plainTextPassword): ?AuthenticatedUser
    {
        // Validation stricte du format de l'email
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return null;
        }

        try {
            // Utilisation de requêtes préparées pour prévenir les injections SQL
            $statement = $this->databaseConnection->prepare(
                'SELECT id, username, email, password_hash FROM users WHERE email = :email LIMIT 1'
            );
            
            $statement->execute(['email' => $email]);
            $userData = $statement->fetch(PDO::FETCH_ASSOC);

            if ($userData === false) {
                // Délai artificiel pour mitiger les attaques par énumération d'utilisateurs
                usleep(random_int(100000, 300000));
                return null;
            }

            // Vérification sécurisée du mot de passe
            if (password_verify($plainTextPassword, $userData['password_hash'])) {
                
                // Vérification si le hachage doit être mis à jour (ex: changement d'algorithme ou de coût)
                if (password_needs_rehash($userData['password_hash'], PASSWORD_ARGON2ID)) {
                    $this->rehashPassword($userData['id'], $plainTextPassword);
                }

                // Régénération de l'identifiant de session pour prévenir la fixation de session
                if (session_status() === PHP_SESSION_ACTIVE) {
                    session_regenerate_id(true);
                }

                return new AuthenticatedUser(
                    id: (int) $userData['id'],
                    username: $userData['username'],
                    email: $userData['email']
                );
            }

            return null;

        } catch (PDOException $e) {
            // Journalisation de l'erreur en interne sans exposer les détails à l'utilisateur
            error_log('Erreur de base de données lors de l\'authentification : ' . $e->getMessage());
            throw new RuntimeException('Une erreur interne est survenue lors de l\'authentification.');
        }
    }

    /**
     * Met à jour le hachage du mot de passe dans la base de données.
     */
    private function rehashPassword(int $userId, string $plainTextPassword): void
    {
        $newHash = password_hash($plainTextPassword, PASSWORD_ARGON2ID);
        $statement = $this->databaseConnection->prepare(
            'UPDATE users SET password_hash = :hash WHERE id = :id'
        );
        $statement->execute([
            'hash' => $newHash,
            'id' => $userId
        ]);
    }
}
```

Ce workflow démontre plusieurs principes essentiels : la validation des entrées (`filter_var`), la prévention des injections SQL (requêtes préparées PDO), le hachage sécurisé des mots de passe (`password_verify` et `password_needs_rehash` avec Argon2id), la prévention de la fixation de session (`session_regenerate_id`), et la gestion sécurisée des erreurs.

### 4. Techniques Avancées

Pour les applications nécessitant un niveau de sécurité supérieur, PHP offre des extensions et des techniques avancées.

**Cryptographie avec Sodium**
L'extension `libsodium`, intégrée au cœur de PHP depuis la version 7.2, fournit des primitives cryptographiques modernes et sécurisées. Contrairement aux anciennes fonctions de chiffrement, Sodium est conçu pour être résistant aux attaques par canal auxiliaire (side-channel attacks) et offre des API de haut niveau difficiles à mal utiliser. Pour le chiffrement authentifié de données sensibles, `sodium_crypto_aead_xchacha20poly1305_ietf_encrypt` est le standard recommandé.

**Protection contre les attaques temporelles (Timing Attacks)**
Lors de la comparaison de chaînes sensibles (comme des jetons d'API, des signatures HMAC ou des mots de passe), l'utilisation de l'opérateur d'égalité standard (`===`) est vulnérable aux attaques temporelles. L'attaquant peut déduire le contenu de la chaîne en mesurant le temps de réponse, car la comparaison standard s'arrête au premier caractère différent. La fonction `hash_equals()` effectue une comparaison en temps constant, neutralisant cette menace.

**Content Security Policy (CSP) et En-têtes de Sécurité**
La protection contre les attaques XSS et les injections de données ne repose pas uniquement sur l'échappement des sorties. L'émission d'en-têtes HTTP de sécurité stricts est une technique avancée indispensable. PHP permet de définir ces en-têtes via la fonction `header()`. Une politique CSP stricte limite les sources à partir desquelles les scripts, styles et autres ressources peuvent être chargés.

```php
header("Content-Security-Policy: default-src 'self'; script-src 'self' https://trusted.cdn.com; object-src 'none';");
header("X-Frame-Options: DENY");
header("X-Content-Type-Options: nosniff");
header("Strict-Transport-Security: max-age=31536000; includeSubDomains; preload");
```

### 5. Considérations de Performance, Sécurité et Scalabilité

La sécurité a souvent un coût en termes de performances, et il est crucial de trouver le bon équilibre pour maintenir la scalabilité de l'application.

**Coût du Hachage des Mots de Passe**
Les algorithmes de hachage modernes comme Argon2id ou Bcrypt sont intentionnellement lents et gourmands en ressources (CPU et mémoire) pour résister aux attaques par force brute et par dictionnaire. Lors d'un pic de trafic avec de nombreuses tentatives de connexion, cela peut entraîner un épuisement des ressources du serveur (DoS). Pour pallier ce problème, il est recommandé de déporter l'authentification sur des serveurs dédiés ou d'implémenter des mécanismes de limitation de taux (Rate Limiting) stricts au niveau du pare-feu applicatif (WAF) ou du serveur web (Nginx/Apache).

**Sécurisation des Sessions Distribuées**
Dans une architecture scalable (plusieurs serveurs web derrière un équilibreur de charge), les sessions PHP basées sur des fichiers locaux ne fonctionnent plus. L'utilisation de bases de données en mémoire comme Redis ou Memcached est nécessaire. Il est impératif de sécuriser ces connexions (via TLS) et de s'assurer que les données de session stockées dans Redis sont chiffrées si le réseau interne n'est pas totalement de confiance.

**Optimisation avec Opcache**
L'extension Opcache améliore considérablement les performances en stockant le bytecode précompilé des scripts PHP en mémoire partagée. D'un point de vue sécurité, il est important de configurer `opcache.restrict_api` pour empêcher des scripts malveillants de vider le cache ou d'accéder à des informations sur d'autres scripts en cours d'exécution sur le même serveur.

### 6. Bonnes Pratiques et Erreurs Courantes

L'écosystème PHP a défini des standards stricts pour éviter les pièges historiques. Le tableau suivant compare les erreurs courantes aux bonnes pratiques modernes.

| Catégorie | Erreur Courante (À éviter) | Bonne Pratique Moderne (À adopter) |
| :--- | :--- | :--- |
| **Base de données** | Concaténation de variables dans les requêtes SQL (`"SELECT * FROM users WHERE id = " . $id`). | Utilisation systématique de requêtes préparées avec PDO ou Doctrine DBAL. |
| **Mots de passe** | Utilisation de `md5()` ou `sha1()` pour hacher les mots de passe. | Utilisation de `password_hash()` avec l'algorithme `PASSWORD_ARGON2ID`. |
| **Affichage de données** | Affichage direct des entrées utilisateur (`echo $_GET['name'];`). | Échappement contextuel avec `htmlspecialchars($data, ENT_QUOTES, 'UTF-8')`. |
| **Sessions** | Identifiants de session transmis dans l'URL (`?PHPSESSID=...`). | Configuration `session.use_only_cookies = 1` et cookies `HttpOnly`, `Secure`, `SameSite=Strict`. |
| **Génération d'aléatoire** | Utilisation de `rand()` ou `mt_rand()` pour des jetons de sécurité. | Utilisation de `random_bytes()` ou `random_int()` pour une entropie cryptographiquement sûre. |
| **Validation d'IP** | Confiance aveugle en `$_SERVER['HTTP_X_FORWARDED_FOR']` pour identifier l'IP cliente. | Validation stricte des proxys de confiance avant d'utiliser les en-têtes `X-Forwarded-For`. |

Une erreur particulièrement critique est l'utilisation de la fonction `eval()`. Cette fonction exécute une chaîne de caractères comme du code PHP. Son utilisation crée une vulnérabilité d'injection de code presque inévitable si une partie de la chaîne provient d'une entrée utilisateur. **La règle d'or est de ne jamais utiliser `eval()` dans une application de production.**

### 7. Recommandations de Production et Observabilité

Le déploiement d'une application PHP en production exige une configuration d'environnement durcie et une observabilité complète pour détecter et répondre aux incidents de sécurité.

**Configuration php.ini pour la Production**
Les paramètres suivants doivent être rigoureusement appliqués dans le fichier `php.ini` de production :
```ini
expose_php = Off
display_errors = Off
display_startup_errors = Off
log_errors = On
error_log = /var/log/php/error.log
session.cookie_httponly = 1
session.cookie_secure = 1
session.cookie_samesite = "Strict"
session.use_strict_mode = 1
allow_url_fopen = Off
allow_url_include = Off
disable_functions = exec,passthru,shell_exec,system,proc_open,popen,curl_exec,curl_multi_exec,parse_ini_file,show_source
```

**Conteneurisation et Moindre Privilège**
Lors de l'utilisation de Docker, le processus PHP-FPM ne doit jamais s'exécuter en tant qu'utilisateur `root`. Il doit être configuré pour s'exécuter sous un utilisateur non privilégié (par exemple, `www-data`). Le système de fichiers du conteneur doit être monté en lecture seule (`read-only`), à l'exception des répertoires strictement nécessaires pour les journaux ou les téléchargements de fichiers, qui doivent avoir des permissions d'exécution désactivées.

**Observabilité et Audit**
La sécurité nécessite une visibilité constante. Les journaux d'application doivent enregistrer les événements de sécurité critiques (échecs d'authentification répétés, modifications de privilèges, erreurs de validation de jetons CSRF) sans jamais consigner de données sensibles (mots de passe en clair, numéros de carte de crédit, PII). L'utilisation d'outils d'analyse statique de code (SAST) comme PHPStan ou Psalm dans les pipelines CI/CD, couplée à des vérificateurs de dépendances (comme `composer audit` ou Snyk), permet d'identifier les vulnérabilités avant le déploiement. Pour la protection au runtime, des extensions comme Snuffleupagus offrent un filet de sécurité supplémentaire en bloquant les comportements suspects au niveau du moteur PHP.

### 8. Références Officielles

Pour approfondir les concepts abordés dans ce document, il est fortement recommandé de consulter les ressources officielles et les standards de l'industrie :

1. [Documentation Officielle PHP - Sécurité](https://www.php.net/manual/fr/security.php)
2. [OWASP PHP Configuration Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/PHP_Configuration_Cheat_Sheet.html)
3. [Paragon Initiative Enterprises - The 2018 Guide to Building Secure PHP Software](https://paragonie.com/blog/2017/12/2018-guide-building-secure-php-software)
4. [PHP-FIG - PHP Standards Recommendations (PSR)](https://www.php-fig.org/psr/)
5. [Snuffleupagus - Security module for PHP](https://snuffleupagus.readthedocs.io/)
