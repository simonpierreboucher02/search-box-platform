# TypeScript
## Utility Types

### Overview (Vue d'ensemble)

Les **Utility Types** de TypeScript sont des types génériques prédéfinis qui facilitent les transformations de types courantes. Ils agissent comme des fonctions au niveau des types, prenant des types existants en paramètres et renvoyant de nouveaux types basés sur des règles de transformation spécifiques [1]. Ces utilitaires sont disponibles globalement et permettent de manipuler et de remodeler les types sans avoir à dupliquer leurs définitions, ce qui conduit à un code plus propre, plus maintenable et plus robuste [2]. Ils sont particulièrement utiles pour affiner les types d'objets, extraire et réutiliser des signatures de fonctions, et filtrer ou affiner des types d'union.

### Core Concepts & Terminology (Concepts clés et terminologie)

Les Utility Types sont des outils puissants pour la manipulation de types en TypeScript. Voici les concepts clés et la terminologie associée :

*   **Type Générique** : Un type générique est un type qui peut fonctionner avec différents types de données. Les Utility Types sont génériques, ce qui signifie qu'ils acceptent un ou plusieurs types en entrée pour produire un nouveau type en sortie.
*   **Transformation de Type** : Le processus de modification d'un type existant pour en créer un nouveau. Par exemple, rendre toutes les propriétés d'un type optionnelles ou en exclure certaines.
*   **`Type`** : Représente le type d'entrée sur lequel l'utilitaire opère.
*   **`Keys`** : Souvent utilisé pour spécifier les noms de propriétés (sous forme de littéraux de chaîne ou d'union de littéraux de chaîne) à inclure ou à exclure d'un type d'objet.
*   **`UnionType`** : Un type qui peut être l'un de plusieurs types. Certains utilitaires opèrent sur des types d'union pour les filtrer.

Le tableau suivant présente quelques-uns des Utility Types les plus couramment utilisés et leur fonction principale :

| Utility Type | Description | Exemple d'utilisation | Résultat | Référence |
| :----------- | :---------- | :-------------------- | :------- | :-------- |
| `Partial<Type>` | Rend toutes les propriétés de `Type` optionnelles. | `interface User { name: string; age: number; } type PartialUser = Partial<User>;` | `{ name?: string; age?: number; }` | [1] [2] |
| `Required<Type>` | Rend toutes les propriétés de `Type` obligatoires. | `interface User { name?: string; age?: number; } type RequiredUser = Required<User>;` | `{ name: string; age: number; }` | [1] [2] |
| `Readonly<Type>` | Rend toutes les propriétés de `Type` en lecture seule. | `interface User { name: string; } type ReadonlyUser = Readonly<User>;` | `{ readonly name: string; }` | [1] [2] |
| `Pick<Type, Keys>` | Construit un type en sélectionnant un ensemble de propriétés `Keys` de `Type`. | `interface User { id: string; name: string; email: string; } type UserPreview = Pick<User, 'name' | 'email'>;` | `{ name: string; email: string; }` | [1] [2] |
| `Omit<Type, Keys>` | Construit un type en excluant un ensemble de propriétés `Keys` de `Type`. | `interface User { id: string; name: string; email: string; } type UserWithoutId = Omit<User, 'id'>;` | `{ name: string; email: string; }` | [1] [2] |
| `Record<Keys, Type>` | Construit un type d'objet dont les clés de propriété sont `Keys` et les valeurs de propriété sont `Type`. | `type Page = 'home' | 'about'; type PageInfo = Record<Page, { title: string }>;` | `{ home: { title: string; }; about: { title: string; }; }` | [1] [2] |
| `Exclude<UnionType, ExcludedMembers>` | Construit un type en excluant de `UnionType` tous les membres d'union assignables à `ExcludedMembers`. | `type T0 = Exclude<'a' | 'b' | 'c', 'a'>;` | `'b' | 'c'` | [1] [2] |
| `Extract<Type, Union>` | Construit un type en extrayant de `Type` tous les membres d'union assignables à `Union`. | `type T0 = Extract<'a' | 'b' | 'c', 'a' | 'f'>;` | `'a'` | [1] [2] |
| `NonNullable<Type>` | Construit un type en excluant `null` et `undefined` de `Type`. | `type T0 = NonNullable<string | number | undefined>;` | `string | number` | [1] [2] |
| `Awaited<Type>` | Déballe récursivement les `Promise`s. | `type A = Awaited<Promise<string>>;` | `string` | [1] [2] |
| `Parameters<Type>` | Construit un type tuple à partir des types utilisés dans les paramètres d'un type de fonction `Type`. | `function greet(name: string, age: number) {} type GreetArgs = Parameters<typeof greet>;` | `[name: string, age: number]` | [1] [2] |
| `ReturnType<Type>` | Construit un type à partir du type de retour d'un type de fonction `Type`. | `function getUser() { return { id: '1', name: 'Kyle' }; } type User = ReturnType<typeof getUser>;` | `{ id: string; name: string; }` | [1] [2] |

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

Les Utility Types sont implémentés en utilisant les fonctionnalités avancées du système de types de TypeScript, telles que les **Mapped Types**, les **Conditional Types** et les **Literal Types**. Comprendre ces mécanismes sous-jacents est crucial pour apprécier la puissance et la flexibilité des Utility Types.

*   **Mapped Types** : Permettent de créer de nouveaux types d'objets en transformant les propriétés d'un type existant. Par exemple, `Partial<Type>` utilise un Mapped Type pour itérer sur chaque propriété de `Type` et la marquer comme optionnelle en ajoutant `?`.

    ```typescript
    // Implémentation simplifiée de Partial<Type)
    type MyPartial<T> = { [P in keyof T]?: T[P]; };

    interface User { name: string; age: number; }
    type PartialUser = MyPartial<User>; // { name?: string; age?: number; }
    ```

*   **Conditional Types** : Permettent de choisir un type parmi deux types possibles en fonction d'une condition. Ils sont souvent utilisés avec le mot-clé `infer` pour déduire des types à l'intérieur de la condition. `Exclude<UnionType, ExcludedMembers>` et `Extract<Type, Union>` sont des exemples classiques d'utilisation des Conditional Types.

    ```typescript
    // Implémentation simplifiée de Exclude<UnionType, ExcludedMembers)
    type MyExclude<T, U> = T extends U ? never : T;

    type T0 = MyExclude<'a' | 'b' | 'c', 'a'>; // 'b' | 'c'
    ```

*   **`infer` Keyword** : Utilisé dans les Conditional Types pour déduire un type à partir d'un autre type. `ReturnType<Type>` et `Parameters<Type>` s'appuient fortement sur `infer` pour extraire respectivement le type de retour et les types de paramètres d'une fonction.

    ```typescript
    // Implémentation simplifiée de ReturnType<Type)
    type MyReturnType<T extends (...args: any) => any> = T extends (...args: any) => infer R ? R : any;

    function greet(): string { return 'Hello'; }
    type GreetReturn = MyReturnType<typeof greet>; // string
    ```

Ces mécanismes permettent aux Utility Types de fournir des transformations de types complexes et dynamiques, adaptées à une grande variété de scénarios de programmation.

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

Le compilateur TypeScript traite les Utility Types comme des constructions de types natives. Il les résout au moment de la compilation pour produire les types finaux, ce qui garantit la sécurité des types et permet une meilleure inférence de type dans votre code. La syntaxe pour utiliser un Utility Type est similaire à celle d'une fonction générique :

```typescript
UtilityType<TypeArgument1, TypeArgument2, ...>
```

Par exemple :

```typescript
type UserProfile = Pick<User, 'name' | 'email'>;
```

Le compilateur effectue les étapes suivantes lors de la résolution d'un Utility Type :

1.  **Substitution des arguments de type** : Les types fournis comme arguments sont substitués aux paramètres de type génériques de l'Utility Type.
2.  **Évaluation des transformations** : Le compilateur applique les règles de transformation définies par l'Utility Type (par exemple, rendre les propriétés optionnelles, exclure des membres d'union).
3.  **Production du type résultant** : Le nouveau type est généré et utilisé pour la vérification de type dans le reste du code.

Il est important de noter que les erreurs liées à l'utilisation incorrecte des Utility Types (par exemple, fournir un type non-objet à `Pick`) sont détectées au moment de la compilation, ce qui aide à prévenir les erreurs d'exécution.

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

L'utilisation efficace des Utility Types peut considérablement améliorer la qualité et la maintenabilité de votre code TypeScript. Voici quelques bonnes pratiques et techniques avancées :

*   **Favoriser la composition** : Les Utility Types sont conçus pour être composables. Vous pouvez les combiner pour créer des transformations de types plus complexes et expressives.

    ```typescript
    // Exemple : Créer un type d'utilisateur partiel et en lecture seule
    interface User { id: string; name: string; email: string; }
    type ReadonlyPartialUser = Readonly<Partial<User>>;

    const user: ReadonlyPartialUser = { name: 'Alice' };
    // user.name = 'Bob'; // Erreur : Impossible d'assigner à 'name' car c'est une propriété en lecture seule.
    ```

*   **Définir des types précis pour les API** : Utilisez `Pick` et `Omit` pour définir des types d'entrée et de sortie précis pour vos fonctions et API, en exposant uniquement les propriétés nécessaires. Cela améliore la clarté et réduit la surface d'attaque.

    ```typescript
    interface Product { id: string; name: string; price: number; description: string; createdAt: Date; }

    // Type pour la création d'un produit (sans id et createdAt)
    type CreateProductDto = Omit<Product, 'id' | 'createdAt'>;

    // Type pour la mise à jour d'un produit (toutes les propriétés sont optionnelles)
    type UpdateProductDto = Partial<CreateProductDto>;

    function createProduct(data: CreateProductDto): Product { /* ... */ return {} as Product; }
    function updateProduct(id: string, data: UpdateProductDto): Product { /* ... */ return {} as Product; }
    ```

*   **Gérer les types d'union avec `Exclude` et `Extract`** : Ces utilitaires sont parfaits pour affiner les types d'union en fonction de conditions spécifiques, ce qui est courant dans les systèmes de gestion d'événements ou les machines à états.

    ```typescript
    type Event = { type: 'CLICK', x: number, y: number } | { type: 'KEYPRESS', key: string };

    type ClickEvent = Extract<Event, { type: 'CLICK' }>; // { type: 'CLICK', x: number, y: number }
    type NonClickEvent = Exclude<Event, { type: 'CLICK' }>; // { type: 'KEYPRESS', key: string }
    ```

*   **Utiliser `NonNullable` pour la validation** : Assurez-vous que les valeurs critiques ne sont jamais `null` ou `undefined` après la validation ou la récupération de données.

    ```typescript
    type UserID = string | null | undefined;
    function processUserID(id: NonNullable<UserID>) {
        console.log(`Processing user ID: ${id.toUpperCase()}`);
    }

    // processUserID(null); // Erreur de compilation
    processUserID('abc'); // OK
    ```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

Bien que les Utility Types soient puissants, leur mauvaise utilisation peut entraîner des erreurs ou une complexité inutile. Voici quelques erreurs courantes et comment les éviter :

*   **Dupliquer la logique de type au lieu d'utiliser des utilitaires** : Une erreur fréquente est de créer manuellement de nouveaux types qui sont des variantes de types existants, au lieu d'utiliser `Partial`, `Pick`, `Omit`, etc. Cela conduit à de la duplication et à des problèmes de synchronisation lorsque le type source change [2].
    *   **Solution** : Identifiez les schémas de transformation de types et appliquez l'Utility Type approprié.

*   **Confondre `NonNullable` et `Required`** : `Required` rend les propriétés d'un objet obligatoires, mais elles peuvent toujours être `null` ou `undefined` si le type original le permet. `NonNullable` supprime `null` et `undefined` d'un type entièrement [2].
    *   **Solution** : Utilisez `Required` lorsque vous voulez vous assurer qu'une propriété est présente. Utilisez `NonNullable` lorsque vous voulez garantir qu'une valeur n'est ni `null` ni `undefined`.

    ```typescript
    interface Item { name?: string | null; quantity: number; }

    type RequiredItem = Required<Item>;
    // { name: string | null; quantity: number; } - name est obligatoire mais peut être null

    type NonNullableName = NonNullable<Item['name']>;
    // string - supprime null et undefined du type de name
    ```

*   **Utiliser `any` ou `unknown` au lieu de types précis** : Recourir à `any` ou `unknown` pour éviter la complexité des types utilitaires annule les avantages de la sécurité des types de TypeScript.
    *   **Solution** : Investissez du temps pour comprendre et appliquer les Utility Types pour maintenir une forte typisation.

*   **Ne pas comprendre les limites des Mapped Types** : Les Mapped Types ne peuvent pas ajouter de nouvelles propriétés à un type, seulement transformer celles qui existent. Pour ajouter de nouvelles propriétés, vous devrez utiliser des intersections de types (`&`).
    *   **Solution** : Combinez les Utility Types avec d'autres constructions de types si nécessaire.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

Les Utility Types sont indispensables dans le développement d'applications d'entreprise et les cas d'usage réels :

*   **API DTOs (Data Transfer Objects)** : Créez des DTOs pour les requêtes et les réponses d'API en utilisant `Pick`, `Omit`, `Partial` et `Required` pour définir précisément les schémas de données. Cela garantit que les données envoyées et reçues sont correctement typées et validées.

    ```typescript
    // DTO pour la création d'un utilisateur via une API
    interface UserBase { id: string; username: string; email: string; passwordHash: string; createdAt: Date; updatedAt: Date; }
    type CreateUserRequest = Pick<UserBase, 'username' | 'email' | 'passwordHash'>;
    type UserResponse = Omit<UserBase, 'passwordHash'>;
    ```

*   **Gestion de la configuration** : Utilisez `Readonly` pour les objets de configuration afin de garantir leur immuabilité après l'initialisation, évitant ainsi les modifications accidentelles à l'exécution [3].

    ```typescript
    interface AppConfig { apiUrl: string; timeout: number; debugMode: boolean; }
    const config: Readonly<AppConfig> = { apiUrl: 'https://api.example.com', timeout: 5000, debugMode: false };
    // config.debugMode = true; // Erreur de compilation
    ```

*   **State Management (Gestion d'état)** : Dans les applications utilisant des bibliothèques de gestion d'état (comme Redux, Zustand, ou Ngrx), les Utility Types peuvent aider à définir des types d'action, des types d'état partiels pour les mises à jour, et des sélecteurs.

    ```typescript
    interface AppState { user: User | null; isLoading: boolean; error: string | null; }
    type PartialAppState = Partial<AppState>; // Pour les mises à jour partielles de l'état
    ```

*   **Développement de bibliothèques** : Lors de la création de bibliothèques, les Utility Types permettent de créer des API flexibles et bien typées qui s'adaptent aux besoins des utilisateurs sans exposer les détails d'implémentation internes.

*   **Refactoring de code** : Utilisez `Parameters` et `ReturnType` pour extraire et réutiliser les signatures de fonctions lors du refactoring, garantissant que les wrappers ou les fonctions dérivées restent synchronisés avec la fonction originale [2].

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

Les Utility Types ont un impact positif sur la maintenabilité et, indirectement, sur la performance du développement :

*   **Maintenabilité** : En réduisant la duplication de code et en rendant les intentions de type explicites, les Utility Types facilitent la compréhension et la modification du code. Les changements dans les types de base se propagent automatiquement aux types dérivés, réduisant ainsi les efforts de maintenance [2].
*   **Performance (Développement)** : Ils accélèrent le développement en fournissant des abstractions de types prêtes à l'emploi, évitant aux développeurs de réécrire des logiques de transformation de types complexes. La détection précoce des erreurs de type au moment de la compilation réduit le temps de débogage.
*   **Performance (Runtime)** : Les Utility Types sont des constructions purement au moment de la compilation. Ils n'ont aucun impact sur la taille du bundle JavaScript ou sur les performances d'exécution, car ils sont entièrement effacés lors de la compilation en JavaScript.

### Official References (Références officielles)

1.  [TypeScript Handbook - Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html)
2.  [The Ultimate Guide to TypeScript Utility Types - Web Dev Simplified](https://blog.webdevsimplified.com/2025-10/typescript-utility-types/)
3.  [TypeScript Utility Types: A Complete Guide - Syncfusion](https://www.syncfusion.com/blogs/post/master-typescript-utility-types)
