# TypeScript
## Conditional Types

### Overview (Vue d'ensemble)
Les **types conditionnels** en TypeScript sont un mécanisme puissant qui permet de définir des types dont la forme dépend d'une condition. Similaires aux expressions conditionnelles en JavaScript (`condition ? trueExpression : falseExpression`), les types conditionnels permettent de choisir un type parmi deux en fonction de la relation entre deux autres types. Cette fonctionnalité est introduite avec TypeScript 2.8 et est essentielle pour créer des bibliothèques de types avancées et des inférences de type complexes.

L'objectif principal des types conditionnels est de rendre le système de types plus flexible et expressif, permettant aux développeurs de modéliser des scénarios où le type d'une variable ou d'une propriété peut varier en fonction de certains critères. Ils sont particulièrement utiles pour la surcharge de fonctions, la création de types utilitaires génériques et l'inférence de types à partir de signatures de fonctions ou de propriétés d'objets.

### Core Concepts & Terminology (Concepts clés et terminologie)
Le concept fondamental des types conditionnels repose sur la syntaxe `T extends U ? X : Y`. Ici :
- `T` est le type que l'on teste.
- `U` est le type contre lequel `T` est testé.
- `extends` est l'opérateur de vérification de sous-type. Si `T` est assignable à `U` (c'est-à-dire si `T` étend `U`), la condition est vraie.
- `X` est le type résultant si la condition est vraie.
- `Y` est le type résultant si la condition est fausse.

Un terme clé associé aux types conditionnels est l'**inférence de type** avec le mot-clé `infer`. `infer` permet de capturer un type dans la partie `extends` d'un type conditionnel et de l'utiliser dans la partie `true` du type conditionnel. Cela est extrêmement utile pour extraire des types de composants existants, comme le type de retour d'une fonction ou les types d'éléments d'un tableau.

| Terme | Description |
|---|---|
| `T extends U ? X : Y` | La syntaxe de base d'un type conditionnel. |
| `infer` | Mot-clé utilisé pour inférer un type dans la partie conditionnelle. |
| Vérification de sous-type | Le processus par lequel TypeScript détermine si un type est assignable à un autre. |

### Internal Mechanics & Type System Behavior (Mécanismes internes et comportement du système de types)
Le compilateur TypeScript évalue les types conditionnels en résolvant d'abord la clause `extends`. Si `T` peut être assigné à `U`, le type résultant est `X` ; sinon, c'est `Y`. Cette évaluation se fait de manière paresseuse, ce qui signifie que les branches `X` et `Y` ne sont évaluées que si elles sont choisies.

Un aspect crucial est la **distributivité** des types conditionnels. Lorsque le type `T` dans `T extends U ? X : Y` est un type union (par exemple, `A | B`), le type conditionnel est distribué sur les membres de l'union. Cela signifie que le type conditionnel est appliqué à chaque membre de l'union individuellement, et le résultat est une union des types résultants. Par exemple, `(A | B) extends U ? X : Y` devient `(A extends U ? X : Y) | (B extends U ? X : Y)`.

```typescript
type ToArray<T> = T extends any ? T[] : never;

type StrArrOrNumArr = ToArray<string | number>;
// Équivaut à: (string extends any ? string[] : never) | (number extends any ? number[] : never)
// Résout en: string[] | number[]
```

Cependant, la distributivité peut être désactivée en enveloppant le type `T` dans un tuple : `[T] extends [U] ? X : Y`. Cela est utile lorsque vous souhaitez traiter l'union comme un tout plutôt que de la distribuer.

### Compiler Behavior & Syntax (Comportement du compilateur et syntaxe)
La syntaxe des types conditionnels est simple, mais leur utilisation peut devenir complexe avec l'inférence. Le compilateur TypeScript analyse la clause `extends` pour déterminer le chemin à prendre. L'opérateur `infer` est une partie intégrante de cette syntaxe, permettant de capturer des types pour une utilisation ultérieure.

```typescript
// Exemple simple de type conditionnel
type IsString<T> = T extends string ? true : false;

type A = IsString<string>; // type A = true
type B = IsString<number>; // type B = false

// Utilisation de 'infer' pour extraire le type de retour d'une fonction
type ReturnType<T> = T extends (...args: any[]) => infer R ? R : any;

function greet(): string { return "Hello"; }
function add(a: number, b: number): number { return a + b; }

type GreetReturnType = ReturnType<typeof greet>; // type GreetReturnType = string
type AddReturnType = ReturnType<typeof add>;     // type AddReturnType = number
```

### Best Practices & Advanced Techniques (Bonnes pratiques et techniques avancées)
1.  **Lisibilité et Simplicité** : Bien que les types conditionnels puissent être complexes, efforcez-vous de les garder aussi lisibles que possible. Décomposez les types complexes en types plus petits et réutilisables.
2.  **Utilisation de `infer` avec parcimonie** : `infer` est puissant, mais son utilisation excessive peut rendre les types difficiles à comprendre. Utilisez-le lorsque vous avez besoin d'extraire des types spécifiques de structures existantes.
3.  **Désactiver la distributivité si nécessaire** : Si vous travaillez avec des types union et que vous ne voulez pas que le type conditionnel soit distribué, utilisez la syntaxe `[T] extends [U] ? X : Y`.
4.  **Types utilitaires personnalisés** : Créez vos propres types utilitaires basés sur des types conditionnels pour résoudre des problèmes spécifiques à votre domaine. Par exemple, un type `NonNullable<T>` personnalisé si vous ne voulez pas utiliser celui de TypeScript.

```typescript
// Exemple de type utilitaire personnalisé avec infer
type ElementType<T> = T extends (infer U)[] ? U : T;

type NumArrayElement = ElementType<number[]>; // type NumArrayElement = number
type StringElement = ElementType<string>;   // type StringElement = string

// Exemple de désactivation de la distributivité
type Boxed<T> = [T] extends [string | number] ? { value: T } : never;

type TestBoxed = Boxed<string | number>; // type TestBoxed = { value: string | number; }
// Sans les crochets, le résultat serait { value: string } | { value: number }
```

### Common Mistakes & How to Avoid Them (Erreurs courantes et comment les éviter)
1.  **Oublier la distributivité** : Attendre un comportement non distribué avec des types union alors que la distributivité est active. **Solution** : Utilisez `[T] extends [U]` pour désactiver la distributivité si ce n'est pas le comportement souhaité.
2.  **Mauvaise utilisation de `infer`** : Tenter d'utiliser `infer` en dehors de la partie `extends` d'un type conditionnel. **Solution** : `infer` ne peut être utilisé que dans la clause `extends` d'un type conditionnel.
3.  **Conditions trop génériques** : Créer des types conditionnels qui sont toujours vrais ou toujours faux en raison de conditions trop larges (par exemple, `T extends any`). **Solution** : Soyez précis avec vos conditions pour qu'elles reflètent la logique métier.
4.  **Types récursifs infinis** : Créer des types conditionnels qui se référencent mutuellement sans condition de sortie, entraînant des erreurs de profondeur de récursion. **Solution** : Assurez-vous que vos types récursifs ont toujours une condition de base pour terminer la récursion.

### Real-World Usage & Enterprise Recommendations (Cas d'usage réels et recommandations pour l'entreprise)
Les types conditionnels sont largement utilisés dans les bibliothèques populaires et les frameworks pour améliorer la flexibilité et la sécurité des types. Voici quelques cas d'usage concrets :

*   **Bibliothèques de composants UI** : Définir des props de composants qui changent en fonction d'autres props. Par exemple, un composant `Button` dont les props varient si `href` est présent (bouton lien) ou non (bouton standard).
*   **API REST et ORM** : Inférer les types de retour des requêtes en fonction des paramètres d'entrée, ou générer des types de modèles de base de données.
*   **Redux/Vuex Stores** : Créer des types d'actions et de sélecteurs fortement typés qui s'adaptent dynamiquement au contenu du store.
*   **Types utilitaires avancés** : Implémenter des types comme `DeepPartial<T>`, `Mutable<T>`, ou `Omit<T, K>` qui manipulent la structure des types de manière complexe.

**Recommandations pour l'entreprise** :
-   **Documentation** : Documentez clairement les types conditionnels complexes, surtout s'ils sont exposés dans une API publique.
-   **Tests unitaires** : Testez rigoureusement les types conditionnels pour vous assurer qu'ils se comportent comme prévu dans tous les scénarios.
-   **Révision de code** : Incluez les types conditionnels dans les révisions de code pour s'assurer de leur clarté et de leur exactitude.

### Performance & Maintainability Considerations (Considérations de performance et de maintenabilité)
Bien que puissants, les types conditionnels peuvent avoir un impact sur la performance du compilateur si ils sont utilisés de manière excessive ou dans des structures très complexes. Chaque évaluation de type conditionnel ajoute à la charge de travail du compilateur.

*   **Profondeur de récursion** : Les types conditionnels récursifs peuvent atteindre la limite de profondeur de récursion du compilateur, entraînant des erreurs. Optimisez vos types pour éviter les récursions profondes inutiles.
*   **Complexité des inférences** : Des inférences `infer` trop complexes peuvent ralentir le processus de vérification de type. Simplifiez autant que possible.
*   **Maintenabilité** : Des types conditionnels bien nommés et bien structurés sont plus faciles à maintenir. Évitez les types anonymes complexes et préférez les alias de type pour la clarté.

### Official References (Références officielles)
-   [TypeScript Handbook - Conditional Types](https://www.typescriptlang.org/docs/handbook/2/conditional-types.html)
-   [TypeScript 2.8 Release Notes - Conditional Types](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-8.html#conditional-types)
-   [TypeScript Deep Dive - Conditional Types](https://basarat.gitbook.io/typescript/type-system/conditional-types)
