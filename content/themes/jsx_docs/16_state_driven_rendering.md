# JSX
## State-Driven Rendering

Le rendu piloté par l'état (State-Driven Rendering) est le cœur du paradigme réactif de React. Contrairement au développement impératif classique où le développeur manipule directement les nœuds du DOM réel pour mettre à jour l'interface, React utilise un modèle déclaratif. Vous décrivez la structure visuelle de votre interface utilisateur en JSX en fonction de l'état actuel (`state`), et React se charge de mettre à jour automatiquement et de manière optimale le DOM lorsque cet état change [1] [2].

### Le Concept d'État (State) comme Mémoire du Composant

L'état représente les données internes d'un composant qui peuvent changer au fil du temps en réponse aux interactions de l'utilisateur (saisie dans un champ, clic sur un bouton, réception d'une réponse API). Lorsqu'un état change, React déclenche instantanément un nouveau cycle de rendu pour le composant concerné et ses enfants [1].

Pour déclarer un état dans un composant fonctionnel, on utilise le hook fondamental `useState` [1] :

```tsx
import { useState } from 'react';

export default function Counter() {
  // Déclaration d'un état 'count' initialisé à 0
  const [count, setCount] = useState(0);

  return (
    <div className="counter-panel">
      <p>Valeur actuelle : <strong>{count}</strong></p>
      {/* La mise à jour de l'état via 'setCount' déclenche un re-rendu */}
      <button onClick={() => setCount(count + 1)}>
        Incrémenter
      </button>
    </div>
  );
}
```

### Le Cycle de Rendu Déclenché par l'État

Lors de l'appel d'une fonction de mise à jour de l'état (comme `setCount`), le processus suivant s'enclenche :

```
[ Interaction Utilisateur ] ──(clic)──> [ Appel de la fonction de mise à jour (setCount) ]
                                                            │
                                                            ▼
[ Planification du Re-rendu ] ────────────────────────> [ Phase de Rendu (Render Phase) ]
                                                              │ (Appel de la fonction du composant)
                                                              ▼
[ Génération du Nouveau JSX ] ────────────────────────> [ Comparaison (Reconciliation/Diffing) ]
                                                              │ (Calcul des différences de DOM Virtuel)
                                                              ▼
[ Phase de Validation (Commit) ] ─────────────────────> [ Mise à jour minimale du DOM réel ]
```

### Immuabilité de l'État : Règle d'Or en JSX

Une règle absolue en React stipule que **l'état doit être traité comme immuable (en lecture seule)** [3]. Vous ne devez jamais modifier directement la variable d'état existante, sous peine de briser le système de détection de changements de React et d'empêcher le re-rendu de l'interface.

#### Modification incorrecte d'un objet d'état [3] :
```tsx
// ERREUR : Modification directe de l'objet d'état. React ne détectera pas le changement !
const [user, setUser] = useState({ name: 'Alice', role: 'user' });
user.name = 'Bob'; 
```

#### Modification correcte via la création d'une copie [3] :
```tsx
// CORRECT : Création d'un nouvel objet à l'aide de l'opérateur de décomposition (spread)
const [user, setUser] = useState({ name: 'Alice', role: 'user' });
setUser({
  ...user,
  name: 'Bob'
});
```

### Rendu Conditionnel et de Listes Piloté par l'État

La puissance du rendu piloté par l'état se manifeste pleinement lors de la combinaison de l'état avec des structures de rendu dynamiques (boucles et conditions) en JSX :

```tsx
import { useState } from 'react';

interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
}

export default function TodoApp() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [inputValue, setInputValue] = useState('');

  const handleAddTodo = () => {
    if (inputValue.trim() === '') return;
    
    const newTodo: TodoItem = {
      id: crypto.randomUUID(),
      text: inputValue,
      completed: false
    };

    setTodos([...todos, newTodo]); // Ajout immuable au tableau
    setInputValue(''); // Réinitialisation du champ de saisie
  };

  const toggleTodo = (id: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  return (
    <div className="todo-app">
      <input 
        type="text" 
        value={inputValue} 
        onChange={(e) => setInputValue(e.target.value)} 
      />
      <button onClick={handleAddTodo}>Ajouter</button>

      {todos.length === 0 ? (
        <p>Aucune tâche pour le moment.</p>
      ) : (
        <ul>
          {todos.map(todo => (
            <li 
              key={todo.id} 
              onClick={() => toggleTodo(todo.id)}
              style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}
            >
              {todo.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

### Références

[1] React Official Documentation, "State: A Component's Memory": https://react.dev/learn/state-a-components-memory  
[2] React Official Documentation, "Render and Commit": https://react.dev/learn/render-and-commit  
[3] React Official Documentation, "Updating Objects in State": https://react.dev/learn/updating-objects-in-state
