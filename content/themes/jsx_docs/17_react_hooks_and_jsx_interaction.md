# JSX
## React Hooks and JSX Interaction

Les Hooks sont des fonctions spéciales introduites par React qui permettent aux composants fonctionnels de se connecter à l'état, au cycle de vie et à d'autres fonctionnalités internes du moteur de React. Ils agissent comme les intermédiaires indispensables entre la logique purement JavaScript et la structure de rendu déclarative décrite en JSX [1].

### Les Règles d'Or des Hooks

Pour garantir que React puisse associer correctement l'état interne aux appels de Hooks lors de l'exécution séquentielle du composant, deux règles absolues doivent être respectées :

1.  **Appel uniquement au niveau racine (Top-Level) :** N'appelez jamais de Hooks à l'intérieur de boucles (`for`, `map`), de structures conditionnelles (`if`), ou de fonctions imbriquées. Les Hooks doivent toujours s'exécuter dans le même ordre à chaque rendu du composant.
2.  **Appel uniquement depuis des fonctions React :** N'appelez des Hooks que depuis des composants fonctionnels React ou depuis des Hooks personnalisés (Custom Hooks).

### Interaction des Hooks Principaux avec JSX

Les Hooks intégrés de React collaborent étroitement avec le balisage JSX pour piloter le comportement de l'interface utilisateur [1].

#### 1. `useState` et `useReducer` (Gestion de l'état de rendu)
Ils stockent les données dynamiques injectées dans le JSX. Toute modification de ces états force React à ré-évaluer la fonction du composant et à régénérer le JSX associé [1].

#### 2. `useEffect` (Synchronisation avec l'extérieur)
Il permet d'exécuter des effets secondaires en réponse à des changements de données. Il interagit avec le JSX en effectuant des actions après que les éléments JSX ont été convertis en nœuds DOM réels et peints à l'écran (ex: récupération de données, abonnements) [1].

#### 3. `useRef` (Accès direct aux nœuds DOM)
Il permet de conserver une référence persistante qui ne déclenche pas de re-rendu lors de sa modification. En l'associant à l'attribut `ref` d'un élément JSX, il offre un accès direct au nœud DOM réel sous-jacent après le montage [1] :

```tsx
import { useRef, useEffect } from 'react';

export default function FocusInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Accès direct au nœud DOM réel pour lui donner le focus
    inputRef.current?.focus();
  }, []);

  return (
    <div>
      {/* Association du hook useRef à l'élément JSX via l'attribut ref */}
      <input ref={inputRef} type="text" placeholder="Saisie automatique..." />
    </div>
  );
}
```

#### 4. Le Hook `use` (Nouveauté Majeure de React 19)
React 19 introduit l'API `use`, un nouveau Hook révolutionnaire qui peut être appelé de manière conditionnelle ou à l'intérieur de boucles. Il permet de consommer des ressources asynchrones (comme des Promesses ou des Contextes) directement au sein de la logique de rendu JSX, s'intégrant nativement avec les barrières `<Suspense>` [2].

```tsx
import { Suspense, use } from 'react';

interface WeatherProps {
  weatherPromise: Promise<{ temp: number; condition: string }>;
}

function WeatherDisplay({ weatherPromise }: WeatherProps) {
  // Consommation directe de la promesse dans le rendu JSX via 'use'
  const weather = use(weatherPromise);

  return (
    <p>Météo actuelle : {weather.temp}°C, {weather.condition}</p>
  );
}

export default function WeatherWidget({ weatherPromise }: WeatherProps) {
  return (
    <Suspense fallback={<p>Chargement des données météo...</p>}>
      <WeatherDisplay weatherPromise={weatherPromise} />
    </Suspense>
  );
}
```

### Références

[1] React Official Documentation, "Built-in React Hooks": https://react.dev/reference/react/hooks  
[2] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide
