# React
## Effect Hooks (useEffect and Side Effects)

Dans le paradigme déclaratif de React, la phase de rendu doit rester strictement pure et exempte d'effets de bord. Cependant, une application réelle doit interagir avec le monde extérieur : effectuer des requêtes réseau, manipuler manuellement des API du navigateur, ou s'abonner à des flux de données. C'est le rôle du Hook **`useEffect`** [1].

Cependant, `useEffect` est l'un des Hooks les plus mal compris et les plus surutilisés de React. **React 19** clarifie son usage et propose des alternatives plus performantes comme l'API `use` pour le chargement de données et les **Actions** pour les mutations [2]. Cette documentation explore en profondeur la gestion des effets de bord et les architectures modernes associées.

---

### 1. La Nature de `useEffect`

`useEffect` permet de planifier l'exécution d'un effet de bord **après que le composant a été rendu à l'écran** (phase de Commit) [1]. Cela garantit que l'exécution de l'effet ne bloque pas l'affichage visuel initial pour l'utilisateur.

```js
useEffect(() => {
  // Code de l'effet de bord (ex: s'abonner à un service)

  return () => {
    // Fonction de nettoyage (Cleanup) exécutée avant le prochain effet et au démontage
  };
}, [dependencies]); // Tableau de dépendances
```

#### Le cycle d'exécution d'un effet
Le comportement de `useEffect` est entièrement piloté par son **tableau de dépendances** [1] :

*   **Pas de tableau de dépendances :** L'effet s'exécute après **chaque rendu** du composant. (À proscrire dans la majorité des cas pour des raisons de performance).
*   **Tableau de dépendances vide (`[]`) :** L'effet s'exécute **une seule fois** après le premier rendu (montage) et se nettoie au démontage.
*   **Tableau avec dépendances (`[user, id]`) :** L'effet s'exécute au montage, puis se ré-exécute uniquement si l'une des valeurs du tableau change (comparaison par égalité stricte `Object.is`).

---

### 2. La Fonction de Nettoyage (Cleanup)

Chaque fois qu'un effet crée un abonnement, un minuteur (`setTimeout`/`setInterval`), ou attache un écouteur d'événement global, il doit **obligatoirement retourner une fonction de nettoyage** pour éviter des fuites de mémoire critiques en production [1].

```js
import { useState, useEffect } from 'react';

function WindowWidthTracker() {
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    
    // 1. Abonnement à l'événement du navigateur
    window.addEventListener('resize', handleResize);

    // 2. Nettoyage de l'abonnement
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []); // S'exécute une seule fois au montage

  return <p>Largeur de la fenêtre : {width}px</p>;
}
```

---

### 3. Les Alternatives Modernes à `useEffect`

Une règle fondamentale de l'ingénierie React moderne est : **vous n'avez probablement pas besoin de `useEffect`** [3]. Beaucoup de développeurs l'utilisent à tort pour synchroniser des états ou charger des données.

React 19 et son écosystème proposent des solutions de remplacement beaucoup plus performantes et robustes [2] [3] :

#### Alternative 1 : Le calcul pendant le rendu (pour les données dérivées)
Si vous devez mettre à jour un état lorsqu'une prop change, ne faites pas un effet de bord. Calculez simplement la valeur dérivée en direct pendant le rendu [3].

```js
// ❌ Mauvaise pratique (Provoque un re-rendu supplémentaire inutile)
function UserProfile({ firstName, lastName }) {
  const [fullName, setFullName] = useState('');
  useEffect(() => {
    setFullName(`${firstName} ${lastName}`);
  }, [firstName, lastName]);
  return <h1>{fullName}</h1>;
}

//  Bonne pratique (Rapide, propre, pas de re-rendu supplémentaire)
function UserProfile({ firstName, lastName }) {
  const fullName = `${firstName} ${lastName}`;
  return <h1>{fullName}</h1>;
}
```

#### Alternative 2 : L'API `use` de React 19 (pour le chargement de données)
Au lieu de charger des données dans un `useEffect` avec un état de chargement local, utilisez l'API `use` combinée avec une promesse initiée côté serveur ou via un framework [2].

```js
// Chargement de données moderne avec React 19
import { use, Suspense } from 'react';

function Comments({ commentsPromise }) {
  const comments = use(commentsPromise); // Suspend automatiquement le rendu
  return (
    <ul>
      {comments.map(c => <li key={c.id}>{c.text}</li>)}
    </ul>
  );
}
```

---

### 4. Mode Strict et Double Exécution en Développement

Pour aider les développeurs à identifier rapidement les fuites de mémoire et les effets mal nettoyés, le **Mode Strict (Strict Mode)** de React exécute intentionnellement chaque effet de bord **deux fois au montage** en environnement de développement [1].

Si votre composant affiche des données en double ou se comporte de manière étrange en développement, cela signifie que votre fonction de nettoyage est absente ou incorrecte.

---

### 5. Recommandations de Développement pour l'Entreprise

Pour maintenir une base de code performante et exempte de bugs d'effets :

1.  **Proscrire le chargement d'API sauvage dans `useEffect` :** Pour les applications de production, n'écrivez pas d'appels `fetch` bruts dans vos effets. Utilisez des bibliothèques de requêtage robustes dotées de systèmes de cache et de déduplication comme **TanStack Query (React Query)** ou SWR.
2.  **Respecter scrupuleusement le tableau de dépendances :** Ne mentez jamais à React sur les dépendances de votre effet. Toute variable externe lue dans l'effet doit figurer dans le tableau de dépendances. Si cela provoque des boucles de rendu infinies, corrigez la logique (par exemple, en utilisant des mises à jour d'état fonctionnelles).
3.  **Utiliser `useLayoutEffect` avec parcimonie :** Si vous devez effectuer des mesures physiques du DOM qui modifient l'affichage visuel et que vous voulez éviter tout scintillement de l'écran, utilisez `useLayoutEffect` au lieu de `useEffect`. Notez que ce Hook s'exécute de manière synchrone avant que le navigateur ne dessine l'écran [4].

---

### 6. Références

*   [1] [Synchroniser avec les effets - Documentation officielle](https://react.dev/learn/synchronizing-with-effects)
*   [2] [Annonce de React v19 - API use](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Vous n'avez probablement pas besoin d'un effet](https://react.dev/learn/you-might-not-need-an-effect)
*   [4] [useLayoutEffect - Documentation officielle](https://react.dev/reference/react/useLayoutEffect)
