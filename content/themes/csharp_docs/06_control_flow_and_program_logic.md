# C#
## 6. Control Flow and Program Logic

### 1. Introduction et Vue d'ensemble (Overview)

Le **flux de contrôle** (Control Flow) et la **logique de programme** (Program Logic) constituent le cœur de tout programme informatique, dictant l'ordre dans lequel les instructions sont exécutées. En C#, un langage de programmation moderne et orienté objet, la maîtrise de ces concepts est fondamentale pour développer des applications robustes, efficaces et maintenables. Le flux de contrôle permet aux développeurs de gérer la séquence d'opérations, d'exécuter du code de manière conditionnelle, de répéter des blocs d'instructions et de gérer les exceptions, tandis que la logique de programme fait référence à la manière dont ces structures sont utilisées pour résoudre des problèmes spécifiques et atteindre les objectifs fonctionnels du logiciel. L'écosystème .NET, sur lequel C# s'appuie, offre un ensemble riche de constructions linguistiques et de mécanismes d'exécution qui facilitent la mise en œuvre de logiques complexes, tout en garantissant la sécurité et la performance [1].

Ce document explore en profondeur les mécanismes de flux de contrôle et de logique de programme en C#, depuis les concepts fondamentaux jusqu'aux techniques avancées, en passant par les considérations de performance et de sécurité. Nous aborderons la manière dont le Common Language Runtime (CLR) gère l'exécution de ces structures, les fonctionnalités modernes du langage qui simplifient leur écriture, les bonnes pratiques de conception, les erreurs courantes à éviter, et des exemples concrets pour illustrer leur application dans des scénarios réels.

### 2. Concepts Clés et Terminologie

Pour bien comprendre le flux de contrôle, il est essentiel de définir les termes fondamentaux :

> Le **flux de contrôle** (Control Flow) décrit l'ordre dans lequel les instructions individuelles, les appels de fonctions et les déclarations sont exécutés dans un programme [1].

> Une **instruction** (Statement) est une unité d'exécution complète en C#. Elle peut déclarer une variable, assigner une valeur, appeler une méthode, ou contenir des structures de contrôle [1].

> La **logique de programme** (Program Logic) est l'ensemble des règles et des processus qui déterminent le comportement d'un programme en réponse à des entrées et des conditions spécifiques. Elle est mise en œuvre à l'aide de structures de flux de contrôle.

Les principales catégories d'instructions de flux de contrôle en C# incluent :

*   **Instructions de sélection (Selection Statements)** : Permettent d'exécuter différents blocs de code en fonction de conditions. Les plus courantes sont `if`, `else if`, `else` et `switch`.
*   **Instructions d'itération (Iteration Statements)** : Permettent de répéter l'exécution d'un bloc de code. Elles comprennent `for`, `foreach`, `while` et `do-while`.
*   **Instructions de saut (Jump Statements)** : Transfèrent le contrôle à une autre partie du code. Exemples : `break`, `continue`, `goto`, `return`, `yield`.
*   **Instructions de gestion d'exceptions (Exception-Handling Statements)** : Permettent de gérer les erreurs et les conditions exceptionnelles. Les principales sont `try-catch`, `finally` et `throw`.

### 3. Fonctionnement Interne du CLR et du Runtime

Le **Common Language Runtime (CLR)**, composant essentiel de l'écosystème .NET, joue un rôle central dans la gestion de l'exécution du code C#, y compris le flux de contrôle. Lorsque le code C# est compilé, il n'est pas directement converti en code machine natif, mais en un langage intermédiaire appelé **Common Intermediate Language (CIL)** ou **Microsoft Intermediate Language (MSIL)**. Ce CIL est ensuite compilé en code machine natif au moment de l'exécution par un compilateur **Just-In-Time (JIT)** [2].

#### Compilation JIT et Flux de Contrôle

Le compilateur JIT optimise le code CIL en code machine natif juste avant son exécution. Pour les instructions de flux de contrôle, cela signifie que les branches conditionnelles, les boucles et les appels de méthodes sont analysés et optimisés pour la plateforme matérielle spécifique. Par exemple, les boucles peuvent être déroulées (loop unrolling) ou les conditions peuvent être réordonnées pour améliorer l'efficacité du cache du processeur. Le JIT effectue également des vérifications de sécurité de type (type safety) pour s'assurer que le code n'accède qu'aux emplacements mémoire autorisés, ce qui est crucial pour la fiabilité et la sécurité du programme [2].

#### Comportement au Runtime

Au runtime, le CLR gère l'allocation mémoire, la gestion des threads et la gestion des exceptions. Le flux de contrôle est directement influencé par ces mécanismes :

*   **Allocation Mémoire (Stack vs Heap)** : Les variables locales et les paramètres de méthode sont généralement alloués sur la **pile (Stack)**. Cette allocation est rapide et automatique, suivant une structure LIFO (Last-In, First-Out). Les objets de types référence (classes, tableaux, chaînes) sont alloués sur le **tas (Heap)**. Le tas est géré par le **Garbage Collector (GC)**, qui libère la mémoire des objets non référencés. Les instructions de flux de contrôle, en particulier les appels de méthodes, manipulent la pile en poussant et en dépilant des cadres d'activation (stack frames) [3].

    | Caractéristique | Pile (Stack) | Tas (Heap) |
    | :-------------- | :----------- | :--------- |
    | **Allocation** | Statique, rapide | Dynamique, plus lente |
    | **Désallocation** | Automatique (sortie de portée) | Par le Garbage Collector |
    | **Taille** | Limitée | Grande |
    | **Contenu** | Types valeur, références d'objets | Types référence (objets) |
    | **Structure** | LIFO | Aucune structure spécifique |

*   **Gestion des Exceptions** : Lorsque le flux de contrôle rencontre une exception, le CLR déroule la pile d'appels (stack unwinding) jusqu'à trouver un bloc `catch` approprié. Ce mécanisme assure une gestion robuste des erreurs et permet au programme de récupérer ou de terminer proprement [2].

*   **Barrières de Mémoire (Memory Barriers)** : Dans les scénarios de programmation concurrente, les barrières de mémoire (`MemoryBarrier`) sont utilisées pour garantir l'ordre des opérations mémoire entre différents threads. Elles empêchent le compilateur et le processeur de réorganiser les instructions mémoire d'une manière qui pourrait altérer la logique du programme dans un environnement multithreadé. Bien que C# offre des constructions de haut niveau comme `lock` qui incluent implicitement des barrières de mémoire, il est crucial de comprendre leur rôle pour éviter les problèmes de cohérence des données dans des systèmes complexes [4].

### Références

[1] Microsoft Learn. (2023, 22 avril). *Statements - C#*. Consulté sur [https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/statements-expressions-operators/statements](https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/statements-expressions-operators/statements)
[2] Microsoft Learn. (2024, 20 avril). *Managed execution process*. Consulté sur [https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process)
[3] Baltieri, A. (2024, 12 novembre). *Heap and Stack allocation in C#: A comprehensive guide*. LinkedIn. Consulté sur [https://www.linkedin.com/pulse/heap-stack-allocation-c-comprehensive-guide-andre-baltieri-hm6nf](https://www.linkedin.com/pulse/heap-stack-allocation-c-comprehensive-guide-andre-baltieri-hm6nf)
[4] Stack Overflow. (2024, 16 juillet). *Deeply understanding Volatile and Memory Barriers*. Consulté sur [https://stackoverflow.com/questions/78752346/deeply-understanding-volatile-and-memory-barriers](https://stackoverflow.com/questions/78752346/deeply-understanding-volatile-and-memory-barriers)

### 4. Fonctionnalités du Langage (Language Features)

C# a constamment évolué pour offrir des fonctionnalités toujours plus expressives et concises pour gérer le flux de contrôle et la logique de programme. Les versions récentes (C# 10, 11, 12, 13) ont introduit des améliorations significatives qui simplifient l'écriture de code et améliorent sa lisibilité.

#### 4.1. Instructions de Sélection

*   **`if`/`else if`/`else`** : La structure conditionnelle de base, permettant d'exécuter des blocs de code différents en fonction de l'évaluation d'expressions booléennes. Elle reste fondamentale pour la prise de décision dans le code.

    ```csharp
    // C# 10+
    public static void CheckTemperature(double temperature)
    {
        if (temperature < 0)
        {
            Console.WriteLine("Il fait très froid !");
        }
        else if (temperature >= 0 && temperature < 15)
        {
            Console.WriteLine("Il fait frais.");
        }
        else
        {
            Console.WriteLine("Il fait chaud.");
        }
    }
    ```

*   **`switch` Expression (C# 8.0+)** : Une évolution de l'instruction `switch` traditionnelle, permettant de retourner une valeur basée sur une correspondance de modèle. Elle est plus concise et expressive, particulièrement utile pour les transformations de données.

    ```csharp
    // C# 8.0+
    public static string GetDayType(DayOfWeek day)
    {
        return day switch
        {
            DayOfWeek.Saturday or DayOfWeek.Sunday => "Weekend",
            _ => "Weekday"
        };
    }
    ```

*   **Pattern Matching (C# 7.0+)** : Le *pattern matching* a été enrichi au fil des versions, permettant des correspondances plus complexes sur les types et les valeurs. Il est utilisable avec `is` expressions, `switch` expressions et `switch` statements.

    ```csharp
    // C# 9.0+ (Pattern Matching sur les propriétés)
    public static string AnalyzeShape(object shape)
    {
        return shape switch
        {
            Circle { Radius: > 0 } c => $"Cercle avec rayon {c.Radius}",
            Rectangle { Width: > 0, Height: > 0 } r => $"Rectangle avec largeur {r.Width} et hauteur {r.Height}",
            null => "Aucune forme",
            _ => "Forme inconnue"
        };
    }

    public record Circle(double Radius);
    public record Rectangle(double Width, double Height);
    ```

#### 4.2. Instructions d'Itération

Les boucles (`for`, `foreach`, `while`, `do-while`) restent les piliers de l'itération. `foreach` est particulièrement privilégié pour sa simplicité et sa sécurité de type avec les collections.

*   **`foreach` avec `IEnumerable<T>`** : La manière idiomatique de parcourir des collections.

    ```csharp
    // C# 10+
    public static void ProcessItems(List<string> items)
    {
        foreach (var item in items)
        {
            Console.WriteLine($"Traitement de : {item}");
        }
    }
    ```

#### 4.3. Instructions de Gestion d'Exceptions

Les blocs `try-catch-finally` sont essentiels pour gérer les erreurs de manière élégante et éviter les plantages d'applications. Les expressions `throw` (C# 7.0+) permettent de lancer des exceptions de manière plus concise.

```csharp
// C# 7.0+ (throw expression)
public static int Divide(int a, int b)
{
    return b != 0 ? a / b : throw new ArgumentException("Le diviseur ne peut pas être zéro.");
}

public static void SafeOperation()
{
    try
    {
        int result = Divide(10, 0);
        Console.WriteLine(result);
    }
    catch (ArgumentException ex)
    {
        Console.WriteLine($"Erreur : {ex.Message}");
    }
    finally
    {
        Console.WriteLine("Opération terminée.");
    }
}
```

#### 4.4. Autres Fonctionnalités Pertinentes

*   **Top-level Statements (C# 9.0+)** : Simplifient les programmes console en éliminant le besoin d'une méthode `Main` explicite, rendant le point d'entrée plus concis. Cela impacte la structure globale du flux de contrôle au démarrage de l'application.
*   **File-scoped Namespaces (C# 10+)** : Réduisent l'indentation et la verbosité, améliorant la lisibilité du code, ce qui facilite la compréhension de la logique de programme.
*   **`using` declarations (C# 8.0+)** : Assurent la bonne disposition des ressources en étendant la portée d'un objet `IDisposable` jusqu'à la fin du bloc de code, simplifiant la gestion du flux de contrôle lié aux ressources.

### 5. Flux de Travail Courants (Common Workflows)

La combinaison des instructions de flux de contrôle permet de construire des logiques complexes pour divers scénarios. Voici quelques flux de travail courants :

*   **Validation d'Entrées** : Utilisation de `if`/`else` et de *pattern matching* pour valider les données fournies par l'utilisateur ou d'autres systèmes.

    ```csharp
    public static bool IsValidEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return false;
        }
        // Utilisation d'une expression régulière pour une validation plus robuste
        return System.Text.RegularExpressions.Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$");
    }
    ```

*   **Traitement de Collections** : Itération sur des listes, tableaux ou autres collections pour effectuer des opérations sur chaque élément.

    ```csharp
    public static List<int> FilterEvenNumbers(List<int> numbers)
    {
        List<int> evenNumbers = new List<int>();
        foreach (var number in numbers)
        {
            if (number % 2 == 0)
            {
                evenNumbers.Add(number);
            }
        }
        return evenNumbers;
    }
    ```

*   **Gestion d'États** : Utilisation de `switch` ou de *pattern matching* pour réagir à différents états d'une application ou d'un objet.

    ```csharp
    public enum OrderStatus { Pending, Processing, Shipped, Delivered, Cancelled }

    public static void UpdateOrderStatus(OrderStatus currentStatus)
    {
        switch (currentStatus)
        {
            case OrderStatus.Pending:
                Console.WriteLine("Commande en attente de traitement.");
                break;
            case OrderStatus.Processing:
                Console.WriteLine("Commande en cours de traitement.");
                break;
            case OrderStatus.Shipped:
                Console.WriteLine("Commande expédiée.");
                break;
            case OrderStatus.Delivered:
                Console.WriteLine("Commande livrée.");
                break;
            case OrderStatus.Cancelled:
                Console.WriteLine("Commande annulée.");
                break;
            default:
                Console.WriteLine("Statut inconnu.");
                break;
        }
    }
    ```

*   **Opérations Asynchrones** : L'utilisation de `async`/`await` (C# 5.0+) modifie le flux de contrôle pour les opérations non bloquantes, permettant aux applications de rester réactives. Bien que `async`/`await` ne soit pas une instruction de flux de contrôle au sens strict, il altère fondamentalement la séquence d'exécution du code.

    ```csharp
    public static async Task<string> FetchDataAsync(string url)
    {
        using HttpClient client = new HttpClient();
        string result = await client.GetStringAsync(url);
        return result;
    }
    ```

### 6. Bonnes Pratiques de Conception et de Code (Best Practices)

Pour écrire un code C# maintenable, performant et robuste, il est crucial d'adhérer à certaines bonnes pratiques concernant le flux de contrôle et la logique de programme.

*   **Simplicité et Clarté** : Privilégiez des structures de contrôle simples et faciles à comprendre. Évitez les imbrications excessives de `if`/`else` ou de boucles, qui peuvent rendre le code difficile à lire et à déboguer. Refactorisez les blocs de code complexes en méthodes plus petites et dédiées.
*   **Utilisation Judicieuse du *Pattern Matching*** : Le *pattern matching* peut grandement améliorer la lisibilité et la concision, mais une utilisation excessive ou trop complexe peut avoir l'effet inverse. Utilisez-le là où il apporte une réelle valeur ajoutée, notamment pour la déconstruction d'objets ou la gestion de multiples cas dans les expressions `switch`.
*   **Éviter `goto`** : L'instruction `goto` est généralement considérée comme une mauvaise pratique car elle peut créer un code spaghetti, difficile à suivre et à maintenir. Il existe presque toujours des alternatives plus propres et plus structurées (boucles, conditions, méthodes).
*   **Gestion Robuste des Exceptions** : N'utilisez pas les exceptions pour le flux de contrôle normal de l'application. Les exceptions doivent être réservées aux situations véritablement exceptionnelles et inattendues. Utilisez des blocs `try-catch` spécifiques pour intercepter les exceptions attendues et `finally` pour garantir la libération des ressources.
*   **Minimiser les Effets de Bord** : Les fonctions et méthodes devraient idéalement avoir des effets de bord limités ou clairement documentés. Un flux de contrôle qui modifie de nombreux états externes de manière imprévisible rend le code difficile à tester et à comprendre.
*   **Code Asynchrone Correct** : Lors de l'utilisation de `async`/`await`, assurez-vous de propager correctement le contexte d'exécution (par exemple, en utilisant `ConfigureAwait(false)` lorsque le contexte de synchronisation n'est pas nécessaire) pour éviter les blocages et améliorer les performances des applications GUI/Web.
*   **Tests Unitaires** : Chaque bloc de logique de programme, en particulier les conditions et les boucles, doit être couvert par des tests unitaires pour garantir son comportement correct dans tous les scénarios possibles.

### 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)

Malgré la puissance des outils de flux de contrôle, certaines erreurs sont fréquemment commises et peuvent entraîner des bugs difficiles à détecter ou des problèmes de performance.

*   **Utilisation des Exceptions pour le Flux Normal** : Comme mentionné précédemment, utiliser `try-catch` pour gérer des conditions qui devraient être traitées par des `if`/`else` ou des `switch` est une erreur coûteuse en termes de performance et de lisibilité. Les exceptions sont coûteuses à créer et à gérer.
*   **`StackOverflowException`** : Causée par une récursion excessive ou infinie, où la pile d'appels déborde. Cela peut être évité en utilisant des boucles itératives au lieu de la récursion pour les opérations profondes, ou en s'assurant que la condition de terminaison de la récursion est toujours atteinte.
*   **`NullReferenceException`** : Une des erreurs les plus courantes en C#. Elle se produit lorsqu'on tente d'accéder à un membre d'un objet dont la référence est `null`. L'utilisation de la vérification de nullité (`?.`, `??`, `is null`) et l'activation des types de référence nullables (Nullable Reference Types - C# 8.0+) peuvent aider à prévenir cette erreur.
*   **Boucles Infinies** : Une condition de sortie de boucle mal définie peut entraîner une boucle infinie, consommant des ressources CPU et bloquant l'application. Vérifiez toujours les conditions de terminaison des boucles `while` et `for`.
*   **Complexité Cyclomatique Élevée** : Un grand nombre de chemins d'exécution possibles dans une méthode (dû à de nombreux `if`/`else`, `switch`, boucles imbriquées) indique une complexité élevée, rendant le code difficile à tester et à maintenir. Refactoriser est souvent la solution.
*   **Problèmes de Concurrence (Race Conditions, Deadlocks)** : Dans les applications multithreadées, un flux de contrôle mal synchronisé peut entraîner des conditions de concurrence où l'ordre d'exécution des threads affecte le résultat, ou des interblocages (deadlocks) où les threads s'attendent mutuellement indéfiniment. L'utilisation correcte des mécanismes de synchronisation (`lock`, `SemaphoreSlim`, `Monitor`, `ReaderWriterLockSlim`) est cruciale.

### 8. Techniques Avancées (Advanced Techniques)

Au-delà des bases, C# offre des techniques avancées pour manipuler le flux de contrôle et optimiser la logique de programme.

*   **Expressions Lambda et LINQ** : Les expressions lambda, combinées à Language Integrated Query (LINQ), permettent d'écrire des requêtes concises et expressives sur des collections, modifiant le flux de contrôle pour le traitement des données de manière fonctionnelle.

    ```csharp
    // Filtrer et projeter des données avec LINQ
    public static List<string> GetNamesOfAdults(List<Person> people)
    {
        return people.Where(p => p.Age >= 18)
                     .Select(p => p.Name)
                     .ToList();
    }

    public record Person(string Name, int Age);
    ```

*   **Iterators (`yield return`)** : Les itérateurs permettent de créer des séquences personnalisées de données de manière paresseuse (lazy evaluation). Le mot-clé `yield return` suspend l'exécution de la méthode et retourne un élément, puis reprend l'exécution à partir du même point lors de la prochaine itération. Cela est très efficace pour traiter de grandes collections sans charger toutes les données en mémoire à la fois.

    ```csharp
    public static IEnumerable<int> GenerateEvenNumbers(int limit)
    {
        for (int i = 0; i <= limit; i += 2)
        {
            yield return i;
        }
    }

    // Utilisation :
    // foreach (var num in GenerateEvenNumbers(10)) { Console.WriteLine(num); }
    ```

*   **Programmation Réactive (Reactive Extensions - Rx.NET)** : Rx.NET introduit une approche réactive pour gérer les flux d'événements asynchrones et basés sur des événements. Il utilise des opérateurs pour composer des séquences d'événements, offrant un contrôle fin sur le flux de données et la logique de réaction.

*   **Attributs Conditionnels (`[Conditional]`)** : Permettent d'inclure ou d'exclure des appels de méthodes en fonction de symboles de compilation définis. Utile pour le débogage ou la journalisation conditionnelle sans modifier le flux de contrôle en production.

    ```csharp
    // Exemple d'utilisation de l'attribut Conditional
    using System.Diagnostics;

    public class DebugLogger
    {
        [Conditional("DEBUG")]
        public static void Log(string message)
        {
            Console.WriteLine($"[DEBUG] {message}");
        }
    }

    // Dans le code :
    // DebugLogger.Log("Ceci est un message de débogage."); // Sera compilé uniquement en mode DEBUG
    ```

*   **Optimisations de Bas Niveau (Intrinsics, `Span<T>`, `Memory<T>`)** : Pour des scénarios de performance extrêmes, C# permet des manipulations de mémoire plus directes et des optimisations de bas niveau. `Span<T>` et `Memory<T>` offrent des vues sûres et performantes sur des blocs de mémoire contigus, réduisant les allocations et les copies, ce qui peut influencer le flux de contrôle dans les boucles de traitement intensif.

### 9. Exemples Concrets du Monde Réel (Real-World Examples)

Pour illustrer l'application pratique des concepts de flux de contrôle, voici un exemple complet et robuste de gestion d'un système de traitement de commandes simplifié.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace OrderProcessingSystem
{
    // Définition d'un enregistrement pour représenter un produit (C# 9.0+)
    public record Product(int Id, string Name, decimal Price, int Stock);

    // Définition d'un enregistrement pour représenter un article de commande
    public record OrderItem(int ProductId, int Quantity, decimal UnitPrice);

    // Définition d'un enregistrement pour représenter une commande
    public record Order(int Id, DateTime OrderDate, List<OrderItem> Items, OrderStatus Status)
    {
        // Propriété calculée pour le total de la commande
        public decimal TotalAmount => Items.Sum(item => item.Quantity * item.UnitPrice);
    }

    public enum OrderStatus { Pending, Processing, Shipped, Delivered, Cancelled, Failed }

    public class InventoryService
    {
        private readonly Dictionary<int, Product> _products;

        public InventoryService()
        {
            _products = new Dictionary<int, Product>
            {
                { 1, new Product(1, "Laptop", 1200.00m, 10) },
                { 2, new Product(2, "Mouse", 25.00m, 50) },
                { 3, new Product(3, "Keyboard", 75.00m, 30) }
            };
        }

        /// <summary>
        /// Vérifie la disponibilité d'un produit et met à jour le stock.
        /// </summary>
        /// <param name="productId">L'ID du produit.</param>
        /// <param name="quantity">La quantité à vérifier/réserver.</param>
        /// <returns>Vrai si le stock est suffisant et mis à jour, faux sinon.</returns>
        public bool TryReserveStock(int productId, int quantity)
        {
            if (_products.TryGetValue(productId, out var product))
            {
                if (product.Stock >= quantity)
                {
                    // Créer une nouvelle instance de produit avec le stock mis à jour (record est immutable)
                    _products[productId] = product with { Stock = product.Stock - quantity };
                    Console.WriteLine($"Stock réservé pour {product.Name}. Nouveau stock : {_products[productId].Stock}");
                    return true;
                }
                Console.WriteLine($"Stock insuffisant pour {product.Name}. Disponible : {product.Stock}, Demandé : {quantity}");
                return false;
            }
            Console.WriteLine($"Produit avec ID {productId} non trouvé.");
            return false;
        }

        /// <summary>
        /// Annule la réservation de stock en cas d'échec de la commande.
        /// </summary>
        public void ReleaseStock(int productId, int quantity)
        {
            if (_products.TryGetValue(productId, out var product))
            {
                _products[productId] = product with { Stock = product.Stock + quantity };
                Console.WriteLine($"Stock libéré pour {product.Name}. Nouveau stock : {_products[productId].Stock}");
            }
        }

        public Product? GetProduct(int productId)
        {
            return _products.GetValueOrDefault(productId);
        }
    }

    public class OrderProcessingService
    {
        private readonly InventoryService _inventoryService;
        private readonly List<Order> _orders;
        private int _nextOrderId = 1;

        public OrderProcessingService(InventoryService inventoryService)
        {
            _inventoryService = inventoryService;
            _orders = new List<Order>();
        }

        /// <summary>
        /// Crée une nouvelle commande et tente de réserver le stock.
        /// </summary>
        /// <param name="items">Liste des articles de la commande.</param>
        /// <returns>La commande créée ou null si la création a échoué.</returns>
        public Order? CreateOrder(List<OrderItem> items)
        {
            // Validation initiale des articles
            if (items == null || !items.Any())
            {
                Console.WriteLine("Impossible de créer une commande sans articles.");
                return null;
            }

            // Vérifier et réserver le stock pour chaque article
            foreach (var item in items)
            {
                var product = _inventoryService.GetProduct(item.ProductId);
                if (product == null || item.Quantity <= 0)
                {
                    Console.WriteLine($"Article invalide : Produit ID {item.ProductId} ou quantité {item.Quantity}.");
                    return null; // Échec de la création de commande
                }

                // Tenter de réserver le stock
                if (!_inventoryService.TryReserveStock(item.ProductId, item.Quantity))
                {
                    // Si la réservation échoue pour un article, annuler toutes les réservations précédentes
                    foreach (var reservedItem in items.TakeWhile(i => i.ProductId != item.ProductId))
                    {
                        _inventoryService.ReleaseStock(reservedItem.ProductId, reservedItem.Quantity);
                    }
                    Console.WriteLine("Création de commande annulée en raison d'un stock insuffisant.");
                    return null;
                }
            }

            // Créer la commande si toutes les réservations sont réussies
            var newOrder = new Order(_nextOrderId++, DateTime.UtcNow, items, OrderStatus.Pending);
            _orders.Add(newOrder);
            Console.WriteLine($"Commande {newOrder.Id} créée avec succès. Total : {newOrder.TotalAmount:C}");
            return newOrder;
        }

        /// <summary>
        /// Traite une commande existante.
        /// </summary>
        /// <param name="orderId">L'ID de la commande à traiter.</param>
        /// <returns>Vrai si la commande a été traitée, faux sinon.</returns>
        public bool ProcessOrder(int orderId)
        {
            var order = _orders.FirstOrDefault(o => o.Id == orderId);
            if (order == null)
            {
                Console.WriteLine($"Commande {orderId} non trouvée.");
                return false;
            }

            // Utilisation du pattern matching pour gérer les différents statuts (C# 8.0+)
            if (order.Status is OrderStatus.Pending)
            {
                // Logique de traitement de la commande (paiement, etc.)
                Console.WriteLine($"Traitement de la commande {order.Id}...");
                // Simuler un traitement réussi
                _orders[_orders.IndexOf(order)] = order with { Status = OrderStatus.Processing };
                Console.WriteLine($"Commande {order.Id} en cours de traitement.");
                return true;
            }
            else if (order.Status is OrderStatus.Cancelled or OrderStatus.Failed)
            {
                Console.WriteLine($"Impossible de traiter la commande {order.Id} car elle est {order.Status}.");
                return false;
            }
            else
            {
                Console.WriteLine($"La commande {order.Id} a déjà été traitée ou est dans un état inattendu : {order.Status}.");
                return false;
            }
        }

        /// <summary>
        /// Annule une commande et libère le stock.
        /// </summary>
        public bool CancelOrder(int orderId)
        {
            var order = _orders.FirstOrDefault(o => o.Id == orderId);
            if (order == null)
            {
                Console.WriteLine($"Commande {orderId} non trouvée.");
                return false;
            }

            if (order.Status is OrderStatus.Pending or OrderStatus.Processing)
            {
                _orders[_orders.IndexOf(order)] = order with { Status = OrderStatus.Cancelled };
                // Libérer le stock pour tous les articles de la commande
                foreach (var item in order.Items)
                {
                    _inventoryService.ReleaseStock(item.ProductId, item.Quantity);
                }
                Console.WriteLine($"Commande {order.Id} annulée et stock libéré.");
                return true;
            }
            else
            {
                Console.WriteLine($"Impossible d'annuler la commande {order.Id} car elle est déjà {order.Status}.");
                return false;
            }
        }

        public IEnumerable<Order> GetOrdersByStatus(OrderStatus status)
        {
            return _orders.Where(o => o.Status == status);
        }
    }

    public class Program
    {
        public static async Task Main(string[] args)
        {
            Console.WriteLine("Démarrage du système de traitement de commandes...");

            var inventoryService = new InventoryService();
            var orderProcessingService = new OrderProcessingService(inventoryService);

            // Exemple 1: Création d'une commande réussie
            Console.WriteLine("\n--- Exemple 1: Création d'une commande réussie ---");
            var orderItems1 = new List<OrderItem>
            {
                new OrderItem(1, 1, 1200.00m), // Laptop
                new OrderItem(2, 2, 25.00m)    // Mouse
            };
            var order1 = orderProcessingService.CreateOrder(orderItems1);
            if (order1 != null)
            {
                orderProcessingService.ProcessOrder(order1.Id);
            }

            // Exemple 2: Création d'une commande avec stock insuffisant
            Console.WriteLine("\n--- Exemple 2: Création d'une commande avec stock insuffisant ---");
            var orderItems2 = new List<OrderItem>
            {
                new OrderItem(1, 15, 1200.00m) // Demande 15 Laptops, mais seulement 9 restants après la première commande
            };
            orderProcessingService.CreateOrder(orderItems2);

            // Exemple 3: Annulation d'une commande
            Console.WriteLine("\n--- Exemple 3: Annulation d'une commande ---");
            var orderItems3 = new List<OrderItem>
            {
                new OrderItem(3, 5, 75.00m) // Keyboard
            };
            var order3 = orderProcessingService.CreateOrder(orderItems3);
            if (order3 != null)
            {
                orderProcessingService.CancelOrder(order3.Id);
            }

            // Exemple 4: Affichage des commandes en attente
            Console.WriteLine("\n--- Exemple 4: Commandes en attente ---");
            var pendingOrders = orderProcessingService.GetOrdersByStatus(OrderStatus.Pending).ToList();
            if (pendingOrders.Any())
            {
                foreach (var order in pendingOrders)
                {
                    Console.WriteLine($"Commande en attente : ID {order.Id}, Total : {order.TotalAmount:C}");
                }
            }
            else
            {
                Console.WriteLine("Aucune commande en attente.");
            }

            // Exemple 5: Utilisation d'une opération asynchrone simulée
            Console.WriteLine("\n--- Exemple 5: Opération asynchrone simulée ---");
            try
            {
                string data = await FetchDataAsync("https://api.example.com/data"); // URL fictive
                Console.WriteLine($"Données récupérées (simulées) : {data.Substring(0, Math.Min(data.Length, 50))}...");
            }
            catch (HttpRequestException)
            {
                Console.WriteLine("Erreur lors de la récupération des données (URL fictive).");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Une erreur inattendue est survenue : {ex.Message}");
            }
        }
    }
}
```

### 10. Considérations de Performance, Sécurité et Scalabilité

La conception du flux de contrôle a un impact direct sur la performance, la sécurité et la scalabilité des applications C#.

#### 10.1. Performance

*   **Minimiser les Allocations sur le Tas** : Les allocations fréquentes sur le tas entraînent une pression sur le Garbage Collector, ce qui peut provoquer des pauses et affecter la réactivité de l'application. Privilégiez les types valeur (`struct`) pour les petites structures de données et utilisez `Span<T>` ou `Memory<T>` pour manipuler des segments de mémoire sans allocations supplémentaires lorsque c'est approprié.
*   **Éviter les Boucles Inefficaces** : Les boucles imbriquées ou les opérations coûteuses à l'intérieur de boucles peuvent dégrader considérablement les performances. Optimisez les algorithmes, utilisez des structures de données appropriées (par exemple, `Dictionary<TKey, TValue>` pour des recherches rapides) et évitez les calculs redondants.
*   **Utilisation des Expressions `switch` vs `if`/`else`** : Pour un grand nombre de conditions, les expressions `switch` avec *pattern matching* peuvent être plus performantes que de longues chaînes de `if`/`else if`, car le compilateur peut générer un code plus optimisé (par exemple, une table de saut).
*   **Asynchronisme pour la Réactivité** : L'utilisation correcte de `async`/`await` est cruciale pour les applications I/O-bound (accès réseau, base de données, fichiers). Cela permet de libérer le thread appelant pendant l'attente d'une opération, améliorant ainsi la réactivité et la scalabilité sans bloquer les ressources du système.

#### 10.2. Sécurité

*   **Validation des Entrées** : Une validation rigoureuse de toutes les entrées externes est la première ligne de défense contre les vulnérabilités telles que l'injection SQL, le *Cross-Site Scripting (XSS)* ou le *Path Traversal*. Le flux de contrôle doit inclure des vérifications complètes avant de traiter les données.
*   **Gestion des Exceptions** : Ne jamais exposer d'informations sensibles dans les messages d'erreur aux utilisateurs finaux. Les exceptions doivent être journalisées de manière sécurisée et des messages génériques affichés publiquement.
*   **Contrôle d'Accès** : Implémentez des contrôles d'accès appropriés (authentification et autorisation) dans le flux de contrôle de votre application pour vous assurer que seuls les utilisateurs autorisés peuvent exécuter certaines actions ou accéder à certaines données.
*   **Protection contre les `NullReferenceException`** : Les `NullReferenceException` peuvent parfois être exploitées dans des scénarios d'attaque par déni de service. L'utilisation des types de référence nullables et des vérifications de nullité renforce la robustesse du code.
*   **Sécurité des Threads** : Dans les applications multithreadées, l'accès aux ressources partagées doit être synchronisé pour éviter les conditions de concurrence qui pourraient entraîner des états incohérents ou des failles de sécurité. Utilisez `lock`, `Monitor`, `SemaphoreSlim` ou d'autres primitives de synchronisation.

#### 10.3. Scalabilité

*   **Conception Modulaire** : Un code avec un flux de contrôle bien structuré et des responsabilités claires est plus facile à faire évoluer. La modularité permet d'ajouter de nouvelles fonctionnalités ou de modifier des existantes sans affecter l'ensemble du système.
*   **Asynchronisme et Parallélisme** : Pour les applications nécessitant une haute scalabilité, l'utilisation intensive de `async`/`await` pour les opérations I/O et du parallélisme (`Task.Run`, `Parallel.ForEach`) pour les calculs intensifs est essentielle. Cela permet d'utiliser efficacement les ressources CPU et de gérer un grand nombre de requêtes simultanées.
*   **Gestion des Ressources** : Assurez-vous que les ressources (connexions de base de données, descripteurs de fichiers, flux réseau) sont correctement libérées via des blocs `using` ou des appels `Dispose()` pour éviter les fuites de ressources qui pourraient limiter la scalabilité.
*   **Statelessness** : Dans les architectures distribuées, concevez des composants aussi *stateless* que possible. Cela simplifie la gestion du flux de contrôle entre les services et facilite la mise à l'échelle horizontale.

### 11. Recommandations pour la Production

Le déploiement et la surveillance en production nécessitent une attention particulière au flux de contrôle et à la logique de programme.

*   **Journalisation (Logging)** : Implémentez une journalisation complète et structurée à des points clés du flux de contrôle. Utilisez des niveaux de journalisation appropriés (Info, Warning, Error, Debug) pour faciliter le diagnostic des problèmes en production. Des bibliothèques comme Serilog ou NLog sont recommandées.
*   **Surveillance des Performances (Monitoring)** : Utilisez des outils de surveillance des performances d'application (APM) pour suivre les métriques clés (temps de réponse, utilisation CPU/mémoire, taux d'erreurs) et identifier les goulots d'étranglement dans le flux de contrôle. Des outils comme Application Insights, Prometheus/Grafana ou Datadog peuvent être intégrés.
*   **Gestion Centralisée des Erreurs** : Mettez en place une gestion centralisée des erreurs (par exemple, via un middleware dans les applications web ou un gestionnaire d'événements global) pour intercepter et journaliser toutes les exceptions non gérées avant qu'elles ne fassent planter l'application. Des services comme Sentry ou Raygun peuvent être utilisés.
*   **Tests de Charge et de Résilience** : Avant le déploiement, effectuez des tests de charge pour évaluer le comportement de l'application sous forte contrainte et des tests de résilience pour vérifier sa capacité à récupérer des pannes. Le flux de contrôle doit être conçu pour gérer les défaillances gracieusement.
*   **Configuration Externe** : La logique de programme ne doit pas contenir de valeurs codées en dur (hardcoded values) pour les configurations spécifiques à l'environnement (chaînes de connexion, clés API). Utilisez des fichiers de configuration (appsettings.json), des variables d'environnement ou des services de configuration centralisés.
*   **Mises à Jour et Déploiements Continus (CI/CD)** : Automatisez les processus de construction, de test et de déploiement pour garantir que les modifications du flux de contrôle et de la logique sont livrées de manière fiable et rapide en production.

### 12. Références Officielles

[1] Microsoft Learn. (2023, 22 avril). *Statements - C#*. Consulté sur [https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/statements-expressions-operators/statements](https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/statements-expressions-operators/statements)
[2] Microsoft Learn. (2024, 20 avril). *Managed execution process*. Consulté sur [https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process)
[3] Baltieri, A. (2024, 12 novembre). *Heap and Stack allocation in C#: A comprehensive guide*. LinkedIn. Consulté sur [https://www.linkedin.com/pulse/heap-stack-allocation-c-comprehensive-guide-andre-baltieri-hm6nf](https://www.linkedin.com/pulse/heap-stack-allocation-c-comprehensive-guide-andre-baltieri-hm6nf)
[4] Stack Overflow. (2024, 16 juillet). *Deeply understanding Volatile and Memory Barriers*. Consulté sur [https://stackoverflow.com/questions/78752346/deeply-understanding-volatile-and-memory-barriers](https://stackoverflow.com/questions/78752346/deeply-understanding-volatile-and-memory-barriers)
[5] Microsoft Learn. (2024, 4 juin). *What's new in C# 12*. Consulté sur [https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-12](https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-12)
[6] Medium. (2023, 15 décembre). *Control Flow and Conditional Statements in C#*. Consulté sur [https://medium.com/@zachlandis91/control-flow-and-conditional-statements-in-c-068ee1a0d97e](https://medium.com/@zachlandis91/control-flow-and-conditional-statements-in-c-068ee1a0d97e)
[7] endjin. (2022, 12 janvier). *Flow control in C#*. Consulté sur [https://endjin.com/blog/flow-control-in-csharp](https://endjin.com/blog/flow-control-in-csharp)
[8] LinkedIn. (2026, 10 janvier). *C# Memory Allocation Optimization Boosts Performance*. Consulté sur [https://www.linkedin.com/posts/nickcosentino_this-c-change-obliterated-my-memory-allocation-activity-7415875113503342592-qjhq](https://www.linkedin.com/posts/nickcosentino_this-c-change-obliterated-my-memory-allocation-activity-7415875113503342592-qjhq)
