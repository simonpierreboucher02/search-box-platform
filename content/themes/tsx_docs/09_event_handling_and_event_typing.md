# TSX
## 9. Event Handling and Event Typing

La gestion des événements (Event Handling) et leur typage (Event Typing) constituent le cœur de l'interactivité dans les applications React modernes développées avec TypeScript (TSX). Cette section explore en profondeur les mécanismes sous-jacents, les bonnes pratiques et les techniques avancées pour gérer les interactions utilisateur de manière robuste, performante et type-safe.

### Aperçu et Concepts clés

Dans l'écosystème React, la gestion des événements diffère de celle du Document Object Model (DOM) natif. React implémente son propre système d'événements synthétiques (Synthetic Events) pour garantir une compatibilité inter-navigateurs et optimiser les performances [1]. Lorsqu'un utilisateur interagit avec l'interface (clic, saisie au clavier, soumission de formulaire), React intercepte l'événement natif, l'enveloppe dans une instance de `SyntheticEvent`, et le transmet aux gestionnaires d'événements définis dans les composants.

L'intégration de TypeScript apporte une couche de sécurité supplémentaire en permettant de typer précisément ces événements. Le typage des événements garantit que les développeurs accèdent aux propriétés correctes de l'objet événement, évitant ainsi les erreurs d'exécution courantes et améliorant l'expérience de développement grâce à l'autocomplétion et à la vérification statique [2].

### Terminologie

Pour appréhender pleinement la gestion des événements en TSX, il est essentiel de maîtriser la terminologie suivante :

| Terme | Définition |
|-------|------------|
| **SyntheticEvent** | L'enveloppe multi-navigateurs de React autour de l'événement natif du navigateur. Elle possède la même interface que l'événement natif, y compris `stopPropagation()` et `preventDefault()`, mais fonctionne de manière identique sur tous les navigateurs [1]. |
| **Event Handler** | Une fonction définie dans un composant React, chargée de réagir à un événement spécifique (par exemple, `handleClick`, `handleChange`). |
| **Event Delegation** | Une technique d'optimisation où React attache un seul écouteur d'événements à la racine de l'application, plutôt que d'attacher des écouteurs individuels à chaque nœud du DOM [3]. |
| **Capture Phase** | La première phase de la propagation d'un événement, où l'événement descend de la racine du DOM vers l'élément cible [3]. |
| **Bubble Phase** | La phase finale de la propagation, où l'événement remonte de l'élément cible vers la racine du DOM [3]. |
| **Event.target** | L'élément du DOM qui a déclenché l'événement (l'élément le plus profondément imbriqué) [3]. |
| **Event.currentTarget** | L'élément du DOM auquel le gestionnaire d'événements est actuellement attaché [3]. |

### Comportement du système de types

Le système de types de TypeScript, lorsqu'il est couplé à React, offre une granularité exceptionnelle pour le typage des événements. React fournit des types spécifiques pour chaque catégorie d'événement, dérivés de l'interface de base `SyntheticEvent`.

#### Types d'événements courants

Les types d'événements les plus fréquemment utilisés en TSX incluent :

*   `React.MouseEvent<T>` : Pour les événements de souris (clics, survols).
*   `React.ChangeEvent<T>` : Pour les modifications de valeur dans les éléments de formulaire (input, select, textarea).
*   `React.KeyboardEvent<T>` : Pour les interactions au clavier.
*   `React.FormEvent<T>` : Pour la soumission de formulaires.
*   `React.FocusEvent<T>` : Pour les événements de focus et de perte de focus (blur).

Le paramètre générique `<T>` représente le type de l'élément HTML sur lequel l'événement est déclenché (par exemple, `HTMLButtonElement`, `HTMLInputElement`, `HTMLFormElement`). Cette précision permet à TypeScript de déduire correctement les propriétés disponibles sur `event.currentTarget` [4].

#### Inférence de types

Dans de nombreux cas, TypeScript est capable d'inférer automatiquement le type de l'événement si le gestionnaire est défini en ligne (inline) dans le JSX. Cependant, lorsque le gestionnaire est extrait dans une fonction séparée, il est impératif de déclarer explicitement le type de l'événement pour bénéficier de la vérification de types [5].

### Comportement du rendu

La gestion des événements a un impact direct sur le cycle de rendu de React. Lorsqu'un gestionnaire d'événements met à jour l'état d'un composant (via `useState` ou `useReducer`), React planifie un nouveau rendu pour refléter ces modifications dans l'interface utilisateur.

#### Batching des mises à jour d'état

Depuis React 18, et consolidé dans React 19, React effectue un "batching" (regroupement) automatique des mises à jour d'état déclenchées à l'intérieur des gestionnaires d'événements. Cela signifie que si plusieurs appels à des fonctions de mise à jour d'état se produisent dans le même gestionnaire, React ne déclenchera qu'un seul rendu, optimisant ainsi les performances.

#### Fonctions fléchées et re-rendus

L'utilisation de fonctions fléchées anonymes directement dans les props d'événements (par exemple, `onClick={() => doSomething()}`) crée une nouvelle instance de fonction à chaque rendu du composant. Bien que cela soit généralement inoffensif pour les composants simples, cela peut entraîner des re-rendus inutiles pour les composants enfants optimisés (utilisant `React.memo`) si ces fonctions leur sont passées en tant que props [6].

### Architecture des composants

Une architecture robuste pour la gestion des événements implique souvent de séparer la logique métier de la présentation.

#### Passage de gestionnaires en tant que Props

Il est courant que les composants parents définissent la logique de gestion des événements et passent les fonctions correspondantes aux composants enfants via les props. Cette approche favorise la réutilisabilité des composants de présentation (dumb components) qui se contentent de déclencher les événements sans se soucier de la logique sous-jacente [1].

#### Naming Conventions

Par convention, les props représentant des événements doivent commencer par `on` suivi d'une majuscule (par exemple, `onSmash`, `onPlayMovie`), tandis que les fonctions implémentant la logique doivent commencer par `handle` (par exemple, `handleClick`, `handleFormSubmit`) [1].

### Syntaxe et règles d'écriture

La syntaxe pour attacher des gestionnaires d'événements en TSX utilise le camelCase, contrairement au HTML natif qui utilise le minuscule.

```tsx
// Correct en TSX
<button onClick={handleClick}>Cliquez-moi</button>

// Incorrect (syntaxe HTML)
<button onclick="handleClick()">Cliquez-moi</button>
```

De plus, en TSX, vous passez une référence à la fonction, et non une chaîne de caractères ou un appel de fonction immédiat.

```tsx
// Correct : passage de la référence
<button onClick={handleClick}>Cliquez-moi</button>

// Incorrect : appel immédiat lors du rendu
<button onClick={handleClick()}>Cliquez-moi</button>
```

### Workflows communs et Exemples concrets du monde réel

Cette section présente des exemples de code de production complets, typés avec précision, illustrant les workflows les plus courants en React 19.

#### 1. Gestion des clics (Mouse Events)

Le typage des événements de souris nécessite l'utilisation de `React.MouseEvent`.

```tsx
import React, { useState } from 'react';

interface ButtonProps {
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const CustomButton: React.FC<ButtonProps> = ({ label, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
    >
      {label}
    </button>
  );
};

export const ClickWorkflow: React.FC = () => {
  const [clickCount, setClickCount] = useState<number>(0);

  const handleButtonClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Accès sécurisé aux propriétés de l'événement
    console.log(`Bouton cliqué aux coordonnées : X=${event.clientX}, Y=${event.clientY}`);
    setClickCount((prev) => prev + 1);
  };

  return (
    <div className="p-6">
      <h2 className="text-xl mb-4">Compteur de clics : {clickCount}</h2>
      <CustomButton label="Incrémenter" onClick={handleButtonClick} />
    </div>
  );
};
```

#### 2. Gestion des formulaires (Form et Change Events)

La gestion des formulaires implique souvent de capturer les modifications des champs de saisie et de gérer la soumission globale.

```tsx
import React, { useState } from 'react';

interface UserData {
  username: string;
  email: string;
  role: 'admin' | 'user' | 'guest';
}

export const FormWorkflow: React.FC = () => {
  const [formData, setFormData] = useState<UserData>({
    username: '',
    email: '',
    role: 'user',
  });

  // Gestionnaire générique pour les inputs et selects
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.currentTarget;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); // Empêche le rechargement de la page
    console.log('Données soumises :', formData);
    // Logique d'envoi à l'API...
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto p-4 border rounded shadow">
      <div className="mb-4">
        <label htmlFor="username" className="block mb-1">Nom d'utilisateur</label>
        <input
          type="text"
          id="username"
          name="username"
          value={formData.username}
          onChange={handleInputChange}
          className="w-full p-2 border rounded"
          required
        />
      </div>

      <div className="mb-4">
        <label htmlFor="email" className="block mb-1">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleInputChange}
          className="w-full p-2 border rounded"
          required
        />
      </div>

      <div className="mb-4">
        <label htmlFor="role" className="block mb-1">Rôle</label>
        <select
          id="role"
          name="role"
          value={formData.role}
          onChange={handleInputChange}
          className="w-full p-2 border rounded"
        >
          <option value="admin">Administrateur</option>
          <option value="user">Utilisateur</option>
          <option value="guest">Invité</option>
        </select>
      </div>

      <button type="submit" className="w-full p-2 bg-green-500 text-white rounded">
        S'inscrire
      </button>
    </form>
  );
};
```

#### 3. Gestion du clavier (Keyboard Events)

Les événements clavier sont cruciaux pour l'accessibilité et les raccourcis.

```tsx
import React, { useState } from 'react';

export const KeyboardWorkflow: React.FC = () => {
  const [inputValue, setInputValue] = useState<string>('');
  const [messages, setMessages] = useState<string[]>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (inputValue.trim()) {
        setMessages((prev) => [...prev, inputValue.trim()]);
        setInputValue('');
      }
    } else if (event.key === 'Escape') {
      setInputValue('');
      event.currentTarget.blur(); // Retire le focus
    }
  };

  return (
    <div className="p-4">
      <ul className="mb-4 space-y-2">
        {messages.map((msg, index) => (
          <li key={index} className="p-2 bg-gray-100 rounded">{msg}</li>
        ))}
      </ul>
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Appuyez sur Entrée pour envoyer, Échap pour annuler"
        className="w-full p-2 border rounded"
      />
    </div>
  );
};
```

### Bonnes pratiques

1.  **Typage explicite des gestionnaires extraits** : Toujours typer les paramètres des fonctions de gestion d'événements lorsqu'elles sont définies en dehors du JSX pour garantir la sécurité des types [5].
2.  **Utilisation de `currentTarget`** : Privilégier `event.currentTarget` par rapport à `event.target` lors de l'accès aux propriétés de l'élément. `currentTarget` fait référence à l'élément auquel le gestionnaire est attaché, ce qui est généralement ce que l'on souhaite, tandis que `target` peut être un élément enfant cliqué [4].
3.  **Délégation d'événements manuelle pour les listes volumineuses** : Bien que React utilise la délégation d'événements en interne, pour des listes très longues, il peut être judicieux d'attacher un seul gestionnaire au conteneur parent et d'utiliser les attributs de données (`data-*`) pour identifier l'élément cliqué, réduisant ainsi la surcharge mémoire [6].
4.  **Memoization avec `useCallback`** : Utiliser `useCallback` pour mémoriser les gestionnaires d'événements passés en tant que props à des composants enfants optimisés, afin d'éviter des re-rendus inutiles [6].

### Erreurs courantes à éviter

*   **Oublier `preventDefault()`** : Ne pas appeler `event.preventDefault()` dans un gestionnaire `onSubmit` entraînera le rechargement de la page, perdant ainsi l'état de l'application React [6].
*   **Appel immédiat de la fonction** : Écrire `onClick={handleClick()}` au lieu de `onClick={handleClick}`. Cela exécute la fonction lors du rendu, et non lors du clic [1].
*   **Typage générique excessif** : Utiliser `any` ou des types trop génériques comme `Event` au lieu des types spécifiques de React (par exemple, `React.MouseEvent`), ce qui annule les avantages de TypeScript [4].
*   **Confusion entre Capture et Bubble** : Ne pas comprendre la différence entre la phase de capture (`onClickCapture`) et la phase de bouillonnement (`onClick`), ce qui peut conduire à des comportements inattendus lors de l'interception d'événements [3].

### Techniques avancées

#### Surcharge de fonctions (Function Overloads) pour les gestionnaires flexibles

Dans certains cas, vous souhaitez créer des gestionnaires d'événements qui peuvent accepter soit l'événement brut, soit une valeur extraite. Les surcharges de fonctions TypeScript permettent de modéliser cela élégamment [4].

```tsx
import React, { useState } from 'react';

// Définition des surcharges
function onInputChange(handler: (value: string) => void): (e: React.ChangeEvent<HTMLInputElement>) => void;
function onInputChange(handler: (e: React.ChangeEvent<HTMLInputElement>) => void): (e: React.ChangeEvent<HTMLInputElement>) => void;
function onInputChange(
  handler: ((value: string) => void) | ((e: React.ChangeEvent<HTMLInputElement>) => void)
) {
  return (e: React.ChangeEvent<HTMLInputElement>) => {
    if (handler.length === 1) {
      try {
        // Tente de passer la valeur
        (handler as (value: string) => void)(e.target.value);
        return;
      } catch {
        // Fallback
      }
    }
    // Passe l'événement complet
    (handler as (e: React.ChangeEvent<HTMLInputElement>) => void)(e);
  };
}

export const AdvancedInput: React.FC = () => {
  const [query, setQuery] = useState('');

  return (
    <div>
      {/* Utilisation avec la valeur extraite */}
      <input onChange={onInputChange((value) => setQuery(value))} placeholder="Recherche..." />
      
      {/* Utilisation avec l'événement complet */}
      <input onChange={onInputChange((e) => console.log(e.target.selectionStart))} placeholder="Log selection" />
    </div>
  );
};
```

#### Le Hook `useEvent` (React 19)

React 19 introduit de nouveaux paradigmes pour la gestion des événements, notamment pour résoudre le problème des fermetures obsolètes (stale closures). Bien que les détails d'implémentation exacts puissent varier, l'objectif est de fournir un moyen de définir des gestionnaires d'événements qui ont toujours accès au dernier état sans nécessiter de dépendances complexes dans `useCallback` [3].

### Considérations d'accessibilité, de performance et de sécurité

*   **Accessibilité (A11y)** : Assurez-vous que les éléments interactifs personnalisés (comme un `div` agissant comme un bouton) gèrent les événements clavier (`onKeyDown` pour 'Enter' et 'Space') en plus des événements de souris, et possèdent les attributs ARIA appropriés (`role="button"`, `tabIndex={0}`) [1].
*   **Performance** : Le compilateur React (React Compiler), introduit expérimentalement et stabilisé dans les versions récentes, automatise la mémorisation des valeurs et des fonctions, réduisant ainsi le besoin d'utiliser manuellement `useMemo` et `useCallback` pour les gestionnaires d'événements [2].
*   **Sécurité (XSS)** : React protège automatiquement contre les attaques Cross-Site Scripting (XSS) en échappant les valeurs rendues dans le JSX. Cependant, soyez prudent lors de l'utilisation de données non fiables dans les gestionnaires d'événements, en particulier si vous manipulez directement le DOM ou utilisez `dangerouslySetInnerHTML`.

### Recommandations de production

Pour les applications en production en 2025/2026 :

1.  **Standardiser le typage** : Imposer l'utilisation stricte des types d'événements React via des règles ESLint (`@typescript-eslint/no-explicit-any`).
2.  **Privilégier les composants natifs** : Utiliser les éléments HTML sémantiques (`<button>`, `<a>`) pour bénéficier de la gestion native des événements et de l'accessibilité, plutôt que de recréer des comportements interactifs sur des `<div>` ou des `<span>` [1].
3.  **Gérer la propagation avec précaution** : N'utiliser `event.stopPropagation()` que lorsque cela est strictement nécessaire, car cela peut interférer avec d'autres écouteurs d'événements attachés plus haut dans l'arbre DOM (par exemple, pour la fermeture de modales ou l'analyse) [3].

### Références

[1] [React Dev - Responding to Events](https://react.dev/learn/responding-to-events)
[2] [React Dev - Using TypeScript](https://react.dev/learn/typescript)
[3] [DEV Community - React Event Handling Demystified](https://dev.to/a1guy/react-event-handling-demystified-from-onclick-to-real-world-patterns-29do)
[4] [Steve Kinney - DOM and React Event Types Without Tears](https://stevekinney.com/courses/react-typescript/typing-dom-and-react-events)
[5] [Medium - TypeScript Event Types and Event Handling in React](https://nishanthan-k.medium.com/typescript-event-types-and-event-handling-in-react-a-complete-guide-for-beginners-22293ff4b8a0)
[6] [freeCodeCamp - How to Handle Events in React](https://www.freecodecamp.org/news/how-to-handle-events-in-react-19/)