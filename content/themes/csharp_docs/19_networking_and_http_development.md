# C#
## 19. Networking and HTTP Development

### 1. Introduction et Vue d'ensemble (Overview)

Le développement réseau et HTTP est une pierre angulaire des applications modernes, permettant la communication entre systèmes distribués, l'accès aux services web et l'intégration avec des plateformes externes. Dans l'écosystème .NET, C# offre un ensemble riche et évolué d'APIs pour gérer ces interactions, allant de la programmation socket de bas niveau aux clients HTTP de haut niveau. L'importance de ce domaine ne cesse de croître avec la prolifération des architectures basées sur les microservices, les applications cloud-native et les besoins croissants en communication en temps réel.

Historiquement, C# a fourni diverses approches pour le développement réseau. Les premières versions du .NET Framework s'appuyaient sur des classes comme `WebRequest` et `WebResponse`, puis `WebClient`, qui offraient des abstractions de plus haut niveau au-dessus des sockets. Avec l'avènement de .NET Core et les versions plus récentes de C#, la classe `HttpClient` est devenue la norme de facto pour les requêtes HTTP, offrant une API moderne, asynchrone et performante. Cette évolution reflète une tendance vers des paradigmes de programmation plus efficaces et plus résilients, essentiels pour les applications contemporaines. Ce document vise à fournir un guide exhaustif et approfondi sur le développement réseau et HTTP en C#, couvrant les concepts fondamentaux, les meilleures pratiques, les fonctionnalités avancées et les considérations de production, afin de permettre aux développeurs de construire des applications robustes et performantes.

### 2. Concepts Clés et Terminologie

Pour appréhender le développement réseau et HTTP en C#, il est essentiel de maîtriser une terminologie spécifique. Ces concepts forment la base de toute interaction client-serveur et de la communication inter-applications.

> **HTTP (Hypertext Transfer Protocol)**: Protocole de communication sans état utilisé pour la transmission de données sur le World Wide Web. Il définit comment les clients (navigateurs web, applications) demandent des ressources et comment les serveurs y répondent. Les requêtes HTTP sont composées d'une méthode (GET, POST, PUT, DELETE, etc.), d'une URI, d'en-têtes et d'un corps de message optionnel. Les réponses HTTP incluent un code de statut, des en-têtes et un corps de message optionnel [1].

> **URI (Uniform Resource Identifier)**: Une chaîne de caractères qui identifie une ressource sur Internet. Une URI peut être un nom, un localisateur, ou les deux. Les **URL (Uniform Resource Locator)** sont un sous-ensemble des URI qui, en plus d'identifier une ressource, fournissent les moyens de la localiser [2].

> **TCP (Transmission Control Protocol)**: Un protocole de la couche transport qui fournit une livraison fiable, ordonnée et vérifiée des octets entre les applications. Il établit une connexion avant d'envoyer des données et garantit que toutes les données arrivent à destination sans erreur et dans le bon ordre. Il est largement utilisé pour des applications nécessitant une grande fiabilité, comme le HTTP, le FTP ou le SMTP [3].

> **UDP (User Datagram Protocol)**: Un protocole de la couche transport qui offre un service de datagrammes non fiable et sans connexion. Contrairement au TCP, l'UDP n'établit pas de connexion, ne garantit pas la livraison, l'ordre ou l'intégrité des données. Il est plus rapide et est utilisé pour des applications où la vitesse est plus critique que la fiabilité, comme le streaming vidéo, les jeux en ligne ou le DNS [4].

> **Sockets**: Une interface de programmation d'application (API) pour la communication réseau. Les sockets permettent aux applications d'envoyer et de recevoir des données sur un réseau. En C#, la classe `System.Net.Sockets.Socket` permet une programmation réseau de bas niveau, offrant un contrôle granulaire sur les connexions TCP et UDP [5].

> **Asynchronisme**: Un paradigme de programmation qui permet à un programme d'exécuter des tâches potentiellement longues (comme les opérations réseau) en arrière-plan sans bloquer le thread principal de l'application. En C#, cela est principalement réalisé via les mots-clés `async` et `await`, qui simplifient l'écriture de code non bloquant et améliorent la réactivité des applications [6].

> **Sérialisation/Désérialisation**: Le processus de conversion d'un objet en un format qui peut être facilement stocké ou transmis (sérialisation), et le processus inverse de reconstruction de l'objet à partir de ce format (désérialisation). Pour les communications HTTP, les formats courants incluent **JSON (JavaScript Object Notation)** et **XML (Extensible Markup Language)** [7].

### 3. Fonctionnement Interne du CLR et du Runtime

Le Common Language Runtime (CLR) de .NET joue un rôle crucial dans la gestion des opérations réseau, en fournissant une abstraction et une optimisation des interactions sous-jacentes avec le système d'exploitation. La manière dont le CLR gère les connexions et les données réseau a un impact direct sur la performance, la scalabilité et la fiabilité des applications C#.

#### Gestion des Connexions et Pool de Connexions

Le CLR, via la bibliothèque `System.Net.Http`, gère les connexions HTTP de manière efficace. La classe `HttpClient` s'appuie sur `SocketsHttpHandler` (à partir de .NET Core 2.1) pour la gestion des connexions sous-jacentes. `SocketsHttpHandler` implémente un mécanisme de **pooling de connexions** [8]. Cela signifie que les connexions TCP ne sont pas fermées immédiatement après chaque requête HTTP, mais sont maintenues ouvertes et réutilisées pour les requêtes ultérieures vers le même serveur. Ce pooling réduit la latence due à l'établissement de nouvelles connexions (poignée de main TCP, négociation TLS) et minimise l'épuisement des ports éphémères sur le système d'exploitation.

Un aspect important de ce pooling est la propriété `PooledConnectionLifetime` de `SocketsHttpHandler`. `HttpClient` ne résout les entrées DNS que lors de la création d'une connexion. Si les entrées DNS changent (par exemple, en cas de basculement de service ou de mise à jour de l'équilibreur de charge), un `HttpClient` de longue durée sans `PooledConnectionLifetime` ne respectera pas ces changements. En définissant `PooledConnectionLifetime`, on s'assure que les connexions sont recréées périodiquement, permettant ainsi une nouvelle résolution DNS et une adaptation aux changements d'infrastructure [9].

```csharp
using System;
using System.Net.Http;

public class HttpClientFactoryExample
{
    public static HttpClient CreateClientWithPooledConnectionLifetime()
    {
        var handler = new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(15) // Recrée la connexion toutes les 15 minutes
        };
        return new HttpClient(handler);
    }
}
```

#### Asynchronisme et Thread Pool

Les opérations réseau sont intrinsèquement des opérations d'E/S (Input/Output) et sont généralement lentes par rapport aux opérations de calcul. Le CLR gère ces opérations de manière asynchrone pour éviter de bloquer les threads d'exécution. L'utilisation des mots-clés `async` et `await` en C# permet d'écrire du code qui semble séquentiel mais qui, en réalité, libère le thread appelant pendant que l'opération réseau est en cours. Lorsque l'opération est terminée, le CLR reprend l'exécution du code sur un thread du **Thread Pool**.

Ce mécanisme est essentiel pour la scalabilité des applications serveur (comme les API web ASP.NET Core) car il permet à un petit nombre de threads de gérer un grand nombre de requêtes concurrentes. Au lieu d'allouer un thread par requête bloquante, le CLR utilise des **ports d'achèvement d'E/S (I/O Completion Ports - IOCP)** sur Windows ou des mécanismes similaires sur d'autres systèmes d'exploitation pour notifier la fin d'une opération d'E/S. Le Thread Pool du CLR est alors responsable de la planification de la suite de l'exécution sur un thread disponible [10].

#### Modèle Mémoire et Allocations

Les opérations réseau impliquent la lecture et l'écriture de données, ce qui nécessite des allocations mémoire pour les buffers. Le CLR optimise ces allocations. Par exemple, lors de la réception de données, `HttpClient` peut utiliser des buffers internes ou des `Stream` pour minimiser la copie de données et la pression sur le garbage collector. Les données sont généralement stockées sur le **heap**, car leur taille peut varier et leur durée de vie peut dépasser celle d'une fonction unique.

L'utilisation de `Stream` pour les transferts de données volumineux (téléchargement/envoi de fichiers) est une bonne pratique pour réduire l'empreinte mémoire. Au lieu de charger l'intégralité du contenu en mémoire, les données sont traitées par petits morceaux. Le CLR gère les `Stream` de manière efficace, souvent en s'appuyant sur des buffers internes pour optimiser les E/S [11].

```csharp
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;

public class StreamDownloadExample
{
    public static async Task DownloadFileAsync(HttpClient client, string url, string outputPath)
    {
        using (var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead))
        {
            response.EnsureSuccessStatusCode();
            using (var httpStream = await response.Content.ReadAsStreamAsync())
            {
                using (var fileStream = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None))
                {
                    await httpStream.CopyToAsync(fileStream);
                }
            }
        }
    }
}
```

En résumé, le CLR fournit une infrastructure robuste et optimisée pour le développement réseau en C#, en gérant les détails de bas niveau des connexions, en exploitant l'asynchronisme pour la scalabilité et en optimisant l'utilisation de la mémoire pour les transferts de données. Comprendre ces mécanismes internes est essentiel pour écrire des applications réseau performantes et fiables.

### 4. Fonctionnalités du Langage (Language Features)

C# et .NET offrent un ensemble complet de fonctionnalités pour le développement réseau et HTTP, avec une emphase particulière sur la simplicité d'utilisation, la performance et l'asynchronisme. Les versions récentes de C# ont continué à améliorer ces capacités, rendant le code plus concis et expressif.

#### `HttpClient` et `IHttpClientFactory`

La classe `System.Net.Http.HttpClient` est l'outil principal pour envoyer des requêtes HTTP et recevoir des réponses HTTP à partir d'une ressource identifiée par une URI. Introduite pour remplacer les anciennes APIs comme `WebRequest` et `WebClient`, `HttpClient` est conçue pour être utilisée de manière asynchrone et est thread-safe. Cependant, une mauvaise gestion de `HttpClient` peut entraîner des problèmes d'épuisement de ports ou des comportements inattendus liés à la résolution DNS [9].

Pour adresser ces problèmes, .NET Core et les versions ultérieures de .NET ont introduit `IHttpClientFactory`. `IHttpClientFactory` est un service d'usine qui permet de gérer la durée de vie des instances `HttpClient` de manière appropriée. Il résout les problèmes d'épuisement de ports en gérant un pool de `HttpMessageHandler` sous-jacents et permet de configurer des clients HTTP nommés ou typés avec des politiques de résilience et d'autres configurations [12].

```csharp
// Configuration de IHttpClientFactory dans Startup.cs (ou Program.cs pour .NET 6+)
public void ConfigureServices(IServiceCollection services)
{
    services.AddHttpClient<MyTypedClient>(client =>
    {
        client.BaseAddress = new Uri("https://api.example.com/");
        client.DefaultRequestHeaders.Add("Accept", "application/json");
    })
    .SetHandlerLifetime(TimeSpan.FromMinutes(5)); // Durée de vie du handler dans le pool
}

// Utilisation d'un client typé
public class MyTypedClient
{
    private readonly HttpClient _httpClient;

    public MyTypedClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<string> GetDataAsync()
    {
        return await _httpClient.GetStringAsync("data");
    }
}
```

#### `HttpRequestMessage` et `HttpResponseMessage`

Pour des requêtes HTTP plus complexes, `HttpClient` utilise les classes `HttpRequestMessage` et `HttpResponseMessage`. `HttpRequestMessage` représente une requête HTTP, permettant de spécifier la méthode HTTP, l'URI, les en-têtes, et le contenu (corps de la requête). `HttpResponseMessage` représente la réponse HTTP reçue du serveur, incluant le code de statut, les en-têtes et le contenu de la réponse.

```csharp
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;

public class AdvancedHttpRequestExample
{
    public static async Task PostJsonAsync(HttpClient client, string url, object data)
    {
        using HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = JsonContent.Create(data)
        };

        using HttpResponseMessage response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode(); // Lève une exception si le code de statut n'indique pas le succès

        string responseBody = await response.Content.ReadAsStringAsync();
        Console.WriteLine(responseBody);
    }
}
```

#### `Stream` pour les Transferts de Données Volumineux

Lorsqu'il s'agit de transférer de grandes quantités de données, comme des fichiers, l'utilisation de `Stream` est cruciale pour l'efficacité de la mémoire. Au lieu de charger l'intégralité du contenu en mémoire, les données peuvent être lues ou écrites par morceaux, réduisant ainsi la consommation de mémoire et améliorant la performance. Les méthodes `ReadAsStreamAsync()` et `CopyToAsync()` sont particulièrement utiles dans ce contexte.

#### `using` Declarations pour la Gestion des Ressources

De nombreuses classes liées au réseau en .NET implémentent l'interface `IDisposable` (par exemple, `HttpClient`, `HttpRequestMessage`, `HttpResponseMessage`, `Stream`). Il est impératif de disposer correctement de ces objets pour libérer les ressources système sous-jacentes (comme les connexions réseau ou les handles de fichiers). Les déclarations `using` (ou `using` statements pour les versions antérieures à C# 8) garantissent que la méthode `Dispose()` est appelée automatiquement, même en cas d'exception.

```csharp
// Exemple de using declaration (C# 8 et plus)
using HttpClient client = new HttpClient();
using HttpResponseMessage response = await client.GetAsync("https://example.com");
// ... le reste du code
```

#### `CancellationToken` pour l'Annulation des Opérations Réseau

Les opérations réseau peuvent être longues et il est souvent nécessaire de pouvoir les annuler, par exemple si l'utilisateur ferme l'application ou si un délai d'attente est dépassé. `CancellationToken` est le mécanisme standard en .NET pour propager une notification d'annulation à travers les opérations asynchrones. `HttpClient` et ses méthodes asynchrones acceptent un `CancellationToken`.

```csharp
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

public class CancellableRequestExample
{
    public static async Task MakeCancellableRequestAsync(HttpClient client, string url, CancellationToken cancellationToken)
    {
        try
        {
            HttpResponseMessage response = await client.GetAsync(url, cancellationToken);
            response.EnsureSuccessStatusCode();
            string content = await response.Content.ReadAsStringAsync(cancellationToken);
            Console.WriteLine("Réponse reçue : " + content.Substring(0, Math.Min(100, content.Length)));
        }
        catch (TaskCanceledException)
        {
            Console.WriteLine("La requête a été annulée.");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Une erreur est survenue : {ex.Message}");
        }
    }

    public static async Task RunExample()
    {
        using HttpClient client = new HttpClient();
        using CancellationTokenSource cts = new CancellationTokenSource();
        
        // Annuler la requête après 2 secondes
        cts.CancelAfter(TimeSpan.FromSeconds(2));

        Console.WriteLine("Envoi de la requête...");
        await MakeCancellableRequestAsync(client, "https://www.google.com", cts.Token);
    }
}
```

#### Fonctionnalités Modernes de C# (C# 10, 11, 12, 13)

Les versions récentes de C# introduisent des améliorations qui, bien que n'étant pas directement liées au réseau, peuvent simplifier le code et améliorer la lisibilité dans les applications réseau:

*   **C# 10**: **Espaces de noms au niveau du fichier (`file-scoped namespaces`)** et **déclarations `global using`** réduisent le bruit du code, rendant les fichiers plus concis. Les `record structs` peuvent être utiles pour modéliser des données DTO (Data Transfer Objects) immuables échangées via HTTP.
*   **C# 11**: Les **chaînes de caractères brutes (`raw string literals`)** simplifient la définition de payloads JSON ou XML complexes sans échappement excessif. Les **membres `static abstract` dans les interfaces** ouvrent la voie à des abstractions plus puissantes pour la gestion des ressources ou des clients HTTP.
*   **C# 12**: Les **alias `using` pour n'importe quel type** et les **paramètres optionnels dans les expressions lambda** peuvent offrir une flexibilité accrue. Les **intercepteurs** (fonctionnalité en préversion) pourraient potentiellement être utilisés pour des scénarios avancés de manipulation de requêtes/réponses HTTP.
*   **C# 13** (en développement): Les futures fonctionnalités continueront probablement à se concentrer sur la performance, la concision et la sécurité, bénéficiant indirectement aux applications réseau.

### 5. Flux de Travail Courants (Common Workflows)

Les interactions réseau en C# suivent des schémas d'utilisation bien établis, simplifiés par l'API `HttpClient`. Comprendre ces flux de travail courants est essentiel pour développer des applications qui communiquent efficacement avec des services externes.

#### Effectuer des Requêtes GET/POST Simples

La méthode la plus fondamentale de `HttpClient` est l'envoi de requêtes GET pour récupérer des données et POST pour envoyer des données. Ces opérations sont généralement asynchrones et retournent un `HttpResponseMessage`.

```csharp
using System.Net.Http;
using System.Threading.Tasks;

public class BasicHttpRequests
{
    private readonly HttpClient _httpClient;

    public BasicHttpRequests(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<string> GetExampleAsync(string url)
    {
        HttpResponseMessage response = await _httpClient.GetAsync(url);
        response.EnsureSuccessStatusCode(); // Lance une exception si le code de statut n'est pas 2xx
        return await response.Content.ReadAsStringAsync();
    }

    public async Task<string> PostExampleAsync(string url, string jsonContent)
    {
        StringContent content = new StringContent(jsonContent, System.Text.Encoding.UTF8, "application/json");
        HttpResponseMessage response = await _httpClient.PostAsync(url, content);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync();
    }
}
```

#### Envoyer des Données (JSON, Formulaires)

L'envoi de données est une tâche courante. `HttpClient` supporte divers types de contenu via la classe abstraite `HttpContent` et ses implémentations concrètes comme `StringContent`, `JsonContent` (via `System.Net.Http.Json`), `FormUrlEncodedContent`, et `MultipartFormDataContent`.

```csharp
using System.Collections.Generic;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;

public class DataSubmissionExamples
{
    private readonly HttpClient _httpClient;

    public DataSubmissionExamples(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    // Envoi de données JSON
    public async Task PostJsonDataAsync(string url, MyDataObject data)
    {
        // MyDataObject est une classe C# représentant la structure des données JSON
        HttpResponseMessage response = await _httpClient.PostAsJsonAsync(url, data);
        response.EnsureSuccessStatusCode();
        Console.WriteLine($"JSON Post successful: {await response.Content.ReadAsStringAsync()}");
    }

    // Envoi de données de formulaire URL-encodées
    public async Task PostFormDataAsync(string url, Dictionary<string, string> formData)
    {
        FormUrlEncodedContent content = new FormUrlEncodedContent(formData);
        HttpResponseMessage response = await _httpClient.PostAsync(url, content);
        response.EnsureSuccessStatusCode();
        Console.WriteLine($"Form Post successful: {await response.Content.ReadAsStringAsync()}");
    }

    // Envoi de données multipart/form-data (pour les fichiers par exemple)
    public async Task PostMultipartFormDataAsync(string url, string filePath, string fileName)
    {
        using var form = new MultipartFormDataContent();
        using var fileStream = File.OpenRead(filePath);
        form.Add(new StreamContent(fileStream), "file", fileName);
        form.Add(new StringContent("some_value"), "key");

        HttpResponseMessage response = await _httpClient.PostAsync(url, form);
        response.EnsureSuccessStatusCode();
        Console.WriteLine($"Multipart Form Post successful: {await response.Content.ReadAsStringAsync()}");
    }
}

public class MyDataObject
{
    public string Name { get; set; }
    public int Value { get; set; }
}
```

#### Recevoir et Traiter des Réponses (Lecture de Flux, Désérialisation)

Après avoir envoyé une requête, le traitement de la réponse est la prochaine étape. Cela implique souvent la lecture du corps de la réponse et sa désérialisation dans des objets C#.

```csharp
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using System.Collections.Generic;

public class ResponseProcessingExamples
{
    private readonly HttpClient _httpClient;

    public ResponseProcessingExamples(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    // Désérialisation d'une réponse JSON en un objet C#
    public async Task<List<Product>> GetProductsAsync(string url)
    {
        return await _httpClient.GetFromJsonAsync<List<Product>>(url) ?? new List<Product>();
    }

    // Lecture d'une réponse sous forme de flux (pour de grandes quantités de données)
    public async Task DownloadLargeFileAsync(string url, string outputPath)
    {
        using (var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead))
        {
            response.EnsureSuccessStatusCode();
            using (var contentStream = await response.Content.ReadAsStreamAsync())
            using (var fileStream = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                await contentStream.CopyToAsync(fileStream);
            }
        }
    }
}

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; }
    public decimal Price { get; set; }
}
```

#### Gestion des En-têtes HTTP

Les en-têtes HTTP sont cruciaux pour la négociation de contenu, l'authentification, la mise en cache, et d'autres métadonnées. `HttpClient` permet de manipuler facilement les en-têtes de requête et de lire les en-têtes de réponse.

```csharp
using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading.Tasks;

public class HeaderManagementExample
{
    private readonly HttpClient _httpClient;

    public HeaderManagementExample(HttpClient httpClient)
    {
        _httpClient = httpClient;
        // En-têtes par défaut pour toutes les requêtes de cette instance HttpClient
        _httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("MyCSharpApp/1.0");
    }

    public async Task GetWithCustomHeadersAsync(string url, string authToken)
    {
        using HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authToken);
        request.Headers.Add("X-Custom-Header", "CustomValue");

        HttpResponseMessage response = await _httpClient.SendAsync(request);
        response.EnsureSuccessStatusCode();

        Console.WriteLine($"Status Code: {response.StatusCode}");
        foreach (var header in response.Headers)
        {
            Console.WriteLine($"Response Header {header.Key}: {string.Join(", ", header.Value)}");
        }
    }
}
```

Ces flux de travail démontrent la flexibilité et la puissance des APIs réseau de C# pour gérer une grande variété de scénarios de communication HTTP, des plus simples aux plus complexes, en garantissant la robustesse et la performance des applications modernes.

### 6. Bonnes Pratiques de Conception et de Code (Best Practices)

L'écriture de code réseau robuste et performant en C# nécessite l'adhésion à certaines bonnes pratiques. Ces recommandations visent à optimiser l'utilisation des ressources, à améliorer la fiabilité et à faciliter la maintenance des applications.

#### Réutilisation de `HttpClient` avec `IHttpClientFactory`

L'une des erreurs les plus courantes et les plus coûteuses en matière de développement HTTP en .NET est la création d'une nouvelle instance de `HttpClient` pour chaque requête. Bien que `HttpClient` soit `IDisposable`, sa disposition immédiate ne libère pas les ressources réseau sous-jacentes (sockets) instantanément, ce qui peut entraîner un **épuisement des ports** (`port exhaustion`) sur des systèmes sous forte charge [9]. De plus, la création répétée de `HttpClient` est inefficace en termes de performance.

La solution recommandée, en particulier pour les applications .NET Core et .NET 5+, est d'utiliser `IHttpClientFactory`. Cette usine gère la durée de vie des `HttpMessageHandler` sous-jacents, les mettant en pool et les réutilisant efficacement. Cela permet de bénéficier des avantages de `HttpClient` (facilité d'utilisation, configuration par instance) sans les inconvénients liés à la gestion manuelle des ressources. `IHttpClientFactory` supporte également la configuration de clients nommés ou typés, facilitant l'application de politiques spécifiques (comme la résilience) à différents types de requêtes [12].

```csharp
// Enregistrement de IHttpClientFactory et d'un client typé
// Dans Program.cs ou Startup.cs
builder.Services.AddHttpClient<IGeocodeService, GeocodeService>(client =>
{
    client.BaseAddress = new Uri("https://api.geocode.com/");
    client.DefaultRequestHeaders.Add("Accept", "application/json");
});

// Service utilisant le client typé
public interface IGeocodeService
{
    Task<string> GetCoordinatesAsync(string address);
}

public class GeocodeService : IGeocodeService
{
    private readonly HttpClient _httpClient;

    public GeocodeService(HttpClient httpClient) // HttpClient est injecté par IHttpClientFactory
    {
        _httpClient = httpClient;
    }

    public async Task<string> GetCoordinatesAsync(string address)
    {
        var response = await _httpClient.GetAsync($"geocode?address={Uri.EscapeDataString(address)}");
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync();
    }
}
```

#### Gestion des Durées de Vie des Connexions (`PooledConnectionLifetime`)

Comme mentionné précédemment, `HttpClient` ne résout les entrées DNS qu'une seule fois lors de l'établissement d'une connexion. Dans des environnements dynamiques où les adresses IP des services peuvent changer (par exemple, en raison de déploiements, de mises à l'échelle ou de basculements DNS), un `HttpClient` de longue durée peut continuer à utiliser une adresse IP obsolète. Pour pallier ce problème, il est recommandé de configurer `PooledConnectionLifetime` sur le `SocketsHttpHandler` sous-jacent [9].

Cette propriété définit la durée pendant laquelle une connexion peut être réutilisée. Une fois ce délai écoulé, la connexion est fermée après sa dernière utilisation, et une nouvelle connexion sera établie pour la prochaine requête, déclenchant ainsi une nouvelle résolution DNS. La valeur optimale dépend de la fréquence attendue des changements DNS dans votre infrastructure.

```csharp
// Configuration de PooledConnectionLifetime
builder.Services.AddHttpClient("MyClient", client =>
{
    client.BaseAddress = new Uri("https://api.example.com/");
})
.ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    PooledConnectionLifetime = TimeSpan.FromMinutes(5) // Les connexions sont réutilisées pendant 5 minutes
});
```

#### Utilisation Systématique de l'Asynchronisme (`async`/`await`)

Les opérations réseau sont des opérations d'E/S par nature et sont donc des candidats idéaux pour la programmation asynchrone. L'utilisation des mots-clés `async` et `await` est fondamentale pour écrire des applications C# réactives et scalables. Cela permet au thread appelant de ne pas être bloqué pendant qu'une opération réseau est en attente, libérant ainsi des ressources CPU et améliorant le débit global de l'application, en particulier pour les serveurs web [6].

Évitez les appels bloquants comme `.Result` ou `.Wait()` sur des tâches asynchrones dans du code synchrone, car cela peut entraîner des interblocages (`deadlocks`) et une dégradation des performances. Adoptez le modèle `async` all the way`.

#### Gestion des Erreurs et des Exceptions Réseau

Les opérations réseau sont sujettes à divers types d'erreurs : problèmes de connectivité, délais d'attente, réponses HTTP non réussies (codes 4xx, 5xx), problèmes de sérialisation/désérialisation, etc. Une gestion robuste des erreurs est cruciale pour la stabilité de l'application.

*   **`HttpResponseMessage.EnsureSuccessStatusCode()`**: Cette méthode lève une `HttpRequestException` si le code de statut de la réponse HTTP n'indique pas le succès (c'est-à-dire s'il n'est pas dans la plage 2xx). C'est un moyen rapide de vérifier le succès de la requête.
*   **Blocs `try-catch`**: Utilisez des blocs `try-catch` pour intercepter les exceptions spécifiques au réseau (`HttpRequestException`, `TaskCanceledException` pour les annulations ou les délais d'attente) et les exceptions générales (`Exception`) pour une gestion appropriée.
*   **Politiques de nouvelle tentative et de disjoncteur**: Pour les erreurs transitoires (par exemple, des problèmes de réseau temporaires ou des services surchargés), implémentez des politiques de nouvelle tentative (`retry policies`) avec un backoff exponentiel. Pour protéger les services en aval d'une surcharge continue, utilisez le modèle de disjoncteur (`circuit breaker`) [13]. Des bibliothèques comme Polly (`Microsoft.Extensions.Http.Resilience`) facilitent l'implémentation de ces modèles.

#### Configuration des Délais d'Attente (Timeouts)

Les opérations réseau peuvent prendre du temps, et un service distant peut ne pas répondre du tout. Il est essentiel de configurer des délais d'attente appropriés pour éviter que votre application ne reste bloquée indéfiniment. `HttpClient` a une propriété `Timeout` qui peut être définie au niveau de l'instance. Vous pouvez également utiliser un `CancellationTokenSource` avec `CancelAfter` pour un contrôle plus granulaire par requête.

```csharp
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

public class TimeoutExample
{
    public static async Task MakeRequestWithTimeoutAsync(HttpClient client, string url)
    {
        // Option 1: Timeout au niveau de l'instance HttpClient
        // client.Timeout = TimeSpan.FromSeconds(10);

        // Option 2: Timeout par requête via CancellationTokenSource
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        try
        {
            HttpResponseMessage response = await client.GetAsync(url, cts.Token);
            response.EnsureSuccessStatusCode();
            Console.WriteLine("Requête réussie.");
        }
        catch (TaskCanceledException ex) when (cts.IsCancellationRequested)
        {
            Console.WriteLine($"La requête a expiré ou a été annulée : {ex.Message}");
        }
        catch (HttpRequestException ex)
        {
            Console.WriteLine($"Erreur HTTP : {ex.Message}");
        }
    }
}
```

#### Utilisation de `CancellationToken`

En plus des délais d'attente, `CancellationToken` est un mécanisme puissant pour permettre l'annulation coopérative des opérations asynchrones. Il est particulièrement utile dans les scénarios où l'utilisateur peut annuler une opération, ou lorsqu'une application doit s'arrêter proprement. Passez toujours un `CancellationToken` aux méthodes asynchrones qui le supportent [6].

En suivant ces bonnes pratiques, les développeurs C# peuvent créer des applications réseau qui sont non seulement fonctionnelles, mais aussi performantes, résilientes et faciles à maintenir.

### 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)

Le développement réseau, bien que puissant, est semé d'embûches. Une compréhension des erreurs courantes et des pièges peut aider les développeurs C# à éviter des problèmes de performance, de stabilité et de fiabilité dans leurs applications.

#### Création Excessive de `HttpClient`

Comme discuté dans les bonnes pratiques, la création d'une nouvelle instance de `HttpClient` pour chaque requête est une erreur fréquente. Cela conduit à l'épuisement des ports (`port exhaustion`) car les sockets sous-jacents ne sont pas libérés immédiatement après la disposition de l'objet `HttpClient`. Chaque nouvelle instance ouvre une nouvelle connexion, ce qui peut rapidement dépasser les limites du système d'exploitation en matière de ports disponibles, surtout sous forte charge. La solution est d'utiliser `IHttpClientFactory` ou une instance `static` ou singleton de `HttpClient` avec un `SocketsHttpHandler` configuré [9].

#### Ignorer les `CancellationToken`

Ne pas utiliser `CancellationToken` pour les opérations réseau asynchrones est un piège courant. Sans un mécanisme d'annulation, les requêtes HTTP peuvent s'exécuter jusqu'à leur terme même si elles ne sont plus nécessaires, consommant des ressources réseau et CPU inutilement. Cela peut également empêcher une application de s'arrêter proprement ou de répondre aux demandes de l'utilisateur. Toujours passer un `CancellationToken` aux méthodes asynchrones qui le supportent permet une annulation coopérative et une meilleure gestion des ressources [6].

#### Mauvaise Gestion des Exceptions Réseau

Les applications réseau doivent être résilientes face aux défaillances. Ne pas gérer correctement les exceptions (`HttpRequestException`, `TaskCanceledException`, `TimeoutException`, etc.) peut entraîner des plantages inattendues de l'application ou des comportements non déterministes. Il est crucial d'implémenter des blocs `try-catch` spécifiques et d'envisager des stratégies de nouvelle tentative et de disjoncteur pour les erreurs transitoires [13].

#### Problèmes de DNS et `PooledConnectionLifetime`

Un `HttpClient` de longue durée sans `PooledConnectionLifetime` peut continuer à utiliser des adresses IP obsolètes si les entrées DNS du service cible changent. Cela peut entraîner des requêtes échouées ou des connexions à des services incorrects après une mise à jour DNS. La configuration de `PooledConnectionLifetime` sur le `SocketsHttpHandler` assure que les connexions sont recréées périodiquement, permettant une nouvelle résolution DNS et une adaptation aux changements d'infrastructure [9].

#### Partage Inattendu de `CookieContainer` avec `IHttpClientFactory`

Bien que `IHttpClientFactory` soit fortement recommandé, il y a une mise en garde importante si votre application utilise des cookies. Le pooling des instances `HttpMessageHandler` peut entraîner le partage inattendu d'objets `CookieContainer` entre des clients `HttpClient` qui ne devraient pas partager de cookies. Cela peut potentiellement entraîner des fuites de cookies entre des parties non liées de l'application. De plus, lorsque la durée de vie du gestionnaire expire et qu'il est recyclé, tous les cookies stockés dans son `CookieContainer` sont perdus. Si votre application nécessite une gestion isolée des cookies, il est recommandé d'éviter `IHttpClientFactory` pour ces clients spécifiques ou de gérer les `CookieContainer` manuellement avec soin [9].

En étant conscients de ces pièges courants, les développeurs peuvent concevoir et implémenter des solutions réseau plus robustes et fiables en C#.

### 8. Techniques Avancées (Advanced Techniques)

Au-delà des flux de travail standards, C# offre des techniques avancées pour gérer des scénarios réseau plus complexes, améliorer la résilience, optimiser les performances et permettre des communications spécialisées.

#### Implémentation de la Résilience (Polly, `Microsoft.Extensions.Http.Resilience`)

La résilience est cruciale dans les systèmes distribués. Les applications doivent pouvoir gérer les défaillances temporaires du réseau ou des services distants. Des bibliothèques comme **Polly** fournissent des stratégies de résilience telles que les nouvelles tentatives (retries), les disjoncteurs (circuit breakers), les délais d'attente (timeouts), les isolateurs (bulkheads) et les caches. `Microsoft.Extensions.Http.Resilience` est une intégration de Polly pour `IHttpClientFactory`, simplifiant l'application de ces politiques aux clients HTTP [13].

```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Http.Resilience;
using Polly;
using System;
using System.Net.Http;

public static class ResilienceConfiguration
{
    public static IServiceCollection AddResilientHttpClient(this IServiceCollection services)
    {
        services.AddHttpClient("ResilientClient", client =>
        {
            client.BaseAddress = new Uri("https://api.external.com/");
        })
        .AddStandardResilienceHandler(options =>
        {
            options.Retry.MaxRetryAttempts = 3;
            options.Retry.Delay = TimeSpan.FromSeconds(1);
            options.Retry.BackoffType = DelayBackoffType.Exponential;

            options.CircuitBreaker.FailureRatio = 0.1;
            options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(30);
            options.CircuitBreaker.MinimumThroughput = 10;
            options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(5);
        });
        return services;
    }
}
```

Ce code configure un `HttpClient` avec un gestionnaire de résilience standard qui inclut des politiques de nouvelle tentative et de disjoncteur. La politique de nouvelle tentative essaiera jusqu'à 3 fois avec un délai exponentiel, tandis que le disjoncteur s'ouvrira si 10% des requêtes échouent sur une période de 30 secondes, protégeant ainsi le service en aval d'une surcharge continue.

#### Intercepteurs HTTP Personnalisés (`DelegatingHandler`)

`DelegatingHandler` est une classe abstraite en .NET qui permet d'intercepter et de modifier les requêtes HTTP sortantes et les réponses HTTP entrantes. Cela est utile pour ajouter des fonctionnalités transversales comme la journalisation, l'authentification, la compression, la mise en cache ou la gestion des erreurs avant que la requête n'atteigne le réseau ou après que la réponse ne soit traitée par `HttpClient`.

```csharp
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

public class LoggingHandler : DelegatingHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Console.WriteLine($"Requête envoyée à : {request.RequestUri}");
        HttpResponseMessage response = await base.SendAsync(request, cancellationToken);
        Console.WriteLine($"Réponse reçue avec statut : {response.StatusCode}");
        return response;
    }
}

// Utilisation avec HttpClient
public static HttpClient CreateClientWithLogging()
{
    var client = new HttpClient(new LoggingHandler() { InnerHandler = new SocketsHttpHandler() });
    return client;
}
```

#### Programmation Socket de Bas Niveau pour des Scénarios Spécifiques

Bien que `HttpClient` gère la plupart des besoins HTTP, la classe `System.Net.Sockets.Socket` offre un contrôle granulaire pour des scénarios de programmation réseau de bas niveau. Cela inclut la création de protocoles personnalisés, la communication avec des périphériques IoT, ou l'optimisation extrême des performances pour des applications spécifiques. La programmation socket est plus complexe et sujette aux erreurs, mais elle offre une flexibilité maximale [5].

```csharp
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading.Tasks;

public class SimpleTcpClient
{
    public static async Task ConnectAndSendAsync(string ipAddress, int port, string message)
    {
        using Socket client = new Socket(AddressFamily.InterNetwork, SocketType.Stream, ProtocolType.Tcp);
        await client.ConnectAsync(IPAddress.Parse(ipAddress), port);

        byte[] messageBytes = Encoding.UTF8.GetBytes(message);
        await client.SendAsync(messageBytes, SocketFlags.None);

        byte[] buffer = new byte[1024];
        int received = await client.ReceiveAsync(buffer, SocketFlags.None);
        string response = Encoding.UTF8.GetString(buffer, 0, received);
        Console.WriteLine($"Réponse du serveur : {response}");

        client.Shutdown(SocketShutdown.Both);
        client.Close();
    }
}
```

#### WebSockets pour la Communication Bidirectionnelle

Les WebSockets fournissent un canal de communication bidirectionnel persistant sur une seule connexion TCP. Contrairement au HTTP traditionnel qui est unidirectionnel et basé sur des requêtes/réponses, les WebSockets permettent aux serveurs d'envoyer des données aux clients sans que ces derniers n'aient à initier une requête. Cela est idéal pour les applications en temps réel comme les chats, les jeux en ligne ou les tableaux de bord de surveillance. En C#, `System.Net.WebSockets.ClientWebSocket` est utilisé pour les clients et `System.Net.WebSockets.WebSocket` pour les serveurs (souvent via ASP.NET Core) [14].

```csharp
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public class WebSocketClientExample
{
    public static async Task ConnectAndReceiveAsync(Uri uri, CancellationToken cancellationToken)
    {
        using ClientWebSocket client = new ClientWebSocket();
        await client.ConnectAsync(uri, cancellationToken);
        Console.WriteLine("Connecté au serveur WebSocket.");

        var buffer = new byte[1024];
        while (client.State == WebSocketState.Open)
        {
            var result = await client.ReceiveAsync(new ArraySegment<byte>(buffer), cancellationToken);
            if (result.MessageType == WebSocketMessageType.Text)
            {
                string message = Encoding.UTF8.GetString(buffer, 0, result.Count);
                Console.WriteLine($"Message reçu : {message}");
            }
            else if (result.MessageType == WebSocketMessageType.Close)
            {
                await client.CloseAsync(WebSocketCloseStatus.NormalClosure, "", cancellationToken);
                Console.WriteLine("Connexion WebSocket fermée.");
                break;
            }
        }
    }
}
```

#### HTTP/2 et HTTP/3 (QUIC)

Les versions plus récentes du protocole HTTP, HTTP/2 et HTTP/3, apportent des améliorations significatives en termes de performance par rapport à HTTP/1.1. HTTP/2 introduit le multiplexage, la compression des en-têtes et le push serveur. HTTP/3, basé sur le protocole QUIC, résout le problème de blocage en tête de ligne (head-of-line blocking) de TCP et offre une meilleure performance sur des réseaux instables. .NET prend en charge HTTP/2 et HTTP/3, permettant aux applications de bénéficier de ces avancées sans modifications majeures du code `HttpClient` [15].

```csharp
using System.Net.Http;
using System.Threading.Tasks;

public class HttpVersionExample
{
    public static async Task MakeHttpRequestWithHttp3(HttpClient client, string url)
    {
        HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, url)
        {
            Version = HttpVersion.Version30, // Demande HTTP/3
            VersionPolicy = HttpVersionPolicy.RequestVersionExact
        };

        HttpResponseMessage response = await client.SendAsync(request);
        Console.WriteLine($"Version HTTP utilisée : {response.Version}");
        response.EnsureSuccessStatusCode();
    }
}
```

Ces techniques avancées permettent aux développeurs C# de construire des applications réseau hautement optimisées, résilientes et adaptées aux exigences des systèmes distribués modernes.

### 9. Exemples Concrets du Monde Réel (Real-World Examples)

Pour illustrer les concepts et les bonnes pratiques abordés, voici des exemples de code C# complets et robustes, conçus pour des scénarios réels de développement réseau et HTTP.

#### Exemple 1: Client HTTP Robuste avec `IHttpClientFactory` et Résilience

Cet exemple montre comment configurer et utiliser un `HttpClient` via `IHttpClientFactory` avec des politiques de résilience (nouvelle tentative et disjoncteur) pour interagir avec une API externe. Cela garantit que l'application peut gérer les défaillances temporaires et protéger le service distant d'une surcharge.

```csharp
using System;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Http.Resilience;
using Polly;

// Définition d'un DTO pour la réponse de l'API
public record TodoItem(int Id, int UserId, string Title, bool Completed);

// Interface pour le service de tâches
public interface ITodoService
{
    Task<TodoItem?> GetTodoItemAsync(int id);
    Task<TodoItem?> CreateTodoItemAsync(TodoItem newItem);
}

// Implémentation du service de tâches utilisant HttpClient injecté
public class TodoService : ITodoService
{
    private readonly HttpClient _httpClient;

    public TodoService(HttpClient httpClient)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
    }

    public async Task<TodoItem?> GetTodoItemAsync(int id)
    {
        try
        {
            // Effectue une requête GET et désérialise la réponse JSON en TodoItem
            var todo = await _httpClient.GetFromJsonAsync<TodoItem>($"todos/{id}");
            Console.WriteLine($"Récupération de la tâche {id} réussie.");
            return todo;
        }
        catch (HttpRequestException ex)
        {
            Console.WriteLine($"Erreur HTTP lors de la récupération de la tâche {id}: {ex.Message}");
            return null;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Une erreur inattendue est survenue lors de la récupération de la tâche {id}: {ex.Message}");
            return null;
        }
    }

    public async Task<TodoItem?> CreateTodoItemAsync(TodoItem newItem)
    {
        try
        {
            // Effectue une requête POST avec un corps JSON et désérialise la réponse
            var response = await _httpClient.PostAsJsonAsync("todos", newItem);
            response.EnsureSuccessStatusCode(); // Lance une exception pour les codes de statut non réussis
            var createdTodo = await response.Content.ReadFromJsonAsync<TodoItem>();
            Console.WriteLine($"Création de la tâche '{newItem.Title}' réussie.");
            return createdTodo;
        }
        catch (HttpRequestException ex)
        {
            Console.WriteLine($"Erreur HTTP lors de la création de la tâche '{newItem.Title}': {ex.Message}");
            return null;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Une erreur inattendue est survenue lors de la création de la tâche '{newItem.Title}': {ex.Message}");
            return null;
        }
    }
}

public class Program
{
    public static async Task Main(string[] args)
    {
        // 1. Configuration de l'injection de dépendances et de IHttpClientFactory
        var services = new ServiceCollection();
        services.AddHttpClient<ITodoService, TodoService>(client =>
        {
            client.BaseAddress = new Uri("https://jsonplaceholder.typicode.com/"); // API de test publique
            client.DefaultRequestHeaders.Add("Accept", "application/json");
        })
        // Ajout des politiques de résilience standard (retry, circuit breaker)
        .AddStandardResilienceHandler(options =>
        {
            options.Retry.MaxRetryAttempts = 3; // Tente 3 fois en cas d'échec
            options.Retry.Delay = TimeSpan.FromSeconds(1); // Délai initial de 1 seconde
            options.Retry.BackoffType = DelayBackoffType.Exponential; // Délai exponentiel entre les tentatives

            options.CircuitBreaker.FailureRatio = 0.5; // Ouvre le circuit si 50% des requêtes échouent
            options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(10); // Échantillon sur 10 secondes
            options.CircuitBreaker.MinimumThroughput = 5; // Nécessite au moins 5 requêtes pour évaluer
            options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30); // Reste ouvert pendant 30 secondes
        })
        // Configuration de la durée de vie du pool de connexions pour gérer les changements DNS
        .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(5) // Recrée les connexions toutes les 5 minutes
        });

        var serviceProvider = services.BuildServiceProvider();
        var todoService = serviceProvider.GetRequiredService<ITodoService>();

        // 2. Utilisation du service pour récupérer une tâche
        Console.WriteLine("\n--- Récupération d'une tâche ---");
        var todo = await todoService.GetTodoItemAsync(1);
        if (todo != null)
        {
            Console.WriteLine($"Tâche récupérée: {todo.Title} (Complétée: {todo.Completed})");
        }

        // 3. Utilisation du service pour créer une nouvelle tâche
        Console.WriteLine("\n--- Création d'une nouvelle tâche ---");
        var newTodo = new TodoItem(0, 1, "Apprendre le développement réseau en C#", false);
        var createdTodo = await todoService.CreateTodoItemAsync(newTodo);
        if (createdTodo != null)
        {
            Console.WriteLine($"Tâche créée: {createdTodo.Title} (ID: {createdTodo.Id})");
        }

        Console.WriteLine("\nExemple terminé.");
    }
}
```

#### Exemple 2: Téléchargement Asynchrone de Fichiers avec Progression

Cet exemple montre comment télécharger un fichier volumineux de manière asynchrone, en affichant la progression du téléchargement. L'utilisation de `HttpCompletionOption.ResponseHeadersRead` et de `Stream` est essentielle pour l'efficacité de la mémoire et la réactivité de l'application.

```csharp
using System;
using System.IO;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

public class FileDownloader
{
    private readonly HttpClient _httpClient;

    public FileDownloader(HttpClient httpClient)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
    }

    /// <summary>
    /// Télécharge un fichier depuis une URL donnée vers un chemin de fichier local, avec suivi de progression.
    /// </summary>
    /// <param name="url">L'URL du fichier à télécharger.</param>
    /// <param name="outputPath">Le chemin où le fichier sera sauvegardé localement.</param>
    /// <param name="progress">Un objet IProgress<float> pour rapporter la progression (0.0 à 1.0).</param>
    /// <param name="cancellationToken">Un CancellationToken pour annuler l'opération.</param>
    /// <returns>Une tâche représentant l'opération de téléchargement.</returns>
    public async Task DownloadFileAsync(
        string url, 
        string outputPath, 
        IProgress<float>? progress = null, 
        CancellationToken cancellationToken = default)
    {
        Console.WriteLine($"Début du téléchargement de {url} vers {outputPath}");
        try
        {
            // Utilise HttpCompletionOption.ResponseHeadersRead pour ne pas charger tout le contenu en mémoire
            using (var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, cancellationToken))
            {
                response.EnsureSuccessStatusCode(); // Vérifie que la réponse est un succès (2xx)

                var totalBytes = response.Content.Headers.ContentLength; // Taille totale du fichier
                if (totalBytes == null)
                {
                    Console.WriteLine("Avertissement: Taille du contenu non disponible. La progression ne sera pas affichée.");
                }

                using (var contentStream = await response.Content.ReadAsStreamAsync(cancellationToken)) // Obtient le flux de contenu
                using (var fileStream = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None, 8192, useAsync: true))
                {
                    var buffer = new byte[8192]; // Buffer de 8KB
                    long totalBytesRead = 0;
                    int bytesRead;

                    while ((bytesRead = await contentStream.ReadAsync(buffer, cancellationToken)) > 0)
                    {
                        await fileStream.WriteAsync(buffer.AsMemory(0, bytesRead), cancellationToken);
                        totalBytesRead += bytesRead;

                        if (totalBytes.HasValue && progress != null)
                        {
                            // Rapporte la progression sous forme de pourcentage
                            progress.Report((float)totalBytesRead / totalBytes.Value);
                        }
                    }
                    Console.WriteLine($"Téléchargement terminé. {totalBytesRead} octets écrits.");
                }
            }
        }
        catch (TaskCanceledException)
        {
            Console.WriteLine("Téléchargement annulé.");
            File.Delete(outputPath); // Supprime le fichier partiellement téléchargé
        }
        catch (HttpRequestException ex)
        {
            Console.WriteLine($"Erreur HTTP lors du téléchargement: {ex.Message}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Une erreur inattendue est survenue: {ex.Message}");
        }
    }
}

public class ProgramFileDownload
{
    public static async Task Main(string[] args)
    {
        var services = new ServiceCollection();
        services.AddHttpClient<FileDownloader>(); // Enregistre FileDownloader avec HttpClient injecté
        var serviceProvider = services.BuildServiceProvider();
        var fileDownloader = serviceProvider.GetRequiredService<FileDownloader>();

        string fileUrl = "https://speed.hetzner.de/100MB.bin"; // Un fichier de test de 100MB
        string localPath = Path.Combine(Path.GetTempPath(), "downloaded_file.bin");

        var progressReporter = new Progress<float>(p =>
        {
            Console.Write($"\rProgression: {p:P2}"); // Affiche la progression sur la même ligne
        });

        using var cts = new CancellationTokenSource();
        // cts.CancelAfter(TimeSpan.FromSeconds(10)); // Décommenter pour tester l'annulation après 10 secondes

        await fileDownloader.DownloadFileAsync(fileUrl, localPath, progressReporter, cts.Token);

        Console.WriteLine($"\nFichier sauvegardé à: {localPath}");
        Console.WriteLine("Exemple de téléchargement terminé.");
    }
}
```

#### Exemple 3: Serveur/Client WebSocket Simple

Cet exemple illustre une communication bidirectionnelle simple entre un client et un serveur WebSocket. Le serveur est implémenté avec ASP.NET Core, et le client utilise `ClientWebSocket`.

##### Côté Serveur (ASP.NET Core)

```csharp
// Fichier: Program.cs pour un serveur ASP.NET Core
using System.Net.WebSockets;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Active le middleware WebSocket
app.UseWebSockets();

app.Map("/ws", async context =>
{
    if (context.WebSockets.IsWebSocketRequest)
    {
        using WebSocket webSocket = await context.WebSockets.AcceptWebSocketAsync();
        Console.WriteLine("WebSocket connecté.");

        var buffer = new byte[1024 * 4];
        WebSocketReceiveResult result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);

        while (!result.CloseStatus.HasValue)
        {
            string receivedMessage = Encoding.UTF8.GetString(buffer, 0, result.Count);
            Console.WriteLine($"Serveur a reçu: {receivedMessage}");

            // Répond au client
            string responseMessage = $"Echo: {receivedMessage}";
            byte[] responseBytes = Encoding.UTF8.GetBytes(responseMessage);
            await webSocket.SendAsync(new ArraySegment<byte>(responseBytes, 0, responseBytes.Length), result.MessageType, result.EndOfMessage, CancellationToken.None);
            Console.WriteLine($"Serveur a envoyé: {responseMessage}");

            result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
        }

        await webSocket.CloseAsync(result.CloseStatus.Value, result.CloseStatusDescription, CancellationToken.None);
        Console.WriteLine("WebSocket déconnecté.");
    }
    else
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
    }
});

app.Run();

// Pour exécuter ce serveur, créez un nouveau projet ASP.NET Core Web API et remplacez le contenu de Program.cs
// Puis lancez-le (par exemple, avec `dotnet run`)
```

##### Côté Client (Application Console C#)

```csharp
using System;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public class SimpleWebSocketClient
{
    public static async Task Main(string[] args)
    {
        using ClientWebSocket client = new ClientWebSocket();
        Uri serverUri = new Uri("ws://localhost:5000/ws"); // Assurez-vous que le port correspond à votre serveur ASP.NET Core
        CancellationTokenSource cts = new CancellationTokenSource();
        cts.CancelAfter(TimeSpan.FromSeconds(30)); // Annule la connexion après 30 secondes

        try
        {
            Console.WriteLine($"Connexion au serveur WebSocket à {serverUri}...");
            await client.ConnectAsync(serverUri, cts.Token);
            Console.WriteLine("Connecté au serveur WebSocket.");

            // Tâche pour envoyer des messages
            var sendTask = Task.Run(async () =>
            {
                for (int i = 0; i < 5; i++)
                {
                    string message = $"Bonjour du client {i + 1}!";
                    byte[] messageBytes = Encoding.UTF8.GetBytes(message);
                    await client.SendAsync(new ArraySegment<byte>(messageBytes), WebSocketMessageType.Text, true, cts.Token);
                    Console.WriteLine($"Client a envoyé: {message}");
                    await Task.Delay(TimeSpan.FromSeconds(2), cts.Token);
                }
                await client.CloseOutputAsync(WebSocketCloseStatus.NormalClosure, "Fin des messages", cts.Token);
            });

            // Tâche pour recevoir des messages
            var receiveTask = Task.Run(async () =>
            {
                var buffer = new byte[1024 * 4];
                while (client.State == WebSocketState.Open)
                {
                    var result = await client.ReceiveAsync(new ArraySegment<byte>(buffer), cts.Token);
                    if (result.MessageType == WebSocketMessageType.Text)
                    {
                        string receivedMessage = Encoding.UTF8.GetString(buffer, 0, result.Count);
                        Console.WriteLine($"Client a reçu: {receivedMessage}");
                    }
                    else if (result.MessageType == WebSocketMessageType.Close)
                    {
                        Console.WriteLine("Serveur a demandé la fermeture de la connexion.");
                        await client.CloseAsync(WebSocketCloseStatus.NormalClosure, "", cts.Token);
                        break;
                    }
                }
            });

            await Task.WhenAny(sendTask, receiveTask, Task.Delay(TimeSpan.FromMinutes(1))); // Attend que les tâches se terminent ou un timeout

            if (client.State != WebSocketState.Closed)
            {
                await client.CloseAsync(WebSocketCloseStatus.NormalClosure, "Client a terminé", cts.Token);
            }
            Console.WriteLine("Connexion WebSocket fermée par le client.");
        }
        catch (WebSocketException ex)
        {
            Console.WriteLine($"Erreur WebSocket: {ex.Message}");
        }
        catch (TaskCanceledException)
        {
            Console.WriteLine("Opération WebSocket annulée (timeout ou CTS).");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Une erreur inattendue est survenue: {ex.Message}");
        }
    }
}
```

Ces exemples démontrent comment appliquer les principes de robustesse, de performance et de gestion des ressources dans des scénarios de développement réseau réels en C#.

### 10. Considérations de Performance, Sécurité et Scalabilité

Le développement réseau en C# ne se limite pas à l'envoi et à la réception de données ; il englobe également des considérations cruciales concernant la performance, la sécurité et la scalabilité des applications. Négliger ces aspects peut entraîner des systèmes lents, vulnérables ou incapables de gérer la charge.

#### Performance

La performance des opérations réseau est influencée par plusieurs facteurs. Une gestion efficace des connexions est primordiale. L'utilisation de `IHttpClientFactory` et la configuration de `PooledConnectionLifetime` pour `SocketsHttpHandler` sont essentielles pour éviter l'épuisement des ports et optimiser la réutilisation des connexions, réduisant ainsi la latence due à l'établissement de nouvelles connexions [9].

*   **Compression**: L'utilisation de la compression (par exemple, GZip ou Brotli) pour les corps de requête et de réponse HTTP peut réduire considérablement la quantité de données transférées sur le réseau, améliorant ainsi la vitesse et réduisant la consommation de bande passante. `HttpClient` peut être configuré pour gérer automatiquement la décompression via `AutomaticDecompression` sur `HttpClientHandler`.
*   **HTTP/2 et HTTP/3**: Ces versions plus récentes du protocole HTTP offrent des améliorations significatives. HTTP/2 introduit le multiplexage (permettant plusieurs requêtes/réponses simultanées sur une seule connexion TCP) et la compression des en-têtes. HTTP/3, basé sur QUIC, résout le problème de blocage en tête de ligne de TCP et offre une meilleure performance sur des réseaux instables, notamment mobiles [15]. L'adoption de ces protocoles, lorsque les serveurs distants les supportent, peut améliorer considérablement la performance.
*   **Asynchronisme**: Comme mentionné précédemment, l'utilisation systématique de `async`/`await` est fondamentale pour la performance. Elle permet de libérer les threads du pool pendant les opérations d'E/S, maximisant ainsi le débit de l'application et sa capacité à gérer un grand nombre de requêtes concurrentes [6].
*   **Optimisation des allocations mémoire**: Minimiser les allocations de mémoire inutiles, en particulier pour les opérations fréquentes, réduit la pression sur le garbage collector et améliore la performance. L'utilisation de `Stream` pour les transferts de données volumineux et l'évitement de la lecture complète de grands corps de réponse en mémoire sont des pratiques clés.

#### Sécurité

La sécurité est une préoccupation majeure dans toute application réseau. Les données transitant sur le réseau sont vulnérables aux interceptions et aux manipulations si elles ne sont pas correctement protégées.

*   **HTTPS**: Toujours utiliser HTTPS (HTTP Secure) pour toutes les communications réseau. HTTPS chiffre les données en transit à l'aide de TLS/SSL, protégeant ainsi la confidentialité et l'intégrité des données. `HttpClient` utilise HTTPS par défaut lorsque l'URI spécifie le schéma `https://`.
*   **Validation des certificats**: S'assurer que les certificats SSL/TLS des serveurs distants sont valides et proviennent d'autorités de certification de confiance. En C#, le système d'exploitation gère généralement cette validation, mais il est possible de la personnaliser pour des scénarios spécifiques (par exemple, certificats auto-signés dans des environnements de test).
*   **Authentification et Autorisation**: Implémenter des mécanismes d'authentification robustes (par exemple, OAuth 2.0, JWT Bearer Tokens, clés API) pour vérifier l'identité des clients et des serveurs. L'autorisation garantit que les utilisateurs ou les services n'ont accès qu'aux ressources pour lesquelles ils sont autorisés. `HttpClient` permet d'ajouter facilement des en-têtes d'autorisation aux requêtes.
*   **Protection contre les attaques**: Mettre en œuvre des mesures pour se protéger contre les attaques courantes telles que les attaques par injection (SQL Injection, XSS), les attaques par déni de service (DoS) ou les attaques de rejeu. Cela inclut la validation des entrées, la limitation du taux de requêtes et l'utilisation de pare-feu d'applications web (WAF).
*   **Gestion des secrets**: Ne jamais coder en dur des informations sensibles (clés API, mots de passe) dans le code source. Utiliser des mécanismes sécurisés pour la gestion des secrets, tels que les variables d'environnement, Azure Key Vault, ou d'autres gestionnaires de secrets.

#### Scalabilité

Une application réseau doit être capable de gérer une charge croissante sans dégradation significative des performances. La scalabilité est la capacité d'un système à gérer une quantité de travail accrue en ajoutant des ressources.

*   **Asynchronisme**: L'asynchronisme est la clé de la scalabilité en C#. En libérant les threads pendant les opérations d'E/S, une application peut traiter un plus grand nombre de requêtes concurrentes avec le même nombre de ressources matérielles [6].
*   **Gestion des ressources**: Gérer efficacement les ressources réseau (connexions, sockets, buffers) est essentiel. Le pooling de connexions de `HttpClient` et la bonne gestion des objets `IDisposable` contribuent à une utilisation optimale des ressources.
*   **Répartition de charge (Load Balancing)**: Pour les applications serveur, l'utilisation de répartiteurs de charge distribue les requêtes entrantes entre plusieurs instances de l'application, permettant ainsi de gérer un volume de trafic plus élevé et d'améliorer la disponibilité.
*   **Mise en cache**: La mise en cache des réponses HTTP ou des données fréquemment consultées peut réduire le nombre de requêtes envoyées aux services distants, diminuant ainsi la charge sur ces services et améliorant la réactivité de l'application. Les en-têtes de cache HTTP (`Cache-Control`, `ETag`, `Last-Modified`) peuvent être utilisés pour une mise en cache côté client ou proxy.
*   **Conception sans état (Stateless Design)**: Concevoir des services sans état facilite leur mise à l'échelle horizontale, car chaque requête peut être traitée par n'importe quelle instance du service sans dépendre de l'état d'une instance spécifique.

En intégrant ces considérations de performance, sécurité et scalabilité dès la phase de conception et tout au long du développement, les applications réseau en C# peuvent être construites pour être robustes, efficaces et prêtes pour les défis du monde réel.

### 11. Recommandations pour la Production

Le déploiement d'applications réseau en production nécessite une attention particulière à la fiabilité, à l'observabilité et à la gestion des configurations. Les recommandations suivantes visent à garantir que les applications C# fonctionnent de manière optimale et sécurisée dans des environnements de production.

#### Surveillance et Journalisation (Observability)

L'observabilité est cruciale pour comprendre le comportement d'une application en production et pour diagnostiquer rapidement les problèmes. Les applications réseau doivent implémenter une journalisation détaillée et une surveillance proactive.

Il est recommandé d'utiliser des frameworks de journalisation structurée (comme Serilog ou NLog) pour enregistrer les événements réseau importants, tels que les requêtes sortantes, les réponses reçues, les erreurs HTTP et les exceptions. La journalisation structurée permet de rechercher et d'analyser facilement les journaux dans des systèmes centralisés (comme Elasticsearch, Splunk ou Azure Monitor).

En outre, la surveillance des métriques clés est essentielle. Cela inclut le suivi du taux de requêtes, de la latence, du taux d'erreur et de l'utilisation des ressources (CPU, mémoire, connexions réseau). .NET fournit des outils intégrés comme `EventCounters` et `System.Diagnostics.Metrics` pour exposer ces métriques, qui peuvent ensuite être collectées par des outils de surveillance comme Prometheus ou Application Insights. L'utilisation de l'intercepteur `DelegatingHandler` peut s'avérer très utile pour injecter de la journalisation et de la collecte de métriques de manière centralisée pour toutes les requêtes HTTP.

#### Configuration des Politiques de Résilience

En production, les défaillances réseau et les indisponibilités temporaires de services distants sont inévitables. Il est impératif de configurer des politiques de résilience robustes pour éviter que ces défaillances ne se propagent et ne provoquent des pannes en cascade.

L'utilisation de bibliothèques comme Polly (via `Microsoft.Extensions.Http.Resilience`) est fortement recommandée. Les politiques de nouvelle tentative (retry) avec un backoff exponentiel permettent de gérer les erreurs transitoires, tandis que les disjoncteurs (circuit breakers) protègent les services en aval d'une surcharge continue en cas de défaillance prolongée. Il est crucial de configurer ces politiques avec des valeurs appropriées (nombre de tentatives, délais, seuils de déclenchement) en fonction des caractéristiques spécifiques de chaque service distant et des exigences de l'application [13].

#### Tests de Performance et de Charge

Avant de déployer une application réseau en production, il est essentiel de valider ses performances et sa capacité à gérer la charge attendue. Les tests de performance permettent d'identifier les goulots d'étranglement, de vérifier l'efficacité du pooling de connexions et de s'assurer que l'application répond aux exigences de latence et de débit.

Des outils de test de charge (comme JMeter, k6 ou Azure Load Testing) doivent être utilisés pour simuler un trafic réaliste et évaluer le comportement de l'application sous contrainte. Ces tests permettent de valider la configuration de `IHttpClientFactory`, les délais d'attente, les politiques de résilience et l'utilisation des ressources système.

#### Gestion des Secrets et des Configurations

La sécurité des informations d'identification et des configurations est primordiale en production. Les clés API, les mots de passe, les chaînes de connexion et autres secrets ne doivent jamais être stockés en clair dans le code source ou dans des fichiers de configuration non sécurisés.

Il est recommandé d'utiliser des gestionnaires de secrets dédiés (comme Azure Key Vault, HashiCorp Vault ou AWS Key Management Service) pour stocker et récupérer ces informations de manière sécurisée. Les applications C# peuvent s'intégrer facilement à ces services via les fournisseurs de configuration .NET. De plus, les configurations spécifiques à l'environnement (comme les URL des services distants, les délais d'attente, les paramètres de résilience) doivent être gérées via des variables d'environnement ou des fichiers de configuration spécifiques à l'environnement, permettant ainsi de déployer la même application dans différents environnements sans modification du code.

### 12. Références Officielles

Cette section regroupe les références et la documentation officielle de Microsoft et .NET qui ont servi de base à la rédaction de ce document, ainsi que des ressources complémentaires pour approfondir les sujets abordés.

[1] [HTTP (Hypertext Transfer Protocol) - MDN Web Docs](https://developer.mozilla.org/fr/docs/Web/HTTP)

[2] [URI (Uniform Resource Identifier) - MDN Web Docs](https://developer.mozilla.org/fr/docs/Web/HTTP/Basics_of_HTTP/Identifying_resources_on_the_Web)

[3] [Transmission Control Protocol (TCP) - Wikipedia](https://fr.wikipedia.org/wiki/Transmission_Control_Protocol)

[4] [User Datagram Protocol (UDP) - Wikipedia](https://fr.wikipedia.org/wiki/User_Datagram_Protocol)

[5] [Sockets in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/sockets)

[6] [Asynchronous programming with async and await - C# - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/)

[7] [Serialization in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/standard/serialization/)

[8] [Network programming in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/overview)

[9] [Guidelines for using HttpClient - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/httpclient-guidelines)

[10] [The .NET Thread Pool - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/standard/threading/the-managed-thread-pool)

[11] [File and stream I/O - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/standard/io/)

[12] [HTTP client factory with .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/httpclient-factory)

[13] [Resilience in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/resilience/)

[14] [WebSockets in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/websockets)

[15] [HTTP support in .NET - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/)
