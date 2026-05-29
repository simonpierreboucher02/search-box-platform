# React
## Functional Components

Les composants fonctionnels (Functional Components) sont devenus l'unité de base absolue du développement avec React. Historiquement introduits comme des composants "sans état" (stateless), ils ont totalement supplanté les composants sous forme de classes depuis l'introduction des Hooks dans React 16.8 [1].

Cette documentation explore en profondeur la nature des composants fonctionnels, leur cycle de vie conceptuel, leur supériorité architecturale sur les classes, et la façon dont **React 19** consacre définitivement leur usage en supprimant d'anciennes API obsolètes.

---

### 1. La Nature des Composants Fonctionnels

Un composant fonctionnel est, à la base, une **fonction JavaScript pure** [2]. Elle accepte un objet de propriétés (`props`) et retourne un arbre d'éléments React (JSX) décrivant l'interface utilisateur.

```js
// Un composant fonctionnel moderne typique en TypeScript
interface ProfileCardProps {
  name: string;
  role: string;
  avatarUrl?: string;
}

export function ProfileCard({ name, role, avatarUrl = '/default-avatar.png' }: ProfileCardProps) {
  return (
    <div className="profile-card">
      <img src={avatarUrl} alt={`Avatar de ${name}`} className="avatar" />
      <h3>{name}</h3>
      <p className="role">{role}</p>
    </div>
  );
}
```

#### Avantages par rapport aux Composants de Classes
Les composants fonctionnels offrent des avantages décisifs qui expliquent leur adoption généralisée :

| Caractéristique | Composants de Classes | Composants Fonctionnels |
| :--- | :--- | :--- |
| **Syntaxe** | Lourde (classes, constructeur, `this`, liaisons de méthodes) | Concise (fonctions JavaScript simples) |
| **Logique d'état** | Dispersée dans les méthodes de cycle de vie (`componentDidMount`, etc.) | Centralisée et réutilisable via les Custom Hooks [1] |
| **Taille du Bundle** | Plus grande (difficile à minifier pour les outils de build) | Plus petite (facilement optimisable par tree-shaking) |
| **Performance** | Moins optimisable par le moteur de rendu | Hautement optimisable (notamment avec le React Compiler de React 19) |

---

### 2. Le Cycle de Vie Conceptuel

Dans les composants de classes, les développeurs devaient penser en termes de "méthodes de cycle de vie" (`componentDidMount`, `componentDidUpdate`, `componentWillUnmount`). 

Avec les composants fonctionnels et les Hooks, le modèle mental change radicalement. On ne pense plus en termes de "cycles de vie", mais en termes de **synchronisation de l'interface avec l'état et les effets de bord** [3].

```
[ Montage / Premier Rendu ]
           |
           v
   [ Exécution de la fonction ] ---> Retourne le JSX
           |
           v
   [ Phase de Commit ] ------------> Met à jour le DOM réel
           |
           v
   [ Exécution des Effets ] -------> Déclenche useEffect (si présent)
           |
+----------+----------+
|                     |
v                     v
[ Changement d'État ] [ Démontage / Destruction ]
|                     |
v                     v
[ Nouveau Rendu ]     [ Nettoyage des Effets ] (Cleanup function)
```

Chaque rendu est une capture d'écran (snapshot) isolée dans le temps. Les variables, fonctions et props à l'intérieur du composant fonctionnel sont recréées à chaque exécution de la fonction, garantissant une cohérence parfaite de l'état affiché [2].

---

### 3. Suppression des Anciennes API dans React 19

Pour simplifier la bibliothèque et améliorer ses performances, **React 19** supprime définitivement plusieurs fonctionnalités historiques liées aux composants fonctionnels et aux classes [4] :

#### Suppression de `defaultProps` sur les fonctions
L'usage de `defaultProps` sur les composants fonctionnels était obsolète depuis plusieurs versions. React 19 supprime complètement son support. Les développeurs doivent désormais utiliser les paramètres par défaut ES6 standards de JavaScript lors de la déstructuration des props [4].

```js
// ❌ Supprimé dans React 19 (Ignoré silencieusement)
function Header({ title }) {
  return <h1>{title}</h1>;
}
Header.defaultProps = {
  title: 'Accueil',
};

//  Recommandé dans React 19
function Header({ title = 'Accueil' }) {
  return <h1>{title}</h1>;
}
```

#### Suppression de `propTypes`
Les vérifications de types au runtime via `propTypes` sont supprimées du cœur de React 19 [4]. Meta recommande de migrer l'ensemble des bases de code vers **TypeScript** pour bénéficier d'un typage statique performant sans impact sur la taille du bundle en production.

---

### 4. Bonnes Pratiques pour l'Écriture de Composants Fonctionnels

Pour maintenir une base de code propre et performante en entreprise :

1.  **Utiliser la déstructuration des props :** Déstructurez vos props directement dans la signature de la fonction. Cela rend les dépendances du composant explicites et permet de définir facilement des valeurs par défaut.
2.  **Garder les fonctions de composants pures :** Ne faites jamais d'appels d'API directs ou de mutations de variables externes dans le corps de la fonction. Utilisez `useEffect` ou, mieux encore, des **Actions** (React 19) pour gérer les opérations asynchrones [5].
3.  **Extraire les fonctions utilitaires :** Si une fonction d'aide n'a pas besoin d'accéder à l'état ou aux props du composant, définissez-la en dehors du composant fonctionnel pour éviter qu'elle ne soit recréée à chaque rendu.

---

### 5. Références

*   [1] [Présentation des Hooks - Documentation officielle](https://react.dev/reference/react)
*   [2] [Garder les composants purs](https://react.dev/learn/keeping-components-pure)
*   [3] [Synchronisation avec les effets](https://react.dev/learn/synchronizing-with-effects)
*   [4] [Guide de mise à niveau vers React 19 - Suppressions d'API](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
*   [5] [Gestion des mutations asynchrones avec les Actions dans React 19](https://react.dev/blog/2024/12/05/react-19)
