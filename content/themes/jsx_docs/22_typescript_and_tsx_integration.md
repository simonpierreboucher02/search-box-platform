# JSX
## TypeScript and TSX Integration

L'intégration de TypeScript avec JSX (fichiers `.tsx`) apporte une couche de sécurité indispensable pour les applications d'entreprise. En appliquant un typage statique rigoureux sur les composants, leurs propriétés (`props`), leurs états locaux (`state`) et les gestionnaires d'événements, TypeScript élimine toute une classe de bugs d'exécution avant même que le code ne soit exécuté dans le navigateur [1].

### Configuration de TypeScript pour JSX

Pour compiler et vérifier le type des fichiers `.tsx`, TypeScript s'appuie sur l'option `jsx` du fichier de configuration `tsconfig.json`. Pour les projets React modernes (React 19), il convient d'utiliser le runtime automatique [1] :

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react",
    "strict": true,
    "target": "ES2022"
  }
}
```

### Typage des Composants et des Props

Il existe plusieurs manières de typer un composant fonctionnel en TypeScript. L'approche recommandée consiste à typer directement les arguments de la fonction pour bénéficier d'une syntaxe propre et d'une intégration fluide avec les valeurs par défaut d'ES6.

```tsx
// 1. Définition de l'interface des propriétés
interface UserCardProps {
  username: string;
  email: string;
  isAdmin?: boolean; // Propriété optionnelle
  children?: React.ReactNode; // Support pour les enfants JSX
}

// 2. Typage direct de la fonction du composant
export default function UserCard({ 
  username, 
  email, 
  isAdmin = false, 
  children 
}: UserCardProps) {
  return (
    <div className="user-card">
      <h3>{username} {isAdmin && <span className="badge">Admin</span>}</h3>
      <p>Email : {email}</p>
      {children}
    </div>
  );
}
```

### Typage des Hooks Communs

TypeScript infère automatiquement le type de nombreux hooks, mais un typage explicite est parfois nécessaire pour les structures de données complexes [1].

#### 1. Typage de `useState`
```tsx
interface Task {
  id: string;
  title: string;
}

// Typage générique explicite
const [tasks, setTasks] = useState<Task[]>([]);
```

#### 2. Typage de `useRef`
Lors du typage d'un `useRef` destiné à être lié à un élément JSX, il convient d'utiliser le type d'élément HTML précis (ex: `HTMLInputElement`) et d'initialiser le ref à `null` pour que TypeScript comprenne qu'il s'agit d'un ref en lecture seule géré par React [1] :

```tsx
const inputRef = useRef<HTMLInputElement>(null);
```

### Typage des Événements

React fournit des types spécifiques pour les événements synthétiques afin de garantir la sécurité lors de l'accès aux propriétés de l'événement (comme `e.target.value`) [1] :

```tsx
import React, { useState } from 'react';

export default function SearchBar() {
  const [query, setQuery] = useState('');

  // Typage de l'événement de changement de saisie
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  // Typage de l'événement de soumission de formulaire
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log(`Recherche lancée pour : ${query}`);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" value={query} onChange={handleChange} />
      <button type="submit">Rechercher</button>
    </form>
  );
}
```

### Composants Génériques (Generic Components)

TypeScript permet de concevoir des composants JSX génériques, capables de s'adapter dynamiquement aux types de données qu'ils reçoivent en entrée. C'est une technique particulièrement puissante pour les composants de listes réutilisables ou de tables :

```tsx
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

// Déclaration d'un composant fonctionnel générique
export function GenericList<T>({ items, renderItem }: ListProps<T>) {
  return (
    <ul className="generic-list">
      {items.map((item, index) => (
        <li key={index}>
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}
```

### Références

[1] TypeScript Official Documentation, "JSX Handbook": https://www.typescriptlang.org/docs/handbook/jsx.html
