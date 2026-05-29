# JSX
## Accessibility in JSX

L'accessibilité numérique (a11y) garantit que les applications web peuvent être utilisées par tous, y compris les personnes souffrant de handicaps visuels, moteurs, auditifs ou cognitifs. En JSX, la conception d'interfaces accessibles repose sur l'utilisation d'éléments HTML sémantiques, la gestion correcte des attributs ARIA, le contrôle du focus clavier et l'association d'identifiants uniques [1].

### Attributs d'Accessibilité en JSX

Contrairement à la plupart des attributs HTML qui sont convertis en camelCase en JSX, **les attributs `aria-*` et `data-*` conservent leur format HTML d'origine avec des tirets** [1] :

```tsx
// Exemple d'attribut ARIA en JSX
<button 
  aria-label="Fermer le menu" 
  aria-expanded={isOpen}
  onClick={toggleMenu}
>
  X
</button>
```

### Règles Fondamentales pour un JSX Accessible

#### 1. Utilisation de la Sémantique HTML
Favorisez toujours l'utilisation d'éléments HTML sémantiques natifs plutôt que de diviser l'interface à l'aide de balises génériques stylisées. Les éléments sémantiques possèdent des rôles et des comportements clavier intégrés compris par les lecteurs d'écran.

```tsx
// INCORRECT : Utilisation d'une div non accessible comme bouton
<div className="btn" onClick={handleClick}>Envoyer</div>

// CORRECT : Utilisation de la balise bouton native
<button className="btn" onClick={handleClick}>Envoyer</button>
```

#### 2. Association des Étiquettes de Formulaire via `htmlFor`
En HTML classique, on associe un libellé à un champ de saisie en utilisant l'attribut `for`. Puisque `for` est un mot-clé réservé en JavaScript, JSX utilise l'attribut **`htmlFor`** à la place [1] :

```tsx
export default function SearchForm() {
  return (
    <div className="search-group">
      <label htmlFor="search-input">Rechercher :</label>
      <input id="search-input" type="search" name="query" />
    </div>
  );
}
```

#### 3. Gestion Unique des Identifiants avec `useId`
L'association d'éléments d'accessibilité (comme relier un champ de saisie à sa description d'aide via `aria-describedby`) nécessite des identifiants (`id`) uniques. Pour éviter les collisions d'identifiants lorsque le même composant est affiché plusieurs fois sur une même page, React propose le hook **`useId`** [2] :

```tsx
import { useId } from 'react';

export default function PasswordField() {
  const passwordId = useId();
  const hintId = useId();

  return (
    <div className="field">
      <label htmlFor={passwordId}>Mot de passe :</label>
      <input 
        id={passwordId} 
        type="password" 
        aria-describedby={hintId} 
      />
      <p id={hintId} className="hint">
        Le mot de passe doit contenir au moins 8 caractères.
      </p>
    </div>
  );
}
```

### Outils de Validation de l'Accessibilité

*   **eslint-plugin-jsx-a11y :** Une extension ESLint indispensable qui analyse statiquement votre code JSX en temps réel pour y détecter les erreurs d'accessibilité courantes (absence d'attributs `alt` sur les images, mauvaise gestion du focus, etc.).
*   **Lecteurs d'écran de test :** Testez régulièrement vos interfaces avec des lecteurs d'écran comme NVDA (Windows), VoiceOver (macOS/iOS) ou TalkBack (Android).

### Références

[1] React Official Documentation, "Writing Markup with JSX": https://react.dev/learn/writing-markup-with-jsx  
[2] React Official Documentation, "Built-in React Hooks - Other Hooks": https://react.dev/reference/react/hooks#other-hooks (ou useId documentation)
