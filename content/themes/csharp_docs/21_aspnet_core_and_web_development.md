# C#
## 21. ASP.NET Core and Web Development

### 1. Introduction et Vue d'ensemble (Overview)

ASP.NET Core est un framework open-source, multiplateforme et haute performance pour la création d'applications web modernes à l'aide de .NET [1]. Il a été conçu pour le développement d'applications à grande échelle et peut gérer des charges de travail de toute taille, ce qui en fait un choix robuste pour les applications d'entreprise [1].

Lancé en 2016, ASP.NET Core a remplacé le .NET Framework 4.x, apportant une architecture modulaire et évolutive. Cette refonte a permis une réduction significative du traitement et une augmentation drastique des performances en utilisant uniquement les composants nécessaires à l'exécution de l'application de base. Des fonctionnalités plus avancées peuvent être ajoutées via des packages NuGet, optimisant ainsi les performances et réduisant l'utilisation des ressources par rapport aux versions précédentes du .NET Framework [2].

Les principales raisons d'adopter ASP.NET Core incluent :

*   **Framework unifié** : Une plateforme complète et entièrement intégrée pour la création d'interfaces utilisateur web et d'API web [1].
*   **Productivité full-stack** : Permet aux équipes de travailler sur l'ensemble de la pile, du frontend au backend, avec un seul framework de développement [1].
*   **Sécurité intégrée** : Conçu avec la sécurité comme préoccupation majeure, il inclut un support intégré pour l'authentification, l'autorisation et la protection des données [1].
*   **Prêt pour le cloud** : Simplifie le déploiement, la surveillance et la configuration, que ce soit sur des centres de données privés ou dans le cloud [1].
*   **Performance et évolutivité** : Gère les charges de travail les plus exigeantes grâce à ses performances de pointe [1].
*   **Fiable et mature** : Utilisé et éprouvé à l'échelle hyperscale par de grands services tels que Bing, Xbox, Microsoft 365 et Azure [1].

### 2. Concepts Clés et Terminologie

> **ASP.NET Core** : Un framework open-source, multiplateforme et haute performance pour la création d'applications web modernes, d'API et de microservices à l'aide de .NET [1] [2].

> **Kestrel** : Un serveur HTTP multiplateforme et haute performance intégré à ASP.NET Core [1].

> **Middleware** : Composants logiciels assemblés dans un pipeline d'application pour gérer les requêtes et les réponses [4]. Chaque composant choisit de passer la requête au composant suivant ou de court-circuiter le pipeline.

> **Injection de Dépendances (DI)** : Un modèle de conception qui permet de réduire les couplages entre les composants logiciels. ASP.NET Core intègre un conteneur de DI pour gérer les dépendances des services [4].

> **MVC (Model-View-Controller)** : Un modèle architectural qui sépare une application en trois composants principaux : le Modèle (données et logique métier), la Vue (interface utilisateur) et le Contrôleur (gestion des entrées utilisateur et coordination entre le Modèle et la Vue) [2].

> **Razor Pages** : Une approche pour créer des applications web basées sur des pages dans ASP.NET Core, simplifiant le développement d'interfaces utilisateur avec un modèle de programmation axé sur les pages [2].

> **Blazor** : Un framework permettant de créer des interfaces utilisateur web interactives côté client avec C# au lieu de JavaScript. Il peut exécuter le code C# directement dans le navigateur via WebAssembly ou côté serveur [1] [2].

> **Minimal APIs** : Une approche simplifiée pour créer des API HTTP avec un minimum de code et de configuration dans ASP.NET Core, idéale pour les microservices et les API légères [1].

> **Entity Framework Core (EF Core)** : Un mappeur objet-relationnel (ORM) qui permet aux développeurs .NET de travailler avec des bases de données en utilisant des objets .NET. Il élimine la nécessité de la plupart du code d'accès aux données que les développeurs doivent généralement écrire [2].

### 3. Fonctionnement Interne du CLR et du Runtime

Le **Common Language Runtime (CLR)** est l'environnement d'exécution de .NET qui gère l'exécution du code et fournit des services facilitant le processus de développement [3]. Dans le contexte d'ASP.NET Core, le CLR joue un rôle crucial dans la gestion du cycle de vie des applications web.

#### Compilation JIT (Just-In-Time)

Lorsque le code C# est compilé, il est d'abord transformé en **Common Intermediate Language (CIL)**, également appelé MSIL (Microsoft Intermediate Language). Ce CIL est ensuite stocké dans des assemblies (fichiers `.dll` ou `.exe`). Au moment de l'exécution, le CLR utilise un compilateur **Just-In-Time (JIT)** pour traduire le CIL en code machine natif spécifique à l'architecture du processeur. Cette compilation JIT se produit à la demande, c'est-à-dire que le code n'est compilé que lorsqu'il est appelé pour la première fois [3].

ASP.NET Core bénéficie de la compilation JIT de plusieurs manières :

*   **Optimisation à l'exécution** : Le compilateur JIT peut effectuer des optimisations spécifiques à l'environnement d'exécution (par exemple, le type de CPU) et aux données d'exécution, ce qui peut améliorer les performances par rapport à une compilation statique [4].
*   **Compilation étagée (Tiered Compilation)** : Introduite dans .NET Core 3.0, la compilation étagée est activée par défaut. Elle permet au JIT de compiler rapidement le code (Quick JIT) pour un démarrage plus rapide, puis de recompiler les méthodes fréquemment utilisées avec des optimisations plus poussées en arrière-plan. Cela offre un équilibre entre le temps de démarrage et les performances d'exécution à long terme [4].
*   **ReadyToRun (R2R)** : Une technologie de compilation ahead-of-time (AOT) qui pré-compile une partie du code CIL en code machine natif lors de la publication de l'application. Cela réduit le travail du JIT au démarrage, améliorant ainsi le temps de démarrage des applications ASP.NET Core [4].

#### Comportement au Runtime

Le CLR gère l'exécution du code managé, offrant des services essentiels tels que :

*   **Gestion automatique de la mémoire (Garbage Collection)** : Le CLR dispose d'un ramasse-miettes (Garbage Collector - GC) qui gère automatiquement l'allocation et la libération de la mémoire. Cela élimine les fuites de mémoire et simplifie la gestion des ressources pour les développeurs [3].
*   **Gestion des exceptions** : Le CLR fournit un mécanisme structuré de gestion des exceptions qui permet de gérer les erreurs de manière cohérente et robuste [3].
*   **Sécurité** : Le CLR applique des politiques de sécurité pour garantir que le code s'exécute dans un environnement sûr et contrôlé [3].
*   **Intégration inter-langages** : Permet aux objets écrits dans différents langages .NET de communiquer et d'interagir de manière transparente [3].

#### Modèle Mémoire (Stack vs Heap)

Le CLR gère deux zones de mémoire principales pour les applications .NET :

*   **Stack (Pile)** : Utilisée pour stocker les types valeur (comme `int`, `bool`, `struct`), les pointeurs vers les objets sur le tas, et les cadres d'appel de méthode. La mémoire sur la pile est allouée et libérée de manière très rapide et ordonnée (LIFO - Last-In, First-Out) [3].
*   **Heap (Tas)** : Utilisé pour stocker les types référence (comme les objets de classes, les tableaux, les chaînes de caractères). L'allocation sur le tas est plus lente que sur la pile, et la désallocation est gérée par le ramasse-miettes. Le tas est divisé en générations (Génération 0, Génération 1, Génération 2, et Large Object Heap) pour optimiser le processus de GC [3].

Dans ASP.NET Core, une gestion efficace de la mémoire est cruciale pour la performance et la scalabilité. Les allocations excessives sur le tas peuvent entraîner une pression accrue sur le GC, ce qui peut provoquer des pauses et affecter la réactivité de l'application. Les développeurs sont encouragés à minimiser les allocations inutiles et à utiliser des types valeur ou des `Span<T>` lorsque cela est approprié pour réduire l'empreinte mémoire.

### 4. Fonctionnalités du Langage (Language Features)

ASP.NET Core, étant construit sur .NET, bénéficie des dernières avancées du langage C#. Les versions récentes de C# (10, 11, 12, 13) introduisent des fonctionnalités qui améliorent la productivité, la lisibilité du code et les performances, particulièrement utiles dans le développement web.

#### C# 10 (Novembre 2021)

*   **Espaces de noms à portée de fichier (File-scoped namespaces)** : Simplifie la structure des fichiers en permettant de déclarer un espace de noms pour l'ensemble du fichier sans imbrication de blocs. Utile pour réduire l'indentation dans les fichiers de code [5].
    ```csharp
    // Avant C# 10
    namespace MyWebApp.Pages
    {
        public class IndexModel : PageModel
        {
            // ...
        }
    }

    // Avec C# 10
    namespace MyWebApp.Pages;

    public class IndexModel : PageModel
    {
        // ...
    }
    ```
*   **Instructions de niveau supérieur (Top-level statements)** : Permet de réduire le code passe-partout dans les applications console et les Minimal APIs en éliminant la nécessité d'une méthode `Main` explicite. Le code est exécuté directement au niveau du fichier [5].
    ```csharp
    // Program.cs pour une Minimal API
    var builder = WebApplication.CreateBuilder(args);
    var app = builder.Build();

    app.MapGet("/", () => "Hello World!");

    app.Run();
    ```
*   **Structs d'enregistrement (Record structs)** : Étend les fonctionnalités des `record` aux `structs`, offrant des types valeur immuables avec des fonctionnalités de comparaison d'égalité basées sur la valeur [5].
*   **Améliorations des expressions `with`** : Permet d'utiliser des expressions `with` avec des `structs` et des types anonymes, facilitant la création de copies modifiées d'objets [5].

#### C# 11 (Novembre 2022)

*   **Chaînes brutes littérales (Raw string literals)** : Simplifie la gestion des chaînes de caractères multilignes et des chaînes contenant des caractères d'échappement, particulièrement utile pour les JSON, XML ou HTML dans les applications web [5].
    ```csharp
    string json = """
    {
        "name": "ASP.NET Core",
        "version": "7.0"
    }
    """;
    ```
*   **Membres `static abstract` dans les interfaces** : Permet de définir des membres statiques abstraits dans les interfaces, ouvrant la voie à des abstractions plus puissantes et à des modèles de conception génériques [5].
*   **Pattern matching sur `Span<char>` et `ReadOnlySpan<char>`** : Améliore les performances lors de la manipulation de chaînes de caractères en évitant les allocations de mémoire inutiles [5].

#### C# 12 (Novembre 2023)

*   **Constructeurs primaires (Primary constructors)** : Simplifie la déclaration des constructeurs pour les classes et les structs, réduisant le code passe-partout et améliorant la lisibilité [5].
    ```csharp
    public class UserService(ILogger<UserService> logger)
    {
        public void DoSomething() => logger.LogInformation("Doing something...");
    }
    ```
*   **Alias `using` pour n'importe quel type** : Permet de créer des alias pour n'importe quel type, pas seulement les types nommés, ce qui peut simplifier l'utilisation de types génériques complexes [5].
*   **Expressions de collection (Collection expressions)** : Simplifie l'initialisation des collections avec une syntaxe plus concise [5].
    ```csharp
    List<string> names = ["Alice", "Bob", "Charlie"];
    ```

#### C# 13 (Novembre 2024)

*   **Améliorations des `params` collections** : Permet d'utiliser des collections comme paramètres `params`, offrant plus de flexibilité pour les méthodes variadiques [5].
*   **Accesseurs `ref readonly`** : Permet de retourner des références en lecture seule, améliorant les performances en évitant les copies de données [5].
*   **Nouvelles fonctionnalités pour les Minimal APIs** : Des améliorations continues pour rendre les Minimal APIs encore plus puissantes et faciles à utiliser [5].

Ces fonctionnalités de C# sont particulièrement pertinentes pour le développement ASP.NET Core, car elles contribuent à écrire un code plus propre, plus performant et plus maintenable, ce qui est essentiel pour les applications web modernes.

### 5. Flux de Travail Courants (Common Workflows)

Le développement avec ASP.NET Core implique plusieurs flux de travail courants, allant de la création de projets à leur déploiement. Comprendre ces étapes est essentiel pour une productivité optimale.

#### 5.1. Création de Projet

La création d'un nouveau projet ASP.NET Core se fait généralement via l'interface de ligne de commande (CLI) .NET ou Visual Studio.

**Avec .NET CLI :**

```bash
dotnet new webapp -n MyWebApp
cd MyWebApp
dotnet run
```

Cette commande crée une nouvelle application web (Razor Pages par défaut), navigue dans le répertoire du projet et lance l'application. Pour une API web, on utiliserait `dotnet new webapi`.

**Avec Visual Studio :**

1.  Ouvrir Visual Studio.
2.  Sélectionner 
« Créer un nouveau projet ».
3.  Choisir le modèle « Application Web ASP.NET Core » ou « API Web ASP.NET Core ».
4.  Configurer le nom du projet, l'emplacement et les options supplémentaires (authentification, HTTPS, etc.).

#### 5.2. Développement et Débogage

Le cycle de développement typique implique l'écriture de code, le débogage et les tests.

*   **Éditeurs de code** : Visual Studio, Visual Studio Code, Rider sont les environnements de développement intégrés (IDE) les plus couramment utilisés. Ils offrent des fonctionnalités riches comme l'autocomplétion, le refactoring, et l'intégration Git.
*   **Débogage** : Les IDE modernes permettent de définir des points d'arrêt, d'inspecter les variables, de parcourir le code pas à pas et d'analyser les piles d'appels. ASP.NET Core prend en charge le débogage à chaud (Hot Reload) pour appliquer les modifications de code sans redémarrer l'application.
*   **Tests** : Les tests unitaires, d'intégration et fonctionnels sont essentiels. Des frameworks comme xUnit, NUnit et MSTest sont largement utilisés. ASP.NET Core est conçu pour la testabilité, notamment grâce à l'injection de dépendances.

#### 5.3. Gestion des Dépendances

Les dépendances sont gérées via NuGet, le gestionnaire de packages pour .NET.

*   **Installation** : Les packages NuGet peuvent être installés via l'interface utilisateur de Visual Studio, le .NET CLI (`dotnet add package [NomDuPackage]`) ou en éditant directement le fichier `.csproj`.
*   **Restauration** : La commande `dotnet restore` télécharge et installe les dépendances spécifiées dans le fichier projet.

#### 5.4. Déploiement

Le déploiement d'applications ASP.NET Core peut se faire de diverses manières :

*   **Auto-contenu (Self-contained)** : L'application inclut le runtime .NET et toutes ses dépendances, ce qui permet de l'exécuter sur une machine sans installation préalable du runtime .NET.
*   **Dépendante du framework (Framework-dependent)** : L'application nécessite que le runtime .NET soit déjà installé sur la machine hôte.
*   **Cible** : IIS (Windows), Kestrel (serveur web intégré), Nginx, Apache (Linux), Docker, Azure App Service, AWS Elastic Beanstalk, etc.
*   **Commandes de publication** : `dotnet publish -c Release -o [CheminDePublication]` pour préparer l'application au déploiement.

### 6. Bonnes Pratiques de Conception et de Code (Best Practices)

L'adoption de bonnes pratiques est cruciale pour construire des applications ASP.NET Core robustes, maintenables et performantes.

#### 6.1. Principes SOLID

Les principes SOLID sont fondamentaux pour la conception orientée objet :

*   **S**ingle Responsibility Principle (SRP) : Une classe ne devrait avoir qu'une seule raison de changer.
*   **O**pen/Closed Principle (OCP) : Les entités logicielles (classes, modules, fonctions, etc.) doivent être ouvertes à l'extension, mais fermées à la modification.
*   **L**iskov Substitution Principle (LSP) : Les objets d'un programme doivent pouvoir être remplacés par des instances de leurs sous-types sans altérer la justesse du programme.
*   **I**nterface Segregation Principle (ISP) : Les clients ne devraient pas être forcés de dépendre d'interfaces qu'ils n'utilisent pas.
*   **D**ependency Inversion Principle (DIP) : Les modules de haut niveau ne devraient pas dépendre des modules de bas niveau. Les deux devraient dépendre d'abstractions.

#### 6.2. Injection de Dépendances (DI)

Utilisez l'injection de dépendances de manière cohérente pour découpler les composants et faciliter la testabilité. Enregistrez les services avec les durées de vie appropriées (`Transient`, `Scoped`, `Singleton`) [4].

| Durée de Vie | Description | Cas d'Utilisation | Impact sur la Performance |
|---|---|---|---|
| `Transient` | Une nouvelle instance est créée à chaque fois qu'elle est demandée. | Services légers, sans état, souvent utilisés dans une seule opération. | Peut entraîner une surcharge si trop d'instances sont créées. |
| `Scoped` | Une nouvelle instance est créée une fois par portée (par exemple, par requête HTTP). | Services qui maintiennent un état par requête, comme un `DbContext` d'Entity Framework Core. | Bon équilibre pour les applications web, car l'état est isolé par requête. |
| `Singleton` | Une seule instance est créée et partagée pendant toute la durée de vie de l'application. | Services lourds, avec état global, ou nécessitant une initialisation coûteuse. | Peut introduire des problèmes de concurrence si le service n'est pas thread-safe. |

#### 6.3. Programmation Asynchrone

Utilisez `async` et `await` pour les opérations I/O (accès base de données, appels HTTP, accès fichiers) afin de ne pas bloquer le thread d'exécution et d'améliorer la scalabilité de l'application. Cela permet au serveur de gérer plus de requêtes simultanément [1].

#### 6.4. Gestion de la Configuration

Utilisez le système de configuration intégré d'ASP.NET Core (`appsettings.json`, variables d'environnement, Azure Key Vault, etc.) pour gérer les paramètres de l'application. Évitez de coder en dur les valeurs sensibles [4].

#### 6.5. Gestion des Erreurs

Implémentez une gestion centralisée des erreurs via des middlewares (`UseExceptionHandler`, `UseStatusCodePages`) et des filtres d'exception pour fournir des réponses cohérentes et éviter de divulguer des informations sensibles [4].

#### 6.6. Sécurité

*   **Authentification et Autorisation** : Utilisez ASP.NET Core Identity ou des fournisseurs d'authentification externes (OAuth, OpenID Connect) pour gérer l'identité des utilisateurs et leurs permissions [1].
*   **Protection des données** : Protégez les données sensibles en utilisant des mécanismes de chiffrement et de hachage. Utilisez les fonctionnalités de protection des données d'ASP.NET Core.
*   **Prévention des attaques courantes** : Protégez-vous contre les attaques XSS, CSRF, injection SQL en utilisant les fonctionnalités intégrées du framework (encodage HTML, jetons anti-contrefaçon, requêtes paramétrées) [1].

#### 6.7. Journalisation (Logging)

Configurez une journalisation robuste pour surveiller l'application en production. Utilisez des niveaux de journalisation appropriés (Information, Warning, Error, Critical) et des fournisseurs de journalisation (Console, Debug, Fichier, Serilog, NLog, Application Insights) [4].

### 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)

Le développement avec ASP.NET Core peut présenter certains défis. Voici quelques erreurs courantes à éviter :

*   **Bloquer les threads avec `Task.Wait()` ou `Task.Result`** : Cela peut entraîner des interblocages (deadlocks) et une mauvaise scalabilité. Utilisez toujours `await` pour les opérations asynchrones [1].
*   **Mauvaise gestion des durées de vie des services DI** : L'utilisation incorrecte de `Transient`, `Scoped` ou `Singleton` peut entraîner des fuites de mémoire, des problèmes de concurrence ou des comportements inattendus [4].
*   **Ignorer la protection CSRF** : Ne pas utiliser les jetons anti-contrefaçon dans les formulaires peut exposer l'application aux attaques de falsification de requêtes intersites.
*   **Exposer des informations sensibles dans les messages d'erreur** : En production, les messages d'erreur détaillés peuvent révéler des informations sur l'architecture interne de l'application. Configurez des pages d'erreur génériques.
*   **Ne pas valider les entrées utilisateur** : Toutes les entrées utilisateur doivent être validées côté serveur pour prévenir les injections SQL, XSS et autres vulnérabilités.
*   **Allocation excessive sur le tas** : Créer trop d'objets de courte durée peut augmenter la pression sur le ramasse-miettes et dégrader les performances. Optimisez l'utilisation de la mémoire.
*   **Utilisation incorrecte des middlewares** : L'ordre des middlewares dans le pipeline de requêtes est crucial. Un ordre incorrect peut entraîner des problèmes de sécurité ou de fonctionnalité (par exemple, l'authentification doit précéder l'autorisation) [4].

### 8. Techniques Avancées (Advanced Techniques)

Pour des applications ASP.NET Core plus complexes et performantes, des techniques avancées peuvent être utilisées.

#### 8.1. Caching

Le caching est essentiel pour améliorer les performances en réduisant la charge sur les ressources backend (bases de données, services externes).

*   **Caching en mémoire (In-Memory Caching)** : Simple à implémenter, adapté aux applications à serveur unique ou aux données qui ne changent pas fréquemment. Utilise `IMemoryCache`.
*   **Caching distribué (Distributed Caching)** : Pour les applications déployées sur plusieurs serveurs, le caching distribué (par exemple, avec Redis ou SQL Server) garantit que les données mises en cache sont cohérentes entre toutes les instances de l'application. Utilise `IDistributedCache`.
*   **Caching de réponse (Response Caching)** : Met en cache les réponses HTTP complètes, réduisant ainsi le traitement côté serveur pour les requêtes répétées. Peut être configuré via un middleware ou des attributs.

#### 8.2. Microservices et Conteneurisation

ASP.NET Core est un excellent choix pour construire des architectures de microservices. La conteneurisation avec Docker et l'orchestration avec Kubernetes permettent de déployer, gérer et scaler ces services de manière efficace.

*   **Docker** : Empaquete l'application et ses dépendances dans un conteneur isolé, garantissant une exécution cohérente dans n'importe quel environnement.
*   **Kubernetes** : Orchestre les conteneurs Docker, gérant le déploiement, la mise à l'échelle, la haute disponibilité et la découverte de services.

#### 8.3. gRPC

gRPC est un framework RPC (Remote Procedure Call) haute performance, open-source, qui utilise HTTP/2 pour le transport, Protocol Buffers comme langage d'interface et fournit des fonctionnalités telles que l'authentification, le streaming bidirectionnel et le contrôle de flux. Il est idéal pour la communication inter-services dans une architecture de microservices [1].

#### 8.4. Minimal APIs

Les Minimal APIs, introduites dans .NET 6, offrent une approche simplifiée pour créer des API HTTP avec un minimum de code et de configuration. Elles sont parfaites pour les microservices légers ou les API simples où la complexité du modèle MVC n'est pas nécessaire [1].

#### 8.5. Blazor

Blazor permet de construire des interfaces utilisateur web interactives en C# au lieu de JavaScript. Il existe deux modèles d'hébergement principaux :

*   **Blazor WebAssembly** : Exécute le code C# directement dans le navigateur client via WebAssembly. Idéal pour les applications web progressives (PWA) et les applications hors ligne.
*   **Blazor Server** : Exécute le code C# sur le serveur et gère les interactions UI via une connexion SignalR. Offre un démarrage rapide et des avantages en termes de sécurité, mais nécessite une connexion constante au serveur [1].

#### 8.6. Health Checks

Les Health Checks fournissent un moyen de surveiller l'état de santé de l'application et de ses dépendances (bases de données, services externes). Ils sont essentiels pour les systèmes distribués et l'orchestration de conteneurs, permettant aux orchestrateurs (comme Kubernetes) de redémarrer automatiquement les services défaillants.

### 9. Exemples Concrets du Monde Réel (Real-World Examples)

Pour illustrer les concepts abordés, voici un exemple simplifié d'une API de gestion de tâches (Todo API) utilisant ASP.NET Core Minimal APIs, Entity Framework Core et l'injection de dépendances.

#### 9.1. Structure du Projet

```
TodoApi/
├── TodoApi.csproj
├── Program.cs
├── Models/
│   └── Todo.cs
└── Data/
    └── TodoDbContext.cs
```

#### 9.2. Fichier `TodoApi.csproj`

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.EntityFrameworkCore.InMemory" Version="8.0.0" />
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="8.0.0" />
    <PackageReference Include="Swashbuckle.AspNetCore" Version="6.4.0" />
  </ItemGroup>

</Project>
```

#### 9.3. Modèle `Models/Todo.cs`

```csharp
namespace TodoApi.Models;

public class Todo
{
    public int Id { get; set; }
    public string? Title { get; set; }
    public bool IsComplete { get; set; }
}
```

#### 9.4. Contexte de Base de Données `Data/TodoDbContext.cs`

```csharp
using Microsoft.EntityFrameworkCore;
using TodoApi.Models;

namespace TodoApi.Data;

public class TodoDbContext : DbContext
{
    public TodoDbContext(DbContextOptions<TodoDbContext> options)
        : base(options)
    {
    }

    public DbSet<Todo> Todos => Set<Todo>();
}
```

#### 9.5. Fichier `Program.cs` (Minimal API)

```csharp
using Microsoft.EntityFrameworkCore;
using TodoApi.Models;
using TodoApi.Data;

var builder = WebApplication.CreateBuilder(args);

// Configure services
builder.Services.AddDbContext<TodoDbContext>(opt => opt.UseInMemoryDatabase("TodoList"));
builder.Services.AddDatabaseDeveloperPageExceptionFilter();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Define Minimal API endpoints
app.MapGet("/todos", async (TodoDbContext db) =>
    await db.Todos.ToListAsync());

app.MapGet("/todos/{id}", async (int id, TodoDbContext db) =>
    await db.Todos.FindAsync(id)
        is Todo todo
            ? Results.Ok(todo)
            : Results.NotFound());

app.MapPost("/todos", async (Todo todo, TodoDbContext db) =>
{
    db.Todos.Add(todo);
    await db.SaveChangesAsync();
    return Results.Created($"/todos/{todo.Id}", todo);
});

app.MapPut("/todos/{id}", async (int id, Todo inputTodo, TodoDbContext db) =>
{
    var todo = await db.Todos.FindAsync(id);

    if (todo is null) return Results.NotFound();

    todo.Title = inputTodo.Title;
    todo.IsComplete = inputTodo.IsComplete;

    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapDelete("/todos/{id}", async (int id, TodoDbContext db) =>
{
    if (await db.Todos.FindAsync(id) is Todo todo)
    {
        db.Todos.Remove(todo);
        await db.SaveChangesAsync();
        return Results.Ok(todo);
    }
    return Results.NotFound();
});

app.Run();
```

Cet exemple démontre l'utilisation de :

*   **Minimal APIs** pour définir des endpoints HTTP de manière concise.
*   **Entity Framework Core** avec une base de données en mémoire pour la persistance des données.
*   **Injection de dépendances** pour fournir le `DbContext` aux handlers d'endpoints.
*   **Swagger/OpenAPI** pour la documentation automatique de l'API.
*   **C# 10+** fonctionnalités comme les `file-scoped namespaces` et les `top-level statements`.

### 10. Considérations de Performance, Sécurité et Scalabilité

#### 10.1. Performance

*   **Optimisation du code** : Évitez les allocations de mémoire inutiles, utilisez `Span<T>` et `Memory<T>` pour manipuler des données sans copie, et profilez le code pour identifier les goulots d'étranglement.
*   **Caching** : Implémentez le caching en mémoire, distribué ou de réponse pour réduire la charge sur les ressources backend et améliorer les temps de réponse [6].
*   **Programmation asynchrone** : Utilisez `async`/`await` pour les opérations I/O afin de maximiser l'utilisation des ressources du serveur et d'améliorer la réactivité [1].
*   **Compilation JIT et AOT** : Tirez parti de la compilation étagée et de ReadyToRun pour optimiser le démarrage et les performances d'exécution [4].
*   **Serveur Kestrel** : Kestrel est un serveur web très performant. Pour les déploiements en production, il est souvent utilisé derrière un proxy inverse (Nginx, IIS) pour la gestion des requêtes, la terminaison SSL et la distribution de charge [1].

#### 10.2. Sécurité

*   **Authentification et Autorisation** : Mettez en œuvre des mécanismes robustes d'authentification (par exemple, JWT, OAuth2, OpenID Connect) et d'autorisation basés sur les rôles ou les politiques [1].
*   **Protection des données** : Chiffrez les données sensibles au repos et en transit. Utilisez les fonctionnalités de protection des données d'ASP.NET Core pour les jetons CSRF, les cookies et autres données sensibles.
*   **Gestion des secrets** : Ne stockez jamais les secrets (clés API, chaînes de connexion) directement dans le code source. Utilisez des outils comme Azure Key Vault, AWS Secrets Manager ou les variables d'environnement [4].
*   **Validation des entrées** : Validez et nettoyez toutes les entrées utilisateur pour prévenir les attaques par injection (SQL, XSS, etc.).
*   **HTTPS** : Forcez l'utilisation de HTTPS pour toutes les communications afin de protéger l'intégrité et la confidentialité des données.
*   **CORS (Cross-Origin Resource Sharing)** : Configurez correctement les politiques CORS pour contrôler quels domaines sont autorisés à faire des requêtes à votre API.

#### 10.3. Scalabilité

*   **Conception sans état (Stateless Design)** : Concevez les services pour qu'ils soient sans état autant que possible, ce qui facilite la mise à l'échelle horizontale en ajoutant simplement plus d'instances du service.
*   **Mise à l'échelle horizontale** : Déployez plusieurs instances de l'application derrière un équilibreur de charge pour distribuer le trafic.
*   **Bases de données évolutives** : Utilisez des bases de données qui peuvent être mises à l'échelle (par exemple, Azure SQL Database, Cosmos DB, PostgreSQL) ou des techniques de sharding.
*   **File d'attente de messages** : Utilisez des files d'attente de messages (RabbitMQ, Azure Service Bus, Kafka) pour découpler les services et gérer les tâches de fond, améliorant ainsi la résilience et la scalabilité.
*   **Microservices** : Adoptez une architecture de microservices pour décomposer l'application en services plus petits et indépendants qui peuvent être développés, déployés et mis à l'échelle indépendamment [6].

### 11. Recommandations pour la Production

Pour garantir la stabilité, la performance et la sécurité des applications ASP.NET Core en production, suivez ces recommandations :

*   **Surveillance et Journalisation** : Implémentez une surveillance complète avec des outils comme Application Insights, Prometheus/Grafana ou ELK Stack. Collectez des métriques, des logs et des traces distribuées. Utilisez des niveaux de journalisation appropriés pour minimiser le bruit en production tout en capturant les informations critiques [4].
*   **Gestion des Erreurs** : Configurez des pages d'erreur conviviales pour les utilisateurs et enregistrez les détails des erreurs pour les développeurs. Utilisez des outils de suivi des erreurs comme Sentry ou Raygun.
*   **Tests de Performance et de Charge** : Effectuez des tests de performance et de charge réguliers pour identifier les goulots d'étranglement et garantir que l'application peut gérer le trafic attendu.
*   **Mises à jour Régulières** : Maintenez le runtime .NET et les packages NuGet à jour pour bénéficier des dernières améliorations de performance, des correctifs de sécurité et des nouvelles fonctionnalités.
*   **Sauvegardes et Récupération d'Urgence** : Mettez en place des stratégies de sauvegarde régulières pour les bases de données et les fichiers importants, ainsi qu'un plan de récupération d'urgence.
*   **Sécurité des Déploiements** : Automatisez les déploiements via des pipelines CI/CD pour réduire les erreurs manuelles. Assurez-vous que les environnements de production sont sécurisés et que l'accès est limité.
*   **Configuration de Production** : Utilisez des configurations spécifiques à l'environnement de production, notamment pour les chaînes de connexion, les clés API et les paramètres de sécurité. Désactivez les fonctionnalités de débogage et les pages d'erreur détaillées en production.
*   **Utilisation d'un Proxy Inverse** : Déployez Kestrel derrière un proxy inverse (Nginx, IIS, Apache) pour la terminaison SSL, la compression, la mise en cache, la distribution de charge et la protection contre les attaques DDoS.

### 12. Références Officielles

[1] [Overview of ASP.NET Core - Microsoft Learn](https://learn.microsoft.com/en-us/aspnet/core/overview?view=aspnetcore-10.0)
[2] [ASP.NET Core Basics: ASP.NET Core Overview - Telerik Blogs](https://www.telerik.com/blogs/aspnet-core-basics-aspnet-core-overview)
[3] [Common Language Runtime (CLR) overview - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/standard/clr)
[4] [ASP.NET Core fundamentals overview - Microsoft Learn](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/?view=aspnetcore-10.0)
[5] [The history of C# | Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history)
[6] [ASP.NET Core Best Practices - Microsoft Learn](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/best-practices?view=aspnetcore-10.0)
