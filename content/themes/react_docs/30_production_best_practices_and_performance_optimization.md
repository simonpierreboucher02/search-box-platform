# React
## Production Best Practices and Performance Optimization

Le déploiement d'une application React en production exige un niveau de performance, de fiabilité et de surveillance optimal. À l'échelle de l'entreprise, chaque milliseconde de temps de chargement gagnée se traduit directement par une amélioration du taux de conversion et de la satisfaction utilisateur.

**React 19** redéfinit les standards de performance grâce au **React Compiler**, au chargement asynchrone des ressources et aux architectures hybrides Server/Client (RSC) [1] [2]. Cette documentation synthétise les meilleures pratiques pour préparer, optimiser, déployer et surveiller une application React en production.

---

### 1. Checklist de Performance pour la Production

Avant de déployer votre application, assurez-vous d'avoir mis en œuvre ces optimisations fondamentales.

#### Optimisation 1 : Code-Splitting (Découpage du Code)
Ne chargez pas l'intégralité de l'application lors de la première visite de l'utilisateur. Utilisez le chargement paresseux (**`lazy`**) combiné avec **`Suspense`** pour découper votre application en petits morceaux (bundles) chargés uniquement à la demande (par exemple, par route) [3].

```js
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Les composants de page ne seront téléchargés que lorsque l'utilisateur naviguera sur la route correspondante
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Settings = lazy(() => import('./pages/Settings'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p>Chargement de la page...</p>}>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

#### Optimisation 2 : Optimisation des Images et des Médias
Les images représentent souvent plus de 60% du poids d'une page web.
*   **Formats modernes :** Utilisez systématiquement des formats d'image compressés modernes comme **WebP** ou **AVIF** à la place du JPEG ou du PNG classique.
*   **Rendu adaptatif :** Utilisez l'attribut `srcset` ou des composants d'image intelligents (comme `<Image>` de Next.js) pour servir des tailles d'images adaptées à la résolution d'écran de l'utilisateur.
*   **Lazy Loading :** Appliquez l'attribut natif `loading="lazy"` sur toutes les images situées en dessous de la ligne de flottaison (below the fold).

#### Optimisation 3 : Analyse et réduction de la taille du bundle
Utilisez des outils comme **`rollup-plugin-visualizer`** (pour Vite) ou **`webpack-bundle-analyzer`** pour analyser visuellement la composition de votre bundle final. Identifiez les bibliothèques tierces trop lourdes (comme Lodash ou Moment.js) et remplacez-les par des alternatives plus légères (comme Lodash-es, Date-fns) ou du JavaScript natif.

---

### 2. Gestion des Erreurs en Production : Error Boundaries

En production, une erreur de rendu JavaScript dans un composant ne doit jamais faire planter l'intégralité de l'application et afficher un écran blanc à l'utilisateur. Vous devez capturer proprement les erreurs en utilisant des **Error Boundaries (Frontières d'Erreur)** [4].

```js
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  // Met à jour l'état pour afficher l'interface de secours au prochain rendu
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  // Permet de journaliser l'erreur vers un service externe (Sentry, LogRocket)
  componentDidCatch(error, errorInfo) {
    console.error("Erreur capturée par l'ErrorBoundary :", error, errorInfo);
    // Exemple : Sentry.captureException(error);
  }

  render() {
    if (this.state.hasError) {
      // Rendu de secours personnalisé
      return (
        <div className="error-fallback">
          <h2>Oups, une erreur est survenue.</h2>
          <button onClick={() => window.location.reload()}>Recharger la page</button>
        </div>
      );
    }

    return this.props.children; 
  }
}

// Utilisation recommandée à la racine ou sur des blocs clés (Widgets, Formulaires)
export default ErrorBoundary;
```

---

### 3. Métriques de Performance Clés (Core Web Vitals)

Pour mesurer l'expérience utilisateur réelle de votre application en production, vous devez suivre attentivement les **Core Web Vitals** définis par Google [5] :

| Métrique | Nom Complet | Description | Cible Recommandée |
| :--- | :--- | :--- | :--- |
| **LCP** | Largest Contentful Paint | Temps nécessaire pour afficher le contenu principal de la page. | **< 2,5 secondes** |
| **INP** | Interaction to Next Paint | Mesure la réactivité globale de la page aux interactions utilisateur (remplace le FID). | **< 200 millisecondes** [5] |
| **CLS** | Cumulative Layout Shift | Mesure la stabilité visuelle de la page (évitement des sauts de mise en page). | **< 0,1** |

---

### 4. Nouveautés de React 19 pour la Production

**React 19** apporte des outils d'optimisation natifs majeurs pour améliorer vos Core Web Vitals en production [1] :

*   **Pré-chargement des ressources (Resource Preloading) :** React 19 introduit des API de pré-chargement déclaratives que vous pouvez appeler directement pendant la phase de rendu pour indiquer au navigateur de charger à l'avance des polices de caractères, des scripts ou des connexions d'API critiques, améliorant considérablement votre score LCP [1].
    ```js
    import { prefetchDNS, preconnect, preload, preinit } from 'react-dom';

    function MyPage() {
      // Indique au navigateur de pré-charger des ressources de manière asynchrone
      preconnect("https://api.example.com");
      preload("/fonts/main-font.woff2", { as: "font" });
      
      return <div>Contenu de la page</div>;
    }
    ```
*   **Optimisation INP par le React Compiler :** En éliminant automatiquement les re-rendus inutiles de composants enfants grâce à la mémoïsation fine au moment du build, le **React Compiler** libère le thread principal du navigateur, garantissant un score INP exceptionnellement bas, même sur des appareils mobiles peu puissants [2].

---

### 5. Recommandations de Déploiement et Surveillance (Observabilité)

Pour garantir une exploitation sereine de votre application en production :

1.  **Activer le CDN (Content Delivery Network) :** Déployez tous vos fichiers statiques (HTML, JS, CSS, images) sur un CDN mondial (comme Cloudflare, Fastly ou Vercel Edge) pour servir les fichiers au plus proche physiquement de vos utilisateurs, réduisant drastiquement le temps de latence.
2.  **Mettre en place une surveillance du runtime (APM) :** Intégrez systématiquement un outil de suivi des erreurs et des performances en temps réel comme **Sentry** ou **Datadog**. Ces outils captureront chaque erreur non gérée survenant sur le navigateur de vos utilisateurs et vous fourniront la pile d'appels (stack trace) associée pour un débogage rapide.
3.  **Suivre les Core Web Vitals réels (RUM) :** Utilisez des outils de *Real User Monitoring* (RUM) pour collecter les Core Web Vitals réels mesurés sur les navigateurs de vos utilisateurs, afin d'identifier des problèmes de performance spécifiques à certains appareils ou régions géographiques.

---

### 6. Références

*   [1] [Annonce officielle de React v19 - Pré-chargement des ressources](https://react.dev/blog/2024/12/05/react-19)
*   [2] [Introduction au React Compiler et performances](https://react.dev/learn/react-compiler/introduction)
*   [3] [Chargement paresseux avec lazy et Suspense](https://react.dev/reference/react/lazy)
*   [4] [Error Boundaries - Documentation officielle](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
*   [5] [Google Web Dev - Présentation de l'Interaction to Next Paint (INP)](https://web.dev/articles/inp)
