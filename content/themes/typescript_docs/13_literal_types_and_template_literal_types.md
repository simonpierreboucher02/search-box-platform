# TypeScript
## Literal Types and Template Literal Types

L'utilisation des types littéraux (Literal Types) et des types de littéraux de modèle (Template Literal Types) en TypeScript permet de définir des types extrêmement précis, allant au-delà des types primitifs classiques comme `string` ou `number`. Ces fonctionnalités offrent aux développeurs la possibilité de modéliser des contraintes strictes au niveau du système de types, améliorant ainsi la sécurité, l'autocomplétion et la robustesse du code.

### Overview (Vue d'ensemble)

En TypeScript, un type littéral représente une valeur exacte et spécifique plutôt qu'une catégorie générale de valeurs. Par exemple, alors que le type `string` accepte n'importe quelle chaîne de caractères, le type littéral `"Hello World"` n'accepte que cette chaîne précise [1]. TypeScript prend en charge trois ensembles principaux de types littéraux : les chaînes de caractères (strings), les nombres (numbers) et les booléens (booleans).

Les types de littéraux de modèle (Template Literal Types), introduits dans TypeScript 4.1, s'appuient sur les types littéraux de chaînes de caractères. Ils utilisent la même syntaxe que les littéraux de gabarit (template literals) en JavaScript (avec des backticks `` ` ``), mais sont appliqués au niveau des types [2]. Ils permettent de générer de nouveaux types de chaînes en concaténant ou en interpolant d'autres types, offrant ainsi une flexibilité et une expressivité considérables pour la manipulation de chaînes dans le système de types.

### Core Concepts & Terminology (Concepts clés et terminologie)

Pour bien comprendre ces fonctionnalités, il est essentiel de maîtriser les concepts suivants :

*   **Literal Narrowing (Restriction littérale) :** Le processus par lequel TypeScript réduit un type général (comme `string`) à un type littéral spécifique (comme `"Hello"`) lorsqu'il peut garantir que la valeur ne changera pas, typiquement lors de l'utilisation de `const` au lieu de `let` ou `var` [1].
*   **String Literal Types (Types littéraux de chaînes) :** Types qui n'acceptent qu'une chaîne de caractères spécifique. Ils sont souvent combinés avec des unions pour créer des énumérations basées sur des chaînes.
*   **Numeric Literal Types (Types littéraux numériques) :** Types qui n'acceptent qu'un nombre spécifique (ex: `1 | 2 | 3`).
*   **Boolean Literal Types (Types littéraux booléens) :** Types qui n'acceptent que `true` ou `false`. Utiles pour discriminer des unions d'objets.
*   **Template Literal Types (Types de littéraux de modèle) :** Types qui permettent l'interpolation de types dans des chaînes de caractères au niveau du système de types, générant de nouveaux types littéraux de chaînes [2].
*   **Intrinsic String Manipulation Types (Types intrinsèques de manipulation de chaînes) :** Types utilitaires intégrés au compilateur TypeScript (`Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize`) permettant de transformer des types littéraux de chaînes [2].

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

Le système de types de TypeScript gère les types littéraux comme des sous-types des types primitifs correspondants. Ainsi, `"Hello"` est assignable à `string`, mais `string` n'est pas assignable à `"Hello"`.

#### Comportement des Template Literal Types avec les Unions

L'une des caractéristiques les plus puissantes des types de littéraux de modèle est leur comportement lorsqu'ils sont interpolés avec des types d'union. TypeScript effectue un produit cartésien (cross-multiplication) de tous les membres de l'union [2].

```typescript
type EmailLocaleIDs = "welcome_email" | "email_heading";
type FooterLocaleIDs = "footer_title" | "footer_sendoff";

// TypeScript génère toutes les combinaisons possibles
type AllLocaleIDs = `${EmailLocaleIDs | FooterLocaleIDs}_id`;
// Résultat : "welcome_email_id" | "email_heading_id" | "footer_title_id" | "footer_sendoff_id"
```

#### Inférence avec les Template Literals

TypeScript est capable d'inférer des types à partir de types de littéraux de modèle. Cela permet de déconstruire des chaînes et d'extraire des parties spécifiques pour les utiliser comme types [2].

```typescript
type PropEventSource<Type> = {
    on<Key extends string & keyof Type>(
        eventName: `${Key}Changed`,
        callback: (newValue: Type[Key]) => void
    ): void;
};

declare function makeWatchedObject<Type>(obj: Type): Type & PropEventSource<Type>;

const person = makeWatchedObject({
    firstName: "Saoirse",
    age: 26
});

// TypeScript infère que `newName` est de type `string` car `firstName` est un `string`
person.on("firstNameChanged", newName => {
    console.log(`New name is ${newName.toUpperCase()}`);
});

// TypeScript infère que `newAge` est de type `number` car `age` est un `number`
person.on("ageChanged", newAge => {
    if (newAge < 0) {
        console.warn("Warning! Negative age");
    }
});
```

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

Le compilateur TypeScript utilise l'analyse statique pour vérifier les assignations impliquant des types littéraux.

#### Syntaxe des types littéraux

```typescript
// String Literal
type Direction = "North" | "South" | "East" | "West";

// Numeric Literal
type DiceRoll = 1 | 2 | 3 | 4 | 5 | 6;

// Boolean Literal
interface SuccessResponse {
    success: true;
    data: string;
}
interface ErrorResponse {
    success: false;
    error: string;
}
type Response = SuccessResponse | ErrorResponse;
```

#### Syntaxe des Template Literal Types

La syntaxe utilise les backticks et l'interpolation `${...}` au niveau des types.

```typescript
type World = "world";
type Greeting = `hello ${World}`; // Type: "hello world"
```

#### Types de manipulation de chaînes intrinsèques

Le compilateur fournit des types intrinsèques pour la manipulation de chaînes, implémentés directement dans le compilateur pour des raisons de performances [2].

| Type Intrinsèque | Description | Exemple | Résultat |
| :--- | :--- | :--- | :--- |
| `Uppercase<StringType>` | Convertit chaque caractère en majuscule. | `Uppercase<"hello">` | `"HELLO"` |
| `Lowercase<StringType>` | Convertit chaque caractère en minuscule. | `Lowercase<"HELLO">` | `"hello"` |
| `Capitalize<StringType>` | Convertit le premier caractère en majuscule. | `Capitalize<"hello">` | `"Hello"` |
| `Uncapitalize<StringType>` | Convertit le premier caractère en minuscule. | `Uncapitalize<"Hello">` | `"hello"` |

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

1.  **Utiliser les types littéraux au lieu des énumérations (Enums) :** Dans de nombreux cas, les unions de types littéraux de chaînes sont préférables aux `enum` TypeScript. Elles n'émettent aucun code JavaScript supplémentaire et sont souvent plus simples à utiliser et à typer.
2.  **Exploiter `as const` pour le Narrowing :** Utilisez l'assertion `as const` pour indiquer au compilateur d'inférer les types littéraux les plus stricts possibles pour un objet ou un tableau, plutôt que d'élargir aux types primitifs.

```typescript
const config = {
    endpoint: "https://api.example.com",
    method: "GET"
} as const;

// config.method est typé comme "GET", pas comme string
```

3.  **Génération dynamique de clés avec les Template Literals :** Utilisez les types de littéraux de modèle avec les types mappés (Mapped Types) pour transformer les clés d'un objet.

```typescript
type Getters<Type> = {
    [Property in keyof Type as `get${Capitalize<string & Property>}`]: () => Type[Property]
};

interface Person {
    name: string;
    age: number;
}

type PersonGetters = Getters<Person>;
// Résultat : { getName: () => string; getAge: () => number; }
```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

*   **Élargissement inattendu des types (Type Widening) :** Déclarer une variable avec `let` élargira un type littéral à son type primitif de base.
    *   *Solution :* Utilisez `const` ou l'assertion `as const` si vous avez besoin de conserver le type littéral.
*   **Explosion combinatoire avec les Template Literals :** Interpoler de grandes unions dans des types de littéraux de modèle peut générer un nombre massif de combinaisons, ce qui peut ralentir considérablement le compilateur TypeScript ou provoquer des erreurs de limite de taille d'union.
    *   *Solution :* Limitez la taille des unions utilisées dans les interpolations. TypeScript recommande la génération de code en amont (ahead-of-time) pour les très grandes unions de chaînes [2].
*   **Oublier l'intersection `string & keyof T` :** Lors de l'utilisation de `keyof` dans un Template Literal, il est souvent nécessaire de l'intersecter avec `string` (ex: `` `${string & keyof T}` ``) car `keyof` peut inclure `number` ou `symbol`, qui ne peuvent pas toujours être interpolés directement de la même manière sans avertissement dans des contextes stricts.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

Dans les applications d'entreprise, les types littéraux et les types de littéraux de modèle sont inestimables pour :

*   **Le typage strict des API et du routage :** Définir les chemins d'API valides, les méthodes HTTP autorisées, ou les paramètres de requête attendus.
*   **La gestion d'état (State Management) :** Typage précis des actions dans des bibliothèques comme Redux (ex: `type ActionType = "FETCH_START" | "FETCH_SUCCESS" | "FETCH_ERROR"`).
*   **Le typage des événements (Event Emitters) :** Comme illustré dans les exemples précédents, garantir que les noms d'événements et les types de données associés (payloads) sont parfaitement synchronisés.
*   **La conception de systèmes de design (Design Systems) :** Restreindre les valeurs autorisées pour les propriétés CSS, les tailles, les couleurs ou les variantes de composants (ex: `type ButtonVariant = "primary" | "secondary" | "danger"`).

**Recommandation :** Adoptez les types littéraux par défaut pour toute valeur qui appartient à un ensemble fini et connu à l'avance. Utilisez les types de littéraux de modèle pour créer des API internes fortement typées qui reflètent des conventions de nommage (comme les préfixes ou les suffixes).

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

*   **Maintenabilité :** Les types littéraux améliorent considérablement la maintenabilité en rendant le code auto-documenté et en fournissant une excellente autocomplétion dans les IDE. Les erreurs sont détectées à la compilation plutôt qu'à l'exécution.
*   **Performance du compilateur :** Bien que puissants, les types de littéraux de modèle complexes, en particulier ceux impliquant des récursions ou de grandes unions croisées, peuvent avoir un impact négatif sur les performances du compilateur (temps de vérification des types). Il est crucial de profiler les performances de compilation si des types très complexes sont introduits dans une grande base de code.
*   **Performance à l'exécution :** Les types littéraux et les types de littéraux de modèle n'ont **aucun impact** sur les performances à l'exécution. Ils sont entièrement effacés lors de la compilation en JavaScript.

### Official References (Références officielles)

*   [1] TypeScript Handbook: Literal Types. Disponible sur : https://www.typescriptlang.org/docs/handbook/literal-types.html
*   [2] TypeScript Handbook: Template Literal Types. Disponible sur : https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html
