# TypeScript
## Primitive Types and Type System Fundamentals

### Overview
TypeScript, un sur-ensemble typé de JavaScript, introduit un système de types statique qui permet aux développeurs de définir des types pour leurs variables, fonctions et objets. Ce système de types est fondamental pour la robustesse et la maintenabilité des applications à grande échelle. Il aide à détecter les erreurs potentielles au moment de la compilation plutôt qu'à l'exécution, améliorant ainsi la qualité du code et l'expérience de développement. Les types primitifs sont les blocs de construction de base de ce système, représentant les valeurs les plus simples et les plus courantes en JavaScript, enrichies par la vérification de type de TypeScript.

### Core Concepts & Terminology
Le système de types de TypeScript repose sur plusieurs concepts clés :

*   **Types Primitifs** : Ce sont les types de données les plus élémentaires. En TypeScript, ils incluent `number`, `string`, `boolean`, `null`, `undefined`, `symbol` (ES2015) et `bigint` (ES2020).
*   **Type Annotation** : La syntaxe `variable: Type` utilisée pour spécifier explicitement le type d'une variable, d'un paramètre de fonction ou d'une valeur de retour.
*   **Inférence de Type** : La capacité de TypeScript à déduire automatiquement le type d'une variable si aucune annotation de type n'est fournie. Cela réduit la verbosité tout en conservant les avantages de la vérification de type.
*   **Type Checking** : Le processus par lequel le compilateur TypeScript vérifie la compatibilité des types. Il peut être structurel (basé sur la forme des objets) ou nominal (basé sur le nom des types, bien que moins courant en TypeScript).
*   **Any Type** : Un type spécial qui désactive la vérification de type pour la variable à laquelle il est appliqué. Il doit être utilisé avec parcimonie car il annule les avantages de TypeScript.
*   **Unknown Type** : Similaire à `any`, mais plus sûr. Les valeurs de type `unknown` doivent être affinées (par exemple, par des vérifications de type) avant de pouvoir être utilisées.
*   **Void Type** : Utilisé pour indiquer qu'une fonction ne retourne aucune valeur.
*   **Never Type** : Représente le type des valeurs qui n'arrivent jamais. Par exemple, une fonction qui lève toujours une exception ou une boucle infinie.

| Concept Clé | Description |
| :---------- | :---------- |
| `number`    | Nombres à virgule flottante (comme en JavaScript) |
| `string`    | Séquences de caractères (texte) |
| `boolean`   | Valeurs `true` ou `false` |
| `null`      | Absence intentionnelle de toute valeur d'objet |
| `undefined` | Valeur d'une variable non initialisée |
| `symbol`    | Valeurs uniques et immuables (ES2015) |
| `bigint`    | Nombres entiers de précision arbitraire (ES2020) |

### Internal Mechanics & Type System Behavior
Le système de types de TypeScript est principalement un système de types **structurel**. Cela signifie que la compatibilité des types est déterminée par la structure des types plutôt que par leur nom. Si deux types ont la même structure, ils sont considérés comme compatibles.

```typescript
interface Point {
  x: number;
  y: number;
}

class Point3D {
  x: number;
  y: number;
  z: number;
}

let p: Point = { x: 10, y: 20 };
let p3d: Point3D = new Point3D();
p3d.x = 5;
p3d.y = 15;
p3d.z = 25;

p = p3d; // OK, car Point3D a au moins les propriétés de Point
// p3d = p; // Erreur, car Point n'a pas la propriété 'z'
```

L'inférence de type joue un rôle crucial. Lorsque TypeScript ne trouve pas d'annotation de type explicite, il tente de déduire le type le plus spécifique possible. Par exemple :

```typescript
let age = 30; // TypeScript infère 'age' comme 'number'
let name = "Alice"; // TypeScript infère 'name' comme 'string'
let isActive = true; // TypeScript infère 'isActive' comme 'boolean'

// Pour les tableaux, il infère le type des éléments
let numbers = [1, 2, 3]; // TypeScript infère 'numbers' comme 'number[]'
```

### Compiler Behavior & Syntax
Le compilateur TypeScript (`tsc`) est responsable de la vérification des types et de la transpilation du code TypeScript en JavaScript. Lors de la compilation, il utilise les annotations de type pour s'assurer que le code respecte les contraintes de type définies. Si des erreurs de type sont détectées, le compilateur les signale et, selon la configuration, peut refuser de générer le fichier JavaScript de sortie.

**Syntaxe des types primitifs :**

```typescript
let myNumber: number = 100; // Type number
let myString: string = "Hello, TypeScript!"; // Type string
let myBoolean: boolean = true; // Type boolean
let myNull: null = null; // Type null
let myUndefined: undefined = undefined; // Type undefined

// Symbol (ES2015)
const mySymbol: symbol = Symbol("description");

// BigInt (ES2020)
let myBigInt: bigint = 100n; // Type bigint

// Exemple d'utilisation avec des fonctions
function add(a: number, b: number): number {
  return a + b;
}

function greet(name: string): void {
  console.log(`Hello, ${name}!`);
}

// Utilisation de 'any' (à éviter si possible)
let someValue: any = "this is a string";
someValue = 10; // OK
someValue.toFixed(); // OK, pas de vérification de type

// Utilisation de 'unknown' (plus sûr que 'any')
let unknownValue: unknown = "this is another string";
// unknownValue.toFixed(); // Erreur: Object is of type 'unknown'.

if (typeof unknownValue === 'string') {
  console.log(unknownValue.toUpperCase()); // OK après vérification de type
}
```

### Best Practices & Advanced Techniques

1.  **Utiliser l'inférence de type quand c'est évident** : Ne pas annoter explicitement les types lorsque TypeScript peut les inférer correctement. Cela rend le code plus concis.
    ```typescript
    let count = 0; // Inférence: number
    // Plutôt que: let count: number = 0;
    ```

2.  **Annoter les types pour la clarté et les API publiques** : Toujours annoter les types pour les paramètres de fonction, les valeurs de retour et les propriétés des objets dans les API publiques ou les interfaces complexes pour améliorer la lisibilité et la maintenabilité.
    ```typescript
    function calculateArea(width: number, height: number): number {
      return width * height;
    }
    ```

3.  **Éviter `any` autant que possible** : `any` désactive la vérification de type et doit être réservé aux cas où l'on interagit avec du code JavaScript non typé ou des structures de données dynamiques.

4.  **Préférer `unknown` à `any`** : Lorsque vous ne connaissez pas le type d'une valeur, utilisez `unknown`. Cela force une vérification de type explicite avant d'utiliser la valeur, ce qui est plus sûr.

5.  **Utiliser les types littéraux** : Pour des valeurs spécifiques, les types littéraux peuvent être très utiles.
    ```typescript
    type Direction = "north" | "south" | "east" | "west";
    let move: Direction = "north";
    // let invalidMove: Direction = "up"; // Erreur de type
    ```

6.  **Unions et Intersections de types** : Combiner des types pour créer des types plus flexibles ou plus stricts.
    ```typescript
    type StringOrNumber = string | number;
    let value: StringOrNumber = 10;
    value = "hello";

    interface HasName { name: string; }
    interface HasAge { age: number; }
    type Person = HasName & HasAge; // Intersection
    let user: Person = { name: "Bob", age: 40 };
    ```

### Common Mistakes & How to Avoid Them

*   **Utilisation excessive de `any`** : Conduit à perdre les avantages de la vérification de type de TypeScript. **Solution** : Utiliser `unknown` et affiner les types, ou définir des interfaces/types plus précis.
*   **Oublier les types `null` et `undefined`** : En mode strict (`strictNullChecks: true`), `null` et `undefined` ne sont pas assignables à d'autres types. **Solution** : Utiliser des unions de types (`string | null`) ou des opérateurs de non-null assertion (`!`) avec prudence.
*   **Comprendre le typage structurel** : Les développeurs venant de langages à typage nominal peuvent être surpris. **Solution** : Se familiariser avec le concept de typage structurel et ses implications.
*   **Erreurs d'inférence de type pour les tableaux vides** : TypeScript infère `any[]` pour un tableau vide non typé. **Solution** : Annoter explicitement le type du tableau (`let arr: number[] = [];`).

### Real-World Usage & Enterprise Recommendations
Dans les applications d'entreprise, le système de types de TypeScript est essentiel pour :

*   **Améliorer la collaboration** : Les types servent de documentation vivante, facilitant la compréhension du code par les équipes.
*   **Refactoring sécurisé** : Les changements de code sont plus sûrs car le compilateur signale les utilisations incorrectes des types.
*   **Intégration avec des bibliothèques tierces** : Les fichiers de déclaration de type (`.d.ts`) permettent d'utiliser des bibliothèques JavaScript existantes avec les avantages de TypeScript.
*   **Développement d'API robustes** : Définir des interfaces claires pour les requêtes et réponses d'API, réduisant les erreurs de communication entre le frontend et le backend.

**Recommandations :**

*   **Activer `strictNullChecks`** : C'est une option de compilateur cruciale qui aide à prévenir les erreurs courantes liées à `null` et `undefined`.
*   **Utiliser des linters (ESLint)** : Configurer ESLint avec des règles TypeScript pour faire respecter les bonnes pratiques de typage.
*   **Documentation des types complexes** : Pour les types complexes ou les interfaces d'API, ajouter des commentaires JSDoc pour expliquer leur but et leur utilisation.

### Performance & Maintainability Considerations

*   **Performance à l'exécution** : TypeScript n'a aucun impact sur la performance à l'exécution car tous les types sont effacés lors de la compilation en JavaScript. Le code JavaScript résultant est identique à ce qu'il serait si vous aviez écrit du JavaScript sans types.
*   **Performance à la compilation** : Des bases de code très grandes ou des configurations de compilateur complexes peuvent augmenter le temps de compilation. **Solution** : Utiliser des outils comme `ts-node` pour le développement rapide, ou des options de compilation incrémentale.
*   **Maintenabilité** : Le typage statique améliore considérablement la maintenabilité en rendant le code plus facile à lire, à comprendre et à modifier. Les erreurs sont détectées plus tôt, réduisant le temps de débogage.

### Official References

*   [TypeScript Handbook - Basic Types](https://www.typescriptlang.org/docs/handbook/2/basic-types.html)
*   [TypeScript Handbook - Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
*   [TypeScript Handbook - Type Inference](https://www.typescriptlang.org/docs/handbook/2/type-inference.html)
*   [TypeScript Handbook - Type Compatibility](https://www.typescriptlang.org/docs/handbook/2/type-compatibility.html)
