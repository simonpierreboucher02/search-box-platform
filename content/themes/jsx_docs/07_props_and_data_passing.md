# JSX
## Props and Data Passing

Les propriétés, communément appelées **props**, constituent le mécanisme fondamental de transfert de données au sein d'une application React. Elles permettent à un composant parent de transmettre des informations (valeurs primitives, objets, tableaux, fonctions ou même d'autres éléments JSX) à ses composants enfants. Ce flux de données unidirectionnel (du parent vers l'enfant) garantit la prévisibilité de l'interface et facilite le débogage [1] [2].

### Nature et Caractéristiques des Props

*   **Flux de données descendant (Top-Down Data Flow) :** Les props se propagent exclusivement du haut vers le bas de l'arbre des composants. Un composant enfant ne peut pas modifier directement les props qu'il reçoit.
*   **Lecture seule (Read-Only) :** Les props sont strictement immuables pour le composant qui les reçoit. Si un composant a besoin de modifier une valeur en réponse à une interaction utilisateur, il doit demander à son parent de mettre à jour son état local via une fonction de rappel (callback) transmise en prop [1].
*   **Typage statique :** En utilisant TypeScript (`.tsx`), les props peuvent être rigoureusement typées pour garantir qu'aucune propriété requise n'est omise ou transmise avec un type incorrect à la compilation [2].

### Syntaxe de Passage et de Réception des Props

En JSX, les props sont transmises sous forme d'attributs sur la balise du composant [1]. Elles sont ensuite reçues sous la forme d'un objet unique passé comme premier argument de la fonction du composant [2].

#### Passage des Props par le Parent :
```tsx
<UserProfile 
  username="Alice" 
  age={28} 
  isPremium={true} 
  onLogout={() => console.log('Déconnexion')}
/>
```

#### Réception et Destructuration par l'Enfant :
```tsx
interface UserProfileProps {
  username: string;
  age: number;
  isPremium?: boolean; // Propriété optionnelle
  onLogout: () => void;
}

// Utilisation de la destructuration d'objet et des valeurs par défaut d'ES6
export default function UserProfile({ 
  username, 
  age, 
  isPremium = false, 
  onLogout 
}: UserProfileProps) {
  return (
    <div className="profile">
      <h3>{username} ({age} ans)</h3>
      {isPremium && <span className="badge">Premium</span>}
      <button onClick={onLogout}>Se déconnecter</button>
    </div>
  );
}
```

### Le Rôle des Valeurs par Défaut et des Paramètres du Compilateur

Dans les versions antérieures de React, les valeurs par défaut des propriétés des composants fonctionnels pouvaient être définies via la propriété statique `defaultProps`. 

Dans React 19, **`defaultProps` pour les composants fonctionnels a été officiellement supprimé** [3]. Les développeurs doivent désormais utiliser les paramètres par défaut standards d'ES6 directement lors de la destructuration des props au sein de la signature de la fonction [3], comme illustré dans l'exemple ci-dessus (`isPremium = false`).

### Techniques Avancées de Passage de Données

#### 1. L'Opérateur de Décomposition (Spread Operator)
Si vous disposez d'un objet contenant déjà toutes les propriétés requises par un composant enfant, vous pouvez utiliser l'opérateur de décomposition (`...`) pour lui transmettre l'intégralité des propriétés d'un seul coup :

```tsx
const userDetails = { username: 'Bob', age: 34, isPremium: true };

// Équivaut à : <UserProfile username="Bob" age={34} isPremium={true} />
<UserProfile {...userDetails} onLogout={handleLogout} />
```

*Attention :* Bien que pratique, l'utilisation excessive de l'opérateur spread peut masquer les dépendances réelles d'un composant et rendre le code plus difficile à analyser statiquement.

#### 2. Passage de Fonctions comme Props (Inversion de Contrôle)
Pour permettre à un composant enfant de notifier son parent d'un événement, on lui transmet une fonction de rappel :

```tsx
interface ItemSelectorProps {
  onItemSelected: (itemId: string) => void;
}

function ItemSelector({ onItemSelected }: ItemSelectorProps) {
  return (
    <button onClick={() => onItemSelected('item-42')}>
      Sélectionner l'élément 42
    </button>
  );
}
```

### Références

[1] React Official Documentation, "Passing Props to a Component": https://react.dev/learn/passing-props-to-a-component  
[2] TypeScript Official Documentation, "JSX Handbook": https://www.typescriptlang.org/docs/handbook/jsx.html  
[3] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide
