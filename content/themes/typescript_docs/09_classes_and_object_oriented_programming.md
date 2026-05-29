# TypeScript
## Classes and Object-Oriented Programming

### Overview (Vue d'ensemble)

TypeScript, en tant que sur-ensemble typé de JavaScript, apporte des fonctionnalités robustes pour la programmation orientée objet (POO), notamment un support complet pour les classes, les interfaces et l'héritage. Ces concepts permettent aux développeurs de structurer leur code de manière plus organisée, modulaire et maintenable, en particulier dans les applications à grande échelle. La POO en TypeScript vise à faciliter la création de systèmes complexes en encapsulant les données et les comportements associés dans des entités logiques appelées objets. Cela favorise la réutilisabilité du code, la clarté de la conception et la facilité de collaboration au sein des équipes de développement.

### Core Concepts & Terminology (Concepts clés et terminologie)

La POO en TypeScript repose sur plusieurs piliers fondamentaux :

*   **Classes** : Une classe est un modèle ou un plan pour créer des objets. Elle définit un ensemble de propriétés (variables) et de méthodes (fonctions) qui caractérisent un type d'objet. En TypeScript, les classes sont déclarées à l'aide du mot-clé `class`.

    ```typescript
    class Animal {
        name: string;

        constructor(theName: string) {
            this.name = theName;
        }

        move(distanceInMeters: number = 0) {
            console.log(`${this.name} moved ${distanceInMeters}m.`);
        }
    }
    ```

*   **Objets** : Une instance d'une classe. Chaque objet possède ses propres valeurs pour les propriétés définies par la classe.

    ```typescript
    let cat = new Animal("Cat");
    cat.move(10);
    ```

*   **Propriétés** : Les variables qui stockent l'état d'un objet. Elles peuvent être publiques, privées, protégées ou en lecture seule.

*   **Méthodes** : Les fonctions qui définissent le comportement d'un objet. Elles opèrent sur les propriétés de l'objet.

*   **Constructeur** : Une méthode spéciale appelée lors de la création d'une nouvelle instance de classe. Elle est utilisée pour initialiser l'état de l'objet.

*   **Héritage** : Un mécanisme par lequel une classe (classe dérivée ou sous-classe) peut hériter des propriétés et des méthodes d'une autre classe (classe de base ou super-classe). Cela favorise la réutilisabilité et établit une hiérarchie de types.

    ```typescript
    class Snake extends Animal {
        constructor(name: string) {
            super(name);
        }

        move(distanceInMeters = 5) {
            console.log("Slithering...");
            super.move(distanceInMeters);
        }
    }

    class Horse extends Animal {
        constructor(name: string) {
            super(name);
        }

        move(distanceInMeters = 45) {
            console.log("Galloping...");
            super.move(distanceInMeters);
        }
    }

    let sam = new Snake("Sammy the Python");
    let tom: Animal = new Horse("Tommy the Palomino");

    sam.move();
    tom.move(34);
    ```

*   **Interfaces** : En TypeScript, les interfaces sont des contrats qui définissent la structure des objets. Elles peuvent être utilisées pour typer des objets, des paramètres de fonction ou même des classes, garantissant qu'ils respectent une certaine forme. Les interfaces sont particulièrement utiles pour la POO car elles permettent de définir des comportements sans spécifier d'implémentation.

    ```typescript
    interface Shape {
        color: string;
    }

    interface Square extends Shape {
        sideLength: number;
    }

    let square = <Square>{};
    square.color = "blue";
    square.sideLength = 10;
    ```

*   **Encapsulation** : Le principe de regrouper les données (propriétés) et les méthodes qui opèrent sur ces données en une seule unité (la classe), et de restreindre l'accès direct à certaines des propriétés de l'objet. TypeScript prend en charge les modificateurs d'accès (`public`, `private`, `protected`) pour l'encapsulation.

*   **Polymorphisme** : La capacité d'un objet à prendre plusieurs formes. En POO, cela signifie qu'une même méthode peut avoir des implémentations différentes dans des classes différentes, ou qu'une variable peut référencer des objets de différents types qui partagent une interface commune.

*   **Abstraction** : Le processus de masquer les détails d'implémentation complexes et de n'afficher que les fonctionnalités essentielles à l'utilisateur. Les classes abstraites et les interfaces sont des mécanismes clés pour l'abstraction en TypeScript.

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

TypeScript compile les classes en fonctions constructeurs JavaScript et leurs prototypes. Cela signifie que les fonctionnalités de POO de TypeScript sont des abstractions au-dessus du modèle d'héritage prototypal de JavaScript. Le système de types de TypeScript vérifie la conformité des types au moment de la compilation, garantissant que les objets respectent les contrats définis par leurs classes et interfaces.

*   **Vérification de type structurelle** : TypeScript utilise un système de types structurel, également appelé "duck typing". Cela signifie que la compatibilité des types est basée sur la structure des membres, plutôt que sur une déclaration nominale explicite. Si deux types ont la même structure, ils sont considérés comme compatibles.

    ```typescript
    class Point {
        x: number;
        y: number;
    }

    class AnotherPoint {
        x: number;
        y: number;
    }

    let p1: Point = new AnotherPoint(); // Valide en raison de la vérification de type structurelle
    ```

*   **Modificateurs d'accès** :
    *   `public` : Membres accessibles de n'importe où. C'est le modificateur par défaut.
    *   `private` : Membres accessibles uniquement depuis l'intérieur de la classe où ils sont déclarés.
    *   `protected` : Membres accessibles depuis l'intérieur de la classe et depuis les classes dérivées.

    ```typescript
    class Person {
        private name: string;
        protected age: number;

        constructor(name: string, age: number) {
            this.name = name;
            this.age = age;
        }

        public greet() {
            console.log(`Hello, my name is ${this.name}.`);
        }
    }

    class Employee extends Person {
        private department: string;

        constructor(name: string, age: number, department: string) {
            super(name, age);
            this.department = department;
        }

        public getElevatedGreeting() {
            // Erreur : la propriété 'name' est privée et accessible uniquement au sein de la classe 'Person'.
            // console.log(`Hello, my name is ${this.name} and I work in ${this.department}.`);
            console.log(`Hello, I work in ${this.department}.`);
        }
    }

    let employee = new Employee("Alice", 30, "Engineering");
    employee.greet();
    // console.log(employee.name); // Erreur : la propriété 'name' est privée
    ```

*   **Classes abstraites** : Les classes abstraites servent de modèles pour d'autres classes. Elles ne peuvent pas être instanciées directement et peuvent contenir des méthodes abstraites (sans implémentation) qui doivent être implémentées par les classes dérivées. Elles sont utilisées pour définir des contrats communs pour un ensemble de sous-classes.

    ```typescript
    abstract class Department {
        constructor(public name: string) {}

        printName(): void {
            console.log("Department name: " + this.name);
        }

        abstract printMeeting(): void; // Doit être implémentée dans les classes dérivées
    }

    class AccountingDepartment extends Department {
        constructor() {
            super("Accounting and Auditing"); // Constructeur de la classe de base
        }

        printMeeting(): void {
            console.log("The Accounting Department meets each Tuesday at 10am.");
        }

        generateReports(): void {
            console.log("Generating accounting reports...");
        }
    }

    let department: Department; // OK pour créer une référence à un type abstrait
    department = new AccountingDepartment(); // OK pour créer une sous-classe non abstraite
    department.printName();
    department.printMeeting();
    // department.generateReports(); // Erreur : la méthode n'existe pas sur le type abstrait
    ```

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

Le compilateur TypeScript (`tsc`) transforme le code TypeScript (TS) en JavaScript (JS) standard. Les fonctionnalités de POO de TypeScript sont transpilées en équivalents JavaScript qui peuvent être exécutés dans n'importe quel environnement JavaScript. La version cible de JavaScript (`target` dans `tsconfig.json`) influence la manière dont les classes sont transpilées.

*   **Transpilation des classes** : Pour `target: ES5` ou `ES3`, les classes TypeScript sont transpilées en fonctions constructeurs et en manipulations de prototypes. Pour `target: ES6` (ou `ES2015`) et au-delà, les classes sont transpilées en syntaxe de classe ES6 native.

    **Exemple de transpilation (ES5) :**

    Code TypeScript :
    ```typescript
    class Greeter {
        greeting: string;
        constructor(message: string) {
            this.greeting = message;
        }
        greet() {
            return "Hello, " + this.greeting;
        }
    }
    ```

    Code JavaScript transpilé (ES5) :
    ```javascript
    var Greeter = /** @class */ (function () {
        function Greeter(message) {
            this.greeting = message;
        }
        Greeter.prototype.greet = function () {
            return "Hello, " + this.greeting;
        };
        return Greeter;
    }());
    ```

*   **Décorateurs** : Les décorateurs sont une fonctionnalité expérimentale de TypeScript qui permet d'ajouter des annotations et une méta-programmation aux classes, méthodes, accesseurs, propriétés ou paramètres. Ils sont souvent utilisés dans les frameworks comme Angular pour ajouter des fonctionnalités déclaratives.

    ```typescript
    function sealed(constructor: Function) {
        Object.seal(constructor);
        Object.seal(constructor.prototype);
    }

    @sealed
    class BugReport {
        type = "report";
        title: string;

        constructor(t: string) {
            this.title = t;
        }
    }
    ```

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

*   **Utiliser les interfaces pour les contrats** : Préférez les interfaces aux classes abstraites lorsque vous définissez uniquement la forme d'un objet sans aucune implémentation. Les interfaces sont plus légères et favorisent une meilleure séparation des préoccupations.

*   **Composition sur l'héritage** : Bien que l'héritage soit utile, la composition (construire des objets à partir d'autres objets plus petits et plus simples) peut souvent conduire à des conceptions plus flexibles et plus faciles à maintenir. Utilisez l'héritage pour les relations "est un" et la composition pour les relations "a un".

*   **Principes SOLID** : Appliquez les principes SOLID (Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion) pour concevoir des systèmes POO robustes et évolutifs.

*   **Utiliser `readonly` pour l'immuabilité** : Marquez les propriétés qui ne doivent pas être modifiées après l'initialisation avec le modificateur `readonly` pour renforcer l'immuabilité et la prévisibilité du code.

    ```typescript
    class Point3D {
        readonly x: number;
        readonly y: number;
        readonly z: number;

        constructor(x: number, y: number, z: number) {
            this.x = x;
            this.y = y;
            this.z = z;
        }
    }
    ```

*   **Propriétés de paramètres** : Une syntaxe raccourcie pour déclarer et initialiser des propriétés de classe directement dans le constructeur.

    ```typescript
    class Octopus {
        readonly numberOfTentacles: number;
        constructor(readonly name: string) {
            this.numberOfTentacles = 8;
        }
    }

    let dad = new Octopus("Man with the 8 strong legs");
    console.log(dad.name); // Man with the 8 strong legs
    ```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

*   **Abuser de l'héritage** : Un héritage trop profond ou complexe peut rendre le code difficile à comprendre et à maintenir. Privilégiez la composition et les interfaces lorsque c'est approprié.

*   **Ignorer les modificateurs d'accès** : Ne pas utiliser `private` ou `protected` lorsque nécessaire peut exposer l'état interne des objets, rendant le code plus sujet aux erreurs et plus difficile à refactoriser.

*   **Mélanger les préoccupations** : Une classe qui fait trop de choses viole le principe de responsabilité unique. Essayez de garder les classes petites et focalisées sur une seule tâche.

*   **Ne pas utiliser `super()` dans les constructeurs des classes dérivées** : Si une classe dérivée a un constructeur, elle doit appeler `super()` avant d'accéder à `this`. Oublier cela entraînera des erreurs de compilation.

*   **Problèmes de `this` en JavaScript** : Bien que TypeScript aide à atténuer certains de ces problèmes avec les fonctions fléchées, il est crucial de comprendre comment `this` fonctionne en JavaScript, surtout lors de l'utilisation de callbacks ou de fonctions passées en argument.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

La POO en TypeScript est largement utilisée dans le développement d'applications d'entreprise, de frameworks et de bibliothèques. Elle est particulièrement bénéfique pour :

*   **Applications front-end complexes** : Des frameworks comme Angular sont fortement basés sur la POO avec TypeScript, utilisant des classes pour les composants, les services et les modules.
*   **Applications back-end avec Node.js** : Des frameworks comme NestJS exploitent pleinement les fonctionnalités de POO de TypeScript pour construire des architectures modulaires et évolutives.
*   **Bibliothèques et SDK** : La POO permet de créer des API claires et cohérentes pour les bibliothèques, facilitant leur utilisation et leur maintenance.
*   **Microservices** : La structuration du code en classes et modules aide à gérer la complexité des architectures de microservices.

**Recommandations pour l'entreprise** :

*   **Adopter une convention de nommage cohérente** : Suivre des standards comme PascalCase pour les noms de classes et camelCase pour les propriétés et méthodes.
*   **Documentation** : Documenter clairement les classes, interfaces et leurs membres à l'aide de JSDoc pour améliorer la maintenabilité et la collaboration.
*   **Tests unitaires** : Écrire des tests unitaires robustes pour les classes afin de garantir leur comportement correct et de faciliter les refactorisations.
*   **Révision de code** : Mettre en place des processus de révision de code pour s'assurer que les principes de POO et les bonnes pratiques sont respectés.

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

*   **Performance** : La transpilation de TypeScript en JavaScript n'introduit généralement pas de surcharge de performance significative à l'exécution. Les optimisations sont principalement au niveau du temps de compilation et de la vérification des types. Cependant, une conception POO excessivement complexe (par exemple, des hiérarchies d'héritage très profondes) peut indirectement affecter la performance en rendant le code plus difficile à optimiser par les moteurs JavaScript.

*   **Maintenabilité** : La POO bien conçue en TypeScript améliore considérablement la maintenabilité :
    *   **Modularité** : Les classes encapsulent les fonctionnalités, ce qui rend les modules plus indépendants et plus faciles à gérer.
    *   **Réutilisabilité** : L'héritage et la composition permettent de réutiliser le code, réduisant la duplication.
    *   **Clarté** : Les types statiques et les interfaces fournissent une documentation implicite et aident à comprendre l'intention du code.
    *   **Évolutivité** : Les principes de POO comme l'ouverture/fermeture facilitent l'ajout de nouvelles fonctionnalités sans modifier le code existant.

### Official References (Références officielles)

*   [Classes · TypeScript](https://www.typescriptlang.org/docs/handbook/2/classes.html)
*   [Interfaces · TypeScript](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#interfaces)
*   [Handbook · TypeScript](https://www.typescriptlang.org/docs/handbook/intro.html)
*   [Decorators · TypeScript](https://www.typescriptlang.org/docs/handbook/decorators.html)
