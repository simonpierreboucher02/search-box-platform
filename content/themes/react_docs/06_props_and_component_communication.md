# React
## Props and Component Communication

La communication entre composants est l'épine dorsale de l'architecture d'une application React. Elle repose sur le principe fondamental du **flux de données unidirectionnel**, où les informations (les `props`) sont transmises de manière descendante des composants parents vers leurs enfants [1].

Cette documentation explore en profondeur la gestion des props, les différents modèles de communication entre composants (descendante, ascendante, bidirectionnelle, éloignée) et les nouveautés majeures de **React 19** qui simplifient grandement ces échanges.

---

### 1. Les Props : Propriétés Immutables

Le mot `props` est une abréviation de *properties*. Les props sont l'équivalent des attributs HTML pour les composants React personnalisés. Elles permettent de configurer et de personnaliser l'affichage ou le comportement d'un composant enfant.

> **Règle Fondamentale : Les Props sont en lecture seule (Immutables)**
> Un composant ne doit jamais modifier ses propres props. Si une valeur reçue en prop doit changer au fil du temps, c'est le composant parent (propriétaire de l'état) qui doit la modifier et la transmettre à nouveau [1].

```js
// ❌ Interdit (Mutation de prop)
function UserBadge(props) {
  props.isAdmin = true; // Va lever une erreur ou provoquer des bugs de rendu
  return <div>{props.name}</div>;
}

//  Correct (Traitement comme valeur en lecture seule)
function UserBadge({ name, isAdmin = false }) {
  return <div className={isAdmin ? 'badge-admin' : 'badge-user'}>{name}</div>;
}
```

---

### 2. Les Différents Modèles de Communication

Selon la position des composants dans l'arbre d'interface utilisateur, différents modèles de communication doivent être appliqués.

```
1. Parent vers Enfant (Descendant)       2. Enfant vers Parent (Ascendant)
      +---------------+                         +---------------+
      |    Parent     |                         |    Parent     |
      +---------------+                         +---------------+
              | (props: data)                           ^ (callback: event)
              v                                         |
      +---------------+                         +---------------+
      |    Enfant     |                         |    Enfant     |
      +---------------+                         +---------------+

3. Entre Frères (Sibling-to-Sibling)     4. Communication Éloignée (Context)
      +---------------+                         +---------------+
      |    Parent     |                         |   Ancêtre     | (Context Provider)
      +---------------+                         +---------------+
       /             \                                  |
      v               v                                 v (use / useContext)
+----------+     +----------+                   +---------------+
| Frère A  |     | Frère B  |                   | Descendant    | (Consommateur)
+----------+     +----------+                   +---------------+
```

#### 1. De Parent à Enfant (Descendant)
C'est le modèle le plus simple et le plus courant. Le parent transmet des données sous forme de props standards.
*   **Exemple :** `<UserCard name="Jean" age={30} />`

#### 2. D'Enfant à Parent (Ascendant)
Pour transmettre des informations ou notifier un parent d'une action utilisateur, le parent transmet une **fonction de rappel (callback)** en prop à l'enfant. L'enfant appelle cette fonction avec les données nécessaires.
*   **Exemple :**
    ```js
    // Parent
    const handleSelect = (id) => console.log("Sélectionné :", id);
    return <ItemList onSelect={handleSelect} />;
    ```

#### 3. Entre Composants Frères (Sibling-to-Sibling)
Deux composants frères ne peuvent pas communiquer directement entre eux. La solution consiste à **remonter l'état (lifting state up)** au parent commun le plus proche. Ce parent gère l'état et distribue la valeur à l'un des frères et la fonction de mise à jour à l'autre [2].

#### 4. Communication à travers des niveaux éloignés (Context API)
Lorsque les données doivent traverser de nombreux niveaux de l'arbre de composants (problème du *prop drilling*), l'utilisation du **Context API** ou de la nouvelle API `use` de React 19 permet de diffuser des données globalement sans passer par des props intermédiaires [3].

---

### 3. La Prop Spéciale : `children`

React réserve une prop spéciale nommée `children`. Elle correspond au contenu encapsulé entre les balises d'ouverture et de fermeture d'un composant, permettant de concevoir des composants conteneurs (layouts, cartes, modales) par **composition** [4].

```js
function Card({ title, children }) {
  return (
    <div className="card">
      <div className="card-header">{title}</div>
      <div className="card-body">{children}</div>
    </div>
  );
}

// Utilisation
return (
  <Card title="Mon Profil">
    <p>Ceci est le contenu de la carte, passé via la prop children.</p>
    <button>Modifier</button>
  </Card>
);
```

---

### 4. Simplifications Majeures dans React 19

**React 19** apporte deux améliorations majeures qui simplifient radicalement la communication et le passage de références [5] :

1.  **`ref` comme Prop Standard :** Plus besoin d'utiliser l'API complexe `forwardRef` pour transmettre une référence DOM à un composant enfant. Vous pouvez désormais passer `ref` comme n'importe quelle autre prop [5].
2.  **API `use` pour le Contexte :** L'API `use` permet de consommer un contexte de manière conditionnelle (par exemple, à l'intérieur d'un bloc `if`), ce qui était strictement impossible avec `useContext` en raison des règles des Hooks [3].

---

### 5. Recommandations d'Architecture pour l'Entreprise

Pour concevoir des interfaces hautement maintenables à grande échelle :

1.  **Éviter le "Prop Drilling" excessif :** Si une prop doit traverser plus de 3 ou 4 niveaux de composants uniquement pour être transmise plus bas, utilisez le Context API ou un outil de gestion d'état global.
2.  **Documenter et typer les Props :** Utilisez TypeScript pour définir rigoureusement le contrat d'interface de chaque composant. Déclarez clairement quelles props sont obligatoires et lesquelles sont optionnelles.
3.  **Favoriser la Composition de Composants :** Au lieu de créer des composants géants configurés par des dizaines de props booléennes complexes, composez de petits composants spécialisés en utilisant la prop `children`.

---

### 6. Références

*   [1] [Passer des props à un composant - Documentation officielle](https://react.dev/learn/passing-props-to-a-component)
*   [2] [Faire remonter l'état (Lifting State Up)](https://react.dev/learn/sharing-state-between-components)
*   [3] [Consommer des ressources avec l'API use dans React 19](https://react.dev/blog/2024/12/05/react-19)
*   [4] [La composition de composants](https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children)
*   [5] [Guide de mise à niveau vers React 19 - ref comme prop](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
