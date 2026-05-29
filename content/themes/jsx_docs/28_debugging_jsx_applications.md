# JSX
## Debugging JSX Applications

Le débogage d'applications JSX nécessite des outils et des méthodologies spécifiques pour analyser l'état des composants, suivre le flux de rendu (Rendering Flow), inspecter les propriétés (`props`) et identifier l'origine des erreurs d'exécution. Puisque le code JSX exécuté dans le navigateur est compilé en JavaScript standard optimisé, la mise en place d'outils d'analyse sémantique est indispensable [1] [2].

### Outils Essentiels de Débogage

1.  **React Developer Tools (React DevTools) :** Une extension de navigateur indispensable qui ajoute deux onglets puissants dans la console de développement :
    *   **Components :** Permet d'inspecter l'arbre complet des composants de l'application, de visualiser et de modifier en temps réel l'état (`state`), les propriétés (`props`) et les contextes de chaque composant JSX.
    *   **Profiler :** Permet d'enregistrer les performances de rendu de l'application pour identifier précisément quels composants se re-rendent, combien de temps dure leur rendu, et quel changement d'état ou de propriété a déclenché ce re-rendu [2].
2.  **Sourcemaps :** Fichiers générés par le système de build (Vite, Webpack) qui mappent le code JavaScript compilé s'exécutant dans le navigateur vers vos fichiers sources originaux `.jsx` ou `.tsx`. Ils permettent de placer des points d'arrêt (Breakpoints) directement au sein du code JSX d'origine dans l'onglet *Sources* de la console du navigateur.

### Gestion des Erreurs de Rendu : Les Barrières d'Erreurs (Error Boundaries)

Si une erreur d'exécution survient au sein de la logique de rendu d'un composant JSX (par exemple, tenter d'accéder à une propriété sur une valeur `undefined`), l'intégralité de l'arbre des composants React s'effondre et l'écran devient blanc. 

Pour éviter ce comportement catastrophique en production, on utilise des **Error Boundaries**. Ce sont des composants spéciaux qui capturent les erreurs survenues dans leur sous-arbre JSX pour afficher une interface de secours (Fallback) au lieu de faire planter toute l'application [1].

```tsx
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback: ReactNode;
}

interface State {
  hasError: boolean;
}

// Les Error Boundaries doivent actuellement être définis sous forme de classe
export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    // Met à jour l'état pour afficher l'interface de secours au prochain rendu
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log de l'erreur vers un service d'analyse externe (Sentry, LogRocket)
    console.error("Erreur capturée par l'ErrorBoundary :", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}
```

#### Utilisation de l'ErrorBoundary en JSX :
```tsx
export default function App() {
  return (
    <div className="app">
      <Header />
      <ErrorBoundary fallback={<div className="error-card">Une erreur est survenue dans le flux d'actualités.</div>}>
        <NewsFeed /> {/* Si NewsFeed plante, seul ce composant est remplacé par le fallback */}
      </ErrorBoundary>
    </div>
  );
}
```

### Amélioration Majeure de la Gestion des Erreurs dans React 19

Dans les versions précédentes de React, les erreurs levées pendant la phase de rendu étaient capturées puis systématiquement re-jetées (re-thrown) dans la console, provoquant des doublons de logs d'erreurs illisibles.

Dans React 19, **les erreurs de rendu ne sont plus re-jetées** [1]. 
*   Les erreurs non capturées par une barrière d'erreur sont directement signalées à `window.reportError` [1].
*   Les erreurs capturées par une barrière d'erreur sont proprement logguées via `console.error` sans doublon [1].
*   De nouvelles options d'initialisation (`onUncaughtError` et `onCaughtError`) ont été ajoutées à `createRoot` pour centraliser la journalisation vers des outils tiers de manière propre [1].

### Références

[1] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide  
[2] React Official Documentation, "React Developer Tools": https://react.dev/learn/react-developer-tools (ou guide d'utilisation)
