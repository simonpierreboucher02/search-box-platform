# JSX
## Forms and User Input

La gestion des formulaires et des saisies utilisateur en JSX est un aspect central du développement d'applications interactives. React propose deux approches distinctes pour gérer l'état des éléments de saisie (champs texte, cases à cocher, listes déroulantes) : les **Composants Contrôlés** et les **Composants Non Contrôlés**. De plus, React 19 introduit des fonctionnalités majeures pour simplifier la gestion des formulaires via les Actions [1] [2].

### Composants Contrôlés vs Non Contrôlés

#### 1. Composants Contrôlés (Recommandé pour la validation en temps réel)
Dans un composant contrôlé, la source unique de vérité pour la valeur de saisie est l'état local de React (`state`). La valeur de l'élément DOM (l'attribut `value` en JSX) est liée à cet état, et toute modification déclenche un gestionnaire d'événement qui met à jour l'état [1].

```tsx
import { useState } from 'react';

export default function ControlledForm() {
  const [email, setEmail] = useState('');

  return (
    <div className="form-group">
      <label htmlFor="email-input">Adresse Email :</label>
      <input 
        id="email-input"
        type="email" 
        value={email} // Liaison bidirectionnelle
        onChange={(e) => setEmail(e.target.value)} 
      />
      <p>Valeur saisie : {email}</p>
    </div>
  );
}
```

#### 2. Composants Non Contrôlés (Recommandé pour la simplicité ou l'intégration de bibliothèques tierces)
Dans un composant non contrôlé, l'état de la saisie est géré directement par le DOM réel. On utilise une référence (`ref`) pour extraire la valeur du champ uniquement lorsque cela est nécessaire (par exemple, lors de la soumission du formulaire).

```tsx
import { useRef } from 'react';

export default function UncontrolledForm() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    alert(`Valeur soumise : ${inputRef.current?.value}`);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" ref={inputRef} />
      <button type="submit">Soumettre</button>
    </form>
  );
}
```

### Éléments de Saisie Spécifiques en JSX

Certains éléments de formulaire HTML se comportent différemment ou possèdent des propriétés spécifiques en JSX pour unifier leur API :

*   **Zone de Texte (`<textarea>`) :** Contrairement à HTML où le contenu est placé entre les balises d'ouverture et de fermeture, en JSX, `<textarea>` utilise l'attribut `value` comme un `<input>` standard.
*   **Liste Déroulante (`<select>`) :** L'option sélectionnée est définie en passant l'attribut `value` directement sur la balise `<select>` plutôt qu'en ajoutant un attribut `selected` sur l'élément `<option>`.
*   **Case à Cocher et Bouton Radio :** Ils utilisent l'attribut `checked` (booléen) à la place de `value` pour représenter leur état d'activation.

### Révolution des Formulaires dans React 19 : Les Actions

React 19 transforme la gestion des formulaires en introduisant le support natif des fonctions asynchrones directement dans l'attribut `action` de la balise `<form>`. Ces fonctions, appelées **Actions**, gèrent automatiquement le cycle de vie de la soumission, les états d'attente (pending), et la gestion des erreurs [2] [3].

```tsx
import { useActionState } from 'react';

// Fonction d'action asynchrone pour soumettre les données
async function updateProfile(prevState: any, formData: FormData) {
  const username = formData.get('username');
  try {
    // Simulation d'un appel API asynchrone
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { success: true, message: `Profil mis à jour pour ${username}` };
  } catch (error) {
    return { success: false, message: 'Échec de la mise à jour' };
  }
}

export default function ProfileForm() {
  // useActionState gère l'état de l'action, le résultat et l'état d'attente (isPending)
  const [state, formAction, isPending] = useActionState(updateProfile, null);

  return (
    <form action={formAction}>
      <input type="text" name="username" required disabled={isPending} />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Envoi...' : 'Mettre à jour'}
      </button>
      {state && <p className={state.success ? 'text-success' : 'text-danger'}>{state.message}</p>}
    </form>
  );
}
```

### Références

[1] React Official Documentation, "State: A Component's Memory": https://react.dev/learn/state-a-components-memory  
[2] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide  
[3] React Official Documentation, "useActionState": https://react.dev/reference/react/useActionState
