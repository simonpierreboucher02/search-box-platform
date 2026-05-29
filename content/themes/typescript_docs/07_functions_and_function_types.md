# TypeScript
## Functions and Function Types

### Overview (Vue d'ensemble)
Les fonctions sont des blocs de construction fondamentaux dans la plupart des langages de programmation, y compris TypeScript. Elles permettent d'encapsuler des logiques réutilisables, d'organiser le code et de le rendre plus modulaire. En TypeScript, les fonctions vont au-delà de leurs homologues JavaScript en introduisant des types de fonctions robustes, ce qui permet une meilleure vérification statique, une autocomplétion améliorée et une maintenance accrue du code. Cette section explorera les concepts de base des fonctions en TypeScript, leur déclaration, leur invocation et l'importance de la typisation pour garantir la robustesse des applications.

### Core Concepts & Terminology (Concepts clés et terminologie)

#### Déclaration de Fonctions
TypeScript prend en charge plusieurs façons de déclarer des fonctions, similaires à JavaScript, mais avec l'ajout de la typisation. Les types peuvent être appliqués aux paramètres de la fonction et à sa valeur de retour.

**Fonctions nommées :**
```typescript
function add(x: number, y: number): number {
  return x + y;
}
```

**Expressions de fonction :**
```typescript
let myAdd = function(x: number, y: number): number {
  return x + y;
};
```

**Fonctions fléchées (Arrow Functions) :**
```typescript
let myMultiply = (x: number, y: number): number => {
  return x * y;
};

// Forme concise pour une seule expression
let myDivide = (x: number, y: number): number => x / y;
```

#### Types de Fonctions
Un type de fonction définit la signature d'une fonction, y compris les types de ses paramètres et le type de sa valeur de retour. Cela permet de s'assurer que les fonctions sont utilisées de manière cohérente à travers l'application.

```typescript
let mySum: (baseValue: number, increment: number) => number = 
  function(x: number, y: number): number {
    return x + y;
  };

// Le nom des paramètres n'a pas d'importance pour la compatibilité des types
let mySub: (arg1: number, arg2: number) => number = 
  function(x: number, y: number): number {
    return x - y;
  };
```

**Paramètres optionnels et par défaut :**
TypeScript permet de définir des paramètres optionnels avec `?` ou des valeurs par défaut.

```typescript
function buildName(firstName: string, lastName?: string): string {
  if (lastName) {
    return firstName + " " + lastName;
  }
  return firstName;
}

function buildNameWithDefault(firstName: string, lastName = "Smith"): string {
  return firstName + " " + lastName;
}
```

**Paramètres Rest :**
Pour gérer un nombre indéfini d'arguments, les paramètres rest peuvent être utilisés.

```typescript
function sumAll(a: number, ...restOfNumbers: number[]): number {
  let total = a;
  for (let i = 0; i < restOfNumbers.length; i++) {
    total += restOfNumbers[i];
  }
  return total;
}

let result = sumAll(1, 2, 3, 4, 5); // result est 15
```

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

Le système de types de TypeScript pour les fonctions est basé sur la **compatibilité structurelle**. Cela signifie que deux types de fonctions sont considérés comme compatibles si leurs signatures sont compatibles, indépendamment de leurs noms. Pour qu'une fonction `X` soit assignable à une fonction `Y` :

1.  **Paramètres :** Les paramètres de `Y` doivent être assignables aux paramètres correspondants de `X`. C'est ce qu'on appelle la **covariance des paramètres**. Cependant, TypeScript utilise une approche **bivariante** pour les paramètres de fonction, ce qui signifie qu'ils peuvent être assignés de manière covariante ou contravariante. Cela est souvent une source de confusion mais est fait pour la compatibilité avec JavaScript.
2.  **Valeur de retour :** Le type de retour de `X` doit être assignable au type de retour de `Y`. C'est la **covariance des retours**.

```typescript
interface Event {
  timestamp: number;
}
interface KeyEvent extends Event {
  keyCode: number;
}
interface MouseEvent extends Event {
  x: number;
  y: number;
}

function listenEvent(eventType: string, handler: (n: Event) => void) {
  // ...
}

// Covariance des retours: OK
listenEvent("keydown", (e: KeyEvent) => console.log(e.keyCode));

// Bivariance des paramètres: OK (mais potentiellement dangereux)
// TypeScript permet cela pour la flexibilité, mais cela peut entraîner des erreurs d'exécution
listenEvent("mousemove", (e: MouseEvent) => console.log(e.x, e.y));

// Contravariance des paramètres (plus sûr, mais pas appliqué strictement par défaut en TypeScript)
// function handleEvent(e: Event) { /* ... */ }
// listenEvent("click", handleEvent);
```

Le comportement bivariant des paramètres peut être modifié en activant l'option de compilateur `--strictFunctionTypes`, qui force la contravariance pour les paramètres de fonction, rendant le système de types plus sûr.

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

Le compilateur TypeScript (`tsc`) analyse le code source pour vérifier la conformité des types de fonctions. Il utilise l'inférence de type pour déduire les types lorsque ceux-ci ne sont pas explicitement annotés. Par exemple, si une fonction est déclarée sans type de retour explicite, le compilateur tentera de déduire le type de retour à partir des instructions `return`.

```typescript
function greet(name: string) { // Le type de retour est inféré comme 'void' si aucune valeur n'est retournée
  console.log(`Hello, ${name}`);
}

function getLength(text: string) { // Le type de retour est inféré comme 'number'
  return text.length;
}
```

**Surcharges de fonctions (Function Overloads) :**
TypeScript permet de définir plusieurs signatures de fonction pour une même fonction, à condition que l'implémentation de la fonction soit compatible avec toutes les signatures. Cela est utile pour exprimer qu'une fonction peut être appelée de différentes manières avec des types de paramètres et de retour différents.

```typescript
function makeDate(timestamp: number): Date;
function makeDate(m: number, d: number, y: number): Date;
function makeDate(mOrTimestamp: number, d?: number, y?: number): Date {
  if (d !== undefined && y !== undefined) {
    return new Date(y, mOrTimestamp, d);
  } else {
    return new Date(mOrTimestamp);
  }
}

let d1 = makeDate(12345678);
let d2 = makeDate(7, 8, 2026);
// let d3 = makeDate(7, 8); // Erreur: Aucune surcharge ne correspond à cet appel
```

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

| Pratique | Description | Exemple | Avantages |
|---|---|---|---|
| **Typage explicite** | Toujours typer explicitement les paramètres et les retours des fonctions, même si l'inférence de type est possible. | `function calculate(a: number, b: number): number { ... }` | Clarté, meilleure vérification statique, documentation implicite. |
| **Types de fonctions réutilisables** | Définir des types de fonctions ou des interfaces pour les signatures de fonctions complexes ou récurrentes. | `type MathOperation = (x: number, y: number) => number;` | Cohérence, réutilisabilité, maintenance facilitée. |
| **Fonctions génériques** | Utiliser des génériques pour créer des fonctions qui peuvent travailler avec une variété de types tout en maintenant la sécurité des types. | `function identity<T>(arg: T): T { return arg; }` | Flexibilité, réutilisabilité sans sacrifier la sécurité des types. |
| **`this` en fonctions** | Gérer le contexte `this` avec `this` paramètres ou fonctions fléchées pour éviter les erreurs courantes. | `class MyClass { value: number; constructor() { this.value = 10; } log = () => { console.log(this.value); } }` | Prévention des erreurs de contexte `this`. |

#### Fonctions génériques
Les fonctions génériques permettent de créer des composants réutilisables qui peuvent fonctionner sur une variété de types plutôt que sur un seul. Elles offrent un moyen de lier le type de la valeur de retour au type de l'argument.

```typescript
function getArrayElement<T>(arr: T[], index: number): T | undefined {
  if (index < 0 || index >= arr.length) {
    return undefined;
  }
  return arr[index];
}

let numbers = [1, 2, 3];
let firstNum = getArrayElement(numbers, 0); // firstNum est de type number

let strings = ["a", "b", "c"];
let firstString = getArrayElement(strings, 0); // firstString est de type string
```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

| Erreur Courante | Description | Comment l'éviter |
|---|---|---|
| **`this` contextuel incorrect** | Perte du contexte `this` dans les callbacks ou les gestionnaires d'événements. | Utiliser des fonctions fléchées ou lier explicitement le contexte (`.bind(this)`). |
| **Oublier les types de retour** | Ne pas typer le retour d'une fonction, surtout si elle peut retourner `undefined` ou `null`. | Toujours annoter le type de retour, ou activer `--noImplicitReturns` dans `tsconfig.json`. |
| **Surcharges mal implémentées** | L'implémentation d'une surcharge ne correspondant pas à toutes les signatures. | S'assurer que l'implémentation est compatible avec toutes les signatures de surcharge. |
| **Bivariance des paramètres** | Se fier à la bivariance des paramètres de fonction, ce qui peut masquer des erreurs de type. | Activer `--strictFunctionTypes` dans `tsconfig.json` pour une vérification plus stricte. |

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

En entreprise, l'utilisation rigoureuse des types de fonctions en TypeScript est cruciale pour la construction de systèmes robustes et maintenables. Voici quelques recommandations :

*   **API internes et externes :** Définir des types de fonctions clairs pour les API, qu'elles soient internes à un module ou exposées à d'autres services. Cela garantit que les contrats d'interface sont respectés et facilite l'intégration.
*   **Bibliothèques et frameworks :** Lors de la création de bibliothèques ou de composants réutilisables, l'utilisation de génériques et de types de fonctions avancés permet de créer des abstractions flexibles et sûres.
*   **Tests unitaires et d'intégration :** Les types de fonctions facilitent l'écriture de mocks et de stubs pour les tests, car la signature attendue est clairement définie.
*   **Développement piloté par les types (Type-Driven Development) :** Utiliser les types comme guide pour la conception de fonctions, en commençant par définir la signature avant d'implémenter la logique.

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

**Performance :**
La typisation en TypeScript est un processus de compilation et n'a **aucun impact sur les performances d'exécution** du code JavaScript généré. Le compilateur TypeScript supprime toutes les annotations de type lors de la transpilation en JavaScript. Par conséquent, les considérations de performance liées aux fonctions en TypeScript sont les mêmes qu'en JavaScript pur (par exemple, éviter les boucles coûteuses, optimiser les algorithmes).

**Maintenabilité :**
*   **Lisibilité :** Les types de fonctions améliorent considérablement la lisibilité du code, car l'intention de la fonction (ce qu'elle prend en entrée et ce qu'elle retourne) est immédiatement claire.
*   **Refactoring sûr :** Le système de types permet de refactoriser le code avec plus de confiance. Si une signature de fonction change, le compilateur signalera toutes les utilisations incompatibles, réduisant ainsi le risque d'introduire des bugs.
*   **Collaboration :** Dans les grandes équipes, les types de fonctions agissent comme une forme de documentation vivante, facilitant la compréhension et l'intégration du code entre les développeurs.

### Official References (Références officielles)

*   [TypeScript Handbook - Functions](https://www.typescriptlang.org/docs/handbook/2/functions.html)
*   [TypeScript Handbook - Everyday Types (Function Types)](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#function-types)
*   [TypeScript Deep Dive - Functions](https://basarat.gitbook.io/typescript/type-system/functions)
