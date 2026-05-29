# React
## Conditional Rendering Patterns

Le rendu conditionnel est le mécanisme par lequel une application React affiche différentes parties de l'interface utilisateur en fonction de conditions logiques ou de l'état actuel de l'application. Contrairement à d'autres frameworks qui utilisent des directives propriétaires (comme `v-if` ou `*ngIf`), React s'appuie entièrement sur les **structures de contrôle JavaScript standards** [1].

Cette documentation explore en profondeur les différents patterns de rendu conditionnel, leurs pièges de performance et de sémantique, et comment **React 19** simplifie l'affichage asynchrone grâce à Suspense et aux nouvelles API d'état [2].

---

### 1. Les Patterns de Rendu Conditionnel Standards

Il existe quatre manières principales d'implémenter du rendu conditionnel dans les composants React. Chacune est adaptée à des scénarios spécifiques.

#### Pattern 1 : L'instruction `if` classique
Idéal pour les conditions complexes ou lorsque vous devez retourner des arbres de composants radicalement différents (comme un écran de chargement complet ou un écran d'erreur) [1].

```js
function UserProfile({ user, isLoading }) {
  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <p>Utilisateur non trouvé.</p>;
  }

  return <ProfileDetails user={user} />;
}
```

#### Pattern 2 : L'opérateur ternaire (`condition ? vrai : faux`)
C'est la solution de choix pour insérer des conditions directement à l'intérieur du JSX, permettant de modifier une petite partie de l'interface ou de changer une classe CSS [1].

```js
return (
  <div className="status-badge">
    Statut : {isOnline ? <span className="online">En ligne</span> : <span className="offline">Hors ligne</span>}
  </div>
);
```

#### Pattern 3 : L'opérateur logique ET (`&&`)
Utilisé pour afficher un élément uniquement si une condition est vraie, et ne rien afficher du tout si elle est fausse [1].

```js
return (
  <div className="dashboard">
    <h1>Tableau de bord</h1>
    {hasUnreadMessages && <NotificationDot />}
  </div>
);
```

>  **Attention au piège du nombre `0` avec l'opérateur `&&`**
> Si la condition à gauche de l'opérateur `&&` s'évalue à `0` (un nombre), JavaScript considère cette valeur comme falsy mais React affichera physiquement le chiffre `0` à l'écran. Pour l'éviter, convertissez toujours explicitement la condition en booléen.
> ```js
> // ❌ Affichera "0" si la liste est vide
> {items.length && <List items={items} />}
> 
> //  Correct
> {items.length > 0 && <List items={items} />}
> ```

#### Pattern 4 : Retourner `null` pour masquer un composant
Si un composant ne doit rien afficher sous certaines conditions, il peut simplement retourner `null`. React ne créera aucun nœud dans le DOM réel pour ce composant [1].

```js
function WarningBanner({ show }) {
  if (!show) return null;
  return <div className="warning">Attention, action critique !</div>;
}
```

---

### 2. Tableau Comparatif des Patterns de Rendu Conditionnel

| Pattern | Syntaxe | Idéal pour... | Piège courant |
| :--- | :--- | :--- | :--- |
| **Instruction `if`** | `if (cond) { return ... }` | Structures de rendu radicalement différentes, retours anticipés. | Peut dupliquer du code de structure de page si mal utilisé. |
| **Opérateur Ternaire** | `cond ? <A /> : <B />` | Alternatives simples au sein du JSX. | Devient illisible si imbriqué de manière multiple. |
| **Opérateur `&&`** | `cond && <A />` | Affichage optionnel (vrai ou rien). | Affiche `0` ou `NaN` si la condition est numérique ou indéfinie. |
| **Retour `null`** | `if (!cond) return null` | Composants qui décident eux-mêmes de se masquer. | Peut masquer des bugs de flux de données si le parent ignore l'état. |

---

### 3. Rendu Conditionnel Avancé : `switch` et Objets de Configuration

Pour des conditions multiples (comme la gestion des états d'un composant de type "étape par étape" ou "wizard"), les instructions `switch` ou l'utilisation d'objets de configuration JavaScript sont fortement recommandées pour maintenir la lisibilité du code.

```js
// Utilisation d'un objet de configuration pour un rendu conditionnel propre
const STATUS_COMPONENTS = {
  idle: <IdleView />,
  loading: <LoadingSpinner />,
  success: <SuccessMessage />,
  error: <ErrorMessage />
};

function StatusDisplay({ status }) {
  // Retourne le bon composant ou une vue par défaut
  return STATUS_COMPONENTS[status] || <UnknownStatusView />;
}
```

---

### 4. Simplification de l'Affichage Asynchrone dans React 19

Dans les applications modernes, le rendu conditionnel est souvent lié au chargement de données asynchrones. **React 19** consacre l'utilisation de **Suspense** et de la nouvelle API **`use`** pour gérer ces scénarios de manière déclarative, éliminant le besoin de gérer manuellement des états de chargement booléens dans vos composants [2].

```js
import { Suspense, use } from 'react';

// Composant enfant qui consomme une promesse directement pendant le rendu !
function UserDetails({ userPromise }) {
  const user = use(userPromise); // Suspend le composant tant que la promesse n'est pas résolue
  return <div>Profil de {user.name}</div>;
}

// Parent qui définit la frontière de chargement (Suspense)
function ProfilePage({ userPromise }) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <UserDetails userPromise={userPromise} />
    </Suspense>
  );
}
```

Grâce à ce pattern, le rendu conditionnel de l'état de chargement est déporté de manière déclarative au niveau de la frontière `Suspense`, simplifiant considérablement le code des composants de présentation [2].

---

### 5. Recommandations de Conception pour l'Entreprise

Pour garantir la clarté et la maintenabilité de vos interfaces à grande échelle :

1.  **Proscrire les ternaires imbriqués :** Ne chaînez jamais plusieurs opérateurs ternaires à la suite dans le JSX (`cond1 ? <A /> : cond2 ? <B /> : <C />`). C'est une source majeure d'erreurs de lecture. Extrayez cette logique dans une fonction ou un sous-composant dédié.
2.  **Garder le JSX plat :** Si votre JSX contient trop de blocs conditionnels imbriqués, divisez-le en composants plus petits et spécialisés. Un fichier JSX ne devrait pas dépasser 150 à 200 lignes pour rester lisible.
3.  **Gérer proprement les états d'erreur :** Utilisez toujours des **Error Boundaries** pour capturer et afficher un rendu conditionnel de secours en cas de crash inattendu d'un composant enfant.

---

### 6. Références

*   [1] [Rendu conditionnel - Documentation officielle](https://react.dev/learn/conditional-rendering)
*   [2] [Annonce de React v19 - API use et intégration de Suspense](https://react.dev/blog/2024/12/05/react-19)
