# React
## State Hooks (useState, useReducer)

La gestion d'état local au sein des composants fonctionnels est orchestrée principalement par deux Hooks fondamentaux : **`useState`** et **`useReducer`** [1]. Alors que `useState` est la solution idéale pour les états simples et indépendants, `useReducer` s'impose pour gérer des structures d'état complexes impliquant des transitions logiques multiples [2].

Cette documentation explore en profondeur le fonctionnement interne de ces deux Hooks d'état, leurs règles de mise à jour, et comment **React 19** enrichit la gestion d'état avec de nouvelles API de transition asynchrones [3].

---

### 1. Le Hook `useState` : L'État Simple

`useState` permet de déclarer une variable d'état unique au sein d'un composant fonctionnel [1]. Il accepte une valeur initiale et retourne un tableau contenant deux éléments : la valeur actuelle de l'état et une fonction permettant de la mettre à jour [1].

```js
const [state, setState] = useState(initialState);
```

#### Initialisation Paresseuse (Lazy Initialization)
Si la valeur initiale de l'état nécessite un calcul coûteux (comme la lecture d'une valeur dans le `localStorage` ou le filtrage d'un grand tableau), vous devez passer une **fonction d'initialisation** plutôt qu'une valeur directe. React n'exécutera cette fonction que lors du tout premier rendu du composant [1].

```js
// ❌ Mauvaise pratique (Lit le localStorage à CHAQUE rendu !)
const [token, setToken] = useState(localStorage.getItem('auth_token'));

//  Bonne pratique (Exécute la lecture UNIQUEMENT au montage)
const [token, setToken] = useState(() => localStorage.getItem('auth_token'));
```

#### Mises à jour fonctionnelles
Lorsque le nouvel état dépend directement de l'état précédent, il est impératif d'utiliser une fonction de mise à jour pour éviter des désynchronisations d'état liées au regroupement des rendus (batching) [1].

```js
// Sûr et robuste
setCount(prevCount => prevCount + 1);
```

---

### 2. Le Hook `useReducer` : L'État Complexe

Pour les composants gérant des états complexes avec de multiples variables interconnectées, ou lorsque les règles de transition d'état sont nombreuses, `useReducer` offre une architecture plus structurée et prévisible, inspirée du modèle Redux [2].

Il s'appuie sur trois concepts clés :
1.  **State (État) :** L'objet d'état unique et immutable.
2.  **Action :** Un objet décrivant l'intention de changement (contenant généralement un type et des données facultatives).
3.  **Reducer (Réducteur) :** Une fonction pure acceptant l'état actuel et l'action, et retournant le tout nouvel état.

```js
// 1. Définition du réducteur (en dehors du composant)
const initialState = { count: 0, history: [] };

function counterReducer(state, action) {
  switch (action.type) {
    case 'increment':
      return {
        count: state.count + 1,
        history: [...state.history, 'Incremented']
      };
    case 'decrement':
      return {
        count: state.count - 1,
        history: [...state.history, 'Decremented']
      };
    case 'reset':
      return { count: 0, history: [] };
    default:
      throw new Error(`Action non supportée : ${action.type}`);
  }
}

// 2. Utilisation dans le composant
function Counter() {
  const [state, dispatch] = useReducer(counterReducer, initialState);

  return (
    <div>
      <p>Compteur : {state.count}</p>
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>-</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}
```

---

### 3. Tableau Comparatif : `useState` vs `useReducer`

| Caractéristique | `useState` | `useReducer` |
| :--- | :--- | :--- |
| **Complexité de l'État** | Idéal pour les types primitifs (nombres, chaînes, booléens) ou objets simples. | Recommandé pour les objets profondément imbriqués ou états multiples liés. |
| **Logique de Transition** | Simple (écrasement direct de la valeur). | Complexe (centralisée dans un réducteur pur). |
| **Testabilité** | Plus difficile à tester indépendamment du composant. | Très simple à tester unitairement (le réducteur est une fonction pure externe). |
| **Boilerplate** | Très faible. | Plus élevé (nécessite de définir des actions, types et un réducteur). |

---

### 4. Amélioration Majeure de React 19 : `useActionState`

**React 19** introduit une évolution majeure pour la gestion des états asynchrones avec le hook **`useActionState`** (anciennement appelé `useFormState` dans les versions préliminaires) [3]. Ce Hook est spécialement conçu pour encapsuler l'état d'une action asynchrone (comme l'envoi d'un formulaire), éliminant le besoin de gérer manuellement des variables de chargement ou d'erreur via `useState` [3].

```js
import { useActionState } from 'react';

async function updateEmailAction(prevState, formData) {
  const email = formData.get("email");
  try {
    await api.saveEmail(email);
    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function EmailForm() {
  // Gère automatiquement l'état de retour de l'action asynchrone
  const [state, formAction, isPending] = useActionState(updateEmailAction, {
    success: false,
    error: null
  });

  return (
    <form action={formAction}>
      <input type="email" name="email" required />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Enregistrement...' : 'Enregistrer'}
      </button>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}
```

---

### 5. Recommandations pour l'Entreprise et Production

Pour concevoir des architectures d'état performantes et faciles à maintenir :

1.  **Garder l'état plat (Flat State) :** Évitez de stocker des structures d'objets profondément imbriquées. Plus votre état est plat, plus les mises à jour sont simples et exemptes d'erreurs de mutation.
2.  **Calculer les données dérivées en direct :** Ne stockez jamais dans l'état une valeur qui peut être calculée directement à partir de l'état actuel ou des props. Calculez-la simplement pendant la phase de rendu (le compilateur React 19 se chargera de l'optimiser si nécessaire).
3.  **Typer rigoureusement les Actions de `useReducer` :** Si vous utilisez TypeScript, définissez des types d'unions strictes pour vos actions (`type CounterAction = { type: 'increment' } | { type: 'decrement' }`) pour garantir qu'aucune action invalide ne puisse être distribuée.

---

### 6. Références

*   [1] [useState - Documentation officielle](https://react.dev/reference/react/useState)
*   [2] [useReducer - Documentation officielle](https://react.dev/reference/react/useReducer)
*   [3] [Annonce de React v19 - Présentation de useActionState](https://react.dev/blog/2024/12/05/react-19)
