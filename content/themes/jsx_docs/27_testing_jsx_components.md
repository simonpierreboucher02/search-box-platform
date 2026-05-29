# JSX
## Testing JSX Components

Le test des composants JSX garantit que l'interface utilisateur se comporte de manière correcte et prévisible face aux interactions des utilisateurs et aux modifications de données. Dans l'écosystème moderne de React, la méthodologie de test a évolué pour privilégier les tests d'intégration centrés sur le comportement réel de l'utilisateur, plutôt que de tester les détails d'implémentation interne des composants [1] [2].

### Évolution des Outils de Test

*   **React Testing Library (RTL) :** Le standard de l'industrie recommandé par l'équipe React. RTL encourage à tester les composants de la même manière qu'un utilisateur interagit avec eux (en recherchant des éléments par leur texte ou leur rôle d'accessibilité) [2].
*   **Vitest / Jest :** Les moteurs d'exécution de tests (Test Runners) qui orchestrent le lancement des suites de tests, fournissent les fonctions d'assertion (comme `expect`) et gèrent les simulations (mocks).
*   **jsdom :** Un environnement de simulation de DOM écrit en JavaScript qui s'exécute dans Node.js, permettant de simuler le comportement du navigateur sans avoir à lancer un navigateur réel.

### Changement Majeur dans React 19 : Suppression de `react-test-renderer`

Historiquement, le package `react-test-renderer` était utilisé pour effectuer des tests de rendu superficiel (Shallow Rendering) ou générer des instantanés (Snapshots) de composants.

Dans React 19, **`react-test-renderer/shallow` a été officiellement supprimé** [1]. L'équipe React déconseille fortement le Shallow Rendering car il dépend étroitement des détails d'implémentation internes de React et bloque les mises à niveau futures de l'architecture. Il est recommandé de migrer l'intégralité des tests vers **React Testing Library** [1].

### Exemple Complet de Test avec React Testing Library

L'exemple suivant montre comment tester le comportement d'un composant de compteur interactif en simulant un clic de l'utilisateur et en vérifiant la mise à jour du rendu JSX :

#### Le Composant à Tester (`Counter.tsx`) :
```tsx
import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="counter">
      <p>Valeur : <span data-testid="count-value">{count}</span></p>
      <button onClick={() => setCount(count + 1)}>Incrémenter</button>
    </div>
  );
}
```

#### Le Fichier de Test (`Counter.test.tsx`) :
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import Counter from './Counter';

describe('Composant Counter', () => {
  it('doit afficher la valeur initiale à 0', () => {
    // Rendu du composant JSX dans le DOM virtuel de test
    render(<Counter />);

    // Recherche de l'élément contenant la valeur
    const countElement = screen.getByTestId('count-value');
    expect(countElement.textContent).toBe('0');
  });

  it('doit incrémenter la valeur lors du clic sur le bouton', async () => {
    // Initialisation de la simulation d'événements utilisateur
    const user = userEvent.setup();
    render(<Counter />);

    // Recherche du bouton par son rôle sémantique d'accessibilité
    const button = screen.getByRole('button', { name: /incrémenter/i });
    const countElement = screen.getByTestId('count-value');

    // Simulation d'un clic utilisateur asynchrone
    await user.click(button);

    // Vérification de la mise à jour de l'interface
    expect(countElement.textContent).toBe('1');
  });
});
```

### Références

[1] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide  
[2] React Testing Library Official Documentation (ou guide standard de test recommandé par React)
