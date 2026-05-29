# PHP
## Asynchronous Processing and Queues

### 1. Vue d'ensemble et Concepts Clés

Le traitement asynchrone et l'utilisation de files d'attente (queues) représentent un changement de paradigme fondamental par rapport au modèle d'exécution synchrone et bloquant traditionnel de PHP. Historiquement, PHP a été conçu autour d'une architecture "shared-nothing" où chaque requête HTTP instancie un nouveau processus ou thread, exécute le script de haut en bas, puis détruit l'environnement. Bien que ce modèle offre une excellente isolation et une grande simplicité, il s'avère inefficace pour les opérations d'entrée/sortie (I/O) intensives, telles que les appels réseau, les requêtes de base de données complexes ou le traitement de fichiers volumineux.

Le **traitement asynchrone** permet à un programme d'initier une tâche potentiellement longue et de passer immédiatement à l'exécution d'autres instructions sans attendre la fin de cette tâche. Lorsque la tâche asynchrone est terminée, le programme est notifié via des mécanismes tels que les callbacks, les promesses (Promises) ou les coroutines.

Les **files d'attente (Queues)** sont des structures de données (souvent gérées par des brokers de messages externes comme RabbitMQ, Redis, ou Kafka) qui permettent de découpler la production d'une tâche de son exécution. Un "Producteur" (Producer) place un message représentant une tâche dans la file, et un ou plusieurs "Consommateurs" (Consumers) ou "Travailleurs" (Workers) récupèrent ces messages de manière asynchrone pour les traiter en arrière-plan.

**Concepts fondamentaux :**
- **Event Loop (Boucle d'événements) :** Le cœur de la programmation asynchrone. Il s'agit d'une boucle infinie qui écoute les événements (comme la fin d'une opération I/O) et déclenche les callbacks associés.
- **Message Broker :** Un middleware (ex: RabbitMQ, Redis) qui reçoit, stocke et distribue les messages entre les producteurs et les consommateurs.
- **Worker Process :** Un script PHP exécuté en ligne de commande (CLI) qui tourne en continu, écoute une file d'attente et traite les jobs au fur et à mesure de leur arrivée.
- **Job / Message :** Une unité de travail sérialisée (souvent en JSON) contenant les données nécessaires à l'exécution d'une tâche spécifique.
- **Dead Letter Queue (DLQ) :** Une file d'attente de secours où sont envoyés les messages qui n'ont pas pu être traités avec succès après un certain nombre de tentatives.

### 2. Fonctionnalités du Langage et Comportement au Runtime

Bien que PHP ne possède pas de boucle d'événements native intégrée au cœur du langage (contrairement à Node.js), l'écosystème a évolué pour offrir des solutions robustes via des extensions C et des bibliothèques userland.

**Extensions et Bibliothèques clés :**
- **Swoole / OpenSwoole :** Des extensions C qui transforment PHP en un serveur d'applications asynchrone hautes performances. Elles fournissent des coroutines, une boucle d'événements native, et des clients asynchrones pour les bases de données et Redis.
- **ReactPHP et Amp :** Des bibliothèques écrites en pur PHP (userland) qui implémentent des boucles d'événements et des promesses. Amp utilise intensivement les générateurs (`yield`) et, plus récemment, les Fibers de PHP 8.1 pour simuler des coroutines.
- **Fibers (PHP 8.1+) :** Introduites dans PHP 8.1, les Fibers (RFC: Fibers) fournissent des blocs d'exécution interruptibles de bas niveau. Elles permettent de suspendre et de reprendre l'exécution d'une fonction à n'importe quel point de la pile d'appels, facilitant ainsi la création de coroutines sans nécessiter de syntaxe spéciale comme `async`/`await`.

**Comportement au Runtime avec les Workers :**
Dans un modèle basé sur des files d'attente (ex: Laravel Horizon, Symfony Messenger), le script PHP s'exécute en mode CLI (Command Line Interface). Contrairement au mode FPM (FastCGI Process Manager) où l'état est réinitialisé à chaque requête, un Worker CLI est un processus de longue durée (long-running process).
Cela implique que la mémoire n'est pas automatiquement libérée à la fin d'un job. Les développeurs doivent être extrêmement vigilants concernant les fuites de mémoire (memory leaks), en s'assurant de libérer les ressources, de fermer les connexions non utilisées et de réinitialiser l'état des singletons entre chaque job.

### 3. Cas d'Usage et Workflows Courants

Les cas d'usage typiques pour le traitement asynchrone et les files d'attente incluent l'envoi d'e-mails en masse, le traitement d'images ou de vidéos, la génération de rapports PDF volumineux, et l'interaction avec des API tierces lentes.

Voici un exemple complet et moderne utilisant PHP 8.2+ illustrant un workflow de file d'attente avec un producteur et un consommateur, en simulant l'utilisation d'un broker Redis.

```php
<?php

declare(strict_types=1);

namespace App\Queue;

use Exception;
use RuntimeException;

/**
 * Représente un job à exécuter en arrière-plan.
 */
readonly class SendEmailJob
{
    public function __construct(
        public string $recipientEmail,
        public string $subject,
        public string $body,
    ) {}
}

/**
 * Interface pour le gestionnaire de file d'attente.
 */
interface QueueManagerInterface
{
    public function push(object $job): void;
    public function pop(): ?object;
}

/**
 * Implémentation factice d'un gestionnaire de file d'attente basé sur Redis.
 */
class RedisQueueManager implements QueueManagerInterface
{
    private array $queue = []; // Simulation de Redis en mémoire pour l'exemple

    public function push(object $job): void
    {
        // En production, on sérialiserait l'objet (ex: serialize() ou json_encode())
        // et on l'enverrait à Redis via rpush()
        $this->queue[] = $job;
        echo "[Producer] Job ajouté à la file pour : " . get_class($job) . "\n";
    }

    public function pop(): ?object
    {
        // En production, on utiliserait lpop() ou blpop() sur Redis
        return array_shift($this->queue);
    }
}

/**
 * Le Worker qui traite les jobs en continu.
 */
class Worker
{
    public function __construct(
        private readonly QueueManagerInterface $queueManager,
        private readonly int $maxMemoryMb = 128
    ) {}

    public function run(): never
    {
        echo "[Worker] Démarrage de l'écoute de la file d'attente...\n";

        while (true) {
            $job = $this->queueManager->pop();

            if ($job !== null) {
                $this->processJob($job);
            } else {
                // Pause pour éviter de surcharger le CPU si la file est vide
                usleep(500_000); // 500ms
            }

            $this->checkMemoryUsage();
        }
    }

    private function processJob(object $job): void
    {
        try {
            echo "[Worker] Traitement du job : " . get_class($job) . "\n";
            
            $result = match (true) {
                $job instanceof SendEmailJob => $this->handleSendEmail($job),
                default => throw new RuntimeException("Type de job non supporté."),
            };
            
            echo "[Worker] Job terminé avec succès. Résultat : $result\n";
        } catch (Exception $e) {
            echo "[Worker] Erreur lors du traitement du job : " . $e->getMessage() . "\n";
            // En production : envoyer vers une Dead Letter Queue (DLQ) ou réessayer
        }
    }

    private function handleSendEmail(SendEmailJob $job): string
    {
        // Simulation d'une opération I/O lente (ex: appel API SMTP)
        sleep(2);
        return "Email envoyé à {$job->recipientEmail} avec le sujet '{$job->subject}'";
    }

    private function checkMemoryUsage(): void
    {
        $memoryUsageMb = memory_get_usage(true) / 1024 / 1024;
        if ($memoryUsageMb > $this->maxMemoryMb) {
            echo "[Worker] Limite de mémoire atteinte ({$memoryUsageMb}MB). Arrêt gracieux.\n";
            // En production, un gestionnaire de processus (comme Supervisor) redémarrera le worker
            exit(0);
        }
    }
}

// --- Script d'exécution ---

$queueManager = new RedisQueueManager();

// 1. Le Producteur ajoute des jobs
$queueManager->push(new SendEmailJob('client1@example.com', 'Bienvenue', 'Contenu du message 1'));
$queueManager->push(new SendEmailJob('client2@example.com', 'Facture', 'Contenu du message 2'));

// 2. Le Worker traite les jobs
$worker = new Worker($queueManager);
// Décommenter pour lancer la boucle infinie du worker
// $worker->run();
```

### 4. Techniques Avancées

**Fibers et Coroutines (PHP 8.1+) :**
Les Fibers permettent d'écrire du code asynchrone qui ressemble à du code synchrone. Lorsqu'une opération I/O est initiée, la Fiber est suspendue (`Fiber::suspend()`), rendant le contrôle à la boucle d'événements principale qui peut exécuter d'autres Fibers. Une fois l'I/O terminée, la Fiber est reprise (`Fiber::resume()`). Des frameworks comme Revolt PHP exploitent cette fonctionnalité pour fournir une boucle d'événements transparente.

**Traitement par Lots (Batch Processing) :**
Plutôt que de traiter les messages un par un, il est souvent plus efficace de les regrouper par lots. Par exemple, insérer 1000 enregistrements dans une base de données en une seule requête `INSERT` est considérablement plus rapide que 1000 requêtes individuelles. Les workers peuvent être configurés pour accumuler les messages jusqu'à atteindre une certaine taille de lot ou un délai d'attente (timeout) avant de les traiter.

**Fan-out et Pub/Sub :**
Des patterns architecturaux avancés utilisent des échanges (Exchanges dans RabbitMQ) pour router un seul message vers plusieurs files d'attente simultanément (Fan-out). Cela permet à différents microservices de réagir de manière indépendante au même événement (ex: un événement `UserRegistered` déclenche l'envoi d'un e-mail de bienvenue par un service, et la création d'un profil par un autre).

### 5. Considérations de Performance, Sécurité et Scalabilité

| Aspect | Recommandations et Stratégies |
| :--- | :--- |
| **Performance** | **Opcache :** Indispensable en CLI pour les workers de longue durée. Assurez-vous que `opcache.enable_cli=1` est défini dans le `php.ini`.<br>**JIT (Just-In-Time) :** Introduit dans PHP 8.0, le compilateur JIT peut améliorer les performances des workers effectuant des calculs intensifs (CPU-bound), bien que son impact sur les tâches I/O-bound soit limité.<br>**Connexions Persistantes :** Utilisez des connexions persistantes (ex: `PDO::ATTR_PERSISTENT`) pour les bases de données et Redis afin d'éviter le surcoût d'établissement de connexion à chaque job. |
| **Sécurité** | **Désérialisation Sécurisée :** Les payloads des jobs sont souvent sérialisés. Évitez la fonction native `unserialize()` sur des données non fiables en raison des risques d'injection d'objets (CWE-502). Préférez `json_decode()` avec une validation stricte du schéma des données.<br>**Isolation des Données :** Assurez-vous que les workers traitant des données sensibles s'exécutent dans des environnements isolés avec des privilèges restreints (Principe du moindre privilège). |
| **Scalabilité** | **Mise à l'échelle Horizontale :** Augmentez le nombre de processus workers en fonction de la taille de la file d'attente. Des outils comme Kubernetes (avec KEDA - Kubernetes Event-driven Autoscaling) permettent d'ajuster dynamiquement le nombre de pods workers en fonction de la profondeur de la file RabbitMQ ou Redis.<br>**Partitionnement (Sharding) :** Pour les volumes de messages extrêmes, partitionnez les files d'attente sur plusieurs serveurs de brokers. |

### 6. Bonnes Pratiques et Erreurs Courantes

**Bonnes Pratiques :**
- **Idempotence :** Concevez vos jobs pour qu'ils soient idempotents. Un job doit pouvoir être exécuté plusieurs fois sans modifier l'état final du système au-delà de la première exécution. C'est crucial car les brokers garantissent généralement une livraison "au moins une fois" (at-least-once delivery), ce qui signifie que des doublons peuvent survenir.
- **Gestion des Dépendances :** Injectez les dépendances dans les classes de jobs via le constructeur, mais ne sérialisez pas des objets complexes (comme des instances de PDO ou des entités ORM complètes). Sérialisez uniquement les identifiants (ex: l'ID de l'utilisateur) et rechargez l'entité fraîche depuis la base de données lors de l'exécution du job.
- **Timeouts et Retries :** Définissez des délais d'attente stricts pour l'exécution des jobs. Implémentez des stratégies de réessai avec un délai exponentiel (exponential backoff) pour gérer les pannes transitoires des services externes.

**Erreurs Courantes (Pièges à éviter) :**
- **Fuites de Mémoire (Memory Leaks) :** L'erreur la plus fréquente dans les processus PHP de longue durée. Oublier de désallouer des variables globales, conserver des références circulaires, ou accumuler des logs en mémoire fera inévitablement crasher le worker.
- **État Partagé (Shared State) :** Modifier l'état d'un singleton ou d'une variable statique pendant le traitement d'un job et oublier de le réinitialiser. Le job suivant héritera de cet état corrompu, entraînant des bugs imprévisibles.
- **Connexions Expirées (Stale Connections) :** Les connexions à la base de données peuvent expirer (timeout) si le worker reste inactif trop longtemps. Le worker doit être capable de détecter une connexion perdue (ex: "MySQL server has gone away") et de se reconnecter automatiquement.

### 7. Recommandations de Production et Observabilité

**Gestion des Processus :**
Ne lancez jamais de workers en arrière-plan avec un simple `&` ou `nohup`. Utilisez un gestionnaire de processus robuste comme **Supervisor** ou **Systemd**. Ces outils garantissent que les workers sont redémarrés automatiquement en cas de crash ou de dépassement de la limite de mémoire.

Exemple de configuration Supervisor (`/etc/supervisor/conf.d/worker.conf`) :
```ini
[program:php-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /chemin/vers/projet/bin/console app:consume-messages
autostart=true
autorestart=true
user=www-data
numprocs=8
redirect_stderr=true
stdout_logfile=/chemin/vers/projet/var/log/worker.log
stopwaitsecs=3600
```

**Observabilité et Monitoring :**
- **Logs Structurés :** Utilisez des logs au format JSON (via Monolog) incluant des identifiants de corrélation (Correlation IDs) pour tracer le parcours d'un message à travers différents services.
- **Métriques :** Surveillez activement la "profondeur de la file" (Queue Depth - le nombre de messages en attente) et le "temps de traitement" (Processing Time). Des outils comme Prometheus couplés à Grafana sont standards pour visualiser ces métriques.
- **APM (Application Performance Monitoring) :** Intégrez des solutions comme Datadog, New Relic ou Blackfire pour profiler les workers en production et identifier les goulots d'étranglement (bottlenecks) au niveau du code ou des requêtes SQL.

### 8. Références Officielles

1. [Documentation Officielle PHP - Fibers](https://www.php.net/manual/fr/language.fibers.php)
2. [RFC PHP: Fibers](https://wiki.php.net/rfc/fibers)
3. [Symfony Messenger Component](https://symfony.com/doc/current/components/messenger.html)
4. [Laravel Queues Documentation](https://laravel.com/docs/queues)
5. [ReactPHP - Event-driven, non-blocking I/O with PHP](https://reactphp.org/)
6. [Amp - A non-blocking concurrency framework for PHP](https://amphp.org/)
7. [Swoole - Coroutine-based concurrency library for PHP](https://openswoole.com/)
8. [RabbitMQ Tutorials](https://www.rabbitmq.com/getstarted.html)
