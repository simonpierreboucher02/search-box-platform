# JSX
## Performance Optimization Techniques

L'optimisation des performances de rendu en JSX consiste à minimiser le travail de calcul de React (la phase de rendu) et à réduire les opérations d'écriture physiques dans le DOM réel (la phase de validation). Bien que le moteur de réconciliation de React soit extrêmement rapide par défaut, des arbres de composants profonds ou des états mal structurés peuvent provoquer des goulots d'étranglement visuels [1] [2].

### Les Goulots d'Étranglement Courants en JSX

1.  **Re-rendus en Cascade inutiles :** Lorsqu'un composant parent est re-rendu, **tous ses composants enfants le sont également par défaut**, même si leurs propriétés (`props`) n'ont pas changé.
2.  **Calculs Coûteux répétés :** Exécuter des algorithmes complexes (tri de tableaux, filtrage lourd) directement au sein du corps d'un composant lors de chaque cycle de rendu.
3.  **Création fréquente d'instances de fonctions :** Déclarer des fonctions en ligne dans le JSX (ex: `onClick={() => doSomething()}`) force React à recréer une nouvelle instance de fonction à chaque rendu, ce qui peut briser les optimisations des composants enfants.

### Techniques et Hooks d'Optimisation

React propose plusieurs outils pour court-circuiter les phases de rendu inutiles et mettre en cache les calculs ou les fonctions [1].

#### 1. La Mémoïsation de Composants avec `React.memo`
`React.memo` est un composant d'ordre supérieur (HOC) qui effectue une comparaison superficielle (Shallow Comparison) des propriétés reçues par un composant. Si les nouvelles props sont identiques aux précédentes, React ignore entièrement la phase de rendu pour ce composant et réutilise son dernier résultat JSX mis en cache.

```tsx
import React from 'react';

interface StaticBannerProps {
  title: string;
}

// Le composant ne sera re-rendu que si 'title' change réellement
const StaticBanner = React.memo(function StaticBanner({ title }: StaticBannerProps) {
  console.log('Rendu de StaticBanner');
  return <div className="banner"><h1>{title}</h1></div>;
});
```

#### 2. La Mise en Cache de Calculs avec `useMemo`
`useMemo` permet de mettre en cache le résultat d'un calcul coûteux entre les rendus, en ne le recalculant que si l'une de ses dépendances change [1] :

```tsx
import { useMemo } from 'react';

function ProductTable({ products, filterQuery }: { products: any[]; filterQuery: string }) {
  // Le filtrage lourd n'est exécuté que si products ou filterQuery change
  const filteredProducts = useMemo(() => {
    console.log('Filtrage lourd en cours...');
    return products.filter(p => p.name.toLowerCase().includes(filterQuery.toLowerCase()));
  }, [products, filterQuery]);

  return (
    <table>
      <tbody>
        {filteredProducts.map(p => <tr key={p.id}><td>{p.name}</td></tr>)}
      </tbody>
    </table>
  );
}
```

#### 3. La Mise en Cache de Fonctions avec `useCallback`
`useCallback` permet de conserver la même référence de fonction entre les rendus, évitant ainsi de recréer inutilement des fonctions passées comme props à des composants enfants optimisés avec `React.memo` [1] :

```tsx
import { useCallback, useState } from 'react';

export default function ParentApp() {
  const [count, setCount] = useState(0);

  // La référence de cette fonction reste stable tant que le tableau de dépendances est vide
  const handleAction = useCallback(() => {
    console.log('Action déclenchée');
  }, []);

  return (
    <div>
      <p>Compteur : {count}</p>
      <button onClick={() => setCount(count + 1)}>Incrémenter</button>
      <OptimizedChild onAction={handleAction} />
    </div>
  );
}

// Composant enfant optimisé
const OptimizedChild = React.memo(({ onAction }: { onAction: () => void }) => {
  console.log('Rendu de OptimizedChild');
  return <button onClick={onAction}>Action</button>;
});
```

### Le Rôle Révolutionnaire du React Compiler (React 19+)

L'intégration de la mémoïsation manuelle (`React.memo`, `useMemo`, `useCallback`) peut rapidement alourdir le code et s'avérer complexe à maintenir. 

Pour résoudre ce problème à la racine, React 19 introduit de manière progressive le **React Compiler**. Ce compilateur analyse statiquement la sémantique de votre code JavaScript et JSX pour y injecter automatiquement de la mémoïsation fine au moment du build. Il supprime le besoin de déclarer manuellement des dépendances ou d'envelopper vos composants, garantissant des performances optimales par défaut [3].

### Références

[1] React Official Documentation, "Built-in React Hooks - Performance Hooks": https://react.dev/reference/react/hooks#performance-hooks  
[2] React Official Documentation, "Render and Commit": https://react.dev/learn/render-and-commit  
[3] React Official Documentation, "React Compiler": https://react.dev/learn/react-compiler
