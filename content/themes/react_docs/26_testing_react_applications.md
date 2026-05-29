# React
## Testing React Applications

La mise en place d'une stratégie de test automatisée et rigoureuse est indispensable pour garantir la stabilité, la non-régression et la maintenabilité d'une application React d'entreprise à grande échelle. Dans l'écosystème React moderne, les tests ne se concentrent plus sur les détails d'implémentation interne des composants, mais sur leur **comportement réel du point de vue de l'utilisateur** [1].

**React 19** simplifie l'écriture des tests en déplaçant la fonction d'exécution d'acteurs `act` directement dans le paquet principal `react`, et en supprimant d'anciennes API de test obsolètes [2]. Cette documentation explore en profondeur les méthodologies de test, la pyramide des tests pour React, et les configurations recommandées.

---

### 1. La Pyramide des Tests pour React

Une stratégie de test équilibrée s'appuie sur trois niveaux complémentaires.

```
      / \
     /   \     Tests de Bout en Bout (E2E) : Playwright, Cypress (Confiance maximale)
    / E2E \
   /-------\
  /  Int.   \  Tests d'Intégration / Composants : Vitest + React Testing Library (Cœur de la stratégie)
 /-----------\
/ Unitaires   \ Tests Unitaires : Fonctions pures, Custom Hooks (Rapides et précis)
+-------------+
```

#### 1. Tests Unitaires (Unit Tests)
Visent à tester des fonctions pures isolées, des utilitaires ou des **Custom Hooks** de manière totalement indépendante de l'interface utilisateur.
*   **Outils recommandés :** **Vitest** (ou Jest) pour l'exécution, `@testing-library/react-hooks` pour tester les hooks.

#### 2. Tests d'Intégration / Composants (Component Tests)
C'est le cœur de la stratégie. Ils consistent à monter un composant (ou un ensemble de composants) dans un DOM virtuel (comme JSDOM) et à simuler des interactions utilisateur réelles pour valider le comportement visuel et fonctionnel.
*   **Outils recommandés :** **React Testing Library (RTL)** combiné avec `@testing-library/user-event` [1].

#### 3. Tests de Bout en Bout (End-to-End - E2E)
Consistent à lancer l'application complète dans un vrai navigateur web et à exécuter des scénarios utilisateurs complets (ex: connexion, ajout au panier, paiement) en interagissant avec un vrai backend ou un serveur de maquette (mock).
*   **Outils recommandés :** **Playwright** (fortement recommandé pour sa rapidité et sa robustesse) ou Cypress.

---

### 2. Écrire un Test de Composant Moderne avec React Testing Library

La philosophie de **React Testing Library** est claire : *« Plus vos tests ressemblent à la façon dont votre logiciel est utilisé, plus ils vous apportent de confiance »* [1]. On évite donc de tester l'état interne (`state`) ou d'utiliser le rendu superficiel (shallow rendering) obsolète [2].

```js
// Button.test.jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import Button from './Button';

test('déclenche l\'action au clic de l\'utilisateur', async () => {
  const handleClick = vi.fn(); // Espion (mock) de fonction
  
  // 1. Monter le composant dans le DOM virtuel
  render(<Button onClick={handleClick}>Cliquez-ici</Button>);
  
  // 2. Rechercher l'élément par son rôle accessible (comme le ferait un lecteur d'écran)
  const buttonEl = screen.getByRole('button', { name: /cliquez-ici/i });
  expect(buttonEl).toBeInTheDocument();
  
  // 3. Simuler une interaction utilisateur réelle
  await userEvent.click(buttonEl);
  
  // 4. Valider le comportement attendu
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

---

### 3. Changements Majeurs de Test dans React 19

**React 19** apporte des simplifications importantes et supprime des API historiques obsolètes pour assainir l'écosystème de test [2] :

#### Déplacement de `act` dans le paquet `react`
La fonction `act` est indispensable pour s'assurer que toutes les mises à jour d'état et les effets de bord associés à une interaction ont été entièrement traités avant de procéder aux assertions de test. Auparavant située dans `react-dom/test-utils`, **`act` est désormais importable directement depuis le paquet `react` principal** [2].

```js
// Avant React 19 (Obsolète)
import { act } from 'react-dom/test-utils';

// Dans React 19 (Recommandé)
import { act } from 'react';
```

Notez que si vous utilisez React Testing Library, la majorité des méthodes (comme `render` et `userEvent`) enveloppent déjà automatiquement leurs appels dans `act`, vous n'avez donc que très rarement besoin de l'appeler manuellement.

#### Suppression de `react-test-renderer/shallow`
Le rendu superficiel (shallow rendering) qui permettait de monter un composant en ignorant ses composants enfants est définitivement supprimé de React 19 [2]. Meta recommande d'installer directement le paquet externe `react-shallow-renderer` si votre projet s'appuie encore sur ce pattern historique, ou mieux, de réécrire vos tests en utilisant React Testing Library pour tester le comportement réel de l'arbre de composants [2].

---

### 4. Recommandations de Test pour l'Entreprise

Pour concevoir une suite de tests robuste et performante en production :

1.  **Tester l'Accessibilité (a11y) nativement :** Utilisez des sélecteurs basés sur les rôles ARIA (`screen.getByRole('button')`, `screen.getByRole('textbox')`) plutôt que des sélecteurs génériques (`querySelector`) ou des attributs de test (`data-testid`). Cela garantit que si votre test passe, votre application est accessible aux lecteurs d'écran.
2.  **Maquetter les appels réseau proprement :** N'utilisez pas de mocks sauvages de `fetch` ou d'Axios. Utilisez **Mock Service Worker (MSW)** pour intercepter les requêtes réseau au niveau du protocole HTTP et retourner des réponses simulées de manière transparente. Cela permet de tester vos composants sans modifier leur code d'appel d'API.
3.  **Proscrire le test des détails d'implémentation :** Ne testez jamais les noms des fonctions internes, la valeur exacte d'une variable d'état locale ou la structure exacte des classes CSS (sauf si elles ont un rôle fonctionnel). Vos tests doivent pouvoir survivre à une réécriture complète du code interne du composant (refactoring) tant que le comportement visuel pour l'utilisateur reste identique.

---

### 5. Références

*   [1] [Philosophie et guide d'utilisation de React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
*   [2] [Guide de mise à niveau vers React 19 - Changements de test et act](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
