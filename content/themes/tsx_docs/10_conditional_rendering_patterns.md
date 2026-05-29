# TSX
## Conditional Rendering Patterns

### Aperçu (Overview) et Concepts clés

Le rendu conditionnel en React est une technique fondamentale qui permet aux développeurs d'afficher différents éléments d'interface utilisateur (UI) ou composants en fonction de certaines conditions. Ces conditions peuvent être basées sur l'état de l'application, les propriétés (props) passées aux composants, les interactions de l'utilisateur, ou d'autres logiques métier. L'objectif principal est de créer des interfaces dynamiques et réactives qui s'adaptent au contexte d'exécution [1].

En React, le rendu conditionnel s'appuie sur les capacités de JavaScript pour contrôler le flux d'exécution. Cela signifie que les mêmes opérateurs conditionnels utilisés en JavaScript (`if`/`else`, opérateurs ternaires `? :`, et opérateurs logiques `&&`) peuvent être directement appliqués dans le JSX pour déterminer ce qui doit être affiché [1].

### Terminologie

| Terme | Définition |
| :--- | :--- |
| **Rendu Conditionnel** | Processus consistant à afficher différents éléments ou composants d'interface utilisateur en fonction de conditions spécifiques [1]. |
| **JSX** | Extension de syntaxe pour JavaScript, utilisée avec React pour décrire à quoi l'interface utilisateur devrait ressembler. |
| **Opérateur Ternaire (`? :`)** | Opérateur JavaScript permettant d'écrire une instruction conditionnelle concise sur une seule ligne. |
| **Opérateur Logique ET (`&&`)** | Opérateur JavaScript utilisé pour évaluer si deux opérandes sont vrais. En React, il est souvent utilisé pour un rendu conditionnel simple (si la condition est vraie, rendre l'élément, sinon ne rien rendre) [1]. |
| **Falsy Values** | Valeurs en JavaScript qui sont évaluées à `false` dans un contexte booléen (ex: `0`, `""`, `null`, `undefined`, `NaN`). |

### Comportement du système de types (Type system behavior)

En TypeScript (TSX), le système de types joue un rôle crucial dans le rendu conditionnel. TypeScript s'assure que les variables utilisées dans les conditions sont du type attendu et que les composants retournés correspondent aux types de retour valides pour un composant React (généralement `React.ReactNode` ou `JSX.Element`).

*   **Inférence de type :** TypeScript peut souvent inférer le type de retour d'un composant en fonction des différentes branches conditionnelles.
*   **Vérification stricte des nullités (`strictNullChecks`) :** Lorsque cette option est activée, TypeScript vous oblige à gérer explicitement les cas où une variable pourrait être `null` ou `undefined` avant de l'utiliser dans une condition de rendu.
*   **Types d'union :** Les props qui déterminent le rendu conditionnel sont souvent typées avec des unions (ex: `status: 'loading' | 'success' | 'error'`), ce qui permet à TypeScript de vérifier que tous les cas possibles sont gérés (exhaustiveness checking).

### Comportement du rendu (Rendering behavior)

Le comportement du rendu en React lors de l'utilisation de conditions est optimisé pour les performances grâce au DOM virtuel (Virtual DOM).

*   **Mise à jour efficace :** Lorsqu'une condition change (par exemple, suite à une mise à jour d'état), React compare le nouvel arbre JSX avec l'ancien. Il ne met à jour que les parties du DOM réel qui ont effectivement changé.
*   **Préservation de l'état :** Si un composant est rendu conditionnellement à la même position dans l'arbre, son état est préservé. Si un composant différent est rendu à la même position, l'état de l'ancien composant est détruit [1].
*   **Rendu de `null` :** Renvoyer `null` à partir de la méthode `render` d'un composant ou d'un composant fonctionnel indique à React de ne rien afficher. Cela n'affecte pas le cycle de vie du composant (par exemple, `componentDidMount` sera toujours appelé dans un composant de classe).

### Architecture des composants

L'architecture des composants pour le rendu conditionnel peut varier de simples instructions `if` dans un composant à des modèles plus complexes impliquant des composants d'ordre supérieur (HOC) ou des "Render Props".

1.  **Logique en ligne (Inline Logic) :** Utilisation d'opérateurs ternaires ou logiques directement dans le JSX. Idéal pour des conditions simples.
2.  **Extraction de composants :** Si la logique conditionnelle devient complexe, il est recommandé d'extraire les différentes parties de l'interface utilisateur dans des composants distincts.
3.  **Composants conteneurs (Container Components) :** Un composant parent gère la logique conditionnelle et décide quel composant enfant afficher.
4.  **Composants d'ordre supérieur (HOC) :** Des fonctions qui prennent un composant et retournent un nouveau composant avec une logique conditionnelle ajoutée (ex: vérification d'authentification) [2].
5.  **Render Props :** Une technique pour partager du code entre les composants en utilisant une prop dont la valeur est une fonction [2].

### Syntaxe et règles d'écriture

#### 1. Instructions `if/else`

Les instructions `if/else` classiques ne peuvent pas être utilisées directement à l'intérieur du JSX. Elles doivent être utilisées en dehors du bloc `return` pour déterminer ce qui sera retourné [1].

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  if (isPacked) {
    return <li className="item">{name} ✅</li>;
  }
  return <li className="item">{name}</li>;
}
```

#### 2. Opérateur Ternaire (`? :`)

L'opérateur ternaire est idéal pour les conditions simples en ligne (inline) où vous devez choisir entre deux éléments [1].

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return (
    <li className="item">
      {isPacked ? name + ' ✅' : name}
    </li>
  );
}
```

#### 3. Opérateur Logique ET (`&&`)

L'opérateur `&&` est utilisé lorsque vous souhaitez rendre un élément si une condition est vraie, et ne rien rendre si elle est fausse [1].

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return (
    <li className="item">
      {name} {isPacked && '✅'}
    </li>
  );
}
```

#### 4. Affectation à une variable

Pour des conditions plus complexes, vous pouvez affecter le JSX à une variable avant le bloc `return` [1].

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  let itemContent = <>{name}</>;
  if (isPacked) {
    itemContent = <>{name} ✅</>;
  }
  return (
    <li className="item">
      {itemContent}
    </li>
  );
}
```

#### 5. Instruction `switch`

L'instruction `switch` est utile lorsque vous avez de multiples conditions mutuellement exclusives, comme le statut d'une requête API [2].

```tsx
function StatusMessage({ status }: { status: 'loading' | 'success' | 'error' }) {
  switch (status) {
    case 'loading':
      return <p>Chargement en cours...</p>;
    case 'success':
      return <p>Données chargées avec succès !</p>;
    case 'error':
      return <p>Erreur lors du chargement des données.</p>;
    default:
      return null;
  }
}
```

### Workflows communs et Exemples concrets du monde réel

#### Exemple 1 : Gestion de l'authentification

Un cas d'utilisation très courant est l'affichage de différents composants selon que l'utilisateur est connecté ou non.

```tsx
import React, { useState } from 'react';

interface User {
  name: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  const handleLogin = () => setUser({ name: 'Alice' });
  const handleLogout = () => setUser(null);

  return (
    <div>
      <header>
        <h1>Mon Application</h1>
        {user ? (
          <div>
            <span>Bienvenue, {user.name} !</span>
            <button onClick={handleLogout}>Se déconnecter</button>
          </div>
        ) : (
          <button onClick={handleLogin}>Se connecter</button>
        )}
      </header>
    </div>
  );
}
```

#### Exemple 2 : Affichage de listes avec état de chargement

Lors de la récupération de données depuis une API, il est courant d'afficher un indicateur de chargement, puis les données, ou un message d'erreur.

```tsx
import React, { useState, useEffect } from 'react';

interface Post {
  id: number;
  title: string;
}

export default function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Simulation d'un appel API
    setTimeout(() => {
      setPosts([{ id: 1, title: 'Article 1' }, { id: 2, title: 'Article 2' }]);
      setIsLoading(false);
    }, 1000);
  }, []);

  if (isLoading) {
    return <p>Chargement des articles...</p>;
  }

  if (error) {
    return <p>Erreur : {error}</p>;
  }

  if (posts.length === 0) {
    return <p>Aucun article trouvé.</p>;
  }

  return (
    <ul>
      {posts.map((post) => (
        <li key={post.id}>{post.title}</li>
      ))}
    </ul>
  );
}
```

### Bonnes pratiques (Best practices)

1.  **Garder le JSX propre :** Évitez les conditions trop complexes ou profondément imbriquées directement dans le JSX. Si une condition devient difficile à lire, extrayez-la dans une variable ou une fonction séparée [1].
2.  **Utiliser les retours anticipés (Early Returns) :** Pour les conditions qui empêchent le rendu du composant principal (comme un état de chargement ou une erreur), utilisez un `return` anticipé au début du composant. Cela réduit l'indentation et rend le code principal plus clair [2].
3.  **Préférer l'opérateur ternaire pour les alternatives simples :** L'opérateur ternaire est souvent plus lisible qu'un `if/else` pour des choix binaires simples dans le JSX.
4.  **Faire attention aux valeurs "falsy" avec `&&` :** Assurez-vous que la condition à gauche de l'opérateur `&&` est un vrai booléen. Par exemple, si vous utilisez `count && <p>...</p>` et que `count` vaut `0`, React affichera `0` au lieu de ne rien afficher. Utilisez plutôt `count > 0 && <p>...</p>` [1].
5.  **Utiliser des composants dédiés pour la logique complexe :** Si la logique de rendu conditionnel est réutilisable (ex: vérifier les permissions d'un utilisateur), envisagez de créer un composant d'ordre supérieur (HOC) ou un composant wrapper.

### Erreurs courantes à éviter (Common mistakes)

*   **Rendre `0` accidentellement :** Comme mentionné ci-dessus, utiliser un nombre comme condition avec l'opérateur `&&` peut entraîner l'affichage inattendu de `0` [1].
*   **Conditions trop complexes en ligne :** Imbriquer plusieurs opérateurs ternaires rend le code illisible.
    *   *Mauvais :* `{isLoggedIn ? (isAdmin ? <AdminPanel /> : <UserPanel />) : <Login />}`
    *   *Bon :* Extraire cette logique dans une fonction ou utiliser des variables.
*   **Oublier la clé (`key`) lors du rendu conditionnel de listes :** Si vous rendez conditionnellement des éléments dans une liste, assurez-vous que les clés restent stables et uniques.

### Techniques avancées

#### 1. Composants d'ordre supérieur (Higher-Order Components - HOC)

Un HOC est une fonction qui prend un composant et retourne un nouveau composant. C'est un modèle avancé pour réutiliser la logique des composants, y compris le rendu conditionnel [2].

```tsx
import React from 'react';

// HOC pour vérifier l'authentification
function withAuth<P extends object>(WrappedComponent: React.ComponentType<P>) {
  return function WithAuthComponent(props: P & { isAuthenticated: boolean }) {
    if (!props.isAuthenticated) {
      return <p>Veuillez vous connecter pour voir ce contenu.</p>;
    }
    return <WrappedComponent {...props} />;
  };
}

const SecretDashboard = () => <div>Tableau de bord secret</div>;
const ProtectedDashboard = withAuth(SecretDashboard);

// Utilisation : <ProtectedDashboard isAuthenticated={true} />
```

#### 2. Render Props

Le modèle "Render Props" implique de passer une fonction comme prop à un composant. Ce composant appelle la fonction pour déterminer ce qu'il doit rendre [2].

```tsx
import React from 'react';

interface AuthProviderProps {
  render: (isAuthenticated: boolean) => React.ReactNode;
}

function AuthProvider({ render }: AuthProviderProps) {
  // Logique pour déterminer l'état d'authentification
  const isAuthenticated = true; 
  return <>{render(isAuthenticated)}</>;
}

// Utilisation
<AuthProvider
  render={(isAuthenticated) => (
    isAuthenticated ? <p>Connecté</p> : <p>Déconnecté</p>
  )}
/>
```

#### 3. React 19 et le composant `<Activity>` (Expérimental)

React 19 introduit de nouvelles façons de gérer le rendu conditionnel, notamment avec des composants expérimentaux comme `<Activity>` qui permettent de conserver l'état des composants même lorsqu'ils sont masqués, offrant une alternative plus performante au simple démontage/remontage [3].

### Considérations d'accessibilité, de performance et de sécurité

*   **Accessibilité (ARIA) :** Lors du masquage ou de l'affichage d'éléments, assurez-vous que les lecteurs d'écran sont informés des changements. Utilisez des attributs comme `aria-hidden="true"` si un élément est visuellement masqué mais doit rester dans le DOM, ou `aria-live` pour annoncer les mises à jour dynamiques.
*   **Performance :** Le rendu conditionnel est généralement très performant grâce au Virtual DOM. Cependant, le montage et démontage fréquents de composants lourds peuvent être coûteux. Dans ces cas, il peut être préférable de masquer le composant via CSS (`display: none`) plutôt que de le retirer du DOM, bien que cela dépende du cas d'utilisation.
*   **Sécurité (XSS) :** React protège automatiquement contre les attaques XSS en échappant les valeurs insérées dans le JSX. Cependant, soyez prudent si vous utilisez `dangerouslySetInnerHTML` en combinaison avec un rendu conditionnel basé sur des données utilisateur.

### Recommandations de production

*   **Standardiser les modèles :** Choisissez un style de rendu conditionnel (par exemple, privilégier les retours anticipés) et appliquez-le de manière cohérente dans tout votre projet.
*   **Tests unitaires :** Écrivez des tests pour vérifier que vos composants se rendent correctement pour chaque condition possible.
*   **Typage strict :** Utilisez TypeScript avec `strict: true` pour vous assurer que toutes les conditions (comme les valeurs `null` ou `undefined`) sont gérées.

### Références

[1] [React Documentation: Conditional Rendering](https://react.dev/learn/conditional-rendering)
[2] [Implementing Conditional Rendering in React Applications](https://www.angularminds.com/blog/conditional-rendering-in-react-applications)
[3] [The NEW Way to Conditional Render in React (Game Changer)](https://www.youtube.com/watch?v=IiGIoi8esXY)
