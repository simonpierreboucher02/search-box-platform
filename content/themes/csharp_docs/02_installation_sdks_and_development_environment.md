# C#
## 2. Installation, SDKs, and Development Environment

### 1. Introduction et Vue d'ensemble

Le développement C# moderne repose sur une infrastructure robuste et un écosystème d'outils sophistiqués. Ce chapitre explore les fondations essentielles pour tout développeur C#, couvrant l'installation des composants nécessaires, la compréhension des kits de développement logiciel (SDKs) et la configuration d'un environnement de développement efficace. Une installation correcte et une bonne maîtrise de l'environnement sont cruciales pour garantir la productivité, la compatibilité des projets et l'accès aux dernières fonctionnalités du langage C# et de la plateforme .NET.

### 2. Concepts Clés et Terminologie

Pour naviguer dans l'écosystème .NET, il est impératif de comprendre la terminologie fondamentale. Cette section définit les concepts centraux qui sous-tendent le développement C#.

> **.NET (anciennement .NET Core)** : Une plateforme de développement gratuite, open-source et multiplateforme pour la création de nombreux types d'applications, y compris le web, le mobile, le desktop, le cloud, l'IoT et l'IA. Elle est conçue pour la performance, la sécurité et la scalabilité [1].

> **SDK (.NET Software Development Kit)** : Un ensemble d'outils qui permet aux développeurs de créer, compiler, exécuter et déboguer des applications .NET. Il inclut le compilateur C#, le runtime .NET, les bibliothèques de base, les outils CLI (Command Line Interface) et les modèles de projet [1].

> **Runtime .NET** : L'environnement d'exécution des applications .NET. Il contient le Common Language Runtime (CLR) et les bibliothèques de classes de base (BCL). Il est nécessaire pour exécuter des applications .NET, mais pas pour les développer [1].

> **CLR (Common Language Runtime)** : Le composant principal du runtime .NET, responsable de la gestion de l'exécution du code. Il fournit des services tels que la gestion de la mémoire (garbage collection), la sécurité du code, la gestion des exceptions et la compilation Just-In-Time (JIT) [2].

> **JIT (Just-In-Time) Compilation** : Un processus par lequel le code intermédiaire (Intermediate Language ou IL) généré par le compilateur C# est converti en code machine natif au moment de l'exécution. Cela permet d'optimiser le code pour l'architecture matérielle spécifique sur laquelle l'application s'exécute [2].

> **IDE (Integrated Development Environment)** : Un environnement logiciel qui fournit des installations complètes aux programmeurs informatiques pour le développement de logiciels. Les IDEs pour C# incluent généralement un éditeur de code source, des outils d'automatisation de la construction et un débogueur. Visual Studio est l'IDE principal pour le développement C# [3].

> **Visual Studio Code (VS Code)** : Un éditeur de code source léger mais puissant, développé par Microsoft, qui prend en charge le développement C# via des extensions comme C# Dev Kit. Il est multiplateforme et très populaire pour le développement web et cloud [4].

### 3. Fonctionnement Interne du CLR et du Runtime

Le Common Language Runtime (CLR) est le cœur de l'exécution des applications .NET. Il agit comme une machine virtuelle qui gère l'exécution du code compilé en langage intermédiaire (IL). Ce processus se déroule en plusieurs étapes clés :

1.  **Compilation en IL (Intermediate Language)** : Lorsque le code source C# est compilé, il n'est pas directement converti en code machine natif. Au lieu de cela, il est transformé en un langage intermédiaire appelé MSIL (Microsoft Intermediate Language) ou CIL (Common Intermediate Language). Ce code IL est indépendant de la plateforme et est stocké dans des assemblys (fichiers .exe ou .dll) [2].

2.  **Chargement et Vérification** : Au moment de l'exécution, le CLR charge l'assembly contenant le code IL. Il effectue ensuite une vérification de type et de sécurité pour s'assurer que le code est sûr et qu'il respecte les règles de la plateforme .NET. Cette étape est cruciale pour la robustesse et la sécurité des applications [2].

3.  **Compilation Just-In-Time (JIT)** : Le JIT est un composant essentiel du CLR. Au lieu de compiler tout le code IL en code machine au démarrage de l'application, le JIT compile le code méthode par méthode, uniquement lorsque celle-ci est appelée pour la première fois. Le code machine compilé est ensuite mis en cache pour les appels ultérieurs. Cette approche permet des optimisations spécifiques à l'architecture matérielle et une meilleure performance globale [2].

    | Caractéristique | Compilation AOT (Ahead-Of-Time) | Compilation JIT (Just-In-Time) |
    | :-------------- | :------------------------------- | :----------------------------- |
    | Moment          | Avant l'exécution                | Au moment de l'exécution       |
    | Optimisation    | Générique, moins spécifique      | Spécifique à l'architecture    |
    | Démarrage       | Plus rapide                      | Potentiellement plus lent au premier appel |
    | Taille binaire  | Plus grande                      | Plus petite (IL)               |
    | Flexibilité     | Moins flexible                   | Plus flexible (multiplateforme)|

4.  **Exécution du Code Natif** : Une fois compilé par le JIT, le code machine natif est exécuté par le processeur. Le CLR continue de gérer l'exécution, fournissant des services tels que la gestion de la mémoire et la gestion des exceptions [2].

#### Modèle Mémoire : Stack vs Heap

La gestion de la mémoire est une fonction critique du CLR, principalement gérée par le **Garbage Collector (GC)**. Les applications C# utilisent deux zones de mémoire principales : la **pile (Stack)** et le **tas (Heap)** [5].

*   **La Pile (Stack)** :
    *   Utilisée pour le stockage des types valeur (comme `int`, `bool`, `struct`), des pointeurs et des références vers les objets sur le tas, ainsi que des cadres d'appel de méthode (variables locales, paramètres de méthode). [5]
    *   La mémoire est allouée et désallouée de manière très rapide et ordonnée (LIFO - Last In, First Out). [5]
    *   La taille de la pile est généralement fixe et plus petite que celle du tas.

*   **Le Tas (Heap)** :
    *   Utilisé pour le stockage des types référence (comme `class`, `string`, `array`) et des objets dynamiquement alloués. [5]
    *   La mémoire est allouée de manière moins ordonnée et gérée par le Garbage Collector. [5]
    *   Le GC identifie et libère automatiquement la mémoire des objets qui ne sont plus référencés, évitant ainsi les fuites de mémoire. [5]
    *   La taille du tas est dynamique et peut croître considérablement.

| Caractéristique | Pile (Stack)                     | Tas (Heap)                       |
| :-------------- | :------------------------------- | :------------------------------- |
| Types stockés   | Types valeur, références         | Types référence, objets          |
| Allocation      | Automatique, rapide              | Dynamique, plus lente            |
| Désallocation   | Automatique, rapide (LIFO)       | Par le Garbage Collector         |
| Taille          | Fixe, plus petite                | Dynamique, plus grande           |
| Fragmentation   | Non                              | Oui                              |

### 4. Fonctionnalités du Langage (Language Features) liées à l'environnement

Les versions récentes de C# (C# 10, 11, 12, 13) ont introduit de nombreuses fonctionnalités qui simplifient le code et améliorent la productivité, impactant directement la manière dont les développeurs interagissent avec leur environnement de développement. Bien que la plupart des fonctionnalités du langage soient indépendantes de l'environnement d'installation, certaines sont intrinsèquement liées à la configuration du projet et aux outils de build.

*   **Namespaces à portée de fichier (File-scoped namespaces) (C# 10)** : Simplifie la structure des fichiers en permettant de déclarer un namespace pour l'ensemble du fichier sans imbrication de blocs. Cela réduit l'indentation et rend le code plus lisible [6].
    ```csharp
    // Avant C# 10
    namespace MonApplication.Services
    {
        public class MonService
        {
            // ...
        }
    }

    // Avec C# 10 (file-scoped namespace)
    namespace MonApplication.Services;

    public class MonService
    {
        // ...
    }
    ```

*   **Instructions de niveau supérieur (Top-level statements) (C# 9)** : Permet d'écrire du code exécutable directement dans un fichier sans avoir besoin d'une classe `Program` et d'une méthode `Main` statique. Idéal pour les petits scripts, les applications console simples et l'apprentissage [7].
    ```csharp
    // Avant C# 9
    using System;

    namespace MonApplication
    {
        class Program
        {
            static void Main(string[] args)
            {
                Console.WriteLine("Hello, World!");
            }
        }
    }

    // Avec C# 9 (top-level statements)
    using System;

    Console.WriteLine("Hello, World!");
    ```

*   **Types d'enregistrements (Records) (C# 9)** : Introduit pour faciliter la création de types immuables orientés données. Les records sont des types référence qui fournissent une égalité basée sur la valeur et une syntaxe concise pour la déclaration de propriétés. Ils sont particulièrement utiles dans les scénarios de transfert de données [8].
    ```csharp
    public record Personne(string Nom, string Prenom);

    // Utilisation
    var personne1 = new Personne("Doe", "John");
    var personne2 = new Personne("Doe", "John");

    Console.WriteLine(personne1 == personne2); // True (égalité basée sur la valeur)
    ```

*   **Pattern Matching amélioré (C# 9, 10, 11, 12)** : Le pattern matching a été continuellement amélioré pour permettre des expressions plus concises et expressives pour la logique conditionnelle basée sur la forme des données. Cela inclut les patterns de propriété, les patterns relationnels, les patterns de liste, etc. [9].

Ces fonctionnalités, combinées aux améliorations continues des SDKs .NET, permettent aux développeurs de créer des applications plus propres, plus performantes et plus faciles à maintenir. L'environnement de développement (IDE ou éditeur de code) doit être configuré pour prendre en charge ces versions de C# et les SDKs correspondants pour bénéficier pleinement de ces avancées.

### 5. Flux de Travail Courants (Common Workflows)

La mise en place et l'utilisation d'un environnement de développement C# suivent des flux de travail bien établis, que ce soit pour les débutants ou les professionnels. Les deux outils principaux sont Visual Studio et Visual Studio Code.

#### 5.1. Développement avec Visual Studio

Visual Studio est l'IDE complet de Microsoft, offrant une expérience de développement riche pour tous les types d'applications .NET.

1.  **Installation de Visual Studio** : Téléchargez et exécutez le **Visual Studio Installer** depuis le site officiel de Microsoft [3]. Lors de l'installation, sélectionnez les **charges de travail (workloads)** nécessaires, telles que : 
    *   **.NET Desktop development** (pour les applications WPF, Windows Forms)
    *   **ASP.NET and web development** (pour les applications web, API)
    *   **.NET Multi-platform App UI development** (pour les applications mobiles et desktop multiplateformes)
    *   **Individual components** pour des SDKs .NET spécifiques ou des outils supplémentaires.

2.  **Création d'un nouveau projet** : Lancez Visual Studio, choisissez "Créer un nouveau projet" et sélectionnez le modèle approprié (par exemple, "Application console", "Application web ASP.NET Core"). Configurez le nom du projet, l'emplacement et la version du framework .NET cible.

3.  **Écriture et Débogage du Code** : Utilisez l'éditeur de code intégré, qui offre des fonctionnalités avancées comme l'IntelliSense, la refactorisation, l'analyse de code en temps réel. Le débogueur de Visual Studio est puissant, permettant de définir des points d'arrêt, d'inspecter les variables et de suivre l'exécution du code.

4.  **Compilation et Exécution** : Compilez votre projet en utilisant `Ctrl+Shift+B` ou le menu "Générer". Exécutez l'application avec `F5` (avec débogage) ou `Ctrl+F5` (sans débogage).

5.  **Gestion des Packages NuGet** : Visual Studio intègre un gestionnaire de packages NuGet, facilitant l'ajout, la mise à jour et la suppression de bibliothèques tierces dans vos projets.

#### 5.2. Développement avec Visual Studio Code

Visual Studio Code est un éditeur de code léger et rapide, idéal pour le développement multiplateforme et les projets nécessitant une approche plus minimaliste.

1.  **Installation de VS Code et Extensions** : Téléchargez et installez Visual Studio Code [4]. Installez l'extension **C# Dev Kit** depuis le marketplace de VS Code. Cette extension regroupe les fonctionnalités essentielles pour le développement C#, y compris le support du langage, un explorateur de tests et un débogueur.

2.  **Installation du .NET SDK** : Assurez-vous que le .NET SDK est installé sur votre système. VS Code utilisera le SDK globalement installé. Vous pouvez vérifier l'installation avec la commande `dotnet --list-sdks` dans un terminal.

3.  **Création d'un nouveau projet** : Ouvrez un terminal intégré dans VS Code (`Ctrl+`` `) et utilisez les commandes .NET CLI pour créer un nouveau projet. Par exemple, `dotnet new console -o MonApplicationConsole`.

4.  **Écriture et Débogage du Code** : L'éditeur de VS Code offre des fonctionnalités similaires à celles de Visual Studio (IntelliSense, coloration syntaxique). Le débogage est configuré via le fichier `launch.json` et peut être démarré via l'onglet "Exécuter et Déboguer".

5.  **Gestion des Packages NuGet** : Utilisez la commande `dotnet add package` dans le terminal pour ajouter des packages NuGet à votre projet.

### 6. Bonnes Pratiques de Conception et de Code

Pour un environnement de développement C# sain et productif, l'adoption de bonnes pratiques est essentielle :

*   **Mise à jour régulière des SDKs et IDEs** : Maintenez vos SDKs .NET, Visual Studio et Visual Studio Code à jour pour bénéficier des dernières fonctionnalités, améliorations de performance et correctifs de sécurité [1].
*   **Utilisation de la gestion de version** : Intégrez toujours vos projets avec un système de contrôle de version comme Git. Des outils comme GitHub Desktop ou l'intégration Git dans Visual Studio/VS Code facilitent cette pratique.
*   **Configuration cohérente de l'environnement** : Assurez-vous que tous les membres de l'équipe utilisent des versions compatibles des SDKs et des outils pour éviter les problèmes de 
compatibilité.
*   **Automatisation des tâches** : Utilisez des scripts (PowerShell, Bash) ou des outils de build (MSBuild, Cake) pour automatiser les tâches répétitives comme la compilation, les tests et le déploiement.
*   **Tests unitaires et d'intégration** : Intégrez des frameworks de test (comme xUnit, NUnit, MSTest) dès le début du projet pour garantir la qualité et la robustesse du code.
*   **Analyse de code statique** : Utilisez des outils comme Roslyn Analyzers, SonarQube ou les fonctionnalités intégrées de Visual Studio pour identifier les problèmes potentiels de code, les vulnilités et les non-conformités aux standards de codage.

### 7. Erreurs Courantes et Pièges

Lors de la configuration et de l'utilisation de l'environnement de développement C#, plusieurs erreurs et pièges sont fréquemment rencontrés :

*   **Versions de .NET SDK incompatibles** : Utiliser une version de .NET SDK qui ne correspond pas à la version cible du framework de l'application peut entraîner des erreurs de compilation ou d'exécution. Vérifiez toujours la compatibilité entre le projet et le SDK installé [1].
*   **Problèmes de variables d'environnement `PATH` et `DOTNET_ROOT`** : Sur les systèmes où plusieurs versions de .NET SDK sont installées, ou sur les architectures ARM, des conflits peuvent survenir si les variables d'environnement ne sont pas correctement configurées, pointant vers la mauvaise installation du SDK [1].
*   **Oubli des charges de travail Visual Studio** : Ne pas installer les charges de travail nécessaires dans Visual Studio peut empêcher la création ou l'ouverture de certains types de projets (par exemple, les projets web si la charge de travail ASP.NET n'est pas installée) [3].
*   **Dépendances manquantes** : Sur des systèmes d'exploitation plus anciens (comme Windows 7/8.1), des dépendances supplémentaires (comme le Microsoft Visual C++ Redistributable) peuvent être requises pour que .NET fonctionne correctement [1].
*   **Ignorer les messages d'erreur du compilateur** : Les messages d'erreur et les avertissements du compilateur fournissent des informations précieuses. Les ignorer peut conduire à des problèmes plus complexes et difficiles à déboguer ultérieurement.
*   **Ne pas utiliser de gestionnaire de packages** : Gérer manuellement les dépendances de bibliothèques peut être fastidieux et source d'erreurs. NuGet est l'outil standard pour la gestion des packages dans .NET.

### 8. Techniques Avancées

Pour les développeurs expérimentés, plusieurs techniques avancées peuvent optimiser l'environnement de développement et les performances des applications C# :

*   **Compilation AOT (Ahead-Of-Time)** : Pour certaines applications (notamment les applications mobiles avec .NET MAUI ou les applications cloud natives avec Native AOT), il est possible de compiler le code directement en code machine natif avant l'exécution. Cela réduit le temps de démarrage et la consommation de mémoire, mais augmente la taille du binaire et la durée de compilation [10].
*   **Profilage de performance** : Utiliser des outils de profilage (comme Visual Studio Profiler, dotTrace, ANTS Performance Profiler) pour identifier les goulots d'étranglement de performance dans le code. Cela inclut l'analyse de l'utilisation du CPU, de la mémoire et des opérations d'E/S.
*   **Conteneurisation (Docker)** : Déployer des applications .NET dans des conteneurs Docker assure une cohérence de l'environnement entre le développement, les tests et la production, et facilite le déploiement sur des plateformes cloud.
*   **Intégration Continue/Déploiement Continu (CI/CD)** : Mettre en place des pipelines CI/CD (avec Azure DevOps, GitHub Actions, GitLab CI) pour automatiser la construction, les tests et le déploiement des applications, garantissant ainsi des livraisons rapides et fiables.
*   **Développement multi-ciblage (Multi-targeting)** : Configurer un projet pour cibler plusieurs versions de .NET ou plusieurs plateformes (par exemple, .NET 8 et .NET Framework 4.8) à partir d'une seule base de code. Cela est utile pour les bibliothèques qui doivent être compatibles avec différents environnements.

### 9. Exemples Concrets du Monde Réel

Voici un exemple de projet console C# moderne qui illustre l'utilisation de fonctionnalités récentes et une structure de projet propre. Cet exemple simule une application de gestion de tâches simple.

```csharp
// Fichier: Program.cs
// Utilise les instructions de niveau supérieur (C# 9) et les namespaces à portée de fichier (C# 10)
using System;
using System.Collections.Generic;
using System.Linq;

namespace GestionnaireDeTaches.ConsoleApp;

// Définition d'un record pour représenter une tâche (C# 9)
public record Tache(int Id, string Description, DateTime DateEcheance, bool EstComplete);

public class GestionnaireTaches
{
    private readonly List<Tache> _taches = new();
    private int _prochainId = 1;

    /// <summary>
    /// Ajoute une nouvelle tâche à la liste.
    /// </summary>
    /// <param name="description">Description de la tâche.</param>
    /// <param name="dateEcheance">Date d'échéance de la tâche.</param>
    public void AjouterTache(string description, DateTime dateEcheance)
    {
        _taches.Add(new Tache(_prochainId++, description, dateEcheance, false));
        Console.WriteLine($"Tâche '{description}' ajoutée.");
    }

    /// <summary>
    /// Marque une tâche comme complétée.
    /// </summary>
    /// <param name="id">ID de la tâche à compléter.</param>
    public void CompleterTache(int id)
    {
        var tache = _taches.FirstOrDefault(t => t.Id == id);
        if (tache != null)
        {
            // Utilisation de with expressions pour créer une nouvelle instance de record modifiée (C# 9)
            var tacheCompletee = tache with { EstComplete = true };
            _taches[_taches.IndexOf(tache)] = tacheCompletee;
            Console.WriteLine($"Tâche #{id} '{tache.Description}' complétée.");
        }
        else
        {
            Console.WriteLine($"Tâche #{id} introuvable.");
        }
    }

    /// <summary>
    /// Affiche toutes les tâches, triées par date d'échéance.
    /// </summary>
    public void AfficherTaches()
    {
        Console.WriteLine("\n--- Liste des Tâches ---");
        if (!_taches.Any())
        {
            Console.WriteLine("Aucune tâche à afficher.");
            return;
        }

        foreach (var tache in _taches.OrderBy(t => t.DateEcheance))
        {
            // Utilisation du pattern matching pour afficher le statut (C# 8+)
            var statut = tache.EstComplete ? "[COMPLÉTÉE]" : "[EN COURS]";
            Console.WriteLine($"- #{tache.Id}: {tache.Description} (Échéance: {tache.DateEcheance:d}) {statut}");
        }
        Console.WriteLine("------------------------\n");
    }
}

// Point d'entrée de l'application (top-level statements)
var gestionnaire = new GestionnaireTaches();

gestionnaire.AjouterTache("Apprendre C# 10", DateTime.Today.AddDays(7));
gestionnaire.AjouterTache("Installer .NET SDK 8", DateTime.Today.AddDays(1));
gestionnaire.AjouterTache("Configurer Visual Studio Code", DateTime.Today.AddDays(3));

gestionnaire.AfficherTaches();

gestionnaire.CompleterTache(2);

gestionnaire.AfficherTaches();

Console.WriteLine("Appuyez sur une touche pour quitter...");
Console.ReadKey();
```

Cet exemple démontre :
*   L'utilisation des **instructions de niveau supérieur** pour un point d'entrée concis.
*   Les **namespaces à portée de fichier** pour une structure de code plus propre.
*   Les **records** pour des types de données immuables.
*   Les **expressions `with`** pour la modification non-destructive de records.
*   Le **pattern matching** pour une logique conditionnelle expressive.

### 10. Considérations de Performance, Sécurité et Scalabilité

L'environnement de développement et les choix d'installation ont un impact direct sur la performance, la sécurité et la scalabilité des applications C#.

*   **Performance** :
    *   **Versions du SDK et du Runtime** : Les versions plus récentes de .NET (par exemple, .NET 8, .NET 9, .NET 10) apportent des améliorations significatives en termes de performance par rapport aux versions précédentes. Il est crucial d'utiliser les dernières versions stables pour bénéficier de ces optimisations [1].
    *   **Compilation JIT et Tiered Compilation** : Le JIT du CLR utilise la compilation à plusieurs niveaux (Tiered Compilation) pour optimiser le code. Les méthodes fréquemment appelées sont re-compilées avec des optimisations plus agressives, améliorant ainsi les performances à long terme de l'application [2].
    *   **Gestion de la mémoire** : Une bonne compréhension de la pile et du tas, ainsi qu'une utilisation efficace des types valeur et référence, peuvent réduire la pression sur le Garbage Collector et améliorer la réactivité de l'application. Évitez les allocations excessives sur le tas lorsque cela n'est pas nécessaire.

*   **Sécurité** :
    *   **Mises à jour régulières** : Maintenez le .NET SDK, le Runtime et les IDEs à jour pour bénéficier des derniers correctifs de sécurité. Les vulnérabilités sont régulièrement découvertes et corrigées par Microsoft [1].
    *   **Sources de packages NuGet fiables** : N'utilisez que des packages NuGet provenant de sources fiables pour éviter d'introduire des vulnérabilités dans votre application. Scannez les dépendances pour les failles de sécurité connues.
    *   **Configuration de l'environnement** : Assurez-vous que l'environnement de développement est sécurisé, avec des droits d'accès appropriés et des pare-feu configurés. Évitez d'exécuter l'IDE ou les outils de build avec des privilèges excessifs.

*   **Scalabilité** :
    *   **Choix de la plateforme .NET** : .NET est conçu pour la scalabilité, en particulier pour les applications web et cloud. L'utilisation de .NET sur Linux et Docker facilite le déploiement et la mise à l'échelle horizontale des applications.
    *   **Outils de build et CI/CD** : Des pipelines CI/CD bien configurés sont essentiels pour la scalabilité du processus de développement, permettant des builds et des déploiements automatisés et fiables, même avec une équipe grandissante.
    *   **Surveillance et journalisation** : Intégrez des outils de surveillance (comme Application Insights, Prometheus) et de journalisation (comme Serilog, NLog) pour collecter des métriques de performance et des logs, essentiels pour diagnostiquer les problèmes de scalabilité en production.

### 11. Recommandations pour la Production

Pour le déploiement et la surveillance en production, des considérations spécifiques à l'environnement de développement sont importantes :

*   **Déploiement autonome (Self-contained deployment)** : Pour les applications de production, envisagez un déploiement autonome. Cela inclut le runtime .NET avec l'application, ce qui garantit que l'application s'exécute avec la version spécifique du runtime avec laquelle elle a été testée, sans dépendre d'une installation globale du runtime sur le serveur [11].
*   **Déploiement dépendant du framework (Framework-dependent deployment)** : Si le runtime .NET est déjà installé sur le serveur de production, un déploiement dépendant du framework peut être utilisé. Cela réduit la taille du package de déploiement, mais nécessite que le runtime correct soit présent sur le serveur [11].
*   **Utilisation de Docker et Kubernetes** : Pour les applications cloud natives, la conteneurisation avec Docker et l'orchestration avec Kubernetes sont des pratiques recommandées pour la gestion, la mise à l'échelle et la résilience en production.
*   **Surveillance et Alertes** : Mettez en place une surveillance proactive des applications en production pour détecter les problèmes de performance, les erreurs et les vulnérabilités. Configurez des alertes pour les incidents critiques.
*   **Gestion des secrets** : Ne stockez jamais les informations sensibles (clés API, chaînes de connexion) directement dans le code. Utilisez des mécanismes sécurisés comme Azure Key Vault, AWS Secrets Manager ou les variables d'environnement.

### 12. Références Officielles

[1] [Install .NET on Windows - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/install/windows)
[2] [Managed Execution Process - .NET](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process)
[3] [C# development with Visual Studio - Microsoft Learn](https://learn.microsoft.com/en-us/visualstudio/get-started/csharp/?view=visualstudio)
[4] [Installing C# support - Visual Studio Code](https://code.visualstudio.com/docs/languages/csharp)
[5] [Understanding the Stack and Heap in C# - endjin](https://endjin.com/blog/understanding-the-stack-and-heap-in-csharp-dotnet)
[6] [What's new in C# 10 - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-10)
[7] [Top-level statements - C# Guide - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/program-structure/top-level-statements)
[8] [Records - C# Guide - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/types/records)
[9] [Pattern matching - C# Guide - Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/functional/pattern-matching)
[10] [Native AOT deployment - .NET documentation](https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/)
[11] [Overview of .NET application publishing - .NET documentation](https://learn.microsoft.com/en-us/dotnet/core/deploying/overview)
