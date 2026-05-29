# JSX
## List Rendering and Keys

L'affichage de listes d'éléments dynamiques à partir de collections de données est une tâche courante dans le développement d'interfaces utilisateur. React n'utilise pas de syntaxe de boucle propriétaire (comme `v-for` ou `*ngFor`), mais s'appuie sur les méthodes natives de manipulation de tableaux de JavaScript, principalement `map()` et `filter()`, pour transformer un tableau de données en un tableau d'éléments JSX [1].

### Transformation de Tableaux avec `map()`

La méthode `map()` permet de parcourir un tableau de données et de retourner un élément JSX pour chaque entrée de ce tableau [1] :

```tsx
const products = [
  { id: 'p1', name: 'Clavier Mécanique' },
  { id: 'p2', name: 'Souris Sans Fil' }
];

export default function ProductList() {
  return (
    <ul>
      {products.map(product => (
        <li key={product.id}>
          {product.name}
        </li>
      ))}
    </ul>
  );
}
```

### Le Rôle Crucial de la Propriété `key`

Lorsque vous affichez une liste d'éléments en JSX, React exige que chaque élément enfant possède une propriété spéciale appelée `key` [1].

```tsx
<li key={item.id}>{item.name}</li>
```

#### Pourquoi React a-t-il besoin de clés ?
Les clés servent d'identifiants uniques pour les éléments d'un tableau. Elles permettent à React d'identifier de manière stable quels éléments ont été ajoutés, modifiés, déplacés ou supprimés d'une liste lors de la phase de réconciliation (diffing) [1]. Sans clés, si un élément est inséré au début de la liste, React est contraint de reconstruire et de re-rendre l'intégralité des éléments de la liste dans le DOM réel, ce qui dégrade considérablement les performances.

#### Règles de définition des clés [1] :
1.  **Unicité parmi les frères (Siblings) :** Les clés doivent être uniques au sein du même tableau. Elles n'ont pas besoin d'être uniques à l'échelle de toute l'application.
2.  **Stabilité :** Les clés ne doivent pas changer d'un rendu à l'autre. Elles doivent être associées de manière permanente à la donnée logique qu'elles représentent.

### Sources de Clés Recommandées vs Anti-patterns

#### Bonnes pratiques de sélection de clés [1] :
*   **Identifiants de base de données :** Si vos données proviennent d'une API ou d'une base de données, utilisez l'identifiant unique naturel de l'objet (ex: `product.id`).
*   **Identifiants générés localement :** Pour les données créées à la volée côté client (comme des tâches à faire), utilisez des bibliothèques de génération d'UUID uniques (ex: `crypto.randomUUID()`) lors de la création de la donnée, et stockez cet identifiant dans l'objet.

#### Anti-patterns majeurs à éviter [1] :
*   **Utiliser l'index du tableau (`index`) :** N'utilisez l'index du tableau (`key={index}`) que si la liste est strictement statique (jamais triée, filtrée, insérée ou supprimée). Si la liste change d'ordre, l'utilisation de l'index perturbe la réconciliation de React, ce qui peut provoquer des bugs visuels majeurs dans les composants possédant un état interne (comme des champs de saisie).
*   **Générer des clés à la volée pendant le rendu :** Écrire `key={Math.random()}` ou `key={uuid()}` directement au sein du `map` est une erreur grave. À chaque rendu, de nouvelles clés seront générées, forçant React à détruire et recréer entièrement le DOM de la liste à chaque mise à jour, ruinant les performances et perdant le focus utilisateur.

### Rendu de Listes de Fragments

Lorsque chaque élément de données nécessite de générer plusieurs éléments DOM frères sans parent commun direct, vous devez utiliser le composant `<Fragment>` explicite importé de `react` pour y attacher la clé obligatoire [1] :

```tsx
import { Fragment } from 'react';

const faq = [
  { id: 'q1', question: 'Quelle est la garantie ?', answer: '2 ans.' },
  { id: 'q2', question: 'Livrez-vous à l\'international ?', answer: 'Oui.' }
];

export default function FAQList() {
  return (
    <dl>
      {faq.map(item => (
        <Fragment key={item.id}>
          <dt>{item.question}</dt>
          <dd>{item.answer}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
```

### Références

[1] React Official Documentation, "Rendering Lists": https://react.dev/learn/rendering-lists
