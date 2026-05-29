# React
## React Compiler and Modern Optimization

L'optimisation des performances de rendu a longtemps été l'un des aspects les plus complexes et les plus fastidieux du développement d'applications React. Historiquement, pour éviter des re-rendus inutiles de composants enfants, les développeurs devaient utiliser manuellement des outils de mémoïsation comme `React.memo`, `useMemo` et `useCallback` [1].

**React 19** introduit un changement de paradigme historique avec le **React Compiler** (auparavant connu sous le nom de projet *React Forget*) [2]. Ce compilateur de build-time automatise entièrement l'optimisation des performances, libérant les développeurs de la charge mentale de la mémoïsation manuelle [2]. Cette documentation explore en profondeur le fonctionnement du compilateur, les règles à respecter pour en bénéficier, et les nouvelles stratégies d'optimisation modernes.

---

### 1. Pourquoi le React Compiler ?

Pour comprendre l'intérêt du compilateur, il faut analyser le comportement de rendu par défaut de React : **lorsqu'un composant parent se re-rend, tous ses composants enfants se re-rendent également**, même si leurs props n'ont pas changé.

#### Le problème de la mémoïsation manuelle (Avant React 19)
Pour éviter ce gaspillage de ressources CPU, les développeurs devaient écrire un code complexe et verbeux :

```js
// ❌ Avant React 19 : Mémoïsation manuelle verbeuse et fragile
const ExpensiveChild = React.memo(({ data, onAction }) => {
  const processed = useMemo(() => heavyCalculation(data), [data]);
  const handleClick = useCallback(() => onAction(processed), [onAction, processed]);
  return <button onClick={handleClick}>Exécuter</button>;
});
```

Cette approche présentait trois inconvénients majeurs :
1.  **Surcharge de code (Boilerplate) :** Le code devenait difficile à lire et à maintenir.
2.  **Fragilité :** Un simple oubli dans le tableau de dépendances de `useCallback` ou `useMemo` pouvait provoquer des bugs majeurs de données périmées ou briser totalement l'optimisation.
3.  **Charge mentale :** Le développeur devait constamment se demander s'il était nécessaire d'optimiser chaque composant.

---

### 2. Comment Fonctionne le React Compiler ?

Le **React Compiler** est un outil de build-time (intégré sous forme de plugin Babel, Vite, ou intégré nativement dans Next.js) qui analyse l'arbre de syntaxe abstraite (AST) de votre code JavaScript standard et y injecte automatiquement des instructions de mémoïsation fine au niveau du bytecode généré [2].

```
[ Code JavaScript Standard Propre ] ---> [ React Compiler (Build) ] ---> [ Code Optimisé Automatiquement ]
                                                                          - useMemo / useCallback implicites
                                                                          - Mémoïsation fine du JSX
```

Avec le compilateur, vous écrivez simplement du JavaScript standard, sans aucun Hook de performance :

```js
//  Avec React 19 + React Compiler : Code standard, performance maximale garantie !
function ExpensiveChild({ data, onAction }) {
  const processed = heavyCalculation(data);
  const handleClick = () => onAction(processed);
  return <button onClick={handleClick}>Exécuter</button>;
}
```

#### Quelle est la granularité de l'optimisation ?
Contrairement à `React.memo` qui compare l'intégralité des props d'un composant, le compilateur applique une **mémoïsation à granularité fine** [2]. Il est capable d'optimiser des expressions JSX individuelles à l'intérieur d'un composant. Si seule une petite partie du JSX dépend d'une variable modifiée, le compilateur veillera à ce que seules les lignes de DOM correspondantes soient recalculées, un comportement proche de la réactivité fine (fine-grained reactivity).

---

### 3. Les Règles de React : La Condition d'Optimisation

Le compilateur de React 19 est extrêmement intelligent, mais il repose sur une hypothèse fondamentale : **votre code doit respecter scrupuleusement les Règles de React** [3].

Si un composant viole ces règles, le compilateur désactivera silencieusement l'optimisation pour ce composant spécifique afin de garantir la sécurité de l'application, tout en continuant à optimiser le reste de la base de code [2].

#### Règle 1 : Les composants doivent être des fonctions pures
Un composant ne doit jamais modifier des variables globales, des objets mutables externes ou ses propres props pendant la phase de rendu [4].

```js
// ❌ Viole la pureté (Désactive le compilateur pour ce composant)
let renderCount = 0;
function BadComponent() {
  renderCount++; // Mutation d'une variable globale pendant le rendu !
  return <div>Rendu {renderCount}</div>;
}
```

#### Règle 2 : L'état doit être traité comme immutable
Ne modifiez jamais directement les propriétés d'un objet stocké dans l'état ou reçu en prop. Utilisez toujours les fonctions de copie et de mise à jour [4].

```js
// ❌ Mutation directe (Brise le suivi du compilateur)
const [user, setUser] = useState({ name: 'Alice' });
user.name = 'Bob'; // Mutation directe !
```

---

### 4. Adopter le React Compiler en Entreprise

Pour intégrer le compilateur dans un projet de production existant, l'équipe de React recommande une approche d'adoption progressive [2] :

1.  **Exécuter l'outil de diagnostic :** Utilisez la commande `npx react-compiler-healthcheck` pour analyser la conformité de votre base de code actuelle avec les Règles de React.
2.  **Activer le mode strict (Strict Mode) :** Assurez-vous que votre application est enveloppée dans `<StrictMode>` en développement pour détecter rapidement les violations de pureté.
3.  **Utiliser la directive d'échappement si nécessaire :** Si un composant historique complexe comporte des mutations volontaires difficiles à refactoriser à court terme, vous pouvez utiliser la directive `"use no memo"` au tout début du fichier pour indiquer au compilateur d'ignorer ce composant spécifique [5].

---

### 5. Références

*   [1] [useMemo et optimisation manuelle - Documentation officielle](https://react.dev/reference/react/useMemo)
*   [2] [Introduction au React Compiler](https://react.dev/learn/react-compiler/introduction)
*   [3] [Les Règles de React](https://react.dev/reference/rules)
*   [4] [Garder les composants purs](https://react.dev/learn/keeping-components-pure)
*   [5] [Désactiver le compilateur avec "use no memo"](https://stackoverflow.com/questions/79803381/how-to-prevent-react-compiler-automatic-memoization-for-intentionally-volatile-c)
