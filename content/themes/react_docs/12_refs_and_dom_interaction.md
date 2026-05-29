# React
## Refs and DOM Interaction

Bien que la philosophie de React encourage une approche déclarative où les développeurs ne manipulent pas directement l'interface utilisateur, il existe des scénarios incontournables où un accès direct au DOM réel est requis. C'est ici qu'intervient le concept de **Refs (Références)** [1].

Les Refs permettent de conserver une valeur mutable qui persiste à travers les re-rendus sans déclencher elle-même de nouveau rendu [1]. **React 19** simplifie radicalement l'utilisation des Refs en unifiant leur comportement et en éliminant d'anciennes API complexes [2]. Cette documentation explore en profondeur le fonctionnement des Refs, l'interaction avec le DOM, et les architectures modernes associées.

---

### 1. Qu'est-ce qu'une Ref ?

Une Ref est un objet JavaScript simple doté d'une unique propriété mutable appelée `current`. Vous pouvez créer une Ref en utilisant le hook **`useRef`** [1].

```js
const myRef = useRef(initialValue); // Retourne { current: initialValue }
```

#### Différence fondamentale entre State et Refs
Il est crucial de comprendre quand utiliser l'état et quand utiliser les références :

| Caractéristique | State (`useState`) | Refs (`useRef`) |
| :--- | :--- | :--- |
| **Déclenche un re-rendu ?** | Oui, chaque modification de l'état provoque un re-rendu du composant [3]. | Non, modifier la valeur de `myRef.current` ne déclenche aucun rendu [1]. |
| **Persistance ?** | Oui, la valeur est conservée à travers les re-rendus de l'application. | Oui, la valeur est conservée à travers les re-rendus de l'application. |
| **Idéal pour...** | Données affichées à l'écran, logique de rendu, interactivité visuelle. | Accès au DOM, stockage d'identifiants de minuteurs (timers), valeurs techniques cachées. |

---

### 2. Accéder aux Nœuds du DOM Réel

L'usage le plus fréquent de `useRef` est d'obtenir une référence physique vers un élément du DOM généré par React (par exemple, pour donner le focus à un champ, mesurer la taille d'un élément, ou contrôler un lecteur vidéo natif) [4].

```js
import { useRef } from 'react';

function TextInputWithFocusButton() {
  // 1. Initialisation de la référence
  const inputEl = useRef(null);

  const onButtonClick = () => {
    // 3. Accès direct au nœud DOM réel et exécution d'une méthode native
    if (inputEl.current) {
      inputEl.current.focus();
    }
  };

  return (
    <div>
      {/* 2. Liaison de la référence à l'élément JSX */}
      <input ref={inputEl} type="text" />
      <button onClick={onButtonClick}>Donner le focus au champ</button>
    </div>
  );
}
```

---

### 3. Simplification Majeure de React 19 : `ref` comme Prop Standard

Avant React 19, le passage d'une référence à un composant enfant personnalisé était une opération complexe. Les props standards ne pouvaient pas intercepter l'attribut `ref`. Les développeurs devaient utiliser l'API d'ordre supérieur `React.forwardRef` [2].

**React 19** supprime complètement le besoin de `forwardRef`. Désormais, **`ref` est traité comme une prop standard**, permettant de la passer directement et de la déstructurer simplement dans la signature du composant enfant [2].

```js
// Avant React 19 (Obsolète)
const LegacyInput = React.forwardRef((props, ref) => {
  return <input ref={ref} {...props} />;
});

// Dans React 19 (Recommandé, simple et propre !)
function ModernInput({ ref, label, ...props }) {
  return (
    <div className="input-group">
      <label>{label}</label>
      <input ref={ref} {...props} />
    </div>
  );
}
```

---

### 4. Les Fonctions de Rappel de Réf (Ref Callbacks)

Parfois, l'accès simple via un objet `useRef` ne suffit pas, notamment si vous devez exécuter du code spécifique lorsque le nœud DOM est monté ou démonté, ou si vous devez gérer une liste dynamique de références. Dans ce cas, vous pouvez passer une **fonction** à la prop `ref` plutôt qu'un objet de référence [4].

```js
import { useState } from 'react';

function MeasureElement() {
  const [height, setHeight] = useState(0);

  // Cette fonction sera appelée avec le nœud DOM réel lors du montage,
  // et avec 'null' lors du démontage du composant.
  const measureRef = (node) => {
    if (node !== null) {
      setHeight(node.getBoundingClientRect().height);
    }
  };

  return (
    <div>
      <div ref={measureRef} className="resizable-box">
        Contenu de la boîte dont la hauteur est mesurée dynamiquement.
      </div>
      <p>La hauteur de la boîte est de {height}px</p>
    </div>
  );
}
```

---

### 5. Recommandations et Précautions d'Usage en Production

Pour manipuler le DOM de manière sûre et robuste :

1.  **Ne pas modifier le DOM géré par React :** Vous pouvez lire des propriétés du DOM (comme la position de défilement ou la taille), donner le focus ou jouer des médias. En revanche, **ne tentez jamais d'insérer, de modifier ou de supprimer des nœuds du DOM réel** créés par React, sous peine de provoquer des crashs majeurs lors de la phase de réconciliation.
2.  **Nettoyer les minuteurs et abonnements :** Si vous utilisez `useRef` pour stocker des identifiants d'intervalles (`setInterval`) ou des écouteurs d'événements, assurez-vous de les nettoyer systématiquement dans la fonction de nettoyage de vos effets (`useEffect`).
3.  **Proscrire l'usage excessif des Refs :** Si vous vous surprenez à utiliser des Refs pour orchestrer des comportements qui pourraient être gérés de manière déclarative en remontant l'état, repensez votre architecture. Les Refs doivent rester l'exception, la programmation déclarative la règle.

---

### 6. Références

*   [1] [Référencer des valeurs avec useRef - Documentation officielle](https://react.dev/learn/referencing-values-with-useref)
*   [2] [Guide de mise à niveau vers React 19 - ref comme prop standard](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
*   [3] [L'état : la mémoire d'un composant](https://react.dev/learn/state-a-components-memory)
*   [4] [Manipuler le DOM avec des Refs](https://react.dev/learn/manipulating-the-dom-with-refs)
