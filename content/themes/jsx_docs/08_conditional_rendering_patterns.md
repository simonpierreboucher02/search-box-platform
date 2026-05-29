# JSX
## Conditional Rendering Patterns

Le rendu conditionnel consiste à afficher différents éléments JSX en fonction de l'évaluation de conditions spécifiques. Contrairement à d'autres frameworks qui introduisent des directives de template propriétaires (comme `v-if` ou `*ngIf`), React s'appuie entièrement sur la puissance de la syntaxe et des opérateurs JavaScript standards pour contrôler le flux de rendu au sein du JSX [1].

### Les Quatre Patterns de Rendu Conditionnel

Plusieurs approches sont couramment utilisées pour implémenter du rendu conditionnel en JSX, chacune étant adaptée à des scénarios spécifiques en termes de lisibilité et de complexité [1].

#### 1. L'instruction conditionnelle `if` / `else` traditionnelle
Ce pattern s'exécute en dehors du retour JSX principal. Il est idéal lorsque le composant doit retourner des structures JSX radicalement différentes selon la condition [1].

```tsx
function NotificationBanner({ count }: { count: number }) {
  if (count === 0) {
    return null; // Retourne null pour ne rien afficher du tout [1]
  }

  return (
    <div className="banner">
      Vous avez {count} nouvelles notifications.
    </div>
  );
}
```

#### 2. L'opérateur ternaire (`? :`)
L'opérateur ternaire est l'outil de choix pour intégrer des conditions directement au sein du flux JSX. Il permet d'effectuer un choix entre deux alternatives de manière concise [1].

```tsx
function WelcomeMessage({ isNewUser }: { isNewUser: boolean }) {
  return (
    <h1>
      {isNewUser ? 'Bienvenue sur notre plateforme !' : 'Bon retour parmi nous !'}
    </h1>
  );
}
```

#### 3. L'opérateur logique ET (`&&`)
Ce pattern est utilisé lorsqu'on souhaite afficher un élément JSX uniquement si une condition est vraie, et ne rien afficher du tout dans le cas contraire [1].

```tsx
function ProfileCard({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="profile-card">
      <h2>Profil Utilisateur</h2>
      {isAdmin && <span className="badge-admin">Administrateur</span>}
    </div>
  );
}
```

#### 4. L'affectation conditionnelle à une variable
Ce pattern consiste à calculer le contenu à afficher en amont dans une variable locale à l'aide d'instructions `if`/`else` classiques, puis à injecter cette variable au sein du JSX final. C'est la méthode la plus verbeuse mais aussi la plus lisible pour les conditions complexes [1].

```tsx
function TaskStatus({ status }: { status: 'pending' | 'done' | 'failed' }) {
  let statusBadge;

  if (status === 'done') {
    statusBadge = <span className="badge-success">Terminé</span>;
  } else if (status === 'failed') {
    statusBadge = <span className="badge-danger">Échoué</span>;
  } else {
    statusBadge = <span className="badge-warning">En cours</span>;
  }

  return (
    <div className="task-row">
      <p>Statut de la tâche : {statusBadge}</p>
    </div>
  );
}
```

### Pièges Grammaticaux et Comportements Inattendus

#### Le piège du chiffre `0` avec l'opérateur `&&`
L'opérateur logique `&&` évalue le côté gauche. Si ce côté est "falsy", l'expression s'arrête et retourne la valeur du côté gauche. Si le côté gauche est le nombre `0`, JavaScript considère que l'expression vaut `0` et React affiche ce chiffre au lieu de ne rien afficher [1].

```tsx
// PIÈGE : Si count est 0, ce code affiche "0" à l'écran !
<div>{count && <p>Notifications</p>}</div>

// CORRECTION : Convertir explicitement en booléen
<div>{count > 0 && <p>Notifications</p>}</div>
```

#### Préservation de l'état lors des transitions conditionnelles
Lorsque vous basculez entre deux branches d'un opérateur ternaire, si les deux branches retournent le même type de composant à la même position dans l'arbre JSX, React conserve l'état local de ce composant. Si vous souhaitez forcer la réinitialisation complète de l'état lors du changement de branche, vous devez leur attribuer des propriétés `key` distinctes.

### Comparaison Synthétique des Patterns

| Pattern | Syntaxe | Meilleur Cas d'Usage | Lisibilité dans le JSX |
| :--- | :--- | :--- | :--- |
| **`if` / `else`** | Externe au JSX | Structures de rendu complètement distinctes | Excellente (hors JSX) |
| **Ternaire `? :`** | Interne au JSX | Choix entre deux éléments simples | Moyenne si imbriqué |
| **Logique `&&`** | Interne au JSX | Rendu conditionnel unilatéral (vrai ou rien) | Excellente |
| **Variable** | Mixte | Logique de décision complexe à branches multiples | Excellente |

### Références

[1] React Official Documentation, "Conditional Rendering": https://react.dev/learn/conditional-rendering
