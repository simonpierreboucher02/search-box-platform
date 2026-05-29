# JSX
## JSX Elements and Rendering

La compréhension du modèle de rendu de React repose sur la distinction fondamentale entre un **Élément JSX** et un **Composant**. Un élément JSX est une description légère de ce que vous souhaitez voir apparaître à l'écran, tandis que le rendu est le processus par lequel React convertit ces descriptions en nœuds du DOM réel du navigateur [1] [2].

### Éléments JSX : Définition et Immuabilité

Un élément JSX est le bloc de construction de base d'une application React. Contrairement aux éléments du DOM réel, les éléments React sont de simples objets JavaScript ordinaires (Plain Old JavaScript Objects) [1]. 

```javascript
// Cet élément JSX :
const element = <h1 className="greeting">Hello</h1>;

// Devient cet objet d'élément React après compilation :
{
  $$typeof: Symbol.for('react.element'),
  type: 'h1',
  props: {
    className: 'greeting',
    children: 'Hello'
  },
  ref: null,
  key: null
}
```

#### Caractéristiques clés des Éléments React :
*   **Immuabilité :** Une fois créé, un élément React ne peut plus être modifié. Il représente l'interface utilisateur à un instant T, comme une image isolée d'un film. Pour modifier l'interface, il faut créer un nouvel élément et le soumettre à React [1].
*   **Sécurité intégrée :** La propriété interne `$$typeof: Symbol.for('react.element')` est cruciale pour la sécurité. Elle empêche les attaques par injection de données (XSS) en garantissant que React n'interprétera jamais un objet JSON arbitraire provenant d'une base de données ou d'une API externe comme un véritable élément à rendre.

### Le Cycle de Rendu de React (Render and Commit)

Le rendu des éléments JSX dans le DOM réel se déroule en trois étapes distinctes orchestrées par le moteur de React :

```
[ Étape 1 : Déclenchement (Trigger) ]
         │ (Changement d'état ou rendu initial)
         ▼
[ Étape 2 : Rendu (Render Phase) ]
         │ (Appel des composants, génération du DOM Virtuel)
         ▼
[ Étape 3 : Validation (Commit Phase) ]
         │ (Mise à jour du DOM réel si nécessaire)
         ▼
[ Étape 4 : Peinture (Browser Paint) ]
```

#### 1. Déclenchement du Rendu (Trigger)
Le rendu est déclenché soit lors du démarrage initial de l'application via `createRoot`, soit lorsqu'un état (`state`) change au sein d'un composant déjà affiché.

#### 2. Phase de Rendu (Render Phase)
React appelle le composant racine (ou le composant dont l'état a changé) pour obtenir ses éléments JSX compilés. Durant cette phase :
*   React calcule le nouvel arbre d'éléments (le DOM Virtuel).
*   React compare ce nouvel arbre avec l'arbre précédent. C'est l'algorithme de **Réconciliation** (diffing).
*   Cette phase est purement calculatoire, asynchrone, et ne produit aucun effet secondaire visible dans le navigateur.

#### 3. Phase de Validation (Commit Phase)
Une fois les différences calculées, React applique uniquement les modifications nécessaires au DOM réel du navigateur. Si le résultat du rendu est identique au rendu précédent, React ne touche pas au DOM réel, ce qui préserve les performances.

### Rendu Initial avec `createRoot`

Dans React 19, le point d'entrée pour monter une application d'éléments JSX dans le DOM réel utilise l'API `createRoot` de `react-dom/client` [3] :

```tsx
import { createRoot } from 'react-dom/client';

// Élément JSX décrivant l'interface
const appElement = (
  <main className="app-container">
    <h1>Mon Application React</h1>
    <p>Prête pour la production.</p>
  </main>
);

// Sélection du conteneur HTML réel
const container = document.getElementById('root');

if (container) {
  // Création de la racine React
  const root = createRoot(container);
  
  // Rendu de l'élément JSX dans le DOM
  root.render(appElement);
}
```

### Optimisation et Implications sur les Performances

*   **Éviter la recréation inutile d'éléments complexes :** Bien que la création d'éléments React soit extrêmement rapide, le calcul de la réconciliation sur des arbres profonds peut devenir coûteux. L'utilisation de composants purs et de la mémoïsation permet de court-circuiter la phase de rendu pour les sous-arbres inchangés.
*   **Préservation de l'état :** React associe l'état local d'un composant à sa position dans l'arbre de rendu. Si la structure de vos éléments JSX change radicalement (par exemple, en changeant le type d'élément parent), React détruira l'ancien sous-arbre et son état associé pour en reconstruire un nouveau.

### Références

[1] React Official Documentation, "Writing Markup with JSX": https://react.dev/learn/writing-markup-with-jsx  
[2] React Official Documentation, "Render and Commit": https://react.dev/learn/render-and-commit  
[3] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide
