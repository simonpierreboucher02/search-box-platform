# React
## Component Composition Patterns

L'un des principes les plus puissants de la philosophie de React est l'utilisation de la **composition** plutôt que de l'héritage pour concevoir des interfaces utilisateur réutilisables, flexibles et hautement maintenables [1]. La composition consiste à assembler de petits composants simples et spécialisés pour construire des structures d'interface plus complexes.

Cette documentation explore en profondeur les différents patterns de composition de composants, du passage de JSX via la prop `children` aux patterns avancés comme les *Compound Components*, et comment **React 19** simplifie leur implémentation.

---

### 1. Pourquoi la Composition ?

Dans le développement logiciel traditionnel, l'héritage est souvent utilisé pour étendre le comportement d'une classe. En React, l'héritage est proscrit. La composition offre une flexibilité infiniment supérieure en permettant de découpler la structure visuelle d'un composant de son contenu réel [1].

#### Le problème de la sur-configuration (Prop Explosion)
Sans composition, les développeurs ont tendance à créer des composants géants configurés par des dizaines de props booléennes pour gérer chaque cas particulier d'affichage. Cela rend le code rigide et difficile à maintenir.

```js
// ❌ Mauvaise pratique : Composant rigide sur-configuré
<Header 
  title="Mon Application" 
  showSearch={true} 
  showProfile={true} 
  profileUrl="/profile" 
  onSearch={handleSearch} 
/>
```

```js
//  Bonne pratique : Composition flexible
<Header>
  <Title>Mon Application</Title>
  <SearchBar onSearch={handleSearch} />
  <ProfileButton url="/profile" />
</Header>
```

---

### 2. Les Patterns de Composition Majeurs

Il existe trois patterns de composition principaux largement adoptés dans l'industrie pour concevoir des systèmes de conception (Design Systems) d'entreprise.

#### Pattern 1 : Le Conteneur Simple (La prop `children`)
C'est le pattern de base de la composition. Le composant parent définit une structure visuelle (un cadre, une modale, une carte) et laisse l'appelant décider du contenu réel en l'insérant entre les balises d'ouverture et de fermeture [2].

```js
function Modal({ isOpen, onClose, children }) {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <button onClick={onClose} className="btn-close">×</button>
        {children} {/* Contenu dynamique injecté par le parent */}
      </div>
    </div>
  );
}
```

#### Pattern 2 : Les "Slots" (Props de Rendu JSX)
Parfois, un composant doit injecter du contenu dynamique à plusieurs endroits précis de sa structure (par exemple, un en-tête, un corps et un pied de page). Au lieu d'utiliser uniquement `children`, vous pouvez passer des éléments JSX entiers via des props standards [2].

```js
function SplitPane({ left, right }) {
  return (
    <div className="split-pane">
      <div className="pane-left">{left}</div>
      <div className="pane-right">{right}</div>
    </div>
  );
}

// Utilisation
return (
  <SplitPane 
    left={<SidebarList />} 
    right={<DetailsView />} 
  />
);
```

#### Pattern 3 : Les Composants Composés (Compound Components)
Ce pattern avancé permet de concevoir un ensemble de composants étroitement liés qui collaborent pour réaliser une tâche commune, tout en partageant un état implicite via un contexte caché. C'est le pattern standard pour concevoir des composants complexes comme des menus déroulants, des onglets ou des accordéons.

```js
import { createContext, useState, use } from 'react';

const TabsContext = createContext(null);

// 1. Composant Parent Coordinateur
export function Tabs({ defaultValue, children }) {
  const [activeTab, setActiveTab] = useState(defaultValue);
  return (
    <TabsContext value={{ activeTab, setActiveTab }}>
      <div className="tabs-container">{children}</div>
    </TabsContext>
  );
}

// 2. Bouton d'activation d'onglet
export function TabTrigger({ value, children }) {
  const { activeTab, setActiveTab } = use(TabsContext); // Utilisation de l'API use de React 19
  return (
    <button 
      onClick={() => setActiveTab(value)}
      className={`tab-trigger ${activeTab === value ? 'active' : ''}`}
    >
      {children}
    </button>
  );
}

// 3. Contenu de l'onglet
export function TabContent({ value, children }) {
  const { activeTab } = use(TabsContext);
  if (activeTab !== value) return null;
  return <div className="tab-content">{children}</div>;
}
```

---

### 3. Tableau Comparatif des Patterns de Composition

| Pattern | Complexité | Idéal pour... | Exemple d'usage |
| :--- | :--- | :--- | :--- |
| **Prop `children`** | Très faible. | Conteneurs génériques à structure unique. | Modales, Cartes, Layouts de page. |
| **Slots (JSX Props)** | Faible. | Mises en page complexes multi-zones. | Barres de navigation, panneaux séparés. |
| **Compound Components** | Moyenne à élevée. | Composants d'interface complexes avec état partagé implicite. | Systèmes d'onglets, Menus Select, Accordéons. |

---

### 4. Simplification des Patterns sous React 19

**React 19** apporte des simplifications majeures pour l'implémentation de ces patterns de composition :

1.  **L'API `use` pour le Contexte :** Dans le pattern des *Compound Components*, l'utilisation de l'API `use` au lieu de `useContext` permet d'extraire l'état partagé de manière conditionnelle, rendant les sous-composants beaucoup plus robustes et tolérants aux variations d'affichage [3].
2.  **Suppression de `forwardRef` :** Le passage de références à travers les composants composés est désormais trivial puisque `ref` est une prop standard déstructurable, facilitant l'intégration avec des bibliothèques d'animation ou de gestion du focus [4].

---

### 5. Recommandations de Conception pour l'Entreprise

Pour concevoir des bibliothèques de composants hautement réutilisables en entreprise :

1.  **Préférer la composition à la configuration :** Si vous commencez à ajouter des props comme `isHeaderRed`, `hasSecondaryButton`, `hideFooter` à un composant, arrêtez-vous. Divisez le composant et laissez l'utilisateur le composer.
2.  **Garantir la sémantique HTML :** Lors de l'utilisation de patterns de composition, veillez à ce que l'assemblage final des composants produise un code HTML sémantique et accessible (par exemple, un composant de liste composé doit générer des balises `<ul>` et `<li>` valides).
3.  **Typer rigoureusement les composants composés :** Utilisez TypeScript pour vous assurer que les sous-composants reçoivent les bonnes propriétés et lèvent des erreurs explicites s'ils sont utilisés en dehors de leur composant coordinateur parent.

---

### 6. Références

*   [1] [La composition plutôt que l'héritage - Ancienne documentation de référence](https://legacy.reactjs.org/docs/composition-vs-inheritance.html)
*   [2] [Passer du JSX comme children - Documentation officielle](https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children)
*   [3] [Annonce de React v19 - API use](https://react.dev/blog/2024/12/05/react-19)
*   [4] [Guide de mise à niveau vers React 19 - ref comme prop standard](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
