# TypeScript
## Generics

### Overview

Les **génériques** en TypeScript sont un outil puissant qui permet de construire des composants réutilisables et flexibles. Ils permettent de créer des fonctions, des classes et des interfaces qui peuvent fonctionner avec une variété de types de données, sans sacrifier la sécurité de type. En d'autres termes, les génériques permettent de paramétrer les types, de la même manière que les fonctions paramètrent les valeurs. Cela conduit à un code plus robuste, plus maintenable et plus expressif, car il réduit la duplication de code tout en offrant une forte vérification de type au moment de la compilation.

L'objectif principal des génériques est de fournir un moyen de créer des structures de données et des algorithmes qui peuvent fonctionner indépendamment du type de données qu'ils manipulent, tout en conservant les informations de type. Cela est particulièrement utile lors de la création de collections (comme des tableaux ou des listes chaînées), de promesses, ou de toute autre structure qui doit gérer des données de types variés. Sans les génériques, on serait contraint d'utiliser le type `any`, ce qui annulerait les avantages de la vérification de type de TypeScript, ou de créer des surcharges pour chaque type possible, ce qui serait fastidieux et non maintenable.

Les génériques améliorent la **réutilisabilité du code** en permettant aux développeurs d'écrire des fonctions et des classes qui peuvent être adaptées à différents types sans avoir à réécrire le code sous-jacent. Ils garantissent également la **sécurité de type** en permettant au compilateur de détecter les erreurs de type au moment de la compilation, plutôt qu'à l'exécution. Cette combinaison de flexibilité et de sécurité fait des génériques une fonctionnalité essentielle pour tout développeur TypeScript souhaitant écrire du code de haute qualité.

### Core Concepts & Terminology

Pour comprendre les génériques, il est essentiel de maîtriser certains concepts et la terminologie associée :

**1. Paramètres de Type (Type Parameters)**

Les paramètres de type sont des espaces réservés pour les types qui seront fournis lors de l'utilisation d'une fonction, d'une classe ou d'une interface générique. Ils sont généralement représentés par une seule lettre majuscule, comme `T` (pour Type), `U`, `V`, `K` (pour Key), `V` (pour Value), `E` (pour Element), etc. Ces paramètres sont déclarés entre chevrons (`< >`) après le nom de la fonction, de la classe ou de l'interface.

```typescript
function identity<T>(arg: T): T {
  return arg;
}

class Box<T> {
  value: T;
  constructor(value: T) {
    this.value = value;
  }
}

interface Pair<K, V> {
  key: K;
  value: V;
}
```

**2. Fonctions Génériques (Generic Functions)**

Une fonction générique est une fonction qui utilise un ou plusieurs paramètres de type. Cela lui permet de fonctionner avec différents types d'arguments tout en maintenant la sécurité de type. Le type du paramètre est déterminé au moment de l'appel de la fonction, soit par inférence de type, soit en étant explicitement spécifié.

```typescript
// Inférence de type
let output1 = identity("myString"); // output1 est de type string
let output2 = identity(123);      // output2 est de type number

// Spécification explicite du type
let output3 = identity<string>("myString");
let output4 = identity<number>(123);
```

**3. Interfaces Génériques (Generic Interfaces)**

Les interfaces peuvent également être génériques, ce qui leur permet de définir des contrats pour des objets qui manipulent des types spécifiques. C'est très utile pour créer des structures de données comme des dictionnaires ou des listes.

```typescript
interface GenericIdentityFn<T> {
  (arg: T): T;
}

function identity<T>(arg: T): T {
  return arg;
}

let myIdentity: GenericIdentityFn<number> = identity;
console.log(myIdentity(5)); // Affiche 5

interface KeyValuePair<K, V> {
  key: K;
  value: V;
}

let myPair: KeyValuePair<string, number> = { key: "age", value: 30 };
```

**4. Classes Génériques (Generic Classes)**

Les classes génériques sont similaires aux fonctions et interfaces génériques, mais elles s'appliquent à des classes entières. Cela permet de créer des classes qui peuvent stocker et manipuler des données de différents types, comme une classe `Stack` ou `Queue`.

```typescript
class GenericNumber<T> {
  zeroValue: T;
  add: (x: T, y: T) => T;

  constructor(zeroValue: T, addFunction: (x: T, y: T) => T) {
    this.zeroValue = zeroValue;
    this.add = addFunction;
  }
}

let myGenericNumber = new GenericNumber<number>(0, (x, y) => x + y);
console.log(myGenericNumber.add(5, 10)); // Affiche 15

let stringNumeric = new GenericNumber<string>("", (x, y) => x + y);
console.log(stringNumeric.add("Hello", "TypeScript")); // Affiche "HelloTypeScript"
```

**5. Contraintes de Type (Type Constraints)**

Parfois, vous souhaitez que vos génériques fonctionnent avec n'importe quel type, mais vous savez qu'ils n'auront qu'un certain ensemble de capacités. Les contraintes de type vous permettent de limiter les types qui peuvent être utilisés avec un paramètre de type générique. Cela se fait en utilisant le mot-clé `extends`.

```typescript
interface Lengthwise {
  length: number;
}

function loggingIdentity<T extends Lengthwise>(arg: T): T {
  console.log(arg.length); // Maintenant, nous savons que .length existe
  return arg;
}

// loggingIdentity(3); // Erreur: Argument of type 'number' is not assignable to parameter of type 'Lengthwise'.
loggingIdentity({ length: 10, value: 3 }); // OK
```

**6. Types Génériques par Défaut (Default Generic Types)**

À partir de TypeScript 2.3, vous pouvez spécifier des types génériques par défaut. Cela signifie que si un utilisateur n'indique pas explicitement un argument de type, un type par défaut sera utilisé.

```typescript
interface Box<T = string> {
  value: T;
}

let stringBox: Box = { value: "Hello" }; // T est implicitement string
let numberBox: Box<number> = { value: 123 }; // T est explicitement number
```

Ces concepts forment la base de l'utilisation des génériques en TypeScript, permettant une écriture de code plus flexible et plus sûre.

### Internal Mechanics & Type System Behavior

Les génériques en TypeScript sont un pilier fondamental du système de types, permettant de créer des composants réutilisables tout en garantissant une forte sécurité de type. Pour comprendre leur fonctionnement en profondeur, il est essentiel d'examiner comment le compilateur TypeScript les gère en interne.

**1. Effacement de Type (Type Erasure)**

Comme mentionné précédemment, l'une des caractéristiques les plus importantes des génériques en TypeScript est l'**effacement de type**. Cela signifie qu'au moment de la compilation, toutes les informations relatives aux paramètres de type génériques sont supprimées et ne sont pas conservées dans le code JavaScript généré. Le code générique TypeScript :

```typescript
function identity<T>(arg: T): T {
  return arg;
}
let result = identity<number>(123);
```

sera compilé en un JavaScript équivalent à :

```javascript
function identity(arg) {
  return arg;
}
var result = identity(123);
```

Cela a des implications importantes : les génériques n'ont aucun coût d'exécution (runtime). Ils sont purement un mécanisme de vérification de type au moment de la compilation, ce qui garantit que le code est sûr avant d'être exécuté, sans ajouter de surcharge de performance.

**2. Inférence de Type (Type Inference)**

Le compilateur TypeScript excelle dans l'inférence de type, en particulier avec les génériques. Lorsqu'une fonction générique est appelée, le compilateur tente de déduire le type du paramètre générique en fonction des arguments passés. Cela réduit la verbosité et rend le code plus agréable à écrire.

```typescript
function getArrayElement<T>(arr: T[], index: number): T {
  return arr[index];
}

let numbers = [1, 2, 3];
let firstNum = getArrayElement(numbers, 0); // T est inféré comme number

let strings = ["a", "b", "c"];
let firstStr = getArrayElement(strings, 0); // T est inféré comme string
```

Le compilateur analyse le type de `numbers` (qui est `number[]`) et en déduit que `T` doit être `number`. De même pour `strings`.

**3. Contextual Typing et Flux de Type**

Le système de types de TypeScript utilise un flux de type pour propager les informations de type à travers le code. Cela est particulièrement pertinent pour les génériques, permettant au compilateur de maintenir la sécurité de type même avec des structures complexes. Le *contextual typing* joue également un rôle, où le type d'une expression est influencé par l'emplacement où elle est utilisée.

```typescript
interface Container<T> {
  value: T;
}

let numContainer: Container<number> = { value: 123 };
// Ici, le type de 'value' est inféré comme 'number' grâce au type générique de Container.

function createContainer<T>(value: T): Container<T> {
  return { value };
}

let strContainer = createContainer("test"); // T est inféré comme string
```

**4. Contraintes de Type et Propriétés Exigées**

Lorsque vous utilisez des contraintes de type (`extends`), TypeScript s'assure que le type générique fourni possède les propriétés ou les signatures de méthode définies par la contrainte. Cela permet d'accéder en toute sécurité aux membres du type contraint à l'intérieur de la fonction ou de la classe générique.

```typescript
interface HasId {
  id: number;
}

function getById<T extends HasId>(items: T[], id: number): T | undefined {
  return items.find(item => item.id === id);
}

const users = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];
const user = getById(users, 1); // user est de type { id: number; name: string } | undefined
```

Le compilateur garantit que `T` aura toujours une propriété `id` de type `number`, ce qui rend l'accès à `item.id` sûr.

**5. Génériques et Surcharge de Fonction (Function Overloading)**

Bien que les génériques offrent une grande flexibilité, il est important de noter qu'ils ne remplacent pas toujours la surcharge de fonction. Dans certains cas, la surcharge peut être plus appropriée lorsque le comportement de la fonction change radicalement en fonction des types d'arguments, et que les génériques ne peuvent pas exprimer cette logique de manière élégante.

Cependant, dans la plupart des cas où le comportement est similaire mais les types diffèrent, les génériques sont la solution préférée car ils sont plus concis et maintiennent une meilleure sécurité de type.

En résumé, les mécanismes internes des génériques reposent sur l'effacement de type à l'exécution, une inférence de type sophistiquée au moment de la compilation, et la capacité de contraindre les types pour garantir la sécurité et la flexibilité. Cette combinaison permet aux développeurs de créer des abstractions puissantes et réutilisables en TypeScript.

### Compiler Behavior & Syntax

Le comportement du compilateur TypeScript vis-à-vis des génériques est central pour comprendre comment ils garantissent la sécurité de type et la flexibilité. La syntaxe des génériques est également cruciale pour leur utilisation correcte.

**1. Effacement de Type (Type Erasure)**

L'un des aspects les plus importants du comportement du compilateur TypeScript avec les génériques est l'**effacement de type**. Lorsque le code TypeScript est compilé en JavaScript, toutes les informations de type générique sont supprimées. Cela signifie qu'au moment de l'exécution (runtime), il n'y a aucune trace des paramètres de type génériques. Par exemple, une fonction `identity<T>(arg: T): T` sera compilée en JavaScript comme `function identity(arg) { return arg; }`.

```typescript
// Code TypeScript
function identity<T>(arg: T): T {
  return arg;
}

let result = identity<string>("hello");
```

```javascript
// Code JavaScript compilé
function identity(arg) {
  return arg;
}

var result = identity("hello");
```

Cet effacement de type est une caractéristique de la façon dont TypeScript s'intègre avec JavaScript. Cela signifie que les génériques n'ont pas de coût d'exécution supplémentaire ; ils sont purement un mécanisme de vérification de type au moment de la compilation.

**2. Inférence de Type (Type Inference)**

Le compilateur TypeScript est très performant en matière d'**inférence de type** pour les génériques. Dans de nombreux cas, il peut déduire automatiquement le type du paramètre générique en fonction des arguments passés à une fonction ou des valeurs assignées à une variable générique. Cela réduit la nécessité de spécifier explicitement les types génériques, rendant le code plus concis.

```typescript
function merge<T, U>(obj1: T, obj2: U): T & U {
  return { ...obj1, ...obj2 };
}

// Le compilateur infère T comme { a: number } et U comme { b: string }
let mergedObject = merge({ a: 1 }, { b: "hello" });
// mergedObject est de type { a: number; b: string; }
```

L'inférence de type fonctionne en analysant les types des arguments fournis et en essayant de trouver le type le plus spécifique qui satisfait toutes les contraintes génériques.

**3. Contraintes de Type et Vérification Stricte**

Lorsque des contraintes de type sont utilisées (par exemple, `T extends SomeInterface`), le compilateur applique une vérification stricte pour s'assurer que seuls les types qui satisfont ces contraintes peuvent être utilisés. Si un type ne respectant pas la contrainte est passé, le compilateur générera une erreur.

```typescript
interface HasName {
  name: string;
}

function getName<T extends HasName>(obj: T): string {
  return obj.name;
}

// OK: { name: string } satisfait HasName
let person = { name: "Alice", age: 30 };
console.log(getName(person));

// Erreur: { age: number } ne satisfait pas HasName (pas de propriété 'name')
// let invalidObject = { age: 25 };
// console.log(getName(invalidObject)); // Erreur de compilation
```

Le compilateur utilise ces contraintes pour permettre l'accès aux propriétés et méthodes des types contraints en toute sécurité à l'intérieur du corps de la fonction générique.

**4. Syntaxe des Génériques**

La syntaxe des génériques est relativement simple mais puissante :

| Contexte          | Syntaxe                               | Exemple                                     |
| :---------------- | :------------------------------------ | :------------------------------------------ |
| **Fonctions**     | `function funcName<T>(arg: T): T`    | `function identity<T>(arg: T): T`           |
| **Interfaces**    | `interface InterfaceName<T> { ... }`  | `interface Box<T> { value: T; }`            |
| **Classes**       | `class ClassName<T> { ... }`          | `class List<T> { items: T[]; }`             |
| **Alias de Type** | `type TypeAlias<T> = ...`             | `type Result<T> = { data: T; error?: string; }` |
| **Contraintes**   | `<T extends Constraint>`              | `<T extends { length: number }>`            |
| **Valeurs par Défaut** | `<T = DefaultType>`                  | `interface Box<T = string>`                 |

Il est important de noter que les paramètres de type génériques sont toujours déclarés entre chevrons (`< >`). Cette syntaxe est cohérente à travers les différentes constructions de TypeScript qui supportent les génériques.

En comprenant comment le compilateur gère l'effacement de type, l'inférence et les contraintes, les développeurs peuvent utiliser les génériques de manière plus efficace et anticiper le comportement de leur code TypeScript.

### Best Practices & Advanced Techniques

L'utilisation efficace des génériques en TypeScript ne se limite pas à la compréhension de leur syntaxe ; elle implique également l'adoption de bonnes pratiques et l'exploration de techniques avancées pour maximiser leur potentiel.

**1. Utiliser des Noms de Paramètres de Type Descriptifs**

Bien que `T` soit couramment utilisé pour un type générique simple, il est préférable d'utiliser des noms plus descriptifs lorsque le contexte l'exige. Cela améliore la lisibilité et la compréhension du code, surtout lorsqu'il y a plusieurs paramètres de type.

| Mauvaise Pratique | Bonne Pratique |
| :---------------- | :------------- |
| `function map<T, U>(arr: T[], fn: (item: T) => U): U[]` | `function map<Input, Output>(arr: Input[], fn: (item: Input) => Output): Output[]` |
| `interface Pair<A, B>` | `interface Pair<Key, Value>` |

**2. Minimiser le Nombre de Paramètres de Type**

Chaque paramètre de type ajoute de la complexité. Essayez de n'utiliser que les paramètres de type absolument nécessaires. Si un type peut être inféré ou est toujours le même, il n'est pas nécessaire d'en faire un générique.

**3. Préférer les Contraintes de Type Spécifiques**

Lorsque vous avez besoin d'accéder à des propriétés ou des méthodes spécifiques sur un type générique, utilisez des contraintes de type (`extends`) pour informer TypeScript de ces attentes. Cela permet au compilateur de vérifier la sécurité de type et offre une meilleure autocomplétion.

```typescript
// Mauvaise pratique: Pas de contrainte, pas d'accès sûr à 'name'
// function printName<T>(obj: T) { console.log(obj.name); } // Erreur

// Bonne pratique: Contrainte de type pour garantir la propriété 'name'
interface Named { name: string; }
function printName<T extends Named>(obj: T) {
  console.log(obj.name); // OK
}

printName({ name: "Alice", age: 30 });
```

**4. Utiliser des Génériques par Défaut (Default Generic Types)**

Les génériques par défaut peuvent simplifier l'utilisation de composants génériques en fournissant un type de repli lorsque l'utilisateur ne spécifie pas explicitement un type. C'est particulièrement utile pour les cas d'utilisation les plus courants.

```typescript
interface Result<T = any> {
  data?: T;
  error?: string;
}

let successResult: Result<string> = { data: "Opération réussie" };
let errorResult: Result = { error: "Une erreur est survenue" }; // T est 'any' par défaut
```

**5. Génériques Conditionnels (Conditional Types)**

Les types conditionnels permettent de définir un type qui dépend d'une condition sur un autre type. Ils sont très puissants pour créer des types génériques complexes et flexibles.

```typescript
type IsString<T> = T extends string ? true : false;

type A = IsString<string>; // type A = true
type B = IsString<number>; // type B = false

type GetReturnType<T> = T extends (...args: any[]) => infer R ? R : any;

function getUser() { return { id: 1, name: "Alice" }; }
type UserReturnType = GetReturnType<typeof getUser>; // type UserReturnType = { id: number; name: string; }
```

**6. Mappage de Types (Mapped Types)**

Les types mappés permettent de créer de nouveaux types en transformant les propriétés d'un type existant. Ils sont souvent utilisés avec des génériques pour créer des types utilitaires.

```typescript
type Readonly<T> = { readonly [P in keyof T]: T[P]; };
type Partial<T> = { [P in keyof T]?: T[P]; };

interface User {
  id: number;
  name: string;
}

type ReadonlyUser = Readonly<User>;
// type ReadonlyUser = { readonly id: number; readonly name: string; }

type PartialUser = Partial<User>;
// type PartialUser = { id?: number; name?: string; }
```

**7. Génériques avec `this`**

Les génériques peuvent être utilisés avec le type `this` pour créer des méthodes qui retournent le type de l'instance courante, ce qui est très utile pour les API fluides (fluent APIs) ou les constructeurs de chaînes.

```typescript
class Calculator {
  value: number = 0;

  add(num: number): this {
    this.value += num;
    return this;
  }

  multiply(num: number): this {
    this.value *= num;
    return this;
  }
}

const result = new Calculator().add(5).multiply(2); // result est de type Calculator
console.log(result.value); // Affiche 10
```

En appliquant ces bonnes pratiques et en explorant les techniques avancées, les développeurs peuvent tirer pleinement parti de la puissance des génériques pour écrire du code TypeScript plus robuste, plus flexible et plus maintenable.

### Common Mistakes & How to Avoid Them

L'utilisation des génériques en TypeScript, bien que puissante, peut parfois mener à des erreurs courantes. Comprendre ces pièges et savoir comment les éviter est crucial pour écrire du code générique robuste et sans bug.

**1. Utiliser `any` au lieu de Génériques**

**Erreur :** Recourir à `any` pour éviter la complexité des génériques, ce qui annule les avantages de la sécurité de type de TypeScript.

```typescript
// Mauvaise pratique: Perte de sécurité de type
function processData(data: any): any {
  // ... logique de traitement ...
  return data;
}
```

**Comment l'éviter :** Toujours privilégier les génériques lorsque vous travaillez avec des types inconnus mais que vous souhaitez maintenir la relation de type entre l'entrée et la sortie, ou entre différentes parties de votre code.

```typescript
// Bonne pratique: Maintien de la sécurité de type
function processData<T>(data: T): T {
  // ... logique de traitement ...
  return data;
}
```

**2. Oublier les Contraintes de Type**

**Erreur :** Tenter d'accéder à des propriétés ou des méthodes sur un type générique sans avoir défini de contrainte, ce qui entraîne des erreurs de compilation car TypeScript ne peut pas garantir l'existence de ces membres.

```typescript
// Mauvaise pratique: Erreur de compilation car T n'a pas de propriété 'length' garantie
// function getLength<T>(arg: T): number {
//   return arg.length; 
// }
```

**Comment l'éviter :** Utilisez `extends` pour ajouter des contraintes de type qui garantissent que le type générique possède les propriétés ou méthodes nécessaires.

```typescript
// Bonne pratique: Utilisation d'une contrainte de type
interface HasLength { length: number; }
function getLength<T extends HasLength>(arg: T): number {
  return arg.length;
}

getLength("hello"); // OK
getLength([1, 2, 3]); // OK
```

**3. Mauvaise Compréhension de l'Effacement de Type**

**Erreur :** Tenter d'utiliser des informations de type générique au moment de l'exécution (runtime), par exemple avec `instanceof` ou en accédant à `T.name`, ce qui ne fonctionnera pas car les informations génériques sont effacées lors de la compilation en JavaScript.

```typescript
// Mauvaise pratique: Tenter d'utiliser le type générique au runtime
// function isNumber<T>(arg: T): boolean {
//   return arg instanceof T; // Erreur: T n'est pas une valeur au runtime
// }
```

**Comment l'éviter :** Si vous avez besoin d'informations de type au runtime, vous devez passer le constructeur du type comme argument ou utiliser des gardes de type (type guards).

```typescript
// Bonne pratique: Passer le constructeur du type
function createInstance<T>(ctor: new () => T): T {
  return new ctor();
}

class MyClass { /* ... */ }
let instance = createInstance(MyClass);

// Bonne pratique: Utiliser une garde de type
function isString(arg: any): arg is string {
  return typeof arg === 'string';
}

function process(arg: unknown) {
  if (isString(arg)) {
    console.log(arg.toUpperCase());
  }
}
```

**4. Complexité Excessive des Génériques**

**Erreur :** Créer des génériques avec trop de paramètres de type ou des contraintes trop complexes, ce qui rend le code difficile à lire, à comprendre et à maintenir.

```typescript
// Mauvaise pratique: Trop de paramètres de type, difficile à suivre
// function complexFunction<T, U, V, W, X, Y, Z>(arg1: T, arg2: U, ...): Z { ... }
```

**Comment l'éviter :** Simplifiez vos génériques. Si une fonction ou une classe générique devient trop complexe, envisagez de la diviser en plusieurs composants plus petits et plus gérables, ou de revoir votre conception pour réduire le nombre de paramètres de type nécessaires.

**5. Utilisation Abusive des Génériques par Défaut**

**Erreur :** Définir des génériques par défaut qui masquent des problèmes de type potentiels ou qui ne correspondent pas à l'intention principale de l'utilisation du générique.

**Comment l'éviter :** Utilisez les génériques par défaut avec parcimonie et uniquement lorsque le type par défaut est le cas d'utilisation le plus courant et qu'il n'introduit pas de laxité de type indésirable.

**6. Problèmes avec les Génériques et les Fonctions Fléchées dans les Classes**

**Erreur :** Parfois, l'inférence de type peut être délicate avec les fonctions fléchées génériques à l'intérieur des classes, surtout lorsqu'elles sont utilisées comme propriétés.

```typescript
class DataProcessor<T> {
  // Erreur potentielle d'inférence si non géré correctement
  // process = (item: T): T => { /* ... */ return item; };
}
```

**Comment l'éviter :** Pour les méthodes de classe génériques, préférez les méthodes traditionnelles ou assurez-vous que le type générique est correctement propagé.

```typescript
class DataProcessor<T> {
  process(item: T): T {
    // ...
    return item;
  }
}
```

En étant conscient de ces erreurs courantes et en appliquant les bonnes pratiques, les développeurs peuvent exploiter pleinement la puissance des génériques de TypeScript tout en évitant les pièges potentiels.

### Real-World Usage & Enterprise Recommendations

Les génériques en TypeScript ne sont pas seulement un concept théorique ; ils sont largement utilisés dans des scénarios réels pour construire des applications robustes, évolutives et maintenables. Voici quelques cas d'usage courants et des recommandations pour leur adoption en entreprise.

**Cas d'Usage Réels :**

1.  **Bibliothèques et Frameworks :** C'est l'un des domaines où les génériques brillent le plus. Des bibliothèques comme React (avec `useState`, `useRef`), Redux, ou des frameworks comme Angular et NestJS utilisent intensivement les génériques pour fournir des API flexibles et typées. Par exemple, `Array<T>`, `Promise<T>`, `Observable<T>` sont des exemples fondamentaux de génériques.

    ```typescript
    // Exemple avec Promise
    function fetchData<T>(url: string): Promise<T> {
      return fetch(url)
        .then(response => response.json())
        .then(data => data as T);
    }

    interface User {
      id: number;
      name: string;
    }

    fetchData<User[]>("/api/users").then(users => {
      console.log(users[0].name); // Accès typé
    });
    ```

2.  **Structures de Données :** Implémenter des structures de données comme des piles (stacks), des files d'attente (queues), des listes chaînées, des arbres, ou des dictionnaires de manière générique permet de les réutiliser avec n'importe quel type d'élément.

    ```typescript
    class Stack<T> {
      private elements: T[] = [];

      push(element: T): void {
        this.elements.push(element);
      }

      pop(): T | undefined {
        return this.elements.pop();
      }

      isEmpty(): boolean {
        return this.elements.length === 0;
      }
    }

    let numberStack = new Stack<number>();
    numberStack.push(10);
    numberStack.push(20);
    console.log(numberStack.pop()); // 20
    ```

3.  **Fonctions Utilitaire (Utility Functions) :** Les fonctions qui effectuent des opérations génériques sur des données, comme le tri, le filtrage, le mappage, ou la recherche, bénéficient grandement des génériques.

    ```typescript
    function filterArray<T>(arr: T[], predicate: (item: T) => boolean): T[] {
      return arr.filter(predicate);
    }

    const numbers = [1, 2, 3, 4, 5];
    const evenNumbers = filterArray(numbers, num => num % 2 === 0);
    console.log(evenNumbers); // [2, 4]
    ```

4.  **API REST et Clients HTTP :** Lors de la consommation d'API, les génériques permettent de typer les réponses de manière dynamique, garantissant que les données reçues correspondent aux interfaces attendues.

    ```typescript
    interface ApiResponse<T> {
      status: string;
      data: T;
    }

    async function getResource<T>(url: string): Promise<ApiResponse<T>> {
      const response = await fetch(url);
      return response.json() as Promise<ApiResponse<T>>;
    }

    interface Product {
      id: number;
      name: string;
      price: number;
    }

    getResource<Product[]>("/api/products").then(res => {
      console.log(res.data[0].name);
    });
    ```

5.  **Factories et Constructeurs :** Les génériques sont utiles pour créer des fonctions factory qui génèrent des instances de classes ou d'objets de manière typée.

*   **Exemple :** Une fonction factory pour créer des objets avec des propriétés par défaut.

    ```typescript
    function createDefaultObject<T>(constructor: new () => T): T {
      return new constructor();
    }

    class UserSettings {
      theme: string = "dark";
      notifications: boolean = true;
    }

    const defaultSettings = createDefaultObject(UserSettings);
    console.log(defaultSettings.theme); // dark
    ```

**Recommandations pour l'Entreprise :**

*   **Cohérence :** Établissez des conventions claires pour l'utilisation des génériques au sein de votre équipe. Par exemple, comment nommer les paramètres de type, quand utiliser des contraintes, etc.
*   **Documentation :** Documentez clairement l'utilisation des génériques dans vos API internes et externes. Expliquez les paramètres de type, leurs contraintes et les cas d'utilisation.
*   **Tests :** Assurez-vous que votre code générique est bien testé avec différents types pour valider son comportement et sa sécurité de type.
*   **Éviter la Sur-ingénierie :** N'utilisez pas les génériques si une solution plus simple (comme l'union de types ou les surcharges de fonctions) est suffisante. La complexité inutile peut nuire à la maintenabilité.
*   **Révision de Code :** Incluez la révision de l'utilisation des génériques dans votre processus de révision de code pour s'assurer qu'ils sont utilisés de manière appropriée et efficace.
*   **Performance (Compile-time) :** Bien que les génériques n'aient pas d'impact sur la performance runtime, une utilisation excessive de génériques complexes peut légèrement augmenter le temps de compilation. C'est rarement un problème majeur, mais il est bon d'en être conscient dans de très grands projets.

En suivant ces recommandations, les équipes peuvent tirer pleinement parti des génériques pour construire des applications TypeScript robustes, évolutives et faciles à maintenir.

### Performance & Maintainability Considerations

L'utilisation judicieuse des génériques en TypeScript a un impact significatif sur la performance du développement et la maintenabilité du code. Il est crucial de comprendre ces aspects pour maximiser les avantages des génériques.

**1. Performance au Moment de la Compilation (Compile-time Performance)**

*   **Impact :** Les génériques sont traités entièrement au moment de la compilation. Ils n'ont **aucun impact direct sur la performance d'exécution (runtime)** du code JavaScript généré, car les informations de type générique sont effacées (type erasure).
*   **Complexité :** Des génériques très complexes, avec de nombreuses contraintes ou des types conditionnels imbriqués, peuvent augmenter légèrement le temps de compilation. Pour la plupart des projets, cet impact est négligeable. Cependant, dans de très grands projets avec des bases de code massives et des génériques intensifs, cela pourrait devenir un facteur.
*   **Optimisation :** Le compilateur TypeScript est optimisé pour gérer les génériques efficacement. Les efforts d'optimisation devraient se concentrer sur la clarté du code et la réduction de la complexité inutile plutôt que sur la micro-optimisation des génériques pour la performance de compilation.

**2. Maintenabilité du Code (Code Maintainability)**

Les génériques sont un atout majeur pour la maintenabilité, mais une mauvaise utilisation peut la compromettre.

*   **Réduction de la Duplication de Code (DRY - Don't Repeat Yourself) :** Les génériques permettent d'écrire des fonctions, classes et interfaces qui fonctionnent avec plusieurs types, réduisant ainsi la nécessité de dupliquer le code pour chaque type spécifique. Cela rend le code plus facile à maintenir, car les modifications n'ont besoin d'être faites qu'à un seul endroit.

    | Sans Génériques (Moins maintenable)           | Avec Génériques (Plus maintenable)            |
    | :-------------------------------------------- | :-------------------------------------------- |
    | `function getStringId(item: { id: string }): string` | `function getId<T extends { id: any }>(item: T): T['id']` |
    | `function getNumberId(item: { id: number }): number` |                                               |

*   **Clarté et Expressivité :** Un code générique bien conçu est plus expressif. Il communique clairement l'intention du développeur de travailler avec des types de manière flexible tout en maintenant la sécurité. Cela facilite la compréhension du code par d'autres développeurs.

*   **Refactoring Aisé :** Les génériques facilitent le refactoring. Si les exigences de type changent, il est souvent plus simple d'ajuster les contraintes génériques ou les paramètres de type que de modifier plusieurs implémentations spécifiques à un type.

*   **Complexité Potentielle :** L'abus ou la sur-ingénierie avec les génériques peut introduire une complexité inutile. Des génériques trop abstraits ou avec des noms peu clairs peuvent rendre le code difficile à lire et à comprendre, annulant les avantages de maintenabilité.

    *   **Conseil :** Équilibrez la flexibilité des génériques avec la simplicité. Si une solution non générique est plus simple et répond aux besoins, préférez-la. N'introduisez des génériques que lorsque la réutilisabilité et la sécurité de type le justifient.

*   **Débogage :** Le débogage de code générique peut être légèrement plus complexe si les erreurs proviennent d'une mauvaise inférence de type ou de contraintes non satisfaites. Cependant, les messages d'erreur du compilateur TypeScript sont généralement très utiles pour identifier ces problèmes au moment de la compilation, avant l'exécution.

**3. Considérations sur la Taille du Bundle (Bundle Size Considerations)**

*   **Impact :** Étant donné l'effacement de type, les génériques n'ajoutent pas de code supplémentaire au bundle JavaScript final. Ils n'augmentent donc pas la taille du fichier de sortie, ce qui est bénéfique pour les applications web où la taille du bundle est une considération de performance importante.

En résumé, les génériques sont un outil puissant pour améliorer la maintenabilité et la réutilisabilité du code sans impact sur la performance runtime. La clé est de les utiliser de manière réfléchie, en privilégiant la clarté et la simplicité, et en évitant la complexité inutile.

### Official References

Pour une compréhension plus approfondie et pour rester à jour avec les dernières évolutions des génériques en TypeScript, les ressources officielles suivantes sont indispensables :

*   **Documentation Officielle de TypeScript - Generics :** La source la plus fiable et la plus complète pour apprendre et comprendre les génériques. Elle couvre les concepts de base, la syntaxe et des exemples détaillés.
    *   [TypeScript Handbook - Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)

*   **TypeScript Playground :** Un environnement interactif en ligne pour écrire, compiler et exécuter du code TypeScript. C'est un excellent outil pour expérimenter avec les génériques et voir comment le compilateur les traite.
    *   [TypeScript Playground](https://www.typescriptlang.org/play)

*   **Notes de Version de TypeScript :** Pour comprendre l'évolution des génériques et les nouvelles fonctionnalités ajoutées dans les différentes versions de TypeScript (comme les génériques par défaut, les types conditionnels, etc.), les notes de version sont une ressource précieuse.
    *   [TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/overview.html)

Ces références constituent la base pour maîtriser les génériques et les utiliser efficacement dans vos projets TypeScript.
