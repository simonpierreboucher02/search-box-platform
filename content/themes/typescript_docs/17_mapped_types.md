# TypeScript
## Mapped Types

Les **types mappés** en TypeScript constituent une fonctionnalité puissante qui permet de créer de nouveaux types basés sur des types existants en transformant chaque propriété de manière systématique. Cette capacité est essentielle pour la manipulation de types de manière générique, offrant une flexibilité et une réutilisabilité accrues dans la conception de systèmes de types complexes. Ils sont particulièrement utiles pour des scénarios tels que la création de types `Partial<T>`, `Readonly<T>`, `Pick<T, K>` ou `Record<K, T>`, qui sont des utilitaires intégrés à TypeScript et qui sont eux-mêmes implémentés à l'aide de types mappés.

### Overview (Vue d'ensemble)

Les types mappés permettent d'itérer sur les propriétés d'un type existant et d'appliquer une transformation à chacune d'elles. La syntaxe de base ressemble à une itération `for...in` en JavaScript, mais elle opère au niveau des types. Cela signifie que l'on peut prendre un type `T` et, pour chaque clé `P` de `T`, définir un nouveau type de propriété. Cette approche est déclarative et permet de définir des relations complexes entre les types de manière concise et expressive.

Par exemple, si l'on souhaite créer un type où toutes les propriétés d'un type existant deviennent optionnelles, un type mappé peut le faire en une seule ligne. De même, pour rendre toutes les propriétés en lecture seule, ou pour sélectionner un sous-ensemble de propriétés, les types mappés sont l'outil idéal. Ils s'intègrent parfaitement avec d'autres fonctionnalités avancées de TypeScript, telles que les types conditionnels et les opérateurs `keyof` et `typeof`, pour construire des systèmes de types robustes et évolutifs.

### Core Concepts & Terminology (Concepts clés et terminologie)

Pour comprendre les types mappés, plusieurs concepts fondamentaux doivent être maîtrisés :

*   **`keyof T`** : Cet opérateur retourne un type union de toutes les clés publiques (noms de propriétés) d'un type `T`. Par exemple, `keyof { a: number; b: string }` donnera le type `'a' | 'b'`.
*   **`[P in K]`** : C'est la syntaxe principale d'un type mappé. `P` est une variable de type qui itère sur chaque clé du type `K`. `K` est généralement un type union de clés, souvent obtenu via `keyof T`.
*   **`[P in K as NewKeyType]`** : Introduit avec TypeScript 4.1, c'est un **remapping de clés**. Il permet de modifier le nom des propriétés pendant l'itération. `NewKeyType` doit être un type littéral de chaîne ou un type union de types littéraux de chaîne.
*   **`?` (Modificateur optionnel)** : Utilisé pour rendre une propriété optionnelle. Dans un type mappé, `[P in keyof T]?: T[P]` rend toutes les propriétés de `T` optionnelles.
*   **`-?` (Suppression du modificateur optionnel)** : Introduit avec TypeScript 3.8, il permet de supprimer le modificateur optionnel d'une propriété. `[P in keyof T]-?: T[P]` rend toutes les propriétés de `T` obligatoires.
*   **`readonly` (Modificateur en lecture seule)** : Utilisé pour rendre une propriété immuable. Dans un type mappé, `readonly [P in keyof T]: T[P]` rend toutes les propriétés de `T` en lecture seule.
*   **`-readonly` (Suppression du modificateur en lecture seule)** : Introduit avec TypeScript 3.8, il permet de supprimer le modificateur `readonly` d'une propriété. `-[P in keyof T]: T[P]` rend toutes les propriétés de `T` modifiables.
*   **`T[P]`** : C'est un **lookup type** (type d'accès indexé) qui permet d'obtenir le type de la propriété `P` du type `T`. Par exemple, si `T` est `{ a: number }` et `P` est `'a'`, alors `T[P]` est `number`.

Ces concepts se combinent pour former des expressions de types mappés qui peuvent manipuler les types de manière très sophistiquée.

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

Les types mappés sont une forme de **transformation de types homomorphe** lorsqu'ils opèrent sur `keyof T`. Un type mappé est dit homomorphe s'il préserve la structure des propriétés du type d'entrée. Cela signifie que pour chaque propriété du type d'entrée, il y aura une propriété correspondante dans le type de sortie, bien que son type ou son nom puisse être modifié.

Le compilateur TypeScript traite les types mappés en générant un nouveau type qui reflète les transformations spécifiées. Lorsque vous définissez un type mappé comme `type MyType<T> = { [P in keyof T]: SomeTransformation<T[P]> }`, le compilateur va :

1.  Déterminer toutes les clés du type `T` en utilisant `keyof T`.
2.  Pour chaque clé `P` obtenue, il va appliquer la transformation `SomeTransformation<T[P]>` pour déterminer le type de la nouvelle propriété.
3.  Si un remapping de clés (`as NewKeyType`) est utilisé, il va également déterminer le nouveau nom de la propriété.
4.  Construire un nouveau type objet avec les nouvelles propriétés et leurs types.

Ce processus se déroule au moment de la compilation, ce qui garantit que toutes les vérifications de types sont effectuées avant l'exécution. Les types mappés sont également paresseux ; ils ne sont évalués que lorsque le compilateur a besoin de connaître la structure du type résultant. Cela contribue à l'efficacité du système de types de TypeScript.

Un aspect crucial est la **distributivité** des types mappés sur les types union. Si vous appliquez un type mappé à un type union (par exemple, `Partial<A | B>`), le type mappé sera appliqué à chaque membre de l'union individuellement (`Partial<A> | Partial<B>`). Ce comportement est souvent souhaitable, mais il est important de le comprendre pour éviter des résultats inattendus.

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

La syntaxe des types mappés est la suivante :

```typescript
type MappedType<T> = {
  [P in K]: TypeExpression;
}
```

Où :
*   `T` est le type générique sur lequel le type mappé opère.
*   `P` est une variable de type qui représente chaque clé individuelle.
*   `K` est un type union de clés, souvent `keyof T`.
*   `TypeExpression` est une expression de type qui définit le type de la nouvelle propriété, souvent en utilisant `T[P]`.

Voici un exemple simple :

```typescript
// Définition d'un type de base
interface User {
  id: number;
  name: string;
  email?: string;
}

// Type mappé pour rendre toutes les propriétés en lecture seule
type ReadonlyUser = {
  readonly [P in keyof User]: User[P];
};

const user: User = { id: 1, name: "Alice" };
const readonlyUser: ReadonlyUser = user;

// readonlyUser.id = 2; // Erreur: Cannot assign to 'id' because it is a read-only property.

// Type mappé pour rendre toutes les propriétés optionnelles
type PartialUser = {
  [P in keyof User]?: User[P];
};

const partialUser: PartialUser = { name: "Bob" }; // Valide

// Type mappé pour rendre toutes les propriétés obligatoires (en supprimant le '?' si présent)
type RequiredUser = {
  [P in keyof User]-?: User[P];
};

// const requiredUser: RequiredUser = { id: 3 }; // Erreur: Property 'name' is missing in type '{ id: number; }' but required in type 'RequiredUser'.
const requiredUser: RequiredUser = { id: 3, name: "Charlie", email: "charlie@example.com" }; // Valide

// Type mappé pour supprimer le modificateur readonly
type MutableUser = {
  -readonly [P in keyof ReadonlyUser]: ReadonlyUser[P];
};

const mutableUser: MutableUser = { id: 4, name: "David", email: "david@example.com" };
mutableUser.id = 5; // Valide

// Remapping de clés (TypeScript 4.1+)
type Getters<T> = {
  [P in keyof T as `get${Capitalize<string & P>}`]: () => T[P];
};

interface Product {
  id: number;
  name: string;
  price: number;
}

type ProductGetters = Getters<Product>;
/*
Equivalent à :
{
  getId: () => number;
  getName: () => string;
  getPrice: () => number;
}
*/

const productGetters: ProductGetters = {
  getId: () => 123,
  getName: () => "Laptop",
  getPrice: () => 999.99,
};

console.log(productGetters.getName()); // "Laptop"
```

Le remapping de clés utilise des **template literal types** (` `` `) et des utilitaires de type comme `Capitalize<S>` pour manipuler les noms de propriétés. L'opérateur `string & P` est utilisé pour s'assurer que `P` est traité comme une chaîne de caractères, car `keyof T` peut retourner des `symbol` ou `number` en plus des `string`.

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

1.  **Utiliser les utilitaires intégrés** : Avant de créer votre propre type mappé, vérifiez si un utilitaire TypeScript intégré (`Partial`, `Readonly`, `Pick`, `Omit`, `Record`, `Exclude`, `Extract`, `NonNullable`) peut répondre à votre besoin. Ils sont bien testés et optimisés.
2.  **Combiner avec les types conditionnels** : Les types mappés deviennent extrêmement puissants lorsqu'ils sont combinés avec des types conditionnels pour créer des transformations plus complexes et sélectives. Par exemple, pour rendre optionnelles uniquement les propriétés qui sont des objets :

    ```typescript
    type OptionalObjectProperties<T> = {
      [P in keyof T]: T[P] extends object ? T[P] | undefined : T[P];
    };

    interface Config {
      timeout: number;
      options: { debug: boolean; logFile: string };
      credentials?: { user: string; pass: string };
    }

    type PartialConfig = OptionalObjectProperties<Config>;
    /*
    Equivalent à :
    {
      timeout: number;
      options: { debug: boolean; logFile: string } | undefined;
      credentials?: { user: string; pass: string } | undefined;
    }
    */
    ```

3.  **Remapping de clés pour la sérialisation/désérialisation** : Utilisez le remapping de clés pour transformer les noms de propriétés, par exemple, pour convertir des noms de propriétés `camelCase` en `snake_case` pour l'intégration avec des API REST.

    ```typescript
    type SnakeCase<S extends string> = S extends `${infer T}${infer U}`
      ? `${T extends Uppercase<T> ? "_" : ""}${Lowercase<T>}${SnakeCase<U>}`
      : S;

    type SnakeCaseKeys<T> = {
      [P in keyof T as SnakeCase<string & P>]: T[P];
    };

    interface UserProfile {
      firstName: string;
      lastName: string;
      isActive: boolean;
    }

    type UserProfileSnake = SnakeCaseKeys<UserProfile>;
    /*
    Equivalent à :
    {
      first_name: string;
      last_name: string;
      is_active: boolean;
    }
    */
    ```

4.  **Filtrage de propriétés** : Utilisez des types conditionnels avec `never` pour filtrer certaines propriétés. Si une propriété est mappée à `never`, elle est effectivement supprimée du type résultant.

    ```typescript
    type FilteredProperties<T, U> = {
      [P in keyof T as T[P] extends U ? P : never]: T[P];
    };

    interface EventData {
      id: number;
      name: string;
      timestamp: Date;
      location: string;
    }

    // Garde uniquement les propriétés de type string
    type StringProperties = FilteredProperties<EventData, string>;
    /*
    Equivalent à :
    {
      name: string;
      location: string;
    }
    */
    ```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

1.  **Oublier `keyof`** : Tenter d'itérer directement sur un type `T` sans `keyof T` entraînera une erreur de compilation car TypeScript ne saura pas sur quelles clés itérer. Toujours utiliser `[P in keyof T]`.
2.  **Mauvaise utilisation des modificateurs `?` et `readonly`** : Comprendre que `+?` et `+readonly` sont implicites et que `-?` et `-readonly` sont explicites pour supprimer les modificateurs. Une erreur courante est d'essayer d'ajouter un modificateur avec `-` ou de le supprimer avec `+`.
3.  **Problèmes avec les types union et la distributivité** : Comme mentionné précédemment, les types mappés sont distributifs sur les types union. Si ce n'est pas le comportement souhaité, vous devrez peut-être envelopper le type générique dans un tableau (`[T] extends [any] ? ... : ...`) pour empêcher la distributivité.

    ```typescript
    type NotDistributive<T> = [T] extends [any] ? {
      [P in keyof T]: T[P];
    } : never;

    type UnionType = { a: string } | { b: number };

    // Partial<UnionType> est Partial<{ a: string }> | Partial<{ b: number }>
    // NotDistributive<UnionType> est { a: string } | { b: number } (si T est un objet)
    ```

4.  **Complexité excessive** : Bien que puissants, les types mappés très complexes peuvent devenir difficiles à lire et à maintenir. Essayez de décomposer les transformations complexes en types mappés plus petits et plus gérables.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

Les types mappés sont omniprésents dans les applications TypeScript modernes, en particulier dans les grandes bases de code et les bibliothèques. Voici quelques cas d'usage concrets :

*   **Bibliothèques d'état (Redux, Zustand, etc.)** : Création de types pour les sélecteurs, les actions ou les états dérivés, où les propriétés de l'état original sont transformées.
*   **ORM/ODMs** : Génération de types pour les requêtes, les filtres ou les mises à jour de modèles de base de données, où les propriétés peuvent devenir optionnelles, en lecture seule ou transformées pour des opérations spécifiques.
*   **Validation de formulaires** : Création de types pour les erreurs de validation, où chaque champ du formulaire a un type d'erreur correspondant.
*   **API Clients** : Transformation des types de données reçus ou envoyés à une API pour s'adapter aux besoins du frontend ou du backend, y compris le remapping de clés pour les conventions de nommage différentes (par exemple, `snake_case` vs `camelCase`).
*   **Internationalisation (i18n)** : Création de types pour les objets de traduction, où les clés correspondent aux chaînes à traduire et les valeurs sont les traductions.
*   **Génération de mocks et de stubs** : Création de types `DeepPartial<T>` pour faciliter la création de données de test partielles pour des objets complexes.

**Recommandations pour l'entreprise** :

*   **Standardisation** : Définissez des types mappés utilitaires communs à l'échelle de l'entreprise pour garantir la cohérence et réduire la duplication de code.
*   **Documentation** : Documentez clairement l'intention et l'utilisation de vos types mappés complexes, surtout s'ils sont utilisés dans des bibliothèques partagées.
*   **Tests unitaires** : Testez les types mappés complexes avec des cas limites pour vous assurer qu'ils se comportent comme prévu, en particulier avec les types union et les types littéraux.
*   **Performance du compilateur** : Soyez conscient que des types mappés excessivement complexes ou récursifs peuvent augmenter le temps de compilation. Optimisez-les si cela devient un problème.

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

**Performance du compilateur** :

*   **Profondeur de récursion** : Les types mappés peuvent être récursifs (par exemple, `DeepPartial<T>`). Une récursion trop profonde peut entraîner des erreurs de limite de récursion du compilateur ou ralentir considérablement la compilation. TypeScript a une limite de profondeur de récursion par défaut pour les types.
*   **Types union larges** : L'application de types mappés à des types union très larges peut générer un grand nombre de types intermédiaires, ce qui peut affecter les performances du compilateur.
*   **Remapping de clés complexe** : Les transformations de clés qui impliquent des `template literal types` complexes peuvent également ajouter une surcharge au compilateur.

**Maintenabilité** :

*   **Lisibilité** : Les types mappés peuvent être denses. Utilisez des noms de variables de type clairs (`P`, `K`, `TValue`) et ajoutez des commentaires si la logique est non triviale.
*   **Modularité** : Décomposez les types mappés complexes en types utilitaires plus petits et réutilisables. Cela améliore la lisibilité et facilite la maintenance.
*   **Évolution des types** : Lorsque les types de base évoluent, les types mappés se mettent à jour automatiquement, ce qui est un avantage majeur. Cependant, assurez-vous que les transformations restent valides avec les nouvelles structures de types.
*   **Dépendances** : Soyez conscient des dépendances entre vos types mappés et les types de base. Des changements dans les types de base peuvent avoir des effets en cascade sur les types mappés.

### Official References (Références officielles)

*   **Documentation TypeScript sur les types mappés** : [https://www.typescriptlang.org/docs/handbook/2/mapped-types.html](https://www.typescriptlang.org/docs/handbook/2/mapped-types.html)
*   **Notes de version de TypeScript (pour les modificateurs et le remapping de clés)** : Consultez les notes de version spécifiques (par exemple, TypeScript 3.8 pour `-?` et `-readonly`, TypeScript 4.1 pour le remapping de clés) sur le site officiel de TypeScript.
*   **TypeScript Playground** : Un excellent outil pour expérimenter et comprendre le comportement des types mappés en temps réel : [https://www.typescriptlang.org/play](https://www.typescriptlang.org/play)

En maîtrisant les types mappés, les développeurs TypeScript peuvent écrire du code plus générique, plus sûr et plus maintenable, en tirant pleinement parti du système de types avancé de TypeScript.
