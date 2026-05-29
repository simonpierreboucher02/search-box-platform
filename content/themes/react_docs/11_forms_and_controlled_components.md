# React
## Forms and Controlled Components

La gestion des formulaires et des saisies utilisateur est un aspect fondamental de la majorité des applications web. Historiquement, React s'est appuyé sur le concept de **composants contrôlés** pour synchroniser l'état des éléments du formulaire avec l'état JavaScript de l'application [1].

Cependant, **React 19** introduit un changement de paradigme majeur en intégrant nativement les formulaires avec le concept d'**Actions** et de nouvelles API d'état de formulaire, rendant obsolètes de nombreux patterns traditionnels [2]. Cette documentation explore en profondeur la gestion des formulaires en React, des concepts classiques aux architectures modernes basées sur React 19.

---

### 1. Composants Contrôlés vs Non Contrôlés

En HTML classique, les éléments de formulaire (comme `<input>`, `<textarea>`, `<select>`) maintiennent leur propre état interne et se mettent à jour d'eux-mêmes en réponse aux saisies utilisateur. En React, les développeurs ont le choix entre deux approches pour gérer ces éléments :

#### Composants Contrôlés (L'approche classique de React)
Dans un composant contrôlé, l'état de l'élément de formulaire est entièrement piloté par l'état de React. La valeur de l'élément est liée à une variable d'état via la prop `value`, et toute modification de cette valeur est interceptée par un gestionnaire d'événements `onChange` qui met à jour l'état de React [1].

```js
function ControlledInput() {
  const [name, setName] = useState('');

  return (
    <div className="form-group">
      <label htmlFor="name">Nom :</label>
      <input
        type="text"
        id="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <p>Valeur saisie : {name}</p>
    </div>
  );
}
```

*   **Avantages :** Permet une validation immédiate des saisies (caractère par caractère), le formatage automatique des entrées, et un contrôle total sur l'état de soumission.
*   **Inconvénients :** Provoque un re-rendu complet du composant à chaque touche pressée, ce qui peut poser des problèmes de performance sur des formulaires très complexes si la structure n'est pas optimisée.

#### Composants Non Contrôlés
Dans un composant non contrôlé, l'élément de formulaire conserve son état interne autonome dans le DOM réel. Le développeur utilise une **référence (`ref`)** pour extraire la valeur du champ uniquement lorsque cela est nécessaire (par exemple, lors de la soumission du formulaire) [3].

```js
function UncontrolledInput() {
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Nom soumis : ${inputRef.current.value}`);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" ref={inputRef} />
      <button type="submit">Soumettre</button>
    </form>
  );
}
```

---

### 2. Tableau Comparatif des Approches de Formulaires

| Caractéristique | Composants Contrôlés | Composants Non Contrôlés | Formulaires React 19 (Actions) |
| :--- | :--- | :--- | :--- |
| **Source de Vérité** | État React (`useState`) | DOM Réel | Objet `FormData` natif |
| **Performance de Saisie** | Re-rendu à chaque touche | Aucun re-rendu | Aucun re-rendu (Uncontrolled par défaut) |
| **Validation en Temps Réel** | Très simple (via l'état) | Complexe (nécessite des écouteurs DOM) | Supportée via les API de validation HTML5 |
| **Gestion du Chargement** | Manuelle (`isLoading`) | Manuelle | Automatique (`isPending` de `useActionState`) |
| **Réinitialisation du Formulaire** | Manuelle | Manuelle | Automatique en cas de succès |

---

### 3. La Révolution des Formulaires dans React 19 : Les Actions

**React 19** introduit un changement de paradigme radical en unifiant la gestion des formulaires avec les **Actions** (fonctions asynchrones de mutation de données) [2]. Au lieu d'utiliser des composants contrôlés verbeux et gourmands en re-rendus, React 19 encourage l'utilisation de formulaires non contrôlés optimisés par le navigateur, combinés avec le nouveau hook **`useActionState`** et le support natif de la prop `action` sur les formulaires [2].

```js
import { useActionState } from 'react';

// Action asynchrone qui s'exécute lors de la soumission
async function updateUsernameAction(prevState, formData) {
  const username = formData.get("username"); // Récupération directe des données
  try {
    await api.updateProfile(username);
    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function ProfileForm() {
  // useActionState gère l'état de l'action, la valeur de retour et le chargement
  const [state, formAction, isPending] = useActionState(updateUsernameAction, {
    success: false,
    error: null
  });

  return (
    <form action={formAction} className="profile-form">
      <label htmlFor="username">Nom d'utilisateur :</label>
      <input type="text" id="username" name="username" required />
      
      <button type="submit" disabled={isPending}>
        {isPending ? 'Enregistrement...' : 'Mettre à jour'}
      </button>

      {state.error && <p className="error-message">{state.error}</p>}
      {state.success && <p className="success-message">Profil mis à jour !</p>}
    </form>
  );
}
```

#### Avantages de l'approche React 19 :
1.  **Zéro Re-rendu de Saisie :** Les champs de saisie sont non contrôlés par défaut, éliminant les re-rendus inutiles pendant que l'utilisateur écrit.
2.  **Gestion Automatique du Pending :** L'état `isPending` passe automatiquement à `true` pendant l'exécution de la promesse et repasse à `false` à la fin.
3.  **Réinitialisation Automatique :** React réinitialise automatiquement les champs du formulaire en cas de succès de l'action [2].
4.  **Accès aux données simplifié :** L'utilisation de l'objet standard `FormData` permet de récupérer facilement toutes les valeurs du formulaire sans avoir à créer une variable d'état pour chaque champ.

---

### 4. Accéder au Statut du Formulaire : `useFormStatus`

Dans les architectures de design systems complexes, il est fréquent qu'un bouton de soumission ou un indicateur visuel situé profondément dans l'arbre de composants ait besoin de connaître le statut de chargement du formulaire parent.

React 19 introduit le hook **`useFormStatus`** dans le paquet `react-dom` pour résoudre ce problème sans recourir au *prop drilling* ou à des contextes personnalisés [2].

```js
import { useFormStatus } from 'react-dom';

function SubmitButton() {
  // Extrait le statut du formulaire parent le plus proche
  const { pending, data, method, action } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className="btn-submit">
      {pending ? 'Envoi en cours...' : 'Soumettre'}
    </button>
  );
}
```

> **Règle d'or de `useFormStatus`**
> Le hook `useFormStatus` doit impérativement être appelé à l'intérieur d'un composant qui est rendu **à l'intérieur** de l'élément `<form>`. Il ne peut pas lire le statut d'un formulaire défini dans le même composant que lui.

---

### 5. Recommandations pour l'Entreprise et Production

Pour concevoir des formulaires robustes et sécurisés à grande échelle :

1.  **Valider les Données Côté Client et Côté Serveur :** Utilisez les validations HTML5 natives (comme `required`, `pattern`, `min`, `max`) pour un retour utilisateur rapide, mais validez systématiquement l'intégralité des données côté serveur au sein de vos Actions pour des raisons de sécurité.
2.  **Utiliser des Bibliothèques pour les Formulaires Complexes :** Si votre application comporte des formulaires géants avec des validations conditionnelles complexes ou des structures dynamiques, utilisez des solutions éprouvées comme **React Hook Form** combinées avec des schémas de validation (Zod, Yup).
3.  **Garantir l'Accessibilité (a11y) :** Associez toujours chaque champ de saisie à un élément `<label>` explicite en utilisant l'attribut `htmlFor`. Utilisez des attributs ARIA comme `aria-invalid` et `aria-describedby` pour guider les lecteurs d'écran en cas d'erreur de saisie.

---

### 6. Références

*   [1] [Composants contrôlés - Ancienne documentation de référence](https://legacy.reactjs.org/docs/forms.html#controlled-components)
*   [2] [Annonce de React v19 - Améliorations des formulaires et useActionState](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Composants non contrôlés](https://legacy.reactjs.org/docs/uncontrolled-components.html)
