# React
## React Hooks Fundamentals

Introduits dans React 16.8, les **Hooks** ont radicalement transformé le développement d'applications React en permettant aux composants fonctionnels de gérer l'état, les effets de bord et d'autres fonctionnalités internes sans écrire de classes [1]. 

Aujourd'hui, avec l'arrivée de **React 19**, les Hooks s'enrichissent de nouvelles API asynchrones et d'un nouveau compilateur de build-time qui redéfinit leur modèle d'optimisation [2]. Cette documentation explore les fondamentaux des Hooks, les règles strictes qui régissent leur fonctionnement, et leur évolution moderne.

---

### 1. Qu'est-ce qu'un Hook ?

Un Hook est une fonction JavaScript spéciale dont le nom commence obligatoirement par le préfixe **`use`** (ex: `useState`, `useEffect`, `useContext`). Les Hooks permettent de "se brancher" (hook into) sur les fonctionnalités internes de React (comme la gestion d'état ou le cycle de rendu) directement depuis le corps d'un composant fonctionnel [1].

#### Pourquoi les Hooks ont-ils été créés ?
Avant les Hooks, les composants de classes souffraient de trois limitations majeures :
1.  **Difficulté de réutilisation de la logique d'état :** Le partage de logique entre classes nécessitait des patterns complexes comme les *Render Props* ou les *Higher-Order Components (HOC)*, qui surchargeaient l'arbre de composants (problème de l'enfer des wrappers).
2.  **Complexité des méthodes de cycle de vie :** La logique d'un même traitement était souvent dispersée de manière incohérente entre `componentDidMount`, `componentDidUpdate` et `componentWillUnmount`.
3.  **Incompréhension des classes par les outils et les humains :** Les classes JavaScript nécessitaient une bonne compréhension de la liaison du mot-clé `this` et posaient des problèmes d'optimisation de code (minification) pour les outils de build.

---

### 2. Les Règles Strictes des Hooks

Pour que React puisse associer correctement l'état interne à chaque appel de Hook à travers les re-rendus, les développeurs doivent respecter scrupuleusement deux règles fondamentales. Ces règles sont validées au runtime et au moment du build par l'outil de peluchage `eslint-plugin-react-hooks` [3].

#### Règle 1 : Appeler uniquement les Hooks au niveau supérieur (Top-Level)
Vous ne devez **jamais appeler de Hooks à l'intérieur de boucles, de conditions, de fonctions imbriquées ou de blocs `try/catch`** [3]. Les Hooks doivent toujours être appelés au tout début de votre fonction de composant, avant tout retour anticipé (`return`).

```js
// ❌ Incorrect (Appel conditionnel)
if (user) {
  useEffect(() => { /* ... */ }, []);
}

//  Correct (Le Hook s'exécute à chaque rendu dans le même ordre)
useEffect(() => {
  if (user) {
    /* ... */
  }
}, [user]);
```

> **Pourquoi cette règle ?**
> React s'appuie sur l'**ordre d'appel des Hooks** lors de chaque rendu pour savoir quel état correspond à quel appel. Si un appel de Hook est sauté en raison d'une condition, l'ordre des appels suivants est décalé, provoquant des désynchronisations d'état et des bugs majeurs.

#### Règle 2 : Appeler uniquement les Hooks depuis des fonctions React
Vous pouvez appeler des Hooks uniquement depuis [3] :
1.  Un composant fonctionnel React.
2.  Un **Custom Hook** (une fonction personnalisée commençant par `use`).

---

### 3. Exception Historique de React 19 : L'API `use`

**React 19** introduit une exception révolutionnaire à la première règle des Hooks avec la nouvelle API **`use`** [2]. Contrairement à tous les autres Hooks traditionnels, **`use` peut être appelé de manière conditionnelle ou à l'intérieur de boucles** [2].

```js
import { use } from 'react';
import ThemeContext from './ThemeContext';

function Heading({ children }) {
  if (children == null) {
    return null; // Retour anticipé
  }

  //  Strictement autorisé avec l'API use de React 19 !
  // (Aurait levé une erreur critique avec useContext)
  const theme = use(ThemeContext); 
  
  return <h1 style={{ color: theme.color }}>{children}</h1>;
}
```

L'API `use` permet de consommer des ressources (comme des promesses ou des contextes) directement pendant la phase de rendu, en s'intégrant nativement avec les frontières `Suspense` pour suspendre le rendu si la ressource n'est pas encore disponible [2].

---

### 4. Concevoir ses Propres Custom Hooks

L'un des pouvoirs les plus puissants des Hooks est la possibilité de concevoir des **Custom Hooks** pour encapsuler et réutiliser la logique métier d'un composant, tout en gardant l'interface utilisateur propre et lisible [4].

```js
import { useState, useEffect } from 'react';

// Un Custom Hook qui détecte l'état de la connexion internet
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Nettoyage des écouteurs d'événements
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
```

---

### 5. Recommandations de Développement pour l'Entreprise

Pour garantir la robustesse de vos Hooks à grande échelle :

1.  **Activer et respecter l'ESLint des Hooks :** Configurez de manière stricte les règles de validation de votre linter pour bloquer le build en cas de violation des règles des Hooks ou d'oublis de dépendances dans les tableaux de dépendances.
2.  **Préférer les Custom Hooks pour la logique métier :** Tout appel d'API, gestion de formulaires complexes ou logique d'interaction avec le navigateur doit idéalement être extrait dans un Custom Hook pour faciliter les tests unitaires et la réutilisation.
3.  **Nommer explicitement les Hooks :** Respectez scrupuleusement le préfixe `use` pour tous vos Custom Hooks afin de permettre aux outils de build (et au nouveau compilateur de React 19) de les identifier et de les optimiser correctement.

---

### 6. Références

*   [1] [Présentation des Hooks - Documentation officielle](https://react.dev/reference/react)
*   [2] [Annonce de React v19 - API use et nouveautés](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Les règles des Hooks](https://react.dev/reference/rules/rules-of-hooks)
*   [4] [Réutiliser la logique avec les Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
