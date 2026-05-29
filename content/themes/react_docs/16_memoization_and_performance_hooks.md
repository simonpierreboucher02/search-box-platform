# React
## Memoization and Performance Hooks

L'optimisation des performances dans les applications React a historiquement reposé sur le concept de **mémoïsation**, une technique d'optimisation consistant à stocker le résultat de calculs coûteux ou de références de fonctions pour éviter de les recalculer lors des re-rendus [1]. Les Hooks **`useMemo`** et **`useCallback`**, ainsi que l'API d'ordre supérieur **`React.memo`**, ont été les piliers de cette stratégie [1] [2].

Cependant, **React 19** introduit un changement de paradigme historique avec le **React Compiler** (auparavant appelé React Forget), qui automatise entièrement ce processus au moment du build [3]. Cette documentation explore en profondeur les mécanismes de mémoïsation classiques, leurs limites, et le fonctionnement de l'optimisation automatique sous React 19.

---

### 1. La Mémoïsation Classique en React

Avant React 19, pour maintenir une application fluide (60 FPS), les développeurs devaient identifier manuellement les calculs lourds et les re-rendus inutiles de composants, puis appliquer des instructions de mémoïsation.

#### `useMemo` : Mémoïser des Valeurs Calculées
`useMemo` conserve en mémoire le résultat d'une fonction de calcul. Il ne ré-exécute la fonction que si l'une des dépendances déclarées dans son tableau change [1].

```js
import { useMemo } from 'react';

function ProductList({ products, filterText }) {
  // Ce calcul coûteux ne sera ré-exécuté que si 'products' ou 'filterText' change
  const filteredProducts = useMemo(() => {
    return products.filter(product => 
      product.name.toLowerCase().includes(filterText.toLowerCase())
    );
  }, [products, filterText]);

  return <List items={filteredProducts} />;
}
```

#### `useCallback` : Mémoïser des Références de Fonctions
En JavaScript, deux fonctions structurellement identiques ont des références mémoire différentes. Par conséquent, déclarer une fonction à l'intérieur d'un composant recrée une nouvelle référence à chaque rendu, ce qui brise la mémoïsation des composants enfants recevant cette fonction en prop. `useCallback` résout ce problème en conservant la référence de la fonction [2].

```js
import { useCallback } from 'react';

function ParentComponent() {
  // Conserve la même référence de fonction à travers les re-rendus
  const handleAction = useCallback((id) => {
    console.log("Action exécutée sur l'id :", id);
  }, []); // Pas de dépendances, la référence reste strictement identique

  return <ExpensiveChild onClick={handleAction} />;
}
```

---

### 2. L'Optimisation Automatique : Le React Compiler de React 19

L'un des plus grands défis de la mémoïsation manuelle est qu'elle est fastidieuse, sujette aux erreurs (un tableau de dépendances incorrect peut provoquer des bugs majeurs de données périmées), et surcharge le code de boilerplate technique.

**React 19** résout définitivement ce problème en introduisant le **React Compiler** [3].

```
[ Code JavaScript Standard ] ---> [ React Compiler (Build Time) ] ---> [ Code Optimisé Automatiquement ]
                                                                       - Mémoïsation fine du JSX
                                                                       - useMemo / useCallback implicites
```

#### Comment fonctionne le React Compiler ?
Le compilateur analyse l'arbre syntaxique de votre code au moment de la compilation (via Babel, Vite ou Next.js) et injecte automatiquement des instructions de mémoïsation fine là où cela est nécessaire [3]. 

*   Il détecte si une fonction ou un objet est stable et évite de le recréer.
*   Il mémoïse automatiquement les composants enfants pour qu'ils ne se re-rendent que si leurs props ont réellement changé (équivalent de `React.memo` automatique) [3].
*   Il comprend les règles de React et respecte scrupuleusement la pureté des composants.

> **Que deviennent `useMemo` et `useCallback` sous React 19 ?**
> Vous pouvez continuer à les utiliser dans vos bases de code existantes, ils restent parfaitement supportés comme "échappatoires" (escape hatches) pour un contrôle manuel ultra-précis. Cependant, pour tout nouveau code écrit sous React 19, **vous n'avez plus besoin de les écrire manuellement**. Le compilateur s'occupe de tout [3].

---

### 3. Tableau Comparatif des Stratégies d'Optimisation

| Caractéristique | Approche Manuelle (Avant React 19) | Approche Automatique (React 19+) |
| :--- | :--- | :--- |
| **Complexité d'Écriture** | Élevée (nécessite d'écrire des Hooks et des tableaux de dépendances). | Nulle (écriture de JavaScript standard propre). |
| **Risque de Bugs** | Élevé (un oubli dans les dépendances brise l'application ou l'optimisation). | Nul (le compilateur analyse le graphe de dépendances de manière déterministe). |
| **Lisibilité du Code** | Surchargée de boilerplate technique. | Maximale, centrée uniquement sur la logique métier. |
| **Granularité** | Au niveau du composant ou de la fonction entière. | Très fine (au niveau des expressions JSX individuelles) [3]. |

---

### 4. Quand l'Optimisation Manuelle Reste-t-elle Nécessaire ?

Bien que le compilateur React 19 soit extrêmement performant, il existe des cas spécifiques où le contrôle manuel de la mémoïsation reste pertinent :

1.  **Valeurs utilisées comme dépendances d'Effets :** Si vous devez garantir qu'un effet (`useEffect`) ne se déclenche pas inutilement parce qu'un objet de configuration change de référence, l'utilisation explicite de `useMemo` garantit la stabilité de la référence de manière déterministe.
2.  **Calculs mathématiques ou algorithmiques extrêmement lourds :** Si vous exécutez un algorithme de tri ou de filtrage complexe sur des dizaines de milliers d'éléments, l'utilisation de `useMemo` documente explicitement l'intention de performance pour l'équipe.

---

### 5. Recommandations de Performance pour la Production

Pour garantir des performances optimales dans vos applications d'entreprise sous React 19 :

1.  **Respecter scrupuleusement les Règles de React :** Le compilateur React 19 s'appuie sur l'hypothèse que vos composants sont des **fonctions pures** [3]. Si vous mutez des variables globales ou des props directement pendant le rendu, le compilateur désactivera l'optimisation pour ce composant pour des raisons de sécurité.
2.  **Mesurer avant d'optimiser :** N'appliquez pas d'optimisations complexes à l'aveugle. Utilisez l'onglet **Profiler** des React DevTools pour identifier précisément les goulots d'étranglement de votre application.
3.  **Favoriser des structures de données plates :** Plus vos objets de données sont simples et plats, plus il est facile pour le moteur de réconciliation de React et pour le compilateur de suivre et d'optimiser les modifications.

---

### 6. Références

*   [1] [useMemo - Documentation officielle](https://react.dev/reference/react/useMemo)
*   [2] [useCallback - Documentation officielle](https://react.dev/reference/react/useCallback)
*   [3] [Introduction au React Compiler](https://react.dev/learn/react-compiler/introduction)
