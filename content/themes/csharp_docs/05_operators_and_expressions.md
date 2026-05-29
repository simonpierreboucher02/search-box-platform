# C#
## 5. Operators and Expressions

### 1. Introduction et Vue d'ensemble (Overview)

Les opérateurs et les expressions constituent les fondations de tout langage de programmation, et C# ne fait pas exception. Ils permettent de manipuler des données, d'effectuer des calculs, de prendre des décisions et de contrôler le flux d'exécution des programmes. En C#, une **expression** est une séquence d'opérateurs et d'opérandes qui évalue une valeur ou produit un effet. Un **opérateur** est un symbole spécial qui indique le type d'opération à effectuer sur un ou plusieurs opérandes. La maîtrise de ces concepts est essentielle pour écrire du code C# efficace, lisible et performant, particulièrement dans l'écosystème .NET où la précision et l'optimisation sont primordiales.

Ce document explore en profondeur les opérateurs et expressions en C#, en couvrant leurs définitions, leur fonctionnement interne, les fonctionnalités modernes du langage, les bonnes pratiques, les erreurs courantes, les techniques avancées, et les considérations de performance et de sécurité. L'objectif est de fournir un guide exhaustif pour les développeurs C# souhaitant approfondir leur compréhension de ces éléments fondamentaux.

### 2. Concepts Clés et Terminologie

Pour bien appréhender les opérateurs et expressions, il est crucial de définir les termes fondamentaux :

> **Opérateur** : Un symbole ou un mot-clé qui effectue une opération sur un ou plusieurs opérandes. Les opérateurs peuvent être unaires (un opérande), binaires (deux opérandes) ou ternaires (trois opérandes).

> **Opérande** : Une valeur ou une variable sur laquelle un opérateur agit. Par exemple, dans l'expression `a + b`, `a` et `b` sont les opérandes, et `+` est l'opérateur.

> **Expression** : Une combinaison d'opérateurs, d'opérandes, de littéraux et d'appels de méthodes qui évalue une valeur. Chaque expression en C# a un type et une valeur. Les expressions les plus simples sont les littéraux (par exemple, `10`, `"hello"`) et les noms de variables.

> **Précédence des opérateurs** : Détermine l'ordre dans lequel les opérations sont effectuées dans une expression contenant plusieurs opérateurs. Les opérateurs avec une précédence plus élevée sont évalués avant ceux avec une précédence plus faible. Par exemple, la multiplication a une précédence plus élevée que l'addition, donc `2 + 3 * 4` est évalué comme `2 + (3 * 4)`.

> **Associativité des opérateurs** : Détermine l'ordre d'évaluation des opérateurs de même précédence. La plupart des opérateurs binaires en C# sont associatifs à gauche (évalués de gauche à droite), à l'exception des opérateurs d'affectation et de l'opérateur conditionnel `?:` qui sont associatifs à droite [1].

> **Évaluation des opérandes** : En C#, les opérandes d'une expression sont toujours évalués de gauche à droite, indépendamment de la précédence ou de l'associativité des opérateurs. Cette règle est cruciale pour comprendre le comportement des expressions avec des effets secondaires [1].

### 3. Fonctionnement Interne du CLR et du Runtime

Le Common Language Runtime (CLR) joue un rôle central dans la gestion des opérateurs et expressions en C#. Lorsque le code C# est compilé, il est transformé en Common Intermediate Language (CIL). Le compilateur C# (Roslyn) analyse les expressions et les opérateurs, applique les règles de précédence et d'associativité, et génère le CIL correspondant. Ce CIL est ensuite compilé Just-In-Time (JIT) en code machine par le CLR au moment de l'exécution.

#### Liaison Statique et Dynamique

Le processus de détermination de ce à quoi une opération fait référence est appelé **liaison (binding)**. En C#, la liaison est généralement statique, c'est-à-dire qu'elle est déterminée au moment de la compilation. Cela signifie que le compilateur utilise les types connus des sous-expressions pour choisir l'opérateur ou la méthode appropriée. Si une erreur est détectée, elle est signalée au moment de la compilation [2].

Cependant, C# prend également en charge la **liaison dynamique** via le mot-clé `dynamic`. Lorsqu'une expression est de type `dynamic`, la liaison de l'opération est différée jusqu'à l'exécution. Cela permet d'interagir avec des objets dont le type n'est pas connu au moment de la compilation, comme ceux provenant d'autres langages de programmation ou des objets qui implémentent leur propre sémantique de liaison. En cas d'échec de la liaison dynamique, une exception est levée au moment de l'exécution [2].

#### Modèle Mémoire et Allocations

Les expressions peuvent avoir un impact sur le modèle mémoire. Les types valeur (structs, enums) sont généralement alloués sur la pile (stack), tandis que les types référence (classes, interfaces, délégués) sont alloués sur le tas (heap). Les opérations sur les types valeur sont souvent plus rapides car elles évitent les allocations sur le tas et la surcharge du ramasse-miettes (garbage collector).

Les expressions complexes impliquant des types référence peuvent entraîner des allocations temporaires sur le tas, ce qui peut affecter les performances. Par exemple, l'utilisation de `params` avec des types valeur peut entraîner la création d'un tableau temporaire sur le tas pour contenir les arguments, bien que C# 13 introduise `params ReadOnlySpan<T>` pour atténuer ce problème [3].

### 4. Fonctionnalités du Langage (Language Features)

C# a continuellement évolué, introduisant de nouvelles fonctionnalités qui affectent la manière dont les opérateurs et expressions sont utilisés. Voici quelques-unes des fonctionnalités modernes pertinentes :

#### C# 10 et versions antérieures

*   **Espaces de noms au niveau du fichier (File-scoped namespaces)** : Simplifient la structure du code en éliminant un niveau d'indentation, ce qui peut rendre les expressions plus lisibles.
*   **Instructions de niveau supérieur (Top-level statements)** : Permettent d'écrire des programmes sans la cérémonie d'une classe `Program` et d'une méthode `Main`, facilitant l'écriture de scripts et de petites applications où les expressions peuvent être directement utilisées.
*   **Pattern Matching** : Introduit et étendu dans plusieurs versions, il permet des expressions conditionnelles plus concises et expressives, notamment avec les opérateurs `is` et `switch` [1].

#### C# 12

*   **Expressions de collection (Collection expressions)** : Offrent une syntaxe concise pour créer des valeurs de collection. Elles permettent d'initialiser des tableaux, des `List<T>` et des `Span<T>` de manière plus lisible, et d'intégrer d'autres collections via l'opérateur `..` (spread element) [3].

    ```csharp
    // Ancien style
    var listA = new List<int> { 1, 2, 3 };

    // Nouveau style (C# 12)
    List<int> listB = [1, 2, 3];

    int[] row0 = [1, 2, 3];
    int[] row1 = [4, 5, 6];
    int[] single = [.. row0, .. row1, 7, 8, 9]; // Utilisation de l'opérateur spread
    // single contient [1, 2, 3, 4, 5, 6, 7, 8, 9]
    ```

*   **Tableaux en ligne (Inline arrays)** : Permettent de définir des tableaux de taille fixe à l'intérieur des types `struct`, améliorant la localité de la mémoire et les performances en évitant les allocations sur le tas. Bien que principalement utilisées par les auteurs de bibliothèques, elles impactent les performances des expressions qui les utilisent [3].

    ```csharp
    using System.Runtime.CompilerServices;

    [InlineArray(10)]
    public struct Buffer<T>
    {
        private T _element0;
    }

    // Utilisation
    var buffer = new Buffer<int>();
    for (int i = 0; i < 10; i++)
    {
        buffer[i] = i; // Accès via l'opérateur d'indexation
    }
    ```

*   **Paramètres `ref readonly`** : Permettent de passer de grandes structures par référence tout en garantissant l'immutabilité, évitant ainsi des copies coûteuses. Cela est particulièrement utile pour les expressions qui manipulent de grandes quantités de données [3].

    ```csharp
    public readonly struct LargeStruct
    {
        public int Value1 { get; init; }
        public int Value2 { get; init; }
        // ... de nombreux autres champs
    }

    public void Process(ref readonly LargeStruct data)
    {
        // data peut être lue mais pas modifiée
        Console.WriteLine(data.Value1);
    }
    ```

#### C# 13 (Fonctionnalités en préversion)

*   **`params ReadOnlySpan<T>`** : Permet de créer des fonctions variadiques (prenant un nombre variable d'arguments) sans les allocations de mémoire associées aux tableaux `params` traditionnels. Cela améliore considérablement les performances pour les expressions qui traitent des collections d'arguments [3].

    ```csharp
    // Ancien style (allocation sur le tas)
    public void ProcessOld(params int[] values)
    {
        foreach (var value in values) { /* ... */ }
    }

    // Nouveau style (C# 13, pas d'allocation pour les appels directs)
    public void ProcessNew(params ReadOnlySpan<int> values)
    {
        foreach (var value in values) { /* ... */ }
    }

    // Appel
    ProcessNew(1, 2, 3, 4, 5);
    ```

### 5. Flux de Travail Courants (Common Workflows)

Les opérateurs et expressions sont omniprésents dans le développement C#. Voici quelques flux de travail courants :

*   **Calculs arithmétiques** : Utilisation des opérateurs `+`, `-`, `*`, `/`, `%` pour des opérations numériques.
*   **Comparaisons et logique conditionnelle** : Utilisation des opérateurs `==`, `!=`, `<`, `>`, `<=`, `>=`, `&&`, `||`, `!` pour contrôler le flux du programme avec des instructions `if`, `else if`, `switch`.
*   **Affectation** : Utilisation de l'opérateur `=` et des opérateurs d'affectation composés (`+=`, `-=`, `*=`, etc.) pour modifier la valeur des variables.
*   **Manipulation de bits** : Utilisation des opérateurs `&`, `|`, `^`, `~`, `<<`, `>>` pour des opérations de bas niveau sur les entiers.
*   **Accès aux membres** : Utilisation de l'opérateur `.` pour accéder aux membres (champs, propriétés, méthodes) d'un objet.
*   **Appels de méthodes** : Utilisation de `()` pour invoquer des méthodes, souvent avec des expressions comme arguments.
*   **Opérateurs null-conditionnels (`?.`, `?[]`) et null-coalescents (`??`, `??=`)** : Pour gérer les valeurs nulles de manière concise et sécurisée, évitant les `NullReferenceException`.

    ```csharp
    string name = GetUserName();
    string display = name ?? "Invité"; // Si name est null, utilise "Invité"

    User? user = GetUser();
    string? city = user?.Address?.City; // Accès sécurisé aux membres nullables
    ```

### 6. Bonnes Pratiques de Conception et de Code (Best Practices)

*   **Clarté et lisibilité** : Privilégiez la clarté. Utilisez des parenthèses pour lever toute ambiguïté sur la précédence, même si elle est implicite. Des expressions claires sont plus faciles à comprendre et à maintenir.
*   **Éviter les effets secondaires inattendus** : Soyez conscient des effets secondaires des expressions, en particulier lors de l'utilisation d'opérateurs d'incrémentation/décrémentation (`++`, `--`) dans des expressions complexes. L'évaluation de gauche à droite des opérandes peut masquer des comportements inattendus.
*   **Surcharge d'opérateurs judicieuse** : Surchargez les opérateurs uniquement lorsque cela améliore la lisibilité et l'intuition du code pour un type personnalisé. Respectez les conventions sémantiques des opérateurs (par exemple, `+` doit signifier une addition, `==` une égalité sémantique) [4].
*   **Implémentation complète de l'égalité** : Lors de la surcharge des opérateurs `==` et `!=`, assurez-vous également de surcharger `Equals(object obj)`, d'implémenter `IEquatable<T>` et de surcharger `GetHashCode()` pour maintenir la cohérence sémantique [4].
*   **Utilisation des opérateurs null-conditionnels** : Utilisez `?.` et `??` pour rendre le code plus robuste face aux valeurs nulles, réduisant ainsi le besoin de vérifications `if (obj != null)` répétitives.
*   **Expressions de collection pour l'initialisation** : Adoptez les expressions de collection de C# 12 pour initialiser les collections de manière plus concise et lisible.
*   **Éviter la liaison dynamique excessive** : Bien que `dynamic` soit puissant, son utilisation excessive peut masquer des erreurs de type au moment de la compilation et réduire les performances. Réservez-le aux scénarios d'interopérabilité spécifiques.

### 7. Erreurs Courantes et Pièges (Common Mistakes & Pitfalls)

*   **Confusion entre `=` et `==`** : Une erreur classique est d'utiliser l'opérateur d'affectation `=` au lieu de l'opérateur de comparaison `==` dans une condition, ce qui peut entraîner des bugs difficiles à détecter.
*   **Précédence des opérateurs mal comprise** : Ne pas comprendre la précédence peut conduire à des résultats inattendus. Toujours utiliser des parenthèses pour clarifier l'ordre d'évaluation si le moindre doute subsiste.
*   **Oubli de la surcharge de `GetHashCode()`** : Lors de la surcharge de `Equals()` et des opérateurs `==`/`!=`, l'oubli de `GetHashCode()` peut entraîner des comportements incorrects dans les collections basées sur le hachage (comme `Dictionary<TKey, TValue>` ou `HashSet<T>`).
*   **Surcharge d'opérateurs pour des types mutables** : Il est généralement déconseillé de surcharger `==` et `!=` pour des types mutables, car l'égalité basée sur la valeur peut changer au fil du temps, ce qui peut être source de confusion [4].
*   **Effets secondaires dans les expressions LINQ** : L'utilisation d'expressions avec des effets secondaires dans les requêtes LINQ peut entraîner des comportements non déterministes ou inattendus, car l'évaluation peut être différée ou répétée.
*   **Promotions numériques implicites** : C# effectue des promotions numériques implicites qui peuvent parfois entraîner une perte de précision ou des résultats inattendus, surtout lors du mélange de types intégraux et flottants, ou de `decimal` avec `double`/`float` [2].

### 8. Techniques Avancées (Advanced Techniques)

#### Surcharge d'Opérateurs (Operator Overloading)

La surcharge d'opérateurs permet de définir le comportement des opérateurs pour des types définis par l'utilisateur. Cela rend le code plus intuitif et expressif lors de la manipulation d'objets personnalisés. Seuls certains opérateurs peuvent être surchargés (opérateurs unaires, binaires arithmétiques, logiques, de comparaison, d'égalité) [2].

```csharp
public class Vector
{
    public double X { get; set; }
    public double Y { get; set; }

    public Vector(double x, double y)
    {
        X = x;
        Y = y;
    }

    // Surcharge de l'opérateur d'addition
    public static Vector operator +(Vector a, Vector b)
    {
        return new Vector(a.X + b.X, a.Y + b.Y);
    }

    // Surcharge de l'opérateur d'égalité
    public static bool operator ==(Vector a, Vector b)
    {
        if (ReferenceEquals(a, b)) return true;
        if (ReferenceEquals(a, null) || ReferenceEquals(b, null)) return false;
        return a.X == b.X && a.Y == b.Y;
    }

    public static bool operator !=(Vector a, Vector b)
    {
        return !(a == b);
    }

    // Surcharge de Equals et GetHashCode pour la cohérence
    public override bool Equals(object? obj)
    {
        return Equals(obj as Vector);
    }

    public bool Equals(Vector? other)
    {
        if (ReferenceEquals(other, null)) return false;
        return X == other.X && Y == other.Y;
    }

    public override int GetHashCode()
    {
        return HashCode.Combine(X, Y);
    }

    public override string ToString()
    {
        return $"({X}, {Y})";
    }
}

// Utilisation
Vector v1 = new Vector(1, 2);
Vector v2 = new Vector(3, 4);
Vector v3 = v1 + v2; // Utilise l'opérateur surchargé
Console.WriteLine($"v1 + v2 = {v3}"); // Output: v1 + v2 = (4, 6)

Console.WriteLine($"v1 == v2 : {v1 == v2}"); // Output: v1 == v2 : False
Vector v4 = new Vector(1, 2);
Console.WriteLine($"v1 == v4 : {v1 == v4}"); // Output: v1 == v4 : True
```

#### Opérateurs Liftés (Lifted Operators)

Les opérateurs liftés permettent d'utiliser des opérateurs prédéfinis et définis par l'utilisateur avec des types valeur nullables (par exemple, `int?`, `double?`). Si un opérande est `null`, l'opérateur lifté produit `null`. Sinon, il déballe l'opérande, applique l'opérateur sous-jacent et ré-emballe le résultat. Cela simplifie les opérations sur les types nullables [2].

```csharp
int? a = 5;
int? b = null;
int? c = a + 10; // c est 15
int? d = b + 10; // d est null

bool? isEqual = (a == b); // isEqual est False
bool? isNotEqual = (a != b); // isNotEqual est True
```

#### Arbres d'Expressions (Expression Trees)

Les arbres d'expressions représentent le code sous forme de structures de données. Ils permettent d'inspecter, de modifier et d'exécuter du code au moment de l'exécution. Ils sont largement utilisés dans LINQ to SQL et d'autres ORM pour traduire les requêtes C# en requêtes de base de données. Bien que complexes, ils offrent une grande flexibilité pour la manipulation d'expressions [1].

### 9. Exemples Concrets du Monde Réel (Real-World Examples)

#### Calcul de la distance euclidienne entre deux points

Cet exemple montre comment surcharger les opérateurs pour un type `Point` afin de faciliter les calculs géométriques.

```csharp
using System;

public readonly struct Point : IEquatable<Point>
{
    public double X { get; }
    public double Y { get; }

    public Point(double x, double y)
    {
        X = x;
        Y = y;
    }

    // Surcharge de l'opérateur d'addition pour additionner deux points
    public static Point operator +(Point p1, Point p2)
    {
        return new Point(p1.X + p2.X, p1.Y + p2.Y);
    }

    // Surcharge de l'opérateur de soustraction pour soustraire deux points
    public static Point operator -(Point p1, Point p2)
    {
        return new Point(p1.X - p2.X, p1.Y - p2.Y);
    }

    // Surcharge de l'opérateur de multiplication par un scalaire
    public static Point operator *(Point p, double scalar)
    {
        return new Point(p.X * scalar, p.Y * scalar);
    }

    public static Point operator *(double scalar, Point p)
    {
        return new Point(p.X * scalar, p.Y * scalar);
    }

    // Surcharge de l'opérateur d'égalité
    public static bool operator ==(Point left, Point right)
    {
        return left.Equals(right);
    }

    public static bool operator !=(Point left, Point right)
    {
        return !(left == right);
    }

    // Implémentation de IEquatable<Point>
    public bool Equals(Point other)
    {
        // Utilisation d'une petite tolérance pour la comparaison de doubles
        return Math.Abs(X - other.X) < double.Epsilon &&
               Math.Abs(Y - other.Y) < double.Epsilon;
    }

    // Surcharge de Equals(object) et GetHashCode()
    public override bool Equals(object? obj)
    {
        return obj is Point other && Equals(other);
    }

    public override int GetHashCode()
    {
        return HashCode.Combine(X, Y);
    }

    // Méthode pour calculer la distance euclidienne à l'origine
    public double Magnitude => Math.Sqrt(X * X + Y * Y);

    // Méthode pour calculer la distance entre deux points
    public double DistanceTo(Point other)
    {
        return (this - other).Magnitude;
    }

    public override string ToString()
    {
        return $"({X:F2}, {Y:F2})";
    }
}

public class GeometryCalculator
{
    public static void Main(string[] args)
    {
        Point p1 = new Point(3, 4);
        Point p2 = new Point(6, 8);

        // Utilisation des opérateurs surchargés
        Point p3 = p1 + p2; // (3+6, 4+8) = (9, 12)
        Point p4 = p2 - p1; // (6-3, 8-4) = (3, 4)
        Point p5 = p1 * 2;  // (3*2, 4*2) = (6, 8)

        Console.WriteLine($"Point 1: {p1}");
        Console.WriteLine($"Point 2: {p2}");
        Console.WriteLine($"p1 + p2 = {p3}");
        Console.WriteLine($"p2 - p1 = {p4}");
        Console.WriteLine($"p1 * 2 = {p5}");

        Console.WriteLine($"Magnitude de p1: {p1.Magnitude:F2}"); // sqrt(3^2 + 4^2) = 5.00
        Console.WriteLine($"Distance entre p1 et p2: {p1.DistanceTo(p2):F2}"); // sqrt((6-3)^2 + (8-4)^2) = 5.00

        Point p6 = new Point(3, 4);
        Console.WriteLine($"p1 == p6: {p1 == p6}"); // True
        Console.WriteLine($"p1 == p2: {p1 == p2}"); // False
    }
}
```

### 10. Considérations de Performance, Sécurité et Scalabilité

#### Performance

*   **Allocations mémoire** : Les expressions qui créent de nombreux objets temporaires (par exemple, des chaînes de caractères concaténées avec `+` dans une boucle) peuvent entraîner une pression sur le ramasse-miettes et affecter les performances. L'utilisation de `StringBuilder` pour les chaînes ou d'expressions de collection/`Span<T>` pour les collections peut atténuer cela.
*   **Liaison dynamique** : La liaison dynamique (`dynamic`) a une surcharge de performance significative par rapport à la liaison statique, car elle implique une résolution au moment de l'exécution. Elle doit être utilisée avec parcimonie dans les chemins de code critiques en termes de performance.
*   **Opérateurs liftés** : Bien que pratiques, les opérateurs liftés peuvent introduire une légère surcharge due aux opérations de déballage/emballage (`GetValueOrDefault()`, `HasValue`). Dans les scénarios de haute performance, il peut être préférable de gérer explicitement les valeurs nulles.
*   **Tableaux en ligne et `params ReadOnlySpan<T>`** : Ces fonctionnalités de C# 12/13 sont spécifiquement conçues pour améliorer les performances en réduisant les allocations et en optimisant l'accès à la mémoire, particulièrement utiles dans les bibliothèques de bas niveau ou les calculs intensifs.

#### Sécurité

*   **Surcharge d'opérateurs** : Une surcharge incorrecte des opérateurs peut introduire des vulnérabilités logiques. Par exemple, si l'opérateur `==` est surchargé de manière incohérente avec `Equals()`, cela peut entraîner des failles de sécurité ou des comportements inattendus dans les collections ou les algorithmes de hachage.
*   **Exceptions** : Les expressions peuvent lever des exceptions (par exemple, `DivideByZeroException`, `OverflowException`). Une gestion appropriée des exceptions est cruciale pour la robustesse et la sécurité de l'application. Les opérateurs `checked` et `unchecked` permettent de contrôler le comportement de débordement arithmétique pour les types intégraux.
*   **Opérateurs de pointeur** : L'utilisation d'opérateurs de pointeur (`*`, `&`, `->`) dans le code `unsafe` offre des performances accrues mais introduit des risques de sécurité (corruption de mémoire, accès non autorisé) si elle n'est pas gérée avec une extrême prudence.

#### Scalabilité

*   **Complexité des expressions** : Des expressions trop complexes peuvent devenir difficiles à comprendre, à tester et à maintenir, ce qui nuit à la scalabilité du code. Décomposez les expressions complexes en sous-expressions plus petites et plus gérables.
*   **Concurrence** : Les expressions qui modifient l'état partagé sans synchronisation appropriée peuvent entraîner des problèmes de concurrence dans les applications multithreadées. Les barrières de mémoire (memory barriers) et les verrous (locks) peuvent être nécessaires pour garantir la cohérence des données.

### 11. Recommandations pour la Production

*   **Tests unitaires exhaustifs** : Chaque surcharge d'opérateur et chaque expression complexe doit être couverte par des tests unitaires rigoureux pour garantir un comportement correct et cohérent.
*   **Analyse de code statique** : Utilisez des outils d'analyse de code statique (comme Roslyn Analyzers, StyleCop) pour détecter les erreurs potentielles, les mauvaises pratiques et les incohérences dans l'utilisation des opérateurs et expressions.
*   **Documentation claire** : Documentez le comportement des opérateurs surchargés et des expressions non triviales, en particulier pour les bibliothèques partagées, afin d'éviter toute confusion pour les autres développeurs.
*   **Profilage des performances** : Dans les applications critiques en termes de performance, profilez l'utilisation des expressions pour identifier les goulots d'étranglement et optimiser les allocations mémoire ou les opérations coûteuses.
*   **Mise à jour des versions de C#** : Adoptez les nouvelles versions de C# et .NET pour bénéficier des améliorations de performance et des nouvelles fonctionnalités qui peuvent simplifier et optimiser l'utilisation des opérateurs et expressions.

### 12. Références Officielles

[1] Microsoft Learn. *List all operators and expression - C# reference*. Disponible sur : [https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/)
[2] Microsoft Learn. *Expressions - C# language specification*. Disponible sur : [https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/expressions](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/expressions)
[3] Microsoft Learn. *What's new in C# 12*. Disponible sur : [https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-12](https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-12)
[4] Stack Overflow. *What are the best practices for implementing the == operator for a class in C#?*. Disponible sur : [https://stackoverflow.com/questions/1524972/what-are-the-best-practices-for-implementing-the-operator-for-a-class-in-c](https://stackoverflow.com/questions/1524972/what-are-the-best-practices-for-implementing-the-operator-for-a-class-in-c)
[5] Syncfusion Blogs. *7 Underrated C# 12 and C# 13 Features Every Developer Should Know!*. Disponible sur : [https://www.syncfusion.com/blogs/post/underrated-csharp-12-and-13-features](https://www.syncfusion.com/blogs/post/underrated-csharp-12-and-13-features)
