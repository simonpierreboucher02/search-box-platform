# JSX
## JSX Compilation and Transpilation

JSX est une extension syntaxique qui n'est pas comprise par les moteurs JavaScript des navigateurs modernes. Par conséquent, une étape de compilation ou de transpilation est indispensable pour transformer le code JSX en instructions JavaScript standard exécutables. Ce processus a connu des évolutions majeures, passant d'un modèle basé sur la création manuelle d'éléments à un système de transformation automatique hautement optimisé intégré dans les outils de build modernes comme Babel, TypeScript, Vite et le nouveau React Compiler [1] [2].

### Le Modèle Classique vs Le Nouveau JSX Transform

Historiquement, le compilateur traduisait chaque élément JSX en un appel à la méthode globale `React.createElement` [2]. Ce modèle historique présentait plusieurs inconvénients majeurs, notamment l'obligation d'importer explicitement `React` dans chaque fichier contenant du JSX, et des limites quant aux optimisations de performance au moment du build [1] [2].

Depuis React 17 et de manière standardisée dans React 19, le **Nouveau JSX Transform** (Automatic Runtime) a été introduit [1] [2]. Au lieu de reposer sur `React.createElement`, le compilateur collabore avec des points d'entrée spécifiques du package React : `react/jsx-runtime` pour la production et `react/jsx-dev-runtime` pour le développement [1] [2].

#### Comparaison du Code Compilé

##### Code Source Original (JSX) :
```tsx
function Welcome({ name }) {
  return <h1 className="title">Bonjour, {name}</h1>;
}
```

##### Sortie avec le Compilateur Classique (Classic Runtime) :
```javascript
import React from 'react';

function Welcome({ name }) {
  return React.createElement('h1', { className: 'title' }, 'Bonjour, ', name);
}
```

##### Sortie avec le Nouveau Compilateur Automatique (Automatic Runtime) :
```javascript
// Inséré automatiquement par le compilateur
import { jsx as _jsx } from 'react/jsx-runtime';

function Welcome({ name }) {
  return _jsx('h1', { 
    className: 'title', 
    children: ['Bonjour, ', name] 
  });
}
```

### Avantages du Nouveau Modèle de Transpilation

1.  **Réduction de la taille du Bundle :** Le nouveau runtime distingue l'affichage d'un élément simple (`_jsx`) de l'affichage d'éléments ayant plusieurs enfants dynamiques (`_jsxs`), permettant des optimisations fines lors de la minification du code.
2.  **Suppression des Imports Boilerplate :** Il n'est plus nécessaire d'ajouter `import React from 'react'` en haut de chaque fichier `.jsx` ou `.tsx` simplement pour utiliser du JSX [2].
3.  **Amélioration de la vitesse d'exécution :** En évitant l'intermédiaire de `React.createElement`, les objets d'éléments React sont créés plus rapidement avec moins d'allocation mémoire [1].

### Configuration des Outils de Transpilation

#### 1. Configuration Babel
Pour activer la transformation automatique dans Babel, mettez à jour votre configuration de `@babel/preset-react` ou `@babel/plugin-transform-react-jsx` [2] :

```json
{
  "presets": [
    [
      "@babel/preset-react",
      {
        "runtime": "automatic"
      }
    ]
  ]
}
```

#### 2. Configuration TypeScript
Dans votre fichier `tsconfig.json`, configurez l'option `jsx` pour cibler le runtime automatique de React [3] :

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react",
    "moduleResolution": "node",
    "target": "ES2022"
  }
}
```

| Valeur de `jsx` dans `tsconfig.json` | Effet sur la compilation | Extension de sortie |
| :--- | :--- | :--- |
| `preserve` | Conserve le JSX intact (laissé à un autre outil comme Babel) | `.jsx` |
| `react` | Compile en `React.createElement` (Classic) | `.js` |
| `react-jsx` | Compile en utilisant le runtime automatique de production | `.js` |
| `react-jsxdev` | Compile en utilisant le runtime automatique de développement | `.js` |

### Le Rôle du React Compiler (React 19+)

React 19 introduit de manière progressive le **React Compiler** (anciennement React Forget). Contrairement aux transpileurs classiques qui se contentent de convertir la syntaxe JSX en appels de fonctions, le React Compiler analyse sémantiquement le code JavaScript et JSX pour y injecter automatiquement de la mémoïsation [4].

Il détecte les dépendances des composants et génère un code optimisé qui évite les re-rendus inutiles des éléments JSX sans que le développeur ait à écrire manuellement des `useMemo` ou `useCallback`. Le JSX compilé devient ainsi "auto-optimisé" au niveau du bytecode généré.

### Références

[1] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide  
[2] Legacy React Documentation, "Introducing the New JSX Transform": https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html  
[3] TypeScript Official Documentation, "JSX Handbook": https://www.typescriptlang.org/docs/handbook/jsx.html  
[4] React Official Documentation, "React Compiler": https://react.dev/learn/react-compiler
