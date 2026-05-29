# C#
## 13. Exception Handling and Error Management

## 1. Introduction et Vue d'ensemble (Overview)

La gestion des exceptions et des erreurs est un aspect fondamental du développement logiciel robuste et fiable en C#. Elle permet aux applications de réagir de manière contrôlée aux situations imprévues ou aux conditions d'erreur qui surviennent pendant l'exécution, plutôt que de planter de manière inattendue. En C#, le mécanisme de gestion des exceptions est intégré au Common Language Runtime (CLR) de .NET, offrant une approche structurée pour détecter, intercepter et traiter les erreurs. Ce guide explore en profondeur les principes, les techniques et les meilleures pratiques associées à la gestion des exceptions en C#, en mettant l'accent sur les fonctionnalités modernes du langage et les considérations de performance, de sécurité et de scalabilité pour les applications de production [1].

## 2. Concepts Clés et Terminologie

Pour maîtriser la gestion des exceptions en C#, il est essentiel de comprendre la terminologie et les concepts clés qui sous-tendent ce mécanisme.

> Une **exception** est un événement qui interrompt le déroulement normal d'un programme. Elle signale une condition d'erreur ou une situation anormale qui s'est produite pendant l'exécution d'un programme [1].

> La **gestion des exceptions** est le processus de réponse aux exceptions. Elle implique la détection d'une condition d'erreur, l'interception de l'exception correspondante et l'exécution d'un code spécifique pour gérer cette situation [1].

Les blocs `try`, `catch`, et `finally` sont les constructions fondamentales du langage C# pour la gestion des exceptions:

*   Le bloc **`try`** contient le code qui est susceptible de lever une exception. C'est la section où le programme tente d'exécuter des opérations qui pourraient échouer [1].
*   Le bloc **`catch`** est utilisé pour intercepter et gérer les exceptions levées dans le bloc `try` associé. Un bloc `catch` peut spécifier le type d'exception qu'il est conçu pour gérer, permettant ainsi un traitement spécifique en fonction de la nature de l'erreur [1].
*   Le bloc **`finally`** contient le code qui est exécuté après le bloc `try` et tous les blocs `catch` associés, qu'une exception ait été levée ou non. Il est couramment utilisé pour libérer des ressources (par exemple, fermer des fichiers ou des connexions de base de données) afin de garantir que le programme se nettoie correctement [1].

Un **filtre d'exception** est une expression booléenne qui peut être ajoutée à une clause `catch` pour spécifier des conditions supplémentaires sous lesquelles le bloc `catch` doit être exécuté. Cela permet une gestion plus granulaire des exceptions, où un même type d'exception peut être traité différemment en fonction de l'état du programme [1].

La **pile d'appels (stack trace)** est une liste ordonnée des méthodes qui ont été appelées jusqu'au point où l'exception a été levée. Elle est cruciale pour le débogage, car elle indique le chemin d'exécution qui a conduit à l'erreur [1].

## 3. Fonctionnement Interne du CLR et du Runtime

Le Common Language Runtime (CLR) de .NET joue un rôle central dans la gestion des exceptions en C#. Lorsqu'une exception est levée, le CLR intervient pour gérer le flux de contrôle du programme. Ce processus est bien défini et garantit que les exceptions sont traitées de manière cohérente et prévisible [1].

Lorsqu'une instruction dans un bloc `try` lève une exception, le CLR effectue les étapes suivantes :

1.  **Recherche d'un gestionnaire d'exceptions** : Le CLR parcourt la pile d'appels à la recherche d'un bloc `catch` approprié capable de gérer le type d'exception levée. Cette recherche commence par le bloc `try` immédiat et remonte la pile d'appels à travers les méthodes appelantes [1].
2.  **Déroulement de la pile (Stack Unwinding)** : Si un gestionnaire d'exceptions est trouvé, le CLR déroule la pile d'appels, exécutant tous les blocs `finally` rencontrés en chemin. Cela garantit que les ressources sont libérées correctement, même en cas d'exception [1].
3.  **Exécution du bloc `catch`** : Une fois le gestionnaire approprié trouvé et la pile déroulée, le code à l'intérieur du bloc `catch` est exécuté. Ce code est responsable de la gestion de l'exception, comme la journalisation de l'erreur, la tentative de récupération ou la levée d'une nouvelle exception [1].
4.  **Reprise de l'exécution** : Après l'exécution du bloc `catch`, le programme peut reprendre son exécution normale, soit après le bloc `try-catch-finally`, soit en remontant la pile si l'exception est relancée.

Le CLR gère également la compilation Just-In-Time (JIT) et le comportement au runtime des exceptions. Les exceptions sont des objets qui sont alloués sur le tas (heap). La création d'un objet exception et le déroulement de la pile ont un coût en termes de performance. C'est pourquoi les exceptions doivent être utilisées pour des conditions véritablement exceptionnelles et non pour le contrôle de flux normal [2].

## 4. Fonctionnalités du Langage (Language Features)

C# offre un ensemble riche de fonctionnalités pour la gestion des exceptions, qui ont évolué avec les versions successives du langage pour offrir plus de flexibilité et de robustesse. Les fonctionnalités clés incluent les blocs `try-catch-finally`, les filtres d'exception, et les expressions `throw`.

### Blocs `try-catch-finally`

Comme mentionné précédemment, les blocs `try`, `catch` et `finally` sont les piliers de la gestion des exceptions en C#. Ils permettent de structurer le code de manière à séparer la logique métier du traitement des erreurs [1].

```csharp
try
{
    // Code susceptible de lever une exception
    int result = Divide(10, 0);
    Console.WriteLine($"Result: {result}");
}
catch (DivideByZeroException ex)
{
    // Gérer l'exception spécifique DivideByZeroException
    Console.WriteLine($"Erreur: Division par zéro. Détails: {ex.Message}");
}
catch (Exception ex)
{
    // Gérer toutes les autres exceptions
    Console.WriteLine($"Une erreur inattendue s'est produite. Détails: {ex.Message}");
}
finally
{
    // Ce code s'exécute toujours, que l'exception soit levée ou non
    Console.WriteLine("Exécution du bloc finally.");
}

int Divide(int a, int b)
{
    if (b == 0)
    {
        throw new DivideByZeroException("Le diviseur ne peut pas être zéro.");
    }
    return a / b;
}
```

### Filtres d'Exception (C# 6.0 et ultérieur)

Introduits avec C# 6.0, les filtres d'exception permettent d'ajouter une condition `when` à un bloc `catch`. Le bloc `catch` ne sera exécuté que si l'exception correspond au type spécifié ET si la condition du filtre est vraie. Cela est particulièrement utile pour la journalisation conditionnelle ou pour gérer différentes sous-conditions d'une même exception [1].

```csharp
try
{
    // Simuler une opération qui peut échouer avec différents codes d'erreur
    ProcessData(new Random().Next(0, 3));
}
catch (InvalidOperationException ex) when (ex.Message.Contains("Code 1"))
{
    Console.WriteLine($"Gestion spécifique pour l'erreur Code 1: {ex.Message}");
}
catch (InvalidOperationException ex) when (ex.Message.Contains("Code 2"))
{
    Console.WriteLine($"Gestion spécifique pour l'erreur Code 2: {ex.Message}");
}
catch (Exception ex)
{
    Console.WriteLine($"Gestion générique: {ex.Message}");
}

void ProcessData(int errorCode)
{
    if (errorCode == 1)
    {
        throw new InvalidOperationException("Erreur de traitement: Code 1");
    }
    else if (errorCode == 2)
    {
        throw new InvalidOperationException("Erreur de traitement: Code 2");
    }
    else if (errorCode == 0)
    {
        Console.WriteLine("Données traitées avec succès.");
    }
    else
    {
        throw new Exception("Erreur inconnue.");
    }
}
```

### Expressions `throw` (C# 7.0 et ultérieur)

C# 7.0 a introduit les expressions `throw`, permettant de lever des exceptions dans des contextes où seules des expressions sont autorisées, comme les opérateurs conditionnels ou les expressions lambda. Cela peut rendre le code plus concis [1].

```csharp
public string GetUserName(int userId) => 
    userId > 0 ? "Utilisateur" + userId : throw new ArgumentOutOfRangeException(nameof(userId), "L'ID utilisateur doit être positif.");

// Utilisation
try
{
    Console.WriteLine(GetUserName(-1));
}
catch (ArgumentOutOfRangeException ex)
{
    Console.WriteLine($"Erreur: {ex.Message}");
}
```

### `using` Déclarations (C# 8.0 et ultérieur)

Bien que non directement une fonctionnalité de gestion des exceptions, les déclarations `using` (introduites sous une forme simplifiée en C# 8.0) sont cruciales pour la libération des ressources. Elles garantissent que les objets qui implémentent `IDisposable` sont correctement éliminés, même si une exception est levée. Cela remplace souvent le besoin d'un bloc `finally` pour la libération des ressources [2].

```csharp
// C# 8.0 et ultérieur: using declaration
using var reader = new StreamReader("file.txt");
string line = reader.ReadLine();
Console.WriteLine(line);
// 'reader' est automatiquement disposé à la fin du scope

// Équivalent avec un bloc try-finally (versions antérieures)
try
{
    StreamReader oldReader = new StreamReader("file.txt");
    string oldLine = oldReader.ReadLine();
    Console.WriteLine(oldLine);
}
finally
{
    if (oldReader != null)
    {
        oldReader.Dispose();
    }
}
```

### `null-coalescing` et `null-conditional` opérateurs

Ces opérateurs (`??` et `?.`) permettent de gérer les valeurs `null` de manière élégante, réduisant ainsi le risque de `NullReferenceException` et rendant le code plus robuste sans avoir recours à des blocs `try-catch` pour des cas de `null` simples.

```csharp
string name = GetNullableName();
string displayName = name ?? "Invité"; // null-coalescing operator
Console.WriteLine(displayName);

int? length = name?.Length; // null-conditional operator
Console.WriteLine(length ?? 0);

string GetNullableName()
{
    return null;
}
```

Ces fonctionnalités, combinées aux pratiques de codage modernes, permettent aux développeurs C# de construire des applications résilientes face aux erreurs.

## 4. Fonctionnalités du Langage (Language Features)

## 5. Flux de Travail Courants (Common Workflows)

Dans le développement quotidien en C#, plusieurs modèles de gestion des exceptions sont couramment utilisés pour traiter des scénarios spécifiques.

### Validation des Entrées (Input Validation)

Un flux de travail très courant consiste à valider les arguments passés à une méthode et à lever des exceptions spécifiques si les données sont invalides. Les exceptions `ArgumentNullException`, `ArgumentException` et `ArgumentOutOfRangeException` sont typiquement utilisées à cet effet. Depuis C# 10, la méthode `ArgumentNullException.ThrowIfNull` simplifie grandement cette validation [2].

```csharp
public void ProcessUser(User user)
{
    // C# 10+ : Validation concise
    ArgumentNullException.ThrowIfNull(user);

    if (string.IsNullOrWhiteSpace(user.Name))
    {
        throw new ArgumentException("Le nom de l'utilisateur ne peut pas être vide.", nameof(user.Name));
    }

    // Logique de traitement...
}
```

### Tentatives Multiples (Retry Pattern)

Pour les opérations transitoires qui peuvent échouer temporairement (comme les appels réseau ou les accès à une base de données), il est courant d'implémenter un mécanisme de tentative (retry). Cela implique d'envelopper l'opération dans une boucle `try-catch` et de réessayer un certain nombre de fois avant d'abandonner et de propager l'exception.

```csharp
public async Task<string> FetchDataWithRetryAsync(string url, int maxRetries = 3)
{
    int delay = 1000; // Délai initial de 1 seconde
    for (int i = 0; i < maxRetries; i++)
    {
        try
        {
            using var client = new HttpClient();
            return await client.GetStringAsync(url);
        }
        catch (HttpRequestException ex) when (i < maxRetries - 1)
        {
            Console.WriteLine($"Tentative {i + 1} échouée. Nouvelle tentative dans {delay}ms. Erreur: {ex.Message}");
            await Task.Delay(delay);
            delay *= 2; // Backoff exponentiel
        }
    }
    throw new InvalidOperationException("Échec de la récupération des données après plusieurs tentatives.");
}
```

### Journalisation et Relance (Log and Rethrow)

Souvent, on souhaite intercepter une exception pour la journaliser (log) avant de la laisser remonter la pile d'appels pour qu'elle soit gérée à un niveau supérieur. Il est crucial d'utiliser `throw;` (sans spécifier l'exception) pour préserver la pile d'appels d'origine [2].

```csharp
public void PerformCriticalOperation()
{
    try
    {
        // Opération critique
    }
    catch (Exception ex)
    {
        // Journaliser l'erreur avec un framework de logging (ex: Serilog, NLog)
        Console.WriteLine($"[LOG] Erreur critique: {ex.Message}");
        
        // Relancer l'exception en préservant la stack trace
        throw; 
    }
}
```

## 6. Bonnes Pratiques de Conception et de Code (Best Practices)

L'adoption de bonnes pratiques est essentielle pour garantir que la gestion des exceptions contribue à la robustesse de l'application sans introduire de problèmes de performance ou de maintenabilité [2].

| Pratique | Description | Justification |
| :--- | :--- | :--- |
| **Ne pas utiliser les exceptions pour le contrôle de flux** | Les exceptions doivent être réservées aux conditions exceptionnelles. Utilisez des structures de contrôle (`if`, `else`, boucles) pour la logique métier normale. | Les exceptions sont coûteuses en termes de performance (allocation mémoire, déroulement de la pile). |
| **Intercepter les exceptions spécifiques** | Attrapez les exceptions les plus dérivées (spécifiques) en premier, puis les plus générales. Évitez de capturer `System.Exception` sauf au niveau le plus haut de l'application (ex: middleware global). | Permet un traitement approprié selon le type d'erreur et évite de masquer des bugs inattendus. |
| **Utiliser `throw;` pour relancer** | Lors de la relance d'une exception interceptée, utilisez `throw;` au lieu de `throw ex;`. | `throw ex;` réinitialise la pile d'appels (stack trace) à l'emplacement actuel, perdant ainsi l'origine réelle de l'erreur. |
| **Nettoyer les ressources avec `using` ou `finally`** | Assurez-vous que les ressources non gérées (fichiers, connexions DB, sockets) sont toujours libérées, même en cas d'exception. | Prévient les fuites de mémoire et l'épuisement des ressources système. |
| **Fournir des messages d'erreur clairs** | Lors de la création d'exceptions personnalisées ou de la levée d'exceptions standard, incluez des messages descriptifs et pertinents. | Facilite le débogage et la compréhension de la cause de l'erreur. |
| **Privilégier les méthodes `Try*`** | Lorsque c'est possible, utilisez des méthodes comme `int.TryParse` ou `Dictionary.TryGetValue` au lieu de méthodes qui lèvent des exceptions (comme `int.Parse`). | Améliore les performances en évitant le coût de la levée d'exceptions pour des cas d'échec prévisibles. |

## 6. Bonnes Pratiques de Conception et de Code (Best Practices)

## 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)

Malgré l'importance de la gestion des exceptions, certaines erreurs sont fréquemment commises, pouvant entraîner des applications moins robustes ou plus difficiles à déboguer.

### 7.1. Ignorer les Exceptions (Empty Catch Blocks)

L'une des erreurs les plus graves est d'intercepter une exception sans la traiter ni la journaliser, souvent appelée "bloc catch vide". Cela masque les problèmes et rend le débogage extrêmement difficile, car l'application continue de fonctionner dans un état potentiellement corrompu sans que personne ne soit averti de l'erreur sous-jacente [2].

```csharp
try
{
    // Code qui peut lever une exception
}
catch (Exception ex)
{
    // Mauvaise pratique: bloc catch vide
    // L'exception est ignorée, le problème n'est pas résolu ni signalé.
}
```

### 7.2. Capturer `System.Exception` de Manière Générique Trop Tôt

Capturer l'exception de base `System.Exception` trop tôt dans la pile d'appels peut masquer des exceptions plus spécifiques qui devraient être traitées différemment. Cela rend le code moins précis et peut empêcher une récupération adéquate [2]. Il est préférable de capturer les exceptions spécifiques d'abord, puis une exception plus générale si nécessaire, ou de laisser les exceptions remonter la pile jusqu'à un gestionnaire global.

### 7.3. Perdre la Pile d'Appels (Stack Trace) lors de la Relance

Relancer une exception en utilisant `throw ex;` au lieu de `throw;` réinitialise la pile d'appels à l'emplacement de la relance, effaçant ainsi les informations cruciales sur l'origine de l'exception. Cela complique considérablement le débogage [2].

```csharp
try
{
    // ...
}
catch (FileNotFoundException ex)
{
    Log.Error("Fichier non trouvé", ex);
    throw ex; // Mauvaise pratique: perd la stack trace originale
}

// Bonne pratique:
try
{
    // ...
}
catch (FileNotFoundException ex)
{
    Log.Error("Fichier non trouvé", ex);
    throw; // Bonne pratique: préserve la stack trace originale
}
```

### 7.4. Abuser des Exceptions pour le Contrôle de Flux

Utiliser les exceptions pour diriger le flux normal d'un programme est une anti-pratique. Les exceptions sont coûteuses en termes de performance et ne sont pas conçues pour la logique conditionnelle. Pour les conditions prévisibles, utilisez des vérifications `if/else` ou des méthodes `Try*` [2].

### 7.5. Créer des Exceptions Personnalisées Inutiles

Bien que les exceptions personnalisées soient utiles, en créer pour chaque petite variation d'erreur peut entraîner une prolifération de types d'exceptions. Il est préférable de réutiliser les exceptions .NET existantes lorsque leur sémantique correspond à la situation, ou de créer des exceptions personnalisées uniquement lorsque des informations supplémentaires ou un comportement spécifique sont nécessaires [2].

## 8. Techniques Avancées (Advanced Techniques)

Au-delà des bases, C# et .NET offrent des techniques avancées pour une gestion des exceptions plus sophistiquée et efficace.

### 8.1. Exceptions Imbriquées (Inner Exceptions)

Lorsqu'une exception est interceptée et qu'une nouvelle exception est levée en réponse, il est crucial d'inclure l'exception d'origine comme `InnerException` de la nouvelle exception. Cela permet de conserver la chaîne complète des causes d'erreur, facilitant le diagnostic [2].

```csharp
public class DataProcessingException : Exception
{
    public DataProcessingException(string message, Exception innerException) 
        : base(message, innerException) { }
}

public void ProcessDataFromFile(string filePath)
{
    try
    {
        // Tenter de lire le fichier
    }
    catch (IOException ex)
    {
        throw new DataProcessingException("Erreur lors du traitement du fichier.", ex);
    }
}
```

### 8.2. `ExceptionDispatchInfo` pour la Relance Asynchrone

Dans les scénarios asynchrones ou lorsque l'on doit capturer une exception et la relancer plus tard dans un contexte différent (par exemple, dans un autre thread ou après un `await`), `ExceptionDispatchInfo` est essentiel. Il permet de capturer l'état de l'exception, y compris la pile d'appels, et de la relancer ultérieurement sans perdre d'informations [2].

```csharp
using System.Runtime.ExceptionServices;

public async Task DoWorkAsync()
{
    ExceptionDispatchInfo? edi = null;
    try
    {
        await SomeOperationThatMightFailAsync();
    }
    catch (Exception ex)
    {
        edi = ExceptionDispatchInfo.Capture(ex);
    }

    if (edi != null)
    {
        // Effectuer des nettoyages ou des loggings ici
        Console.WriteLine("Exception capturée, relance après nettoyage.");
        edi.Throw(); // Relance l'exception avec sa stack trace originale
    }
}
```

### 8.3. Gestion Globale des Exceptions (Global Exception Handling)

Pour les applications web (ASP.NET Core) ou de bureau, il est courant de mettre en place un gestionnaire d'exceptions global pour intercepter toutes les exceptions non gérées avant qu'elles ne fassent planter l'application. Cela permet de journaliser toutes les erreurs, de présenter un message d'erreur convivial à l'utilisateur et d'éviter les arrêts inattendus. En ASP.NET Core, les middlewares de gestion des exceptions (`UseExceptionHandler`, `UseDeveloperExceptionPage`) ou les filtres d'action sont utilisés à cet effet.

### 8.4. Politiques de Résilience (Resilience Policies)

Des bibliothèques comme Polly en .NET permettent d'implémenter des politiques de résilience sophistiquées, telles que les tentatives (retry), les coupe-circuits (circuit breaker), les délais d'attente (timeout) et les isolations (bulkhead). Ces politiques enveloppent les appels à des services externes ou des opérations risquées, gérant automatiquement les exceptions et les échecs de manière configurable.

```csharp
// Exemple simplifié avec Polly pour une politique de retry
using Polly;

public async Task<string> GetDataWithPollyAsync(string url)
{
    var retryPolicy = Policy
        .Handle<HttpRequestException>()
        .WaitAndRetryAsync(3, retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)),
            (exception, timeSpan, retryCount, context) =>
            {
                Console.WriteLine($"Retry {retryCount} after {timeSpan.TotalSeconds}s due to {exception.Message}");
            });

    return await retryPolicy.ExecuteAsync(async () =>
    {
        using var client = new HttpClient();
        return await client.GetStringAsync(url);
    });
}
```

## 8. Techniques Avancées (Advanced Techniques)

## 9. Exemples Concrets du Monde Réel (Real-World Examples)

Pour illustrer l'application pratique des principes et techniques de gestion des exceptions, voici un exemple complet d'un service de traitement de commandes qui intègre plusieurs des bonnes pratiques discutées précédemment.

Cet exemple simule un service qui reçoit des commandes, valide les données, interagit avec une base de données et un service de paiement externe. Il met en œuvre des exceptions personnalisées, une journalisation robuste, des mécanismes de relance et une gestion globale des erreurs.

```csharp
using System;
using System.Threading.Tasks;
using System.Net.Http;
using System.Data.SqlClient;
using System.Runtime.ExceptionServices;
using Polly; // Nécessite l'installation du package NuGet Polly

// 1. Définition d'exceptions personnalisées pour des scénarios spécifiques
public class OrderProcessingException : Exception
{
    public OrderProcessingException(string message, Exception innerException = null) 
        : base(message, innerException) { }

    public OrderProcessingException(string message, string orderId, Exception innerException = null) 
        : base($"Order {orderId}: {message}", innerException)
    {
        OrderId = orderId;
    }

    public string OrderId { get; }
}

public class PaymentFailedException : OrderProcessingException
{
    public PaymentFailedException(string message, string orderId, Exception innerException = null) 
        : base(message, orderId, innerException) { }
}

public class DatabaseAccessException : OrderProcessingException
{
    public DatabaseAccessException(string message, string orderId, Exception innerException = null) 
        : base(message, orderId, innerException) { }
}

// Représentation simplifiée d'une commande
public record Order(string OrderId, decimal Amount, string CustomerEmail, string ProductId);

public class OrderService
{
    private readonly ILogger _logger;
    private readonly IPaymentGateway _paymentGateway;
    private readonly IOrderRepository _orderRepository;

    public OrderService(ILogger logger, IPaymentGateway paymentGateway, IOrderRepository orderRepository)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _paymentGateway = paymentGateway ?? throw new ArgumentNullException(nameof(paymentGateway));
        _orderRepository = orderRepository ?? throw new ArgumentNullException(nameof(orderRepository));
    }

    public async Task ProcessOrderAsync(Order order)
    {
        // Validation des arguments (bonne pratique)
        ArgumentNullException.ThrowIfNull(order);
        if (string.IsNullOrWhiteSpace(order.OrderId)) 
            throw new ArgumentException("Order ID cannot be null or empty.", nameof(order.OrderId));
        if (order.Amount <= 0) 
            throw new ArgumentOutOfRangeException(nameof(order.Amount), "Order amount must be positive.");

        _logger.LogInformation($"Processing order {order.OrderId} for {order.CustomerEmail}");

        try
        {
            // 2. Tenter le paiement avec une politique de retry (Polly)
            var paymentPolicy = Policy
                .Handle<PaymentFailedException>()
                .WaitAndRetryAsync(3, retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)),
                    (exception, timeSpan, retryCount, context) =>
                    {
                        _logger.LogWarning($"Payment for order {order.OrderId} failed. Retrying in {timeSpan.TotalSeconds}s (attempt {retryCount}). Error: {exception.Message}");
                    });

            await paymentPolicy.ExecuteAsync(async () =>
            {
                await _paymentGateway.ProcessPaymentAsync(order.OrderId, order.Amount);
                _logger.LogInformation($"Payment successful for order {order.OrderId}");
            });

            // 3. Sauvegarder la commande en base de données avec gestion d'erreur
            await _orderRepository.SaveOrderAsync(order);
            _logger.LogInformation($"Order {order.OrderId} saved to database.");

            _logger.LogInformation($"Order {order.OrderId} processed successfully.");
        }
        catch (PaymentFailedException ex)
        {
            _logger.LogError(ex, $"Final payment attempt failed for order {order.OrderId}. Initiating compensation.");
            // Logique de compensation: annuler la commande, notifier le client, etc.
            throw; // Relancer pour gestion de niveau supérieur
        }
        catch (DatabaseAccessException ex)
        {
            _logger.LogError(ex, $"Database access failed for order {order.OrderId}. Data might be inconsistent.");
            // Logique de récupération ou de compensation
            throw; 
        }
        catch (Exception ex) when (ex is not OrderProcessingException)
        {
            // 4. Gestion des exceptions inattendues et journalisation
            _logger.LogCritical(ex, $"An unexpected error occurred while processing order {order.OrderId}.");
            throw new OrderProcessingException($"An unexpected error occurred.", order.OrderId, ex); // Encapsuler et relancer
        }
    }
}

// Interfaces et implémentations simplifiées pour l'exemple
public interface ILogger
{
    void LogInformation(string message);
    void LogWarning(string message);
    void LogError(Exception ex, string message);
    void LogCritical(Exception ex, string message);
}

public class ConsoleLogger : ILogger
{
    public void LogInformation(string message) => Console.WriteLine($"[INFO] {message}");
    public void LogWarning(string message) => Console.WriteLine($"[WARN] {message}");
    public void LogError(Exception ex, string message) => Console.Error.WriteLine($"[ERROR] {message}\n{ex}");
    public void LogCritical(Exception ex, string message) => Console.Error.WriteLine($"[CRITICAL] {message}\n{ex}");
}

public interface IPaymentGateway
{
    Task ProcessPaymentAsync(string orderId, decimal amount);
}

public class MockPaymentGateway : IPaymentGateway
{
    private int _failCount = 0;
    public async Task ProcessPaymentAsync(string orderId, decimal amount)
    {
        await Task.Delay(100); // Simuler un délai réseau
        _failCount++;
        if (_failCount < 2) // Simuler des échecs transitoires
        {
            throw new PaymentFailedException("Payment gateway temporary unavailable.", orderId);
        }
        if (amount > 1000) // Simuler un échec pour les montants élevés
        {
            throw new PaymentFailedException("Payment rejected for high amount.", orderId);
        }
        // Succès
    }
}

public interface IOrderRepository
{
    Task SaveOrderAsync(Order order);
}

public class MockOrderRepository : IOrderRepository
{
    public async Task SaveOrderAsync(Order order)
    {
        await Task.Delay(50); // Simuler un délai DB
        if (order.OrderId == "ORDER-DB-FAIL")
        {
            throw new DatabaseAccessException("Failed to connect to database.", order.OrderId, new SqlConnectionException("Connection timed out."));
        }
        // Succès
    }
}

// Exemple d'utilisation
public class Program
{
    public static async Task Main(string[] args)
    {
        var logger = new ConsoleLogger();
        var paymentGateway = new MockPaymentGateway();
        var orderRepository = new MockOrderRepository();
        var orderService = new OrderService(logger, paymentGateway, orderRepository);

        // Cas 1: Commande réussie après retry
        Console.WriteLine("\n--- Cas 1: Commande réussie après retry ---");
        var order1 = new Order("ORDER-001", 50.00m, "customer1@example.com", "PROD-A");
        try
        {
            await orderService.ProcessOrderAsync(order1);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 2: Commande échouée après toutes les tentatives de paiement
        Console.WriteLine("\n--- Cas 2: Commande échouée (paiement) ---");
        var order2 = new Order("ORDER-002", 1500.00m, "customer2@example.com", "PROD-B");
        try
        {
            await orderService.ProcessOrderAsync(order2);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 3: Commande échouée (accès base de données)
        Console.WriteLine("\n--- Cas 3: Commande échouée (base de données) ---");
        var order3 = new Order("ORDER-DB-FAIL", 200.00m, "customer3@example.com", "PROD-C");
        try
        {
            await orderService.ProcessOrderAsync(order3);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 4: Erreur inattendue (simulée par une exception non gérée dans un sous-composant)
        Console.WriteLine("\n--- Cas 4: Erreur inattendue ---");
        var order4 = new Order("ORDER-UNEXPECTED", 100.00m, "customer4@example.com", "PROD-D");
        try
        {
            // Simuler une exception inattendue lors de la sauvegarde
            orderRepository = new FailingOrderRepository(); 
            orderService = new OrderService(logger, paymentGateway, orderRepository);
            await orderService.ProcessOrderAsync(order4);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }
    }
}

public class SqlConnectionException : Exception
{
    public SqlConnectionException(string message) : base(message) { }
}

public class FailingOrderRepository : IOrderRepository
{
    public Task SaveOrderAsync(Order order)
    {
        throw new InvalidOperationException("Simulated unexpected error during save.");
    }
}
```

Pour illustrer l'application pratique des principes et techniques de gestion des exceptions, voici un exemple complet d'un service de traitement de commandes qui intègre plusieurs des bonnes pratiques discutées précédemment.

Cet exemple simule un service qui reçoit des commandes, valide les données, interagit avec une base de données et un service de paiement externe. Il met en œuvre des exceptions personnalisées, une journalisation robuste, des mécanismes de relance et une gestion globale des erreurs.

```csharp
using System;
using System.Threading.Tasks;
using System.Net.Http;
using System.Data.SqlClient;
using System.Runtime.ExceptionServices;
using Polly; // Nécessite l'installation du package NuGet Polly

// 1. Définition d'exceptions personnalisées pour des scénarios spécifiques
public class OrderProcessingException : Exception
{
    public OrderProcessingException(string message, Exception innerException = null) 
        : base(message, innerException) { }

    public OrderProcessingException(string message, string orderId, Exception innerException = null) 
        : base($"Order {orderId}: {message}", innerException)
    {
        OrderId = orderId;
    }

    public string OrderId { get; }
}

public class PaymentFailedException : OrderProcessingException
{
    public PaymentFailedException(string message, string orderId, Exception innerException = null) 
        : base(message, orderId, innerException) { }
}

public class DatabaseAccessException : OrderProcessingException
{
    public DatabaseAccessException(string message, string orderId, Exception innerException = null) 
        : base(message, orderId, innerException) { }
}

// Représentation simplifiée d'une commande
public record Order(string OrderId, decimal Amount, string CustomerEmail, string ProductId);

public class OrderService
{
    private readonly ILogger _logger;
    private readonly IPaymentGateway _paymentGateway;
    private readonly IOrderRepository _orderRepository;

    public OrderService(ILogger logger, IPaymentGateway paymentGateway, IOrderRepository orderRepository)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _paymentGateway = paymentGateway ?? throw new ArgumentNullException(nameof(paymentGateway));
        _orderRepository = orderRepository ?? throw new ArgumentNullException(nameof(orderRepository));
    }

    public async Task ProcessOrderAsync(Order order)
    {
        // Validation des arguments (bonne pratique)
        ArgumentNullException.ThrowIfNull(order);
        if (string.IsNullOrWhiteSpace(order.OrderId)) 
            throw new ArgumentException("Order ID cannot be null or empty.", nameof(order.OrderId));
        if (order.Amount <= 0) 
            throw new ArgumentOutOfRangeException(nameof(order.Amount), "Order amount must be positive.");

        _logger.LogInformation($"Processing order {order.OrderId} for {order.CustomerEmail}");

        try
        {
            // 2. Tenter le paiement avec une politique de retry (Polly)
            var paymentPolicy = Policy
                .Handle<PaymentFailedException>()
                .WaitAndRetryAsync(3, retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)),
                    (exception, timeSpan, retryCount, context) =>
                    {
                        _logger.LogWarning($"Payment for order {order.OrderId} failed. Retrying in {timeSpan.TotalSeconds}s (attempt {retryCount}). Error: {exception.Message}");
                    });

            await paymentPolicy.ExecuteAsync(async () =>
            {
                await _paymentGateway.ProcessPaymentAsync(order.OrderId, order.Amount);
                _logger.LogInformation($"Payment successful for order {order.OrderId}");
            });

            // 3. Sauvegarder la commande en base de données avec gestion d'erreur
            await _orderRepository.SaveOrderAsync(order);
            _logger.LogInformation($"Order {order.OrderId} saved to database.");

            _logger.LogInformation($"Order {order.OrderId} processed successfully.");
        }
        catch (PaymentFailedException ex)
        {
            _logger.LogError(ex, $"Final payment attempt failed for order {order.OrderId}. Initiating compensation.");
            // Logique de compensation: annuler la commande, notifier le client, etc.
            throw; // Relancer pour gestion de niveau supérieur
        }
        catch (DatabaseAccessException ex)
        {
            _logger.LogError(ex, $"Database access failed for order {order.OrderId}. Data might be inconsistent.");
            // Logique de récupération ou de compensation
            throw; 
        }
        catch (Exception ex) when (ex is not OrderProcessingException)
        {
            // 4. Gestion des exceptions inattendues et journalisation
            _logger.LogCritical(ex, $"An unexpected error occurred while processing order {order.OrderId}.");
            throw new OrderProcessingException($"An unexpected error occurred.", order.OrderId, ex); // Encapsuler et relancer
        }
    }
}

// Interfaces et implémentations simplifiées pour l'exemple
public interface ILogger
{
    void LogInformation(string message);
    void LogWarning(string message);
    void LogError(Exception ex, string message);
    void LogCritical(Exception ex, string message);
}

public class ConsoleLogger : ILogger
{
    public void LogInformation(string message) => Console.WriteLine($"[INFO] {message}");
    public void LogWarning(string message) => Console.WriteLine($"[WARN] {message}");
    public void LogError(Exception ex, string message) => Console.Error.WriteLine($"[ERROR] {message}\n{ex}");
    public void LogCritical(Exception ex, string message) => Console.Error.WriteLine($"[CRITICAL] {message}\n{ex}");
}

public interface IPaymentGateway
{
    Task ProcessPaymentAsync(string orderId, decimal amount);
}

public class MockPaymentGateway : IPaymentGateway
{
    private int _failCount = 0;
    public async Task ProcessPaymentAsync(string orderId, decimal amount)
    {
        await Task.Delay(100); // Simuler un délai réseau
        _failCount++;
        if (_failCount < 2) // Simuler des échecs transitoires
        {
            throw new PaymentFailedException("Payment gateway temporary unavailable.", orderId);
        }
        if (amount > 1000) // Simuler un échec pour les montants élevés
        {
            throw new PaymentFailedException("Payment rejected for high amount.", orderId);
        }
        // Succès
    }
}

public interface IOrderRepository
{
    Task SaveOrderAsync(Order order);
}

public class MockOrderRepository : IOrderRepository
{
    public async Task SaveOrderAsync(Order order)
    {
        await Task.Delay(50); // Simuler un délai DB
        if (order.OrderId == "ORDER-DB-FAIL")
        {
            throw new DatabaseAccessException("Failed to connect to database.", order.OrderId, new SqlConnectionException("Connection timed out."));
        }
        // Succès
    }
}

// Exemple d'utilisation
public class Program
{
    public static async Task Main(string[] args)
    {
        var logger = new ConsoleLogger();
        var paymentGateway = new MockPaymentGateway();
        var orderRepository = new MockOrderRepository();
        var orderService = new OrderService(logger, paymentGateway, orderRepository);

        // Cas 1: Commande réussie après retry
        Console.WriteLine("\n--- Cas 1: Commande réussie après retry ---");
        var order1 = new Order("ORDER-001", 50.00m, "customer1@example.com", "PROD-A");
        try
        {
            await orderService.ProcessOrderAsync(order1);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 2: Commande échouée après toutes les tentatives de paiement
        Console.WriteLine("\n--- Cas 2: Commande échouée (paiement) ---");
        var order2 = new Order("ORDER-002", 1500.00m, "customer2@example.com", "PROD-B");
        try
        {
            await orderService.ProcessOrderAsync(order2);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 3: Commande échouée (accès base de données)
        Console.WriteLine("\n--- Cas 3: Commande échouée (base de données) ---");
        var order3 = new Order("ORDER-DB-FAIL", 200.00m, "customer3@example.com", "PROD-C");
        try
        {
            await orderService.ProcessOrderAsync(order3);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }

        // Cas 4: Erreur inattendue (simulée par une exception non gérée dans un sous-composant)
        Console.WriteLine("\n--- Cas 4: Erreur inattendue ---");
        var order4 = new Order("ORDER-UNEXPECTED", 100.00m, "customer4@example.com", "PROD-D");
        try
        {
            // Simuler une exception inattendue lors de la sauvegarde
            orderRepository = new FailingOrderRepository(); 
            orderService = new OrderService(logger, paymentGateway, orderRepository);
            await orderService.ProcessOrderAsync(order4);
        }
        catch (OrderProcessingException ex)
        {
            logger.LogError(ex, $"Global handler caught: {ex.Message}");
        }
    }
}

public class SqlConnectionException : Exception
{
    public SqlConnectionException(string message) : base(message) { }
}

public class FailingOrderRepository : IOrderRepository
{
    public Task SaveOrderAsync(Order order)
    {
        throw new InvalidOperationException("Simulated unexpected error during save.");
    }
}
```

## 10. Considérations de Performance, Sécurité et Scalabilité

La gestion des exceptions, bien que cruciale pour la robustesse, a des implications significatives sur la performance, la sécurité et la scalabilité des applications C#.

### 10.1. Performance

La levée et la capture d'une exception sont des opérations coûteuses. Elles impliquent la création d'un objet exception (allocation mémoire sur le tas), le remplissage de la pile d'appels (stack trace), et le déroulement de la pile (stack unwinding) pour trouver un gestionnaire approprié. Ces opérations peuvent avoir un impact non négligeable sur les performances si elles se produisent fréquemment [2].

| Aspect | Impact sur la Performance | Recommandation |
| :--- | :--- | :--- |
| **Allocation mémoire** | La création d'un objet `Exception` alloue de la mémoire sur le tas, ce qui peut entraîner une pression sur le garbage collector. | Réservez les exceptions aux situations véritablement exceptionnelles. Évitez de les utiliser pour le contrôle de flux normal. |
| **Stack Trace** | La collecte de la stack trace est une opération coûteuse en CPU. | Ne journalisez la stack trace que lorsque c'est nécessaire. Utilisez `throw;` pour relancer afin de préserver la stack trace existante sans en générer une nouvelle. |
| **Déroulement de la pile** | Le processus de recherche d'un gestionnaire d'exceptions et de déroulement de la pile est intensif en CPU. | Minimisez la profondeur de la pile d'appels dans les sections de code critiques où des exceptions sont susceptibles d'être levées. |
| **Méthodes `Try*`** | Les méthodes `Try*` (ex: `TryParse`) évitent la levée d'exceptions pour les échecs prévisibles, ce qui est plus performant. | Privilégiez les méthodes `Try*` pour les validations ou les conversions qui peuvent échouer fréquemment. |

### 10.2. Sécurité

Une gestion inappropriée des exceptions peut introduire des vulnérabilités de sécurité. Par exemple, la divulgation d'informations sensibles dans les messages d'erreur ou les stack traces peut aider un attaquant à comprendre la structure interne de l'application [2].

*   **Divulgation d'informations** : Les messages d'erreur détaillés ou les stack traces exposés directement aux utilisateurs finaux ou aux logs accessibles publiquement peuvent révéler des chemins de fichiers, des noms de serveurs, des chaînes de connexion de base de données ou d'autres informations sensibles. **Recommandation** : En production, les messages d'erreur génériques doivent être présentés aux utilisateurs. Les détails techniques doivent être journalisés en interne et accessibles uniquement aux équipes de support ou de développement.
*   **Déni de service (DoS)** : Des boucles infinies de gestion d'exceptions ou des exceptions non gérées qui consomment excessivement des ressources peuvent être exploitées pour provoquer un déni de service. **Recommandation** : Implémentez des gestionnaires d'exceptions globaux robustes et des politiques de résilience (comme les coupe-circuits) pour limiter l'impact des erreurs récurrentes.

### 10.3. Scalabilité

La performance de la gestion des exceptions est directement liée à la scalabilité. Une application qui lève et gère un grand nombre d'exceptions peut voir ses performances dégradées sous une charge élevée, affectant sa capacité à évoluer [2].

*   **Coût par exception** : Chaque exception a un coût fixe. Si une application lève des milliers d'exceptions par seconde, ce coût s'accumule rapidement et peut devenir un goulot d'étranglement. **Recommandation** : Réduisez le nombre d'exceptions levées en utilisant des validations préalables et des méthodes `Try*` pour les scénarios courants.
*   **Journalisation** : Une journalisation excessive des exceptions peut saturer les systèmes de logs, en particulier dans les environnements distribués. **Recommandation** : Mettez en place une journalisation structurée et agrégée, et configurez des seuils d'alerte pour les exceptions critiques plutôt que de tout journaliser.

## 11. Recommandations pour la Production

Pour les applications déployées en production, une stratégie de gestion des exceptions bien définie est primordiale pour la stabilité, la maintenabilité et la capacité de diagnostic.

### 11.1. Journalisation Centralisée et Agrégation

Utilisez un système de journalisation centralisé (par exemple, ELK Stack, Splunk, Azure Monitor, AWS CloudWatch) pour collecter toutes les exceptions. Cela permet une vue d'ensemble des erreurs, la détection de tendances et la corrélation des événements [2].

*   **Journalisation structurée** : Journalisez les exceptions sous forme structurée (JSON, XML) pour faciliter l'analyse et la recherche. Incluez des informations contextuelles pertinentes (ID de transaction, ID utilisateur, environnement, version de l'application).
*   **Niveaux de gravité** : Utilisez les niveaux de gravité appropriés (Info, Warning, Error, Critical) pour les logs. Les exceptions non gérées devraient être journalisées au niveau `Error` ou `Critical`.

### 11.2. Surveillance et Alertes

Mettez en place des outils de surveillance des performances des applications (APM) comme Application Insights, New Relic ou Dynatrace. Configurez des alertes pour les exceptions critiques ou les augmentations anormales du taux d'exceptions. Cela permet une détection proactive des problèmes [2].

### 11.3. Gestion des Exceptions Globales

Implémentez un gestionnaire d'exceptions global au niveau de l'application pour intercepter toutes les exceptions non gérées. Cela empêche l'application de planter et permet de présenter un message d'erreur générique à l'utilisateur tout en journalisant les détails techniques [2].

*   **ASP.NET Core** : Utilisez les middlewares `UseExceptionHandler` ou `UseDeveloperExceptionPage` (pour le développement) et des filtres d'action personnalisés.
*   **Applications de bureau** : Abonnez-vous aux événements `AppDomain.CurrentDomain.UnhandledException` ou `Application.ThreadException`.

### 11.4. Exceptions Personnalisées pour la Sémantique Métier

Créez des exceptions personnalisées lorsque vous avez besoin de transmettre des informations spécifiques à la logique métier ou lorsque vous souhaitez différencier des types d'erreurs qui nécessitent un traitement particulier. Assurez-vous qu'elles héritent de `System.Exception` ou d'une de ses sous-classes et qu'elles implémentent les constructeurs standard [2].

### 11.5. Documentation et Runbooks

Documentez les types d'exceptions qui peuvent être levées par votre application, leur signification et les actions à entreprendre en cas de détection. Créez des runbooks pour les équipes opérationnelles afin de guider la résolution des problèmes courants liés aux exceptions.

## 11. Recommandations pour la Production

## 12. Références Officielles

Les informations contenues dans ce document sont basées sur les ressources officielles de Microsoft et les meilleures pratiques de l'industrie.

[1] Microsoft Learn. *Exception Handling (C# Programming Guide)*. Disponible sur : [https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/exceptions/exception-handling](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/exceptions/exception-handling)
[2] Microsoft Learn. *Best practices for exceptions*. Disponible sur : [https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions](https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions)
