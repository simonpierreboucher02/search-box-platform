# JSX
## Styling JSX Components

Le stylisage des composants JSX consiste à appliquer des règles CSS pour définir l'apparence visuelle des éléments de l'interface utilisateur. React n'impose aucune méthodologie de stylisage particulière, laissant les développeurs libres de choisir l'approche la plus adaptée à leur architecture (CSS classique, Inline Styles, CSS-in-JS ou frameworks utilitaires) [1].

### Les Deux Approches Fondamentales en JSX

#### 1. L'Attribut `className` (Recommandé pour la majorité des cas)
Puisque le mot-clé `class` est réservé en JavaScript, JSX utilise l'attribut **`className`** pour appliquer des classes CSS standards définies dans des fichiers de style externes [1].

```tsx
// Fichier : Button.tsx
import './Button.css'; // Import direct du fichier CSS classique

export default function Button() {
  return (
    <button className="btn btn-primary">
      Soumettre
    </button>
  );
}
```

#### 2. L'Attribut `style` (Inline Styles)
L'attribut `style` en JSX accepte un objet JavaScript contenant les propriétés CSS écrites en camelCase. Les valeurs numériques sont automatiquement interprétées en pixels (`px`) par React pour la plupart des propriétés [1] [2].

```tsx
export default function DynamicBox({ isHighlighted }: { isHighlighted: boolean }) {
  const boxStyle: React.CSSProperties = {
    backgroundColor: isHighlighted ? '#ffeb3b' : '#f5f5f5',
    padding: '20px',
    borderRadius: 8, // Équivaut à '8px'
    border: '1px solid #ccc'
  };

  return (
    <div style={boxStyle}>
      Contenu de la boîte
    </div>
  );
}
```

### Avantages et Inconvénients des Approches de Base

| Approche | Syntaxe JSX | Avantages | Inconvénients |
| :--- | :--- | :--- | :--- |
| **`className`** | `className="my-class"` | Séparation claire du style et du balisage, mise en cache navigateur optimale | Nécessite une gestion manuelle des noms de classe dynamiques |
| **`style` (Inline)** | `style={{ color: 'red' }}` | Idéal pour les valeurs calculées dynamiquement (ex: animations, positions) | Pas de support pour les pseudo-classes (`:hover`), media queries ou keyframes |

### Gestion Dynamique des Classes CSS

Pour appliquer conditionnellement des classes CSS en JSX sans surcharger le code d'opérateurs ternaires complexes, il est recommandé d'utiliser des modèles de chaînes de caractères (Template Literals) ou des bibliothèques utilitaires légères comme `clsx` ou `classnames` :

```tsx
import clsx from 'clsx';

interface AlertProps {
  type: 'success' | 'warning' | 'error';
  isDismissed: boolean;
  children: React.ReactNode;
}

export default function Alert({ type, isDismissed, children }: AlertProps) {
  // Utilisation de clsx pour assembler proprement les classes
  const alertClass = clsx(
    'alert-box',
    {
      'alert-success': type === 'success',
      'alert-warning': type === 'warning',
      'alert-error': type === 'error',
      'is-hidden': isDismissed
    }
  );

  return (
    <div className={alertClass}>
      {children}
    </div>
  );
}
```

### Le Rôle des Feuilles de Style dans React 19

React 19 améliore significativement le support des feuilles de style classiques (`<link rel="stylesheet">`). Auparavant, l'insertion manuelle de balises de style au sein de composants imbriqués pouvait provoquer des flashs visuels (FOUC) ou des chargements désordonnés.

Dans React 19, **les feuilles de style sont traitées comme des ressources de premier ordre**. Lorsque vous déclarez une balise `<link rel="stylesheet">` ou un style dans votre JSX, React la déplace automatiquement dans la section `<head>` du document HTML, s'assure qu'elle est chargée avant d'afficher le composant, et gère sa déduplication si plusieurs composants l'importent simultanément [3].

### Références

[1] React Official Documentation, "Writing Markup with JSX": https://react.dev/learn/writing-markup-with-jsx  
[2] React Official Documentation, "JavaScript in JSX with Curly Braces": https://react.dev/learn/javascript-in-jsx-with-curly-braces#using-double-curlies-css-and-other-objects-in-jsx  
[3] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide
