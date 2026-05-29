# React
## State Management Fundamentals

La gestion de l'état (State Management) est le cœur décisionnel de toute application React. C'est l'état qui détermine ce que l'interface utilisateur affiche à un instant donné. Contrairement aux variables JavaScript classiques qui sont réinitialisées à chaque exécution de fonction, l'état de React est **persistant à travers les re-rendus** [1].

Cette documentation explore les principes fondamentaux de la gestion d'état, la différence entre l'état local et global, les règles de mise à jour, et comment **React 19** révolutionne la gestion des états asynchrones grâce aux **Actions** et aux nouveaux hooks d'état [2].

---

### 1. Qu'est-ce que l'État dans React ?

L'état est la mémoire d'un composant. Il contient des données spécifiques au composant qui peuvent changer au fil du temps en réponse à des actions de l'utilisateur, des réponses réseau ou des minuteurs.

#### La différence fondamentale entre State et Props
Il est essentiel de bien distinguer ces deux concepts :

*   **Props (Propriétés) :** Sont transmises de l'extérieur (du parent). Elles sont **immutables** pour le composant qui les reçoit. Elles configurent le composant.
*   **State (État) :** Est créé et géré à l'**intérieur** du composant. Il est **mutable** (uniquement via sa fonction de mise à jour dédiée) et déclenche un re-rendu du composant lorsqu'il change [1].

---

### 2. Les Règles d'Or de la Mise à Jour de l'État

Pour garantir que React puisse suivre et appliquer correctement les changements d'état, vous devez respecter scrupuleusement ces trois règles :

#### Règle 1 : Ne jamais modifier l'état directement
Modifier directement une variable d'état ne déclenche pas de re-rendu car la référence mémoire reste inchangée. Vous devez toujours utiliser la fonction de mise à jour fournie par `useState` ou `useReducer` [3].

```js
// ❌ Incorrect
const [user, setUser] = useState({ name: 'Bob', age: 25 });
user.age = 26; // Pas de re-rendu !

//  Correct (Immutabilité via copie)
setUser({ ...user, age: 26 }); // Nouvelle référence, re-rendu déclenché !
```

#### Règle 2 : Les mises à jour de l'état peuvent être asynchrones (Batching)
React regroupe plusieurs mises à jour d'état au sein d'un même événement utilisateur pour éviter des re-rendus multiples et inutiles. C'est ce qu'on appelle le **batching** [4]. Par conséquent, vous ne pouvez pas lire la nouvelle valeur de l'état immédiatement après avoir appelé sa fonction de mise à jour.

```js
const [count, setCount] = useState(0);

const handleClick = () => {
  setCount(count + 1);
  console.log(count); // Affichera toujours 0 !
};
```

#### Règle 3 : Utiliser la mise à jour fonctionnelle si le nouvel état dépend du précédent
Si vous devez mettre à jour un état en vous basant sur sa valeur précédente, passez une fonction à la méthode de mise à jour. Cela garantit que vous travaillez toujours avec la valeur d'état la plus récente, même en cas de mises à jour groupées [3].

```js
// ❌ Risqué si plusieurs mises à jour s'enchaînent rapidement
setCount(count + 1);

//  Sûr et robuste
setCount(prevCount => prevCount + 1);
```

---

### 3. État Local vs État Partagé (Lifted State)

La conception de l'architecture d'état suit un principe de colocalisation : **l'état doit être maintenu le plus près possible de l'endroit où il est utilisé**.

*   **État Local :** Utilisé par un seul composant (ex: l'état ouvert/fermé d'un menu déroulant). Géré simplement avec `useState`.
*   **État Partagé :** Nécessaire à plusieurs composants frères. La solution consiste à **remonter l'état (lifting state up)** au parent commun le plus proche [5].
*   **État Global :** Requis par de nombreux composants à travers toute l'application (ex: informations d'authentification de l'utilisateur, thème graphique). Géré via le **Context API** ou des bibliothèques externes (Zustand, Redux Toolkit).

---

### 4. Révolution de l'État Asynchrone dans React 19 : Les Actions

Traditionnellement, la gestion des états liés à des opérations asynchrones (comme l'envoi d'un formulaire) nécessitait beaucoup de code répétitif pour gérer manuellement les états de chargement (`isLoading`), d'erreur (`error`) et de succès.

**React 19** simplifie radicalement ce workflow en introduisant le concept d'**Actions** (fonctions de transition asynchrones) et le hook **`useActionState`** [2].

```js
// Gestion d'état asynchrone moderne avec React 19
function UpdateProfile() {
  const [state, formAction, isPending] = useActionState(
    async (prevState, formData) => {
      try {
        await api.updateProfile(formData.get("username"));
        return { success: true, error: null };
      } catch (err) {
        return { success: false, error: err.message };
      }
    },
    { success: false, error: null }
  );

  return (
    <form action={formAction}>
      <input type="text" name="username" required />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Mise à jour...' : 'Enregistrer'}
      </button>
      {state.error && <p className="error">{state.error}</p>}
      {state.success && <p className="success">Profil mis à jour !</p>}
    </form>
  );
}
```

Grâce à `useActionState`, React gère automatiquement l'état `isPending` (qui passe à `true` au début de la promesse et repasse à `false` à la fin), réinitialise le formulaire en cas de succès, et capture les erreurs de manière robuste [2].

---

### 5. Recommandations de Conception d'État pour l'Entreprise

Pour concevoir des structures d'état performantes et faciles à maintenir :

1.  **Éviter l'état redondant (Données Dérivées) :** Ne stockez jamais dans l'état une valeur qui peut être calculée directement à partir d'autres états ou de props. Calculez-la simplement pendant le rendu.
2.  **Structurer l'état de manière plate (Flat State) :** Évitez les objets d'état profondément imbriqués. Plus l'état est plat, plus il est facile à mettre à jour sans commettre d'erreurs de mutation.
3.  **Utiliser `useReducer` pour les états complexes :** Si plusieurs variables d'état changent fréquemment ensemble ou dépendent les unes des autres, regroupez-les au sein d'un réducteur (`useReducer`) pour centraliser la logique de transition.

---

### 6. Références

*   [1] [L'état : la mémoire d'un composant - Documentation officielle](https://react.dev/learn/state-a-components-memory)
*   [2] [Annonce de React v19 - Actions et useActionState](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Mettre à jour des objets dans l'état](https://react.dev/learn/updating-objects-in-state)
*   [4] [Mises à jour d'état groupées (Batching)](https://react.dev/blog/2022/03/29/react-v18#new-feature-automatic-batching)
*   [5] [Partager l'état entre composants (Lifting State Up)](https://react.dev/learn/sharing-state-between-components)
