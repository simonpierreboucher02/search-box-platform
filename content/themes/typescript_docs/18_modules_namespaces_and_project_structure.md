# TypeScript
## Modules, Namespaces, and Project Structure

### Overview (Vue d'ensemble)

TypeScript, en tant que sur-ensemble de JavaScript, offre des mécanismes robustes pour organiser le code, améliorer la maintenabilité et faciliter la collaboration sur des projets de grande envergure. Les **modules** et les **namespaces** sont les deux principales approches pour structurer le code en TypeScript, chacune ayant ses propres cas d'utilisation et implications. Alors que les namespaces étaient la méthode privilégiée pour l'organisation du code dans les versions antérieures de TypeScript, les modules sont devenus la norme moderne, alignée sur l'évolution d'ECMAScript. La compréhension de ces concepts est fondamentale pour construire des applications TypeScript évolutives et bien structurées.

La structure d'un projet TypeScript ne se limite pas à l'utilisation de modules ou de namespaces. Elle englobe également la manière dont les fichiers sont organisés, comment les dépendances sont gérées, et comment le compilateur TypeScript (`tsc`) est configuré pour transformer le code source en JavaScript exécutable. Une bonne structure de projet est essentielle pour la clarté, la testabilité et la facilité de déploiement.

### Core Concepts & Terminology (Concepts clés et terminologie)

#### Modules

Les **modules** en TypeScript sont basés sur la spécification des modules ECMAScript (ES Modules). Chaque fichier `.ts` est considéré comme un module distinct s'il contient au moins une instruction `import` ou `export` de niveau supérieur. Les modules permettent d'encapsuler des variables, des fonctions, des classes et des interfaces, les rendant privées au module par défaut et les exposant explicitement via l'instruction `export`. Cela favorise l'isolation du code et réduit les conflits de noms globaux.

**Importation et Exportation :**

*   **`export`** : Utilisé pour rendre des éléments (variables, fonctions, classes, types, interfaces) disponibles en dehors du module.
    ```typescript
    // math.ts
    export const PI = 3.14159;
    export function add(x: number, y: number): number {
        return x + y;
    }
    export class Calculator {
        // ...
    }
    ```

*   **`import`** : Utilisé pour accéder aux éléments exportés par d'autres modules.
    ```typescript
    // app.ts
    import { PI, add } from './math';
    import * as MathUtils from './math'; // Importation de tout le module

    console.log(PI); // 3.14159
    console.log(add(2, 3)); // 5
    console.log(MathUtils.add(5, 5)); // 10
    ```

*   **`export default`** : Permet d'exporter une seule entité par défaut d'un module. Cela simplifie l'importation car l'importateur peut choisir n'importe quel nom pour l'entité importée.
    ```typescript
    // logger.ts
    class Logger {
        log(message: string) {
            console.log(message);
        }
    }
    export default Logger;
    ```
    ```typescript
    // app.ts
    import MyLogger from './logger';
    const logger = new MyLogger();
    logger.log('Hello from default logger');
    ```

#### Namespaces (Espaces de noms)

Les **namespaces** (anciennement appelés "modules internes") sont une façon d'organiser le code dans un scope global. Ils sont principalement utilisés pour regrouper des fonctionnalités liées et éviter les collisions de noms dans l'espace global. Contrairement aux modules, les namespaces ne créent pas de fichiers séparés pour chaque entité et sont compilés en un seul fichier JavaScript par défaut, ou en plusieurs fichiers si des options de compilation spécifiques sont utilisées.

**Déclaration et Utilisation :**

*   **`namespace`** : Utilisé pour définir un espace de noms.
    ```typescript
    // validation.ts
    namespace Validation {
        export interface StringValidator {
            isAcceptable(s: string): boolean;
        }

        const lettersRegexp = /^[A-Za-z]+$/;
        export class LettersOnlyValidator implements StringValidator {
            isAcceptable(s: string) {
                return lettersRegexp.test(s);
            }
        }
    }
    ```

*   **`/// <reference />`** : Utilisé pour inclure des fichiers de namespace dans d'autres fichiers de namespace ou dans le fichier principal. C'est une directive spécifique à TypeScript.
    ```typescript
    // app.ts
    /// <reference path="./validation.ts" />

    let validator = new Validation.LettersOnlyValidator();
    console.log(validator.isAcceptable('abc')); // true
    ```

#### Comparaison Modules vs Namespaces

Le tableau suivant résume les différences clés entre les modules et les namespaces :

| Caractéristique         | Modules (ES Modules)                                   | Namespaces (Internal Modules)                                |
| :---------------------- | :----------------------------------------------------- | :----------------------------------------------------------- |
| **Portée**              | Fichier-basée (chaque fichier est un module)           | Globale (étendue via `namespace` et `/// <reference />`)     |
| **Encapsulation**       | Forte, via `import`/`export`                           | Faible, via `export` dans le namespace                       |
| **Dépendances**         | Gérées par les instructions `import`                   | Gérées par les directives `/// <reference />`                |
| **Compilation**         | Génère des fichiers JS séparés (par défaut)            | Peut générer un seul fichier JS ou plusieurs (avec `--outFile`) |
| **Standard**            | Standard ECMAScript moderne                             | Spécifique à TypeScript, déprécié en faveur des modules      |
| **Cas d'usage**         | Applications modernes, bibliothèques, frameworks       | Anciens projets, petites applications sans système de modules |
| **Gestion des noms**    | Évite les collisions de noms globaux                   | Peut entraîner des collisions si les noms de namespace ne sont pas uniques |

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)

#### Résolution des Modules

TypeScript doit déterminer quel fichier correspond à un chemin d'importation donné. Ce processus est appelé **résolution des modules**. Il existe plusieurs stratégies de résolution, les plus courantes étant `Node` et `Classic`.

*   **`Node`** : Simule la stratégie de résolution de modules de Node.js. Il recherche les modules dans les dossiers `node_modules` et gère les fichiers `package.json`.
*   **`Classic`** : Une stratégie plus simple, utilisée par défaut si `module` n'est pas `CommonJS`. Elle résout les chemins relatifs et absolus de manière linéaire.

La stratégie de résolution est configurée via l'option `moduleResolution` dans `tsconfig.json`.

#### Déclarations de Types (`.d.ts`)

Lorsque vous utilisez des bibliothèques JavaScript existantes dans un projet TypeScript, vous avez besoin de fichiers de déclaration de types (`.d.ts`) pour fournir des informations de type au compilateur TypeScript. Ces fichiers décrivent la forme des API JavaScript sans contenir d'implémentation de code.

*   **`declare`** : Le mot-clé `declare` est utilisé pour informer le compilateur TypeScript de l'existence d'une variable, d'une fonction, d'une classe ou d'un module qui est défini ailleurs (généralement en JavaScript).
    ```typescript
    // my-library.d.ts
    declare module 'my-library' {
        export function doSomething(arg: string): void;
        export const version: string;
    }
    ```

*   **`@types`** : De nombreuses bibliothèques JavaScript populaires ont leurs fichiers de déclaration de types disponibles via le package `@types` sur npm (par exemple, `@types/react`, `@types/lodash`).

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)

Le fichier `tsconfig.json` est le cœur de la configuration d'un projet TypeScript. Il spécifie les fichiers racines et les options du compilateur nécessaires pour compiler le projet. Voici quelques options clés liées aux modules et à la structure du projet :

*   **`target`** : Spécifie la version ECMAScript cible pour le code JavaScript émis (par exemple, `ES5`, `ES2015`, `ESNext`). Cela affecte la syntaxe générée pour les modules.
*   **`module`** : Spécifie le système de modules à utiliser dans le code JavaScript émis (par exemple, `CommonJS`, `ES2015`, `UMD`, `AMD`, `System`).
*   **`rootDir`** : Spécifie le répertoire racine des fichiers d'entrée TypeScript.
*   **`outDir`** : Spécifie le répertoire où les fichiers JavaScript compilés seront émis.
*   **`baseUrl`** et **`paths`** : Utilisés pour configurer la résolution des modules pour les chemins non relatifs, ce qui est utile pour les alias de modules.
    ```json
    // tsconfig.json
    {
      "compilerOptions": {
        "baseUrl": ".",
        "paths": {
          "@app/*": ["src/app/*"],
          "@utils/*": ["src/utils/*"]
        }
      }
    }
    ```
    ```typescript
    // app.ts
    import { someUtility } from '@utils/helpers';
    ```

*   **`declaration`** : Si `true`, génère des fichiers `.d.ts` pour chaque fichier TypeScript compilé, ce qui est crucial pour les bibliothèques.
*   **`composite`** : Active le mode de compilation composite, permettant à un projet TypeScript de dépendre d'autres projets TypeScript. Utile pour les monorepos.

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)

#### Utilisation des Modules ES

*   **Privilégier les modules ES** : Pour les nouveaux projets, utilisez toujours les modules ES (`import`/`export`) plutôt que les namespaces. Ils sont le standard moderne et offrent une meilleure encapsulation et une meilleure compatibilité avec l'écosystème JavaScript.
*   **Imports absolus et alias** : Utilisez `baseUrl` et `paths` dans `tsconfig.json` pour créer des alias d'importation. Cela rend les chemins d'importation plus courts, plus lisibles et plus faciles à refactoriser, surtout dans les projets profonds.
*   **Réexportation (`Barrel Files`)** : Créez des fichiers "barrel" (par exemple, `index.ts` dans un répertoire) pour réexporter plusieurs modules d'un répertoire. Cela simplifie les importations pour les consommateurs du module.
    ```typescript
    // components/button/index.ts
    export * from './Button';
    export * from './Button.types';
    ```
    ```typescript
    // app.ts
    import { Button, ButtonProps } from './components/button';
    ```

#### Organisation des Fichiers et Répertoires

*   **Structure par fonctionnalité ou par domaine** : Organisez votre code en regroupant les fichiers liés à une fonctionnalité ou un domaine spécifique. Par exemple, un dossier `users` pourrait contenir `user.model.ts`, `user.service.ts`, `user.controller.ts`.
*   **Cohérence des noms de fichiers** : Adoptez une convention de nommage cohérente (par exemple, `kebab-case` pour les noms de fichiers, `PascalCase` pour les classes/interfaces).
*   **Séparation des préoccupations** : Assurez-vous que chaque module ou fichier a une responsabilité unique et bien définie (principe de responsabilité unique).

#### Monorepos avec TypeScript

Les monorepos, où plusieurs projets sont gérés dans un seul dépôt Git, bénéficient grandement des fonctionnalités de projet composite de TypeScript. En configurant `composite: true` et `references` dans les `tsconfig.json` des sous-projets, le compilateur peut comprendre les dépendances entre eux, permettant des compilations incrémentielles plus rapides et une meilleure gestion des types.

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)

*   **Mélanger Modules et Namespaces** : Évitez d'utiliser les deux approches dans le même projet, surtout pour la même fonctionnalité. Cela peut entraîner de la confusion et des problèmes de résolution. Choisissez l'une ou l'autre, de préférence les modules.
*   **Chemins d'importation relatifs excessifs** : Des chemins comme `../../../components/button` sont difficiles à lire et à maintenir. Utilisez `baseUrl` et `paths` pour des imports absolus.
*   **Dépendances circulaires** : Une dépendance circulaire se produit lorsque le module A importe le module B, qui à son tour importe le module A. Cela peut entraîner des problèmes d'exécution et des difficultés de test. Utilisez des outils d'analyse statique ou refactorisez le code pour briser ces cycles.
*   **Oublier les fichiers `.d.ts` pour les bibliothèques JS** : Sans les déclarations de types, TypeScript ne peut pas fournir de vérification de type pour le code JavaScript externe, ce qui annule une partie de l'avantage de TypeScript. Utilisez `@types` ou créez vos propres fichiers `.d.ts`.
*   **Mauvaise configuration de `tsconfig.json`** : Une configuration incorrecte des options `module`, `target`, `moduleResolution` peut entraîner des erreurs de compilation ou un code JavaScript généré non optimal. Comprenez bien chaque option et ses implications.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)

Dans les environnements d'entreprise, la structure de projet TypeScript est cruciale pour la scalabilité, la maintenabilité et la collaboration. Voici quelques recommandations :

*   **Adopter une architecture modulaire** : Décomposez les applications en modules logiques et bien définis. Chaque module devrait avoir une API claire et des responsabilités limitées.
*   **Utiliser des monorepos pour les grandes organisations** : Les monorepos, gérés avec des outils comme Nx ou Lerna, permettent de partager facilement du code entre différentes applications et bibliothèques au sein de la même organisation, tout en bénéficiant des compilations incrémentielles de TypeScript.
*   **Standardiser les conventions** : Établissez des conventions de nommage, de structure de répertoires et de style de code pour l'ensemble de l'équipe. Des outils comme ESLint et Prettier peuvent aider à appliquer ces conventions.
*   **Intégration continue et déploiement continu (CI/CD)** : Assurez-vous que le processus de build TypeScript est intégré dans votre pipeline CI/CD pour garantir que le code est toujours compilable et que les tests sont exécutés.
*   **Documentation interne** : Maintenez une documentation claire sur la structure du projet, les conventions et les décisions architecturales pour faciliter l'intégration des nouveaux membres de l'équipe.

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)

#### Performance

*   **Compilation incrémentielle** : Utilisez l'option `incremental: true` dans `tsconfig.json` et le mode `watch` du compilateur (`tsc --watch`) pour des recompilations plus rapides pendant le développement.
*   **`skipLibCheck`** : Activez `skipLibCheck: true` dans `tsconfig.json` pour ignorer la vérification de type des fichiers de déclaration de bibliothèque. Cela peut accélérer la compilation, mais doit être utilisé avec prudence car cela peut masquer des problèmes de type dans les bibliothèques.
*   **Optimisation des bundles** : Utilisez des bundlers comme Webpack, Rollup ou esbuild pour optimiser la taille des bundles JavaScript finaux, en particulier pour les applications web. Ces outils peuvent effectuer des opérations comme le "tree-shaking" pour éliminer le code inutilisé.

#### Maintenabilité

*   **Tests unitaires et d'intégration** : Une bonne structure de modules facilite l'écriture de tests. Chaque module devrait être testable indépendamment.
*   **Réduction de la complexité cyclomatique** : Évitez les dépendances circulaires et les modules trop grands ou trop complexes. Des modules plus petits et plus ciblés sont plus faciles à comprendre et à maintenir.
*   **Clarté du code** : Utilisez des noms significatifs pour les modules, les fichiers et les exportations. Un code bien organisé est auto-documenté.

### Official References (Références officielles)

*   [Modules TypeScript](https://www.typescriptlang.org/docs/handbook/modules.html)
*   [Namespaces TypeScript](https://www.typescriptlang.org/docs/handbook/namespaces.html)
*   [tsconfig.json](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html)
*   [Déclarations de types](https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html)
*   [Monorepos avec TypeScript](https://www.typescriptlang.org/docs/handbook/project-references.html)
