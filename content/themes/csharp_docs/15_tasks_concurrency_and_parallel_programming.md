# C#
## 15. Tasks, Concurrency, and Parallel Programming

### 1. Introduction et Vue d'ensemble (Overview)
Dans le développement logiciel moderne, la capacité à exécuter plusieurs opérations simultanément est devenue une exigence fondamentale pour les applications réactives et performantes. Le langage C#, en conjonction avec le framework .NET, offre un ensemble robuste de fonctionnalités pour gérer la **concurrence** et le **parallélisme**, permettant aux développeurs de tirer parti des architectures matérielles multi-cœurs et de maintenir la réactivité des interfaces utilisateur. Ce document explore en profondeur les concepts, les outils et les meilleures pratiques liés aux tâches, à la concurrence et à la programmation parallèle en C#, en mettant l'accent sur les versions récentes du langage et les techniques de production.

La **programmation asynchrone** et **parallèle** est cruciale pour optimiser l'utilisation des ressources système, améliorer le débit des applications et offrir une expérience utilisateur fluide. Que ce soit pour des opérations d'E/S intensives (accès réseau, bases de données, fichiers) ou des calculs CPU lourds, C# fournit des abstractions puissantes, telles que la Task Parallel Library (TPL), pour simplifier la gestion de ces complexités. Comprendre ces mécanismes est essentiel pour tout architecte .NET ou développeur C# souhaitant construire des systèmes évolutifs et résilients.

### 2. Concepts Clés et Terminologie
Pour aborder efficacement la programmation concurrente et parallèle, il est impératif de maîtriser une terminologie précise. Les définitions suivantes établissent les bases conceptuelles nécessaires.

> Une **Tâche (Task)** en C# représente une opération asynchrone qui peut être exécutée en arrière-plan. Introduite avec le Task Parallel Library (TPL), elle est une abstraction de haut niveau par rapport aux threads, simplifiant la gestion des opérations asynchrones et parallèles. Une `Task` ne représente pas nécessairement un thread dédié, mais plutôt une unité de travail qui peut être planifiée sur un pool de threads.

> La **Concurrence (Concurrency)** est la capacité d'un système à gérer plusieurs tâches en apparence simultanément. Cela ne signifie pas nécessairement que les tâches s'exécutent au même instant, mais plutôt que leur exécution se chevauche. Un système concurrent peut progresser sur plusieurs tâches en alternant rapidement entre elles, donnant l'illusion d'une exécution simultanée sur un seul cœur de processeur.

> Le **Parallélisme (Parallelism)** est la capacité d'un système à exécuter plusieurs tâches *réellement* simultanément. Cela nécessite généralement plusieurs cœurs de processeur ou plusieurs machines. Le parallélisme vise à réduire le temps total d'exécution d'une tâche en la divisant en sous-tâches qui peuvent être traitées en même temps.

> Un **Thread** est la plus petite unité d'exécution qu'un système d'exploitation peut planifier. Chaque processus peut contenir un ou plusieurs threads. Les threads au sein du même processus partagent le même espace d'adressage mémoire, ce qui facilite la communication mais introduit des défis de synchronisation.

> Un **Processus (Process)** est une instance d'un programme en cours d'exécution. Chaque processus possède son propre espace d'adressage mémoire isolé et ses propres ressources. Les processus sont plus lourds que les threads et la communication entre processus est plus complexe.

> La **Programmation Asynchrone (Asynchronous Programming)** est un paradigme de programmation qui permet à un programme de lancer une opération longue sans bloquer le thread appelant. Le programme peut continuer à effectuer d'autres tâches pendant que l'opération asynchrone s'exécute en arrière-plan, et il est notifié lorsque l'opération est terminée. En C#, cela est principalement réalisé via les mots-clés `async` et `await`.

> La **Synchronisation (Synchronization)** fait référence aux mécanismes utilisés pour coordonner l'accès aux ressources partagées par plusieurs threads ou processus. L'objectif est d'éviter les incohérences de données et les comportements imprévisibles. Les outils de synchronisation incluent les verrous (`lock`), les mutex, les sémaphores et les barrières.

> Un **Deadlock** est une situation où deux ou plusieurs threads sont bloqués indéfiniment, chacun attendant une ressource que l'autre thread détient. C'est un problème courant dans la programmation concurrente qui peut entraîner le blocage complet d'une application.

> Une **Race Condition** (condition de concurrence) se produit lorsque la sortie d'un programme dépend de la séquence ou du timing non déterministe d'événements, tels que l'ordre d'exécution de plusieurs threads accédant à une ressource partagée. Cela peut conduire à des résultats imprévisibles et difficiles à déboguer.

> La **Task Parallel Library (TPL)** est un ensemble d'API dans .NET qui simplifie l'ajout de parallélisme et de concurrence aux applications. Elle fournit des types comme `Task` et `Task<TResult>`, ainsi que des méthodes utilitaires pour exécuter des opérations parallèles comme `Parallel.For` et `Parallel.ForEach`.

> **Parallel LINQ (PLINQ)** est une implémentation parallèle de LINQ to Objects. Il permet d'exécuter des requêtes LINQ en parallèle sur plusieurs threads, accélérant ainsi le traitement des collections de données volumineuses. PLINQ est particulièrement utile pour les opérations de calcul intensif sur des données en mémoire.

### 3. Fonctionnement Interne du CLR et du Runtime
Le Common Language Runtime (CLR) est le moteur d'exécution de .NET. Il gère l'exécution du code, la mémoire, la sécurité et, de manière cruciale, les threads. Comprendre comment le CLR gère la concurrence est essentiel pour écrire du code performant.

#### Gestion des Threads et Thread Pool
Le CLR ne crée pas un thread système pour chaque `Task`. Au lieu de cela, il utilise un **Thread Pool** (pool de threads). Le Thread Pool maintient un ensemble de threads de travail (worker threads) prêts à exécuter des tâches. Lorsqu'une tâche est planifiée, le CLR l'assigne à un thread disponible dans le pool. Cela évite le coût élevé de création et de destruction de threads pour chaque petite opération [1].

Le Thread Pool utilise un algorithme d'injection de threads (hill-climbing) pour ajuster dynamiquement le nombre de threads en fonction de la charge de travail, cherchant à maximiser le débit tout en minimisant la surcharge de changement de contexte (context switching).

#### Task Scheduler
Le `TaskScheduler` est le composant responsable de la mise en file d'attente des tâches et de leur assignation aux threads. Le planificateur par défaut (`TaskScheduler.Default`) s'appuie sur le Thread Pool. Il existe également des planificateurs spécifiques, comme le `SynchronizationContextTaskScheduler`, qui garantit que les continuations de tâches s'exécutent sur un thread spécifique, tel que le thread de l'interface utilisateur (UI thread) dans les applications WPF ou WinForms.

#### Modèle Mémoire : Stack vs Heap
Dans un environnement concurrent, la distinction entre la pile (Stack) et le tas (Heap) est vitale.
*   **Stack** : Chaque thread possède sa propre pile d'exécution. Les variables locales (types valeur) allouées sur la pile sont intrinsèquement thread-safe car elles ne sont accessibles que par le thread qui les a créées.
*   **Heap** : Le tas est partagé entre tous les threads du processus. Les objets (types référence) alloués sur le tas peuvent être accédés simultanément par plusieurs threads, ce qui nécessite une synchronisation explicite pour éviter les conditions de concurrence.

#### Barrières de Mémoire (Memory Barriers) et Volatilité
Les processeurs modernes et le compilateur JIT (Just-In-Time) peuvent réorganiser les instructions pour optimiser les performances. Dans un programme mono-thread, cela est invisible. Cependant, dans un programme multi-thread, cette réorganisation peut conduire à des états incohérents.

Une **barrière de mémoire** (memory barrier) est une instruction qui empêche le processeur ou le compilateur de réorganiser les lectures et écritures de mémoire au-delà de la barrière. Le mot-clé `volatile` en C# indique au compilateur et au runtime qu'un champ peut être modifié par plusieurs threads s'exécutant simultanément, forçant ainsi des lectures et écritures atomiques et empêchant certaines optimisations de mise en cache.

### 4. Fonctionnalités du Langage (Language Features)
C# a continuellement évolué pour simplifier la programmation asynchrone et concurrente. Les fonctionnalités modernes offrent une syntaxe expressive et sûre.

#### `async` et `await`
Introduits dans C# 5, les mots-clés `async` et `await` ont révolutionné la programmation asynchrone. Une méthode marquée avec `async` permet l'utilisation de `await` à l'intérieur. Le mot-clé `await` suspend l'exécution de la méthode jusqu'à ce que la tâche attendue soit terminée, libérant ainsi le thread appelant pour effectuer d'autres travaux. Le compilateur transforme la méthode asynchrone en une machine à états (state machine) complexe pour gérer les continuations.

#### `Task` et `ValueTask`
*   `Task` et `Task<T>` sont des classes (types référence) allouées sur le tas. Elles représentent des opérations asynchrones.
*   `ValueTask` et `ValueTask<T>` (introduits dans C# 7.0) sont des structures (types valeur). Ils sont utilisés pour optimiser les scénarios où une opération asynchrone se termine souvent de manière synchrone (par exemple, si le résultat est déjà en cache), évitant ainsi une allocation sur le tas.

#### `IAsyncEnumerable<T>` et `await foreach`
Introduits dans C# 8.0, ces types permettent de consommer des flux de données asynchrones. Cela est particulièrement utile pour lire des données depuis une base de données ou un réseau où chaque élément peut nécessiter une attente asynchrone.

#### `System.Threading.Channels`
Les canaux (Channels), introduits plus récemment, fournissent une structure de données thread-safe pour passer des messages entre des producteurs et des consommateurs de manière asynchrone. Ils sont une alternative moderne et performante aux collections concurrentes traditionnelles comme `BlockingCollection`.

#### Comparaison des Primitives de Synchronisation

| Primitive | Description | Cas d'utilisation idéal |
| :--- | :--- | :--- |
| `lock` (Monitor) | Verrou exclusif de base. | Protéger de courtes sections critiques de code. |
| `Mutex` | Verrou exclusif inter-processus. | Synchronisation entre différentes applications. |
| `SemaphoreSlim` | Limite le nombre de threads accédant à une ressource. | Contrôle de concurrence (ex: limiter les appels API simultanés). |
| `ReaderWriterLockSlim` | Permet plusieurs lecteurs ou un seul écrivain. | Scénarios avec beaucoup de lectures et peu d'écritures. |
| `Interlocked` | Opérations atomiques sur des variables. | Incrémentation/décrémentation de compteurs thread-safe. |

### 5. Flux de Travail Courants (Common Workflows)
La programmation asynchrone et parallèle est omniprésente dans de nombreux scénarios de développement. Voici quelques flux de travail courants où ces techniques sont appliquées.

#### Exécution de Tâches Asynchrones dans les Applications UI/API
Dans les applications avec interface utilisateur (UI) ou les API web, il est crucial de maintenir la réactivité. Les opérations longues, telles que les appels réseau ou les requêtes de base de données, doivent être exécutées de manière asynchrone pour éviter de bloquer le thread principal de l'UI ou le thread de traitement des requêtes de l'API. L'utilisation de `async` et `await` est le modèle standard pour ce faire.

```csharp
public class ProductService
{
    private readonly HttpClient _httpClient;

    public ProductService(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<List<Product>> GetProductsAsync()
    {
        // Simule une opération réseau longue
        var response = await _httpClient.GetAsync("https://api.example.com/products");
        response.EnsureSuccessStatusCode();
        var products = await response.Content.ReadFromJsonAsync<List<Product>>();
        return products ?? new List<Product>();
    }

    public async Task AddProductAsync(Product product)
    {
        var response = await _httpClient.PostAsJsonAsync("https://api.example.com/products", product);
        response.EnsureSuccessStatusCode();
    }
}

// Utilisation dans une application console (exemple simplifié)
public class Program
{
    public static async Task Main(string[] args)
    {
        var httpClient = new HttpClient();
        var productService = new ProductService(httpClient);

        Console.WriteLine("Fetching products...");
        var products = await productService.GetProductsAsync();
        Console.WriteLine($"Fetched {products.Count} products.");

        var newProduct = new Product { Id = 101, Name = "New Gadget", Price = 99.99m };
        Console.WriteLine($"Adding product: {newProduct.Name}");
        await productService.AddProductAsync(newProduct);
        Console.WriteLine("Product added.");
    }
}

public record Product
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public decimal Price { get; init; }
}
```

#### Traitement de Données en Parallèle
Pour les opérations de calcul intensif sur de grandes collections de données, le parallélisme peut réduire considérablement le temps d'exécution. La Task Parallel Library (TPL) et Parallel LINQ (PLINQ) sont des outils puissants pour distribuer le travail sur plusieurs cœurs de processeur.

```csharp
using System.Collections.Concurrent;

public class DataProcessor
{
    public static List<long> ProcessNumbersParallel(List<int> numbers)
    {
        var results = new ConcurrentBag<long>();

        // Utilisation de Parallel.ForEach pour le traitement parallèle
        Parallel.ForEach(numbers, number =>
        {
            // Simule un calcul intensif
            long result = (long)number * number * number;
            results.Add(result);
        });

        return results.ToList();
    }

    public static List<long> ProcessNumbersPLINQ(List<int> numbers)
    {
        // Utilisation de PLINQ pour le traitement parallèle
        return numbers.AsParallel()
                      .Select(number => (long)number * number * number)
                      .ToList();
    }

    public static void Main(string[] args)
    {
        var numbers = Enumerable.Range(1, 1_000_000).ToList();

        Console.WriteLine("Processing with Parallel.ForEach...");
        var stopwatch = System.Diagnostics.Stopwatch.StartNew();
        var resultsForEach = ProcessNumbersParallel(numbers);
        stopwatch.Stop();
        Console.WriteLine($"Parallel.ForEach took {stopwatch.ElapsedMilliseconds} ms. First result: {resultsForEach.First()}");

        Console.WriteLine("Processing with PLINQ...");
        stopwatch.Restart();
        var resultsPLINQ = ProcessNumbersPLINQ(numbers);
        stopwatch.Stop();
        Console.WriteLine($"PLINQ took {stopwatch.ElapsedMilliseconds} ms. First result: {resultsPLINQ.First()}");
    }
}
```

#### Gestion des Annulations
Les opérations asynchrones et parallèles peuvent être de longue durée. Il est souvent nécessaire de pouvoir les annuler de manière contrôlée pour des raisons de réactivité ou d'économie de ressources. Le `CancellationToken` est le mécanisme standard en .NET pour propager les requêtes d'annulation.

```csharp
public class LongRunningOperation
{
    public static async Task PerformOperationAsync(CancellationToken cancellationToken)
    {
        Console.WriteLine("Operation started.");
        for (int i = 0; i < 10; i++)
        {
            cancellationToken.ThrowIfCancellationRequested(); // Vérifie si une annulation a été demandée
            Console.WriteLine($"Working... {i * 10}%");
            await Task.Delay(1000, cancellationToken); // Task.Delay peut aussi être annulé
        }
        Console.WriteLine("Operation completed.");
    }

    public static async Task Main(string[] args)
    {
        using var cts = new CancellationTokenSource();
        var task = PerformOperationAsync(cts.Token);

        // Annuler l'opération après 3 secondes
        _ = Task.Run(async () =>
        {
            await Task.Delay(3000);
            cts.Cancel();
            Console.WriteLine("Cancellation requested.");
        });

        try
        {
            await task;
        }
        catch (OperationCanceledException)
        {
            Console.WriteLine("Operation was cancelled.");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"An error occurred: {ex.Message}");
        }
    }
}
```

### 6. Bonnes Pratiques de Conception et de Code (Best Practices)
Écrire du code concurrent et parallèle robuste nécessite une attention particulière aux détails. Voici des recommandations clés pour éviter les pièges courants et garantir la fiabilité et la performance.

#### Utilisation Correcte de `async` et `await`
*   **`async` all the way down** : Une fois que vous commencez à utiliser `async`/`await`, toutes les méthodes dans la chaîne d'appels qui effectuent des opérations asynchrones devraient être `async` et retourner `Task` ou `Task<T>`. Évitez de mélanger du code asynchrone avec des appels bloquants comme `Task.Result` ou `Task.Wait()` dans des contextes asynchrones, car cela peut entraîner des deadlocks [2].
*   **Éviter `void` asynchrone** : Les méthodes `async void` doivent être évitées, sauf pour les gestionnaires d'événements. Elles rendent la gestion des exceptions difficile et ne permettent pas d'attendre leur achèvement.
*   **`ConfigureAwait(false)`** : Utilisez `await SomeTask().ConfigureAwait(false)` lorsque vous n'avez pas besoin de revenir au contexte de synchronisation d'origine (par exemple, le thread UI). Cela peut améliorer les performances en évitant le coût de la capture et de la restauration du contexte, et réduit le risque de deadlocks dans les bibliothèques.

#### Gestion des Exceptions dans les Tâches
Les exceptions dans les tâches doivent être gérées avec soin. Une exception non gérée dans une `Task` peut entraîner l'arrêt de l'application. Utilisez des blocs `try-catch` autour des appels `await` et `Task.WhenAll` pour agréger les exceptions.

#### Utilisation du `CancellationToken`
Intégrez toujours le `CancellationToken` dans les opérations de longue durée. Cela permet aux utilisateurs ou au système d'annuler gracieusement les opérations, améliorant la réactivité et l'efficacité des ressources.

#### Éviter les Deadlocks
Les deadlocks sont un problème majeur en programmation concurrente. Ils surviennent souvent lorsque deux threads tentent d'acquérir des verrous dans un ordre différent. Pour les éviter :
*   Acquérez les verrous dans un ordre cohérent.
*   Minimisez la durée pendant laquelle un verrou est maintenu.
*   Évitez de bloquer des threads asynchrones avec `Task.Result` ou `Task.Wait()`.

#### Minimiser les Allocations et le Changement de Contexte
*   **`ValueTask`** : Utilisez `ValueTask` pour les opérations asynchrones qui se terminent souvent de manière synchrone afin de réduire les allocations sur le tas.
*   **Collections Concurrentes** : Préférez les collections concurrentes (`ConcurrentBag<T>`, `ConcurrentDictionary<TKey, TValue>`) aux collections non thread-safe avec des verrous manuels, car elles sont optimisées pour la concurrence et réduisent le risque d'erreurs.
*   **Réduire le changement de contexte** : Chaque changement de contexte de thread a un coût. Concevez votre code pour minimiser les passages inutiles entre threads.
### 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)
Malgré les outils puissants offerts par C#, la programmation concurrente et parallèle est intrinsèquement complexe et sujette à des erreurs subtiles. Comprendre et éviter ces pièges est essentiel pour la robustesse des applications.

#### Deadlocks
Un deadlock est une situation où deux ou plusieurs threads sont bloqués indéfiniment, chacun attendant une ressource que l'autre détient. Le scénario classique implique deux verrous (`lock`) acquis dans un ordre différent par deux threads. Par exemple :

```csharp
public class DeadlockExample
{
    private static readonly object LockA = new object();
    private static readonly object LockB = new object();

    public static void Method1()
    {
        lock (LockA)
        {
            Console.WriteLine("Method 1 acquired LockA");
            Thread.Sleep(50); // Simule un travail
            lock (LockB)
            {
                Console.WriteLine("Method 1 acquired LockB");
            }
        }
    }

    public static void Method2()
    {
        lock (LockB)
        {
            Console.WriteLine("Method 2 acquired LockB");
            Thread.Sleep(50); // Simule un travail
            lock (LockA)
            {
                Console.WriteLine("Method 2 acquired LockA");
            }
        }
    }

    public static void Main(string[] args)
    {
        Console.WriteLine("Starting deadlock example...");
        var t1 = new Thread(Method1);
        var t2 = new Thread(Method2);

        t1.Start();
        t2.Start();

        t1.Join();
        t2.Join();
        Console.WriteLine("Deadlock example finished (or stuck).");
    }
}
```
Dans cet exemple, si `Method1` acquiert `LockA` et `Method2` acquiert `LockB` presque simultanément, chacun attendra l'autre verrou indéfiniment, résultant en un deadlock. La prévention passe par l'acquisition des verrous dans un ordre cohérent et la minimisation de leur portée.

#### Race Conditions
Une race condition se produit lorsque la sortie d'un programme dépend de la séquence non déterministe d'événements. Cela peut entraîner des résultats incorrects ou imprévisibles. Un exemple courant est l'incrémentation d'un compteur partagé sans synchronisation :

```csharp
public class RaceConditionExample
{
    private static int _counter = 0;

    public static void IncrementCounter()
    {
        for (int i = 0; i < 1_000_000; i++)
        {
            _counter++; // Opération non atomique
        }
    }

    public static void Main(string[] args)
    {
        Console.WriteLine("Starting race condition example...");
        var t1 = new Thread(IncrementCounter);
        var t2 = new Thread(IncrementCounter);

        t1.Start();
        t2.Start();

        t1.Join();
        t2.Join();

        Console.WriteLine($"Final counter value: {_counter}"); // Sera probablement inférieur à 2_000_000
    }
}
```
Le résultat attendu est 2 000 000, mais en raison de la race condition, la valeur finale sera probablement inférieure. Pour corriger cela, on utiliserait `lock` ou `Interlocked.Increment`.

#### Bloquer le Thread Appelant (`Task.Result`, `Task.Wait()`)
Utiliser `Task.Result` ou `Task.Wait()` dans une méthode asynchrone peut entraîner un deadlock si le contexte de synchronisation est capturé. Ces méthodes bloquent le thread appelant jusqu'à ce que la tâche soit terminée, ce qui peut créer un cercle vicieux si la tâche attendue a besoin du thread bloqué pour s'exécuter. Préférez toujours `await`.

### 8. Techniques Avancées (Advanced Techniques)
Au-delà des bases, C# offre des techniques plus sophistiquées pour gérer des scénarios de concurrence complexes et optimiser les performances.

#### Implémentation de Planificateurs de Tâches Personnalisés
Le `TaskScheduler` par défaut est suffisant pour la plupart des cas. Cependant, pour des besoins spécifiques, comme la priorisation de tâches, l'exécution sur un thread dédié ou la limitation de la concurrence, il est possible d'implémenter un `TaskScheduler` personnalisé. Cela offre un contrôle granulaire sur la manière dont les tâches sont exécutées.

#### Programmation Réactive (Rx.NET)
Rx.NET (Reactive Extensions for .NET) est une bibliothèque pour composer des programmes asynchrones et basés sur des événements en utilisant des opérateurs de requête de style LINQ. Elle permet de gérer des flux de données asynchrones et des événements complexes de manière élégante et déclarative. Rx.NET est particulièrement utile pour les applications qui traitent des flux de données en temps réel ou des interactions utilisateur complexes.

#### `Span<T>` et `Memory<T>` pour la Performance
Introduits pour des scénarios de haute performance, `Span<T>` et `Memory<T>` permettent de travailler avec des blocs de mémoire contigus de manière sûre et efficace, sans allocations supplémentaires sur le tas. Ils sont souvent utilisés dans des pipelines de traitement de données où la réduction des allocations est critique pour la performance.

#### Utilisation de `System.Threading.Channels`
Les canaux (`Channel<T>`) sont une abstraction puissante pour la communication entre producteurs et consommateurs dans des scénarios asynchrones. Ils sont plus performants et plus flexibles que les collections concurrentes traditionnelles pour certains cas d'usage, notamment lorsque la capacité du canal doit être limitée ou lorsque des flux de données asynchrones doivent être gérés.

### 9. Exemples Concrets du Monde Réel (Real-World Examples)
Pour illustrer l'application pratique des concepts de concurrence et de parallélisme, voici des exemples de code C# robustes et prêts pour la production.

#### Application Web Asynchrone (API REST)
Une API REST moderne doit être hautement réactive et capable de gérer un grand nombre de requêtes simultanées. L'utilisation intensive de `async`/`await` est la clé.

```csharp
using Microsoft.AspNetCore.Mvc;
using System.Collections.Concurrent;

namespace AsyncApi.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class ProductsController : ControllerBase
    {
        private static readonly ConcurrentDictionary<int, Product> _products = new();
        private readonly ILogger<ProductsController> _logger;

        public ProductsController(ILogger<ProductsController> logger)
        {
            _logger = logger;
            if (_products.IsEmpty)
            {
                _products.TryAdd(1, new Product { Id = 1, Name = "Laptop", Price = 1200.00m });
                _products.TryAdd(2, new Product { Id = 2, Name = "Mouse", Price = 25.00m });
            }
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Product>>> GetProductsAsync(CancellationToken cancellationToken)
        {
            _logger.LogInformation("Fetching all products asynchronously.");
            // Simule une opération de base de données asynchrone
            await Task.Delay(100, cancellationToken); 
            return Ok(_products.Values.ToList());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> GetProductByIdAsync(int id, CancellationToken cancellationToken)
        {
            _logger.LogInformation("Fetching product {ProductId} asynchronously.", id);
            await Task.Delay(50, cancellationToken);
            if (_products.TryGetValue(id, out var product))
            {
                return Ok(product);
            }
            _logger.LogWarning("Product {ProductId} not found.", id);
            return NotFound();
        }

        [HttpPost]
        public async Task<ActionResult<Product>> AddProductAsync([FromBody] Product newProduct, CancellationToken cancellationToken)
        {
            _logger.LogInformation("Adding new product {ProductName} asynchronously.", newProduct.Name);
            await Task.Delay(150, cancellationToken);
            if (_products.TryAdd(newProduct.Id, newProduct))
            {
                return CreatedAtAction(nameof(GetProductByIdAsync), new { id = newProduct.Id }, newProduct);
            }
            _logger.LogError("Failed to add product {ProductId}. It might already exist.", newProduct.Id);
            return Conflict("Product with this ID already exists.");
        }
    }

    public record Product
    {
        public int Id { get; init; }
        public string Name { get; init; } = string.Empty;
        public decimal Price { get; init; }
    }
}
```
Cet exemple d'API ASP.NET Core utilise `async`/`await` pour toutes les opérations potentiellement bloquantes, garantissant que le serveur peut traiter d'autres requêtes pendant que les opérations d'E/S sont en cours. L'utilisation de `CancellationToken` permet une annulation gracieuse des requêtes.

#### Traitement d'Images en Parallèle
Le traitement d'images est un excellent candidat pour le parallélisme, car de nombreuses opérations peuvent être appliquées indépendamment à différentes parties d'une image ou à plusieurs images.

```csharp
using System.Drawing;
using System.Drawing.Imaging;

public class ImageProcessor
{
    public static void ApplyGrayscaleParallel(string inputPath, string outputPath)
    {
        using var originalImage = new Bitmap(inputPath);
        using var grayscaleImage = new Bitmap(originalImage.Width, originalImage.Height);

        // Verrouille les bits de l'image pour un accès direct et rapide
        var rect = new Rectangle(0, 0, originalImage.Width, originalImage.Height);
        var originalData = originalImage.LockBits(rect, ImageLockMode.ReadOnly, originalImage.PixelFormat);
        var grayscaleData = grayscaleImage.LockBits(rect, ImageLockMode.WriteOnly, originalImage.PixelFormat);

        int bytesPerPixel = Image.GetPixelFormatSize(originalImage.PixelFormat) / 8;
        int height = originalImage.Height;
        int width = originalImage.Width;

        // Traitement parallèle des lignes de pixels
        Parallel.For(0, height, y =>
        {
            unsafe
            {
                byte* originalRow = (byte*)originalData.Scan0 + (y * originalData.Stride);
                byte* grayscaleRow = (byte*)grayscaleData.Scan0 + (y * grayscaleData.Stride);

                for (int x = 0; x < width; x++)
                {
                    byte blue = originalRow[x * bytesPerPixel];
                    byte green = originalRow[x * bytesPerPixel + 1];
                    byte red = originalRow[x * bytesPerPixel + 2];

                    // Calcul de la valeur de gris (luminosité moyenne)
                    byte gray = (byte)((red * 0.3) + (green * 0.59) + (blue * 0.11));

                    grayscaleRow[x * bytesPerPixel] = gray;
                    grayscaleRow[x * bytesPerPixel + 1] = gray;
                    grayscaleRow[x * bytesPerPixel + 2] = gray;
                    if (bytesPerPixel == 4) // Gérer le canal alpha si présent
                    {
                        grayscaleRow[x * bytesPerPixel + 3] = originalRow[x * bytesPerPixel + 3];
                    }
                }
            }
        });

        originalImage.UnlockBits(originalData);
        grayscaleImage.UnlockBits(grayscaleData);

        grayscaleImage.Save(outputPath, ImageFormat.Png);
        Console.WriteLine($"Image processed and saved to {outputPath}");
    }

    public static void Main(string[] args)
    {
        // Assurez-vous d'avoir un fichier 'input.png' dans le même répertoire
        // Ou spécifiez un chemin complet
        // Exemple: ImageProcessor.ApplyGrayscaleParallel("input.png", "output_grayscale.png");
        Console.WriteLine("Run this example with a valid image path.");
    }
}
```
Cet exemple utilise `Parallel.For` pour traiter chaque ligne de pixels d'une image en niveaux de gris en parallèle. L'accès direct aux bits de l'image (`LockBits`) est une technique de haute performance souvent utilisée dans le traitement d'images. Notez que `System.Drawing` est une API plus ancienne et que des bibliothèques plus modernes comme `ImageSharp` sont souvent préférées pour les nouvelles applications .NET Core/5+.

#### Téléchargement de Fichiers Multiples en Concurrence
Le téléchargement de plusieurs fichiers peut être accéléré en les téléchargeant simultanément, surtout si les latences réseau sont significatives.

```csharp
public class FileDownloader
{
    private readonly HttpClient _httpClient;

    public FileDownloader(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task DownloadFileAsync(string url, string outputPath, CancellationToken cancellationToken)
    {
        try
        {
            Console.WriteLine($"Starting download of {url} to {outputPath}");
            using var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            response.EnsureSuccessStatusCode();

            using var contentStream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var fileStream = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None, 8192, useAsync: true);

            await contentStream.CopyToAsync(fileStream, cancellationToken);
            Console.WriteLine($"Finished download of {url}");
        }
        catch (OperationCanceledException)
        {
            Console.WriteLine($"Download of {url} was cancelled.");
            // Nettoyer le fichier partiellement téléchargé si nécessaire
            if (File.Exists(outputPath)) File.Delete(outputPath);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error downloading {url}: {ex.Message}");
        }
    }

    public async Task DownloadMultipleFilesAsync(Dictionary<string, string> filesToDownload, CancellationToken cancellationToken)
    {
        var downloadTasks = new List<Task>();
        foreach (var entry in filesToDownload)
        {
            downloadTasks.Add(DownloadFileAsync(entry.Key, entry.Value, cancellationToken));
        }

        await Task.WhenAll(downloadTasks); // Attendre que tous les téléchargements soient terminés
        Console.WriteLine("All downloads attempted.");
    }

    public static async Task Main(string[] args)
    {
        var httpClient = new HttpClient();
        var downloader = new FileDownloader(httpClient);

        var files = new Dictionary<string, string>
        {
            { "https://www.example.com/file1.zip", "file1.zip" },
            { "https://www.example.com/file2.pdf", "file2.pdf" },
            { "https://www.example.com/file3.txt", "file3.txt" }
        };

        using var cts = new CancellationTokenSource();
        // Pour tester l'annulation, décommenter la ligne suivante et ajuster le délai
        // cts.CancelAfter(5000); 

        await downloader.DownloadMultipleFilesAsync(files, cts.Token);
    }
}
```
Cet exemple utilise `Task.WhenAll` pour lancer plusieurs téléchargements de fichiers en parallèle. Chaque téléchargement est une opération asynchrone, et `Task.WhenAll` attend que toutes les tâches soient terminées. L'utilisation de `HttpCompletionOption.ResponseHeadersRead` et `CopyToAsync` avec `useAsync: true` optimise la gestion des flux de données. Le `CancellationToken` est intégré pour permettre l'annulation des téléchargements individuels ou de l'ensemble du groupe.
### 10. Considérations de Performance, Sécurité et Scalabilité
La programmation concurrente et parallèle, bien que puissante, introduit des défis significatifs en termes de performance, de sécurité et de scalabilité. Une conception et une implémentation minutieuses sont essentielles.

#### Impact sur la Mémoire et le CPU
*   **Consommation de Mémoire** : Chaque thread consomme de la mémoire pour sa pile d'exécution. Un grand nombre de threads peut entraîner une consommation excessive de mémoire. Les `Task` et `ValueTask` sont conçues pour minimiser cette empreinte mémoire par rapport à la création directe de threads.
*   **Surcharge du Changement de Contexte (Context Switching)** : Le passage d'un thread à l'autre (context switching) a un coût CPU. Une sur-parallélisation, où le nombre de threads actifs dépasse le nombre de cœurs CPU disponibles, peut entraîner une dégradation des performances due à un changement de contexte excessif.
*   **Allocations sur le Tas** : La création fréquente de `Task` ou d'autres objets sur le tas peut augmenter la pression sur le ramasse-miettes (Garbage Collector), entraînant des pauses et une réduction des performances. L'utilisation de `ValueTask` et de techniques de pooling peut atténuer ce problème.

#### Sécurité des Threads (Thread Safety)
La sécurité des threads est la garantie que le code se comporte correctement lorsqu'il est exécuté par plusieurs threads simultanément. Les problèmes de sécurité des threads incluent les race conditions, les deadlocks et les livelocks. Pour assurer la sécurité des threads :
*   **Protéger les Ressources Partagées** : Utilisez des mécanismes de synchronisation (verrous, mutex, sémaphores) pour protéger l'accès aux données partagées.
*   **Immuabilité** : Les objets immuables sont intrinsèquement thread-safe car leur état ne peut pas être modifié après leur création. Privilégiez l'immuabilité lorsque c'est possible.
*   **Collections Concurrentes** : Utilisez les collections du namespace `System.Collections.Concurrent` qui sont conçues pour être thread-safe et performantes dans des scénarios multi-threads.

#### Mise à l'Échelle des Applications Concurrentes
La scalabilité fait référence à la capacité d'une application à gérer une charge de travail croissante. Une application bien conçue pour la concurrence et le parallélisme est généralement plus scalable.
*   **Scalabilité Verticale** : Améliorer les performances en ajoutant plus de ressources (CPU, RAM) à une seule machine. Le parallélisme aide à tirer parti de ces ressources supplémentaires.
*   **Scalabilité Horizontale** : Améliorer les performances en distribuant la charge de travail sur plusieurs machines. La programmation asynchrone est cruciale pour les applications distribuées, car elle permet de gérer efficacement les latences réseau.

### 11. Recommandations pour la Production
Déployer des applications concurrentes et parallèles en production nécessite une attention particulière à la surveillance, aux tests et à la configuration.

#### Surveillance des Performances (Profilage)
*   **Outils de Profilage** : Utilisez des profileurs de performance (.NET Profiler, Visual Studio Diagnostic Tools, ANTS Performance Profiler) pour identifier les goulots d'étranglement, les problèmes de contention de verrous et les allocations excessives de mémoire.
*   **Métriques** : Surveillez les métriques clés telles que l'utilisation du CPU, la consommation de mémoire, le nombre de threads actifs, le temps de réponse des tâches et le taux de réussite/échec des opérations asynchrones.

#### Gestion des Logs et des Erreurs
*   **Logging Asynchrone** : Assurez-vous que votre système de logging est asynchrone pour ne pas bloquer les threads d'application. Utilisez des bibliothèques comme Serilog ou NLog avec des sinks asynchrones.
*   **Corrélation des Logs** : Dans les systèmes distribués et concurrents, il est crucial de corréler les logs des différentes tâches et threads pour faciliter le débogage des problèmes.

#### Tests de Charge et de Stress
*   **Tests de Concurrence** : Les tests unitaires et d'intégration traditionnels ne suffisent pas. Effectuez des tests de charge et de stress pour simuler des scénarios de haute concurrence et identifier les race conditions, les deadlocks et les problèmes de performance qui n'apparaissent qu'à grande échelle.
*   **Tests d'Annulation** : Testez la capacité de votre application à annuler gracieusement les opérations de longue durée.

#### Configuration du Pool de Threads
Bien que le Thread Pool du CLR soit auto-ajustable, il peut être nécessaire d'ajuster ses paramètres (min/max threads) pour des scénarios spécifiques afin d'optimiser les performances ou de prévenir la sur-parallélisation dans des environnements contraints. Cependant, ces ajustements doivent être faits avec prudence et basés sur des mesures de performance réelles.
### 12. Références Officielles

[1] Microsoft Learn. (n.d.). *Threading in C#*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/functional/threading](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/functional/threading)

[2] Microsoft Learn. (n.d.). *Asynchronous programming with async and await (C#)*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/)

[3] Microsoft Learn. (n.d.). *Task Parallel Library (TPL)*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/task-parallel-library-tpl](https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/task-parallel-library-tpl)

[4] Microsoft Learn. (n.d.). *Parallel LINQ (PLINQ)*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/parallel-linq-plinq](https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/parallel-linq-plinq)

[5] Microsoft Learn. (n.d.). *Cancellation in managed threads*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/standard/threading/cancellation-in-managed-threads](https://learn.microsoft.com/en-us/dotnet/standard/threading/cancellation-in-managed-threads)

[6] Microsoft Learn. (n.d.). *System.Threading.Channels namespace*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/api/system.threading.channels](https://learn.microsoft.com/en-us/dotnet/api/system.threading.channels)

[7] Microsoft Learn. (n.d.). *Span<T> and Memory<T>*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/standard/memory-and-data/span-t-memory-t](https://learn.microsoft.com/en-us/dotnet/standard/memory-and-data/span-t-memory-t)

[8] Microsoft Learn. (n.d.). *Concurrent collections*. Consulté le 29 mai 2026, de [https://learn.microsoft.com/en-us/dotnet/standard/collections/thread-safe/](https://learn.microsoft.com/en-us/dotnet/standard/collections/thread-safe/)
