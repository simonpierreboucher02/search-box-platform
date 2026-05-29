# React
## JSX and Component Fundamentals

JSX (JavaScript XML) et l'architecture orientée composants sont les fondations sur lesquelles repose toute application React. Loin d'être un simple système de template, JSX est une extension syntaxique de JavaScript qui permet de décrire de manière déclarative et intuitive la structure des interfaces utilisateur [1].

Cette documentation explore en profondeur la nature de JSX, sa compilation sous le capot, les règles strictes qui régissent sa syntaxe, et la façon dont **React 19** optimise le traitement de JSX grâce au nouveau transformateur et à l'unification des références.

---

### 1. Qu'est-ce que le JSX ?

JSX permet d'écrire du code qui ressemble à du HTML directement au sein de fichiers JavaScript. Cependant, les navigateurs web ne comprennent pas le JSX de manière native. Il doit être compilé (ou transpilé) en JavaScript standard avant de pouvoir être exécuté.

#### La compilation sous le capot
Avant React 17, chaque élément JSX était compilé en un appel à la fonction `React.createElement`. Depuis React 17 et renforcé dans **React 19**, React utilise un **nouveau transformateur JSX** automatique qui importe directement des fonctions spécialisées du paquet `react/jsx-runtime` [2].

```js
// Code source écrit par le développeur
const element = <h1 className="title">Bonjour Monde</h1>;
```

```js
// Code JavaScript généré après compilation (React 19)
import { jsx as _jsx } from 'react/jsx-runtime';

const element = _jsx('h1', { 
  className: 'title', 
  children: 'Bonjour Monde' 
});
```

Chaque appel à `_jsx` produit un **élément React** : un objet JavaScript simple, immutable, décrivant le nœud du DOM à créer ou à mettre à jour.

---

### 2. Les Règles Strictes du JSX

Pour garantir que l'algorithme de réconciliation de React puisse analyser l'arbre d'interface utilisateur de manière déterministe, le JSX impose trois règles fondamentales :

#### Rule 1 : Retourner un élément racine unique
Un composant React ne peut retourner qu'un seul élément racine. Si vous devez retourner plusieurs éléments frères, vous devez les envelopper dans un conteneur parent (comme une `<div>`) ou utiliser un **Fragment** (`<>...</>`) pour éviter d'ajouter des nœuds inutiles au DOM réel [1].

```js
// ❌ Incorrect
return (
  <h1>Titre</h1>
  <p>Paragraphe</p>
);

//  Correct (Utilisation d'un Fragment)
return (
  <>
    <h1>Titre</h1>
    <p>Paragraphe</p>
  </>
);
```

#### Rule 2 : Fermer toutes les balises
Contrairement au HTML classique où certaines balises peuvent rester ouvertes, le JSX exige que toutes les balises soient explicitement fermées. Les éléments vides (sans enfants) doivent utiliser la syntaxe auto-fermante [1].

```js
// ❌ Incorrect
return <img src="logo.png">;

//  Correct
return <img src="logo.png" />;
```

#### Rule 3 : Utiliser le camelCase pour les attributs
Le JSX se traduit par des objets JavaScript, et les attributs deviennent des clés de ces objets. Par conséquent, les attributs HTML standards doivent être écrits en camelCase. De plus, certains mots-clés réservés de JavaScript sont remplacés [1] :

*   `class` devient `className`
*   `for` devient `htmlFor`
*   `tabindex` devient `tabIndex`

---

### 3. Anatomie d'un Composant React

Un composant React est une fonction JavaScript pure qui accepte un objet d'entrée appelé `props` et retourne un élément React (JSX).

```js
// Définition d'un composant fonctionnel typique
function WelcomeMessage({ username }) {
  return (
    <div className="welcome-card">
      <h2>Bienvenue, {username} !</h2>
      <p>Ravi de vous revoir sur notre plateforme.</p>
    </div>
  );
}
```

#### Composants natifs vs Composants personnalisés
Dans le JSX, React fait une distinction cruciale basée sur la casse de la première lettre de la balise :

*   **Lettre minuscule (`<button>`, `<div>`) :** Indique un composant HTML natif. React transmet ces éléments directement au Renderer pour qu'il crée les nœuds DOM correspondants.
*   **Lettre majuscule (`<WelcomeMessage>`, `<Button>`) :** Indique un composant React personnalisé. React exécutera la fonction associée pour obtenir son JSX sous-jacent.

---

### 4. Améliorations Majeures de JSX dans React 19

**React 19** apporte des simplifications majeures à la syntaxe et au comportement des composants sous JSX [3] :

#### Les Références (`ref`) comme Props Standards
Auparavant, pour passer une référence à un composant enfant personnalisé, les développeurs devaient utiliser l'API complexe `React.forwardRef`. Dans React 19, `ref` est désormais traité comme une prop standard, éliminant le besoin de `forwardRef` [3].

```js
// Avant React 19 : Obligation d'utiliser forwardRef
const MyInput = React.forwardRef((props, ref) => {
  return <input ref={ref} {...props} />;
});

// Dans React 19 : ref est une prop standard simple !
function MyInput({ ref, ...props }) {
  return <input ref={ref} {...props} />;
}
```

#### Context simplifié
Le composant `<ThemeContext.Provider>` peut désormais être écrit simplement `<ThemeContext>` sous React 19, rendant le code plus concis et lisible [3].

```js
// Dans React 19, plus besoin de .Provider
return (
  <ThemeContext value="dark">
    <App />
  </ThemeContext>
);
```

---

### 5. Recommandations de Conception de Composants pour l'Entreprise

Pour concevoir un système de composants robuste et évolutif à l'échelle de l'entreprise :

1.  **Principe de Responsabilité Unique (SRP) :** Un composant ne doit faire qu'une seule chose. S'il devient trop grand ou gère trop d'états différents, découpez-le en sous-composants plus petits.
2.  **Colocalisation :** Gardez les styles, les tests et la documentation d'un composant dans le même dossier que le fichier du composant lui-même (ex: `Button/Button.tsx`, `Button/Button.test.tsx`, `Button/Button.css`).
3.  **Favoriser la Composition :** Utilisez la prop `children` pour concevoir des composants conteneurs flexibles plutôt que de multiplier les props de configuration complexes.

---

### 6. Références

*   [1] [Écrire du balisage avec JSX - Documentation officielle](https://react.dev/learn/writing-markup-with-jsx)
*   [2] [Présentation du nouveau transformateur JSX](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html)
*   [3] [Guide de mise à niveau vers React 19 - Changements de syntaxe](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
