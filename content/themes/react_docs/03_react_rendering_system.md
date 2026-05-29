# React
## React Rendering System

Le système de rendu de React est l'un des moteurs les plus sophistiqués du développement d'applications web modernes. Contrairement aux approches basées sur le rafraîchissement global de la page ou la manipulation directe du DOM, React utilise un pipeline de rendu hautement optimisé, orchestré par le **Virtual DOM** et l'architecture **Fiber** [1].

Cette documentation explore en profondeur le fonctionnement interne du système de rendu de React, la distinction cruciale entre le rendu (Render) et l'application des changements (Commit), et comment **React 19** optimise ce processus grâce au nouveau compilateur et au pré-chargement de ressources.

---

### 1. Le Virtual DOM et la Réconciliation

Le DOM (Document Object Model) réel est une structure de données arborescente représentant la page web. Manipuler directement le DOM est une opération extrêmement coûteuse en termes de performances pour le navigateur, car elle déclenche des phases de calcul de mise en page (Reflow) et de dessin (Repaint).

Pour pallier ce problème, React utilise le **Virtual DOM** : une représentation légère en mémoire du DOM réel sous forme d'objets JavaScript.

```
+--------------------------------------------------------+
|                      Nouvel État                       |
+--------------------------------------------------------+
                           |
                           v
+--------------------------------------------------------+
|              Génération du Nouveau VDOM                |
|  (Appels des fonctions de composants pour avoir du JSX)|
+--------------------------------------------------------+
                           |
                           v
+--------------------------------------------------------+
|               Algorithme de Diffing                    |
|       (Comparaison de l'ancien et du nouveau VDOM)     |
+--------------------------------------------------------+
                           |
                           v
+--------------------------------------------------------+
|            Application Minimale au DOM Réel            |
+--------------------------------------------------------+
```

#### L'Algorithme de Diffing
Lorsque l'état d'un composant change, React génère un nouvel arbre de Virtual DOM. Il le compare ensuite à l'ancien arbre en utilisant un algorithme heuristique de comparaison (diffing) basé sur deux hypothèses simplificatrices qui réduisent la complexité algorithmique de $O(n^3)$ à $O(n)$ [2] :

1.  **Deux éléments de types différents produiront des arbres différents.** Si un élément `<div>` est remplacé par un `<p>`, React détruit entièrement l'ancien arbre et reconstruit le nouveau à partir de zéro.
2.  **Le développeur peut fournir une prop `key` stable pour indiquer quels éléments enfants sont stables à travers différents rendus.** Cela est particulièrement crucial lors du rendu de listes.

---

### 2. Le Pipeline de Rendu : "Render" vs "Commit"

Une source fréquente de confusion pour les développeurs est l'assimilation du "rendu" à la mise à jour visuelle de l'écran. En réalité, le système de rendu de React sépare strictement ces étapes en deux phases distinctes [3] :

```
[ Événement / Changement d'état ]
               |
               v
+-----------------------------------------+
|             Phase 1: RENDER             |  <--- Pure, asynchrone, interruptible.
|  - Appels des composants                |       Calcule les différences en mémoire.
|  - Génération du Virtual DOM            |
|  - Algorithme de réconciliation         |
+-----------------------------------------+
               |
               v
+-----------------------------------------+
|             Phase 2: COMMIT             |  <--- Synchrone, ininterruptible.
|  - Application des changements au DOM   |       Modifie physiquement le DOM réel.
+-----------------------------------------+
               |
               v
[ Le navigateur redessine l'écran (Paint) ]
```

#### Phase 1 : Render (Rendu)
Durant cette phase, React appelle les fonctions de vos composants pour déterminer ce qui doit être affiché.
*   **Pureté :** Cette phase doit être totalement exempte d'effets de bord. Aucun composant ne doit modifier l'état d'autres composants ou interagir avec le DOM réel.
*   **Interruptibilité :** Grâce au moteur Concurrent de React, cette phase peut être mise en pause, annulée ou planifiée en tâche de fond si une tâche de plus haute priorité (comme une saisie clavier de l'utilisateur) survient [3].

#### Phase 2 : Commit (Validation)
Une fois les différences calculées, React passe à la phase de Commit.
*   **Action :** React applique physiquement les modifications minimales requises au DOM réel (en utilisant des méthodes comme `appendChild` ou `removeChild`).
*   **Synchronisme :** Cette phase est strictement synchrone et ne peut pas être interrompue, garantissant que l'utilisateur ne voit jamais un état d'interface utilisateur partiellement mis à jour (incohérent).

---

### 3. Les Déclencheurs de Re-rendu (Render Triggers)

Un composant React ne se re-rend que dans trois scénarios précis :

1.  **Changement d'état interne (`useState` / `useReducer`) :** Lorsque la fonction de mise à jour de l'état est appelée avec une nouvelle valeur (comparaison par égalité stricte `Object.is`).
2.  **Changement de contexte (`useContext` / `use`) :** Si la valeur fournie par un Context Provider change, tous les composants consommateurs de ce contexte se re-rendent [4].
3.  **Re-rendu du composant parent :** Par défaut, si un composant parent se re-rend, **tous ses composants enfants se re-rendent également**, indépendamment du fait que leurs props aient changé ou non.

---

### 4. Optimisation Automatique avec React 19 et le React Compiler

Dans les versions précédentes de React, pour éviter le re-rendu inutile des composants enfants lorsque le parent changeait, les développeurs devaient utiliser manuellement des outils de mémoïsation comme `React.memo`, `useMemo` et `useCallback`.

**React 19** introduit le **React Compiler** (auparavant connu sous le nom de React Forget), un compilateur de build-time qui élimine le besoin de mémoïsation manuelle [5].

```js
// Avant React 19 : Mémoïsation manuelle verbeuse
const MyComponent = React.memo(({ data, onLoad }) => {
  const processed = useMemo(() => expensiveCompute(data), [data]);
  const handleClick = useCallback(() => onLoad(processed), [onLoad, processed]);
  return <button onClick={handleClick}>Calculer</button>;
});
```

```js
// Avec React 19 + React Compiler : Code standard propre et optimisé automatiquement
function MyComponent({ data, onLoad }) {
  const processed = expensiveCompute(data);
  const handleClick = () => onLoad(processed);
  return <button onClick={handleClick}>Calculer</button>;
}
```

Le compilateur analyse le graphe de dépendances de votre code JavaScript au moment du build et insère automatiquement des instructions de mémoïsation fine au niveau du bytecode généré [5]. Cela garantit des performances optimales sans surcharger le code de boilerplate technique.

---

### 5. Recommandations de Performance pour la Production

Pour maintenir une fluidité de rendu maximale (60 FPS / 16.6ms par frame) dans vos applications d'entreprise, appliquez ces règles :

1.  **Garder l'état localisé :** Ne montez pas l'état globalement si seulement un petit sous-arbre en a besoin. Plus l'état est proche de l'endroit où il est utilisé, plus le re-rendu est localisé.
2.  **Éviter de créer des fonctions/objets dans la phase de rendu :** Bien que le compilateur React 19 optimise cela, veillez à ne pas exécuter d'opérations lourdes (comme le tri de grands tableaux) directement dans le corps du composant. Déportez-les hors du rendu ou utilisez des sélecteurs mémoïsés.
3.  **Utiliser le profilage React :** Utilisez l'onglet "Profiler" des React DevTools pour identifier les composants qui prennent le plus de temps à s'exécuter et comprendre précisément pourquoi ils se re-rendent.

---

### 6. Références

*   [1] [Le système de rendu de React - Documentation officielle](https://react.dev/learn/render-and-commit)
*   [2] [Algorithme de réconciliation et diffing](https://legacy.reactjs.org/docs/reconciliation.html)
*   [3] [Rendu concurrent et cycle de vie dans React 18](https://react.dev/blog/2022/03/29/react-v18)
*   [4] [Consommer du contexte avec l'API use dans React 19](https://react.dev/blog/2024/12/05/react-19)
*   [5] [Introduction au React Compiler](https://react.dev/learn/react-compiler/introduction)
