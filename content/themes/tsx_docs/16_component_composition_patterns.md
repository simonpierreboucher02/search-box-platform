# TSX
## Component Composition Patterns

La composition de composants est un paradigme fondamental dans le développement d'applications modernes avec des bibliothèques comme React, permettant la construction d'interfaces utilisateur complexes à partir de blocs de construction plus petits, réutilisables et autonomes. Ce document explore en profondeur les modèles de composition de composants, en mettant l'accent sur leur application dans les écosystèmes React et TypeScript, en tenant compte des pratiques de développement actuelles et des considérations architecturales.

### Aperçu et Concepts clés

La **composition de composants** est une approche de conception logicielle où des composants simples sont combinés pour former des composants plus complexes. Plutôt que d'utiliser l'héritage, qui peut entraîner des hiérarchies rigides et des problèmes de couplage, la composition favorise la flexibilité et la réutilisabilité en permettant aux composants de contenir d'autres composants ou de recevoir des composants en tant que propriétés (props).

Dans le contexte de React, la composition est le mécanisme principal pour la réutilisation du code. Elle permet de créer des interfaces utilisateur déclaratives où la structure du code reflète la hiérarchie visuelle de l'application. Les modèles de composition aident à résoudre des problèmes courants tels que le "prop drilling" (le passage excessif de propriétés à travers de multiples niveaux de composants) et la création de composants monolithiques difficiles à maintenir.

### Terminologie

Pour bien comprendre les modèles de composition, il est essentiel de définir certains termes clés :

| Terme | Définition |
|-------|------------|
| **Composant (Component)** | Une unité modulaire et réutilisable de l'interface utilisateur, encapsulant sa propre structure, son style et son comportement. |
| **Propriétés (Props)** | Les données passées d'un composant parent à un composant enfant, permettant la configuration et la communication unidirectionnelle. |
| **Enfants (Children)** | Une propriété spéciale dans React (`props.children`) qui permet à un composant de rendre le contenu placé entre ses balises d'ouverture et de fermeture. |
| **Composant Composé (Compound Component)** | Un modèle où plusieurs composants travaillent ensemble pour accomplir une tâche commune, partageant souvent un état implicite (par exemple, `<select>` et `<option>` en HTML). |
| **Composant d'Ordre Supérieur (Higher-Order Component - HOC)** | Une fonction qui prend un composant et retourne un nouveau composant, utilisée pour réutiliser la logique des composants. |
| **Render Props** | Une technique de partage de code entre les composants React en utilisant une propriété dont la valeur est une fonction. |
| **Inversion de Contrôle (Inversion of Control)** | Un principe de conception où le contrôle du flux d'exécution est transféré d'un composant à un autre, souvent utilisé dans les modèles de composition pour déléguer le rendu. |

### Comportement du système de types (Type system behavior)

L'intégration de TypeScript avec React renforce considérablement la sécurité et la robustesse des modèles de composition. Le système de types de TypeScript permet de définir des contrats stricts pour les propriétés des composants, y compris les composants enfants.

#### Typage de `props.children`

Le typage de la propriété `children` est crucial pour s'assurer que les composants reçoivent le type de contenu attendu. TypeScript offre plusieurs types intégrés pour cela :

*   `React.ReactNode` : Le type le plus permissif, acceptant tout ce qui peut être rendu par React (chaînes de caractères, nombres, éléments React, tableaux, fragments, `null`, `undefined`).
*   `React.ReactElement` : Un type plus restrictif, n'acceptant qu'un seul élément React (pas de chaînes, de nombres ou de tableaux).
*   `React.ReactChild` : Accepte un élément React, une chaîne de caractères ou un nombre.

L'utilisation de `React.ReactNode` est généralement recommandée pour une flexibilité maximale, sauf si des contraintes spécifiques sont requises.

#### Typage des Composants Composés

Lors de la création de composants composés, il est important de typer correctement les sous-composants et de s'assurer qu'ils sont utilisés dans le contexte approprié. TypeScript permet de définir des interfaces pour les propriétés de chaque sous-composant, garantissant ainsi que les données nécessaires sont fournies.

De plus, l'utilisation de l'API Context de React, souvent employée dans les composants composés pour partager l'état, bénéficie grandement du typage strict de TypeScript, évitant les erreurs d'exécution liées à des valeurs de contexte manquantes ou incorrectes.

### Comportement du rendu (Rendering behavior)

La composition de composants a un impact direct sur le comportement de rendu de React. Comprendre ce comportement est essentiel pour optimiser les performances de l'application.

#### Rendu conditionnel et composition

La composition permet un rendu conditionnel élégant. En passant des composants en tant que propriétés ou enfants, le composant parent peut décider de les rendre ou non en fonction de son état ou de ses propres propriétés. Cela évite d'encombrer le composant parent avec une logique de rendu complexe.

#### Optimisation du rendu

Un avantage majeur de la composition est la possibilité d'optimiser le rendu. Lorsqu'un composant parent se met à jour, React réévalue l'ensemble de son sous-arbre. Cependant, si des composants enfants sont passés en tant que propriétés (y compris `children`), React peut souvent éviter de les réévaluer si leurs références n'ont pas changé.

Cette optimisation est particulièrement pertinente lors de l'utilisation de modèles tels que les "Render Props" ou l'injection de composants, où les composants injectés peuvent être mémorisés (par exemple, avec `React.memo`) pour éviter des rendus inutiles.

### Architecture des composants

Une architecture basée sur la composition favorise la création de composants à responsabilité unique. Les composants sont divisés en deux catégories principales :

1.  **Composants de Présentation (Presentational Components)** : Ces composants se concentrent uniquement sur l'apparence de l'interface utilisateur. Ils reçoivent des données via des propriétés et émettent des événements via des fonctions de rappel (callbacks). Ils sont généralement dépourvus d'état complexe et de logique métier.
2.  **Composants Conteneurs (Container Components)** : Ces composants gèrent l'état, la logique métier et les interactions avec les sources de données. Ils utilisent la composition pour assembler les composants de présentation et leur fournir les données nécessaires.

Cette séparation des préoccupations facilite les tests, la maintenance et la réutilisation des composants.

### Syntaxe et règles d'écriture

La syntaxe pour la composition de composants en React avec TypeScript repose sur l'utilisation des propriétés et de la propriété spéciale `children`.

#### Utilisation de `children`

La méthode la plus courante de composition consiste à utiliser la propriété `children`. Cela permet d'imbriquer des composants de manière déclarative.

```tsx
import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
}

const Card: React.FC<CardProps> = ({ children }) => {
  return <div className="card">{children}</div>;
};

// Utilisation
const App = () => (
  <Card>
    <h2>Titre de la carte</h2>
    <p>Contenu de la carte.</p>
  </Card>
);
```

#### Injection de composants via des propriétés (Slots)

Une autre technique puissante consiste à passer des composants via des propriétés spécifiques, souvent appelées "slots". Cela permet une plus grande flexibilité dans le placement des composants enfants.

```tsx
import React, { ReactNode } from 'react';

interface LayoutProps {
  header: ReactNode;
  sidebar: ReactNode;
  content: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ header, sidebar, content }) => {
  return (
    <div className="layout">
      <header>{header}</header>
      <aside>{sidebar}</aside>
      <main>{content}</main>
    </div>
  );
};

// Utilisation
const App = () => (
  <Layout
    header={<h1>Mon Application</h1>}
    sidebar={<nav>Menu</nav>}
    content={<p>Contenu principal</p>}
  />
);
```

### Workflows communs et Exemples concrets du monde réel

L'un des modèles de composition les plus puissants et les plus utilisés dans les applications de production est le modèle des **Composants Composés (Compound Components)**. Ce modèle permet de créer des interfaces utilisateur complexes et flexibles tout en maintenant une API propre et déclarative.

#### Exemple : Un composant `Tabs` (Onglets)

Imaginons la création d'un composant d'onglets. Une approche naïve consisterait à passer un tableau d'objets contenant les titres et les contenus des onglets. Cependant, cela limite la flexibilité (par exemple, si l'on souhaite ajouter des icônes aux titres ou personnaliser le rendu d'un onglet spécifique).

Le modèle des composants composés résout ce problème en fournissant plusieurs sous-composants qui travaillent ensemble.

```tsx
import React, { createContext, useContext, useState, ReactNode } from 'react';

// 1. Création du contexte pour partager l'état
interface TabsContextType {
  activeTab: string;
  setActiveTab: (value: string) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

// 2. Composant Racine (Root)
interface TabsProps {
  defaultValue: string;
  children: ReactNode;
}

const Tabs: React.FC<TabsProps> = ({ defaultValue, children }) => {
  const [activeTab, setActiveTab] = useState(defaultValue);

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs-container">{children}</div>
    </TabsContext.Provider>
  );
};

// 3. Composant Liste des Onglets (List)
interface TabsListProps {
  children: ReactNode;
}

const TabsList: React.FC<TabsListProps> = ({ children }) => {
  return <div className="tabs-list flex border-b">{children}</div>;
};

// 4. Composant Déclencheur (Trigger)
interface TabsTriggerProps {
  value: string;
  children: ReactNode;
}

const TabsTrigger: React.FC<TabsTriggerProps> = ({ value, children }) => {
  const context = useContext(TabsContext);
  if (!context) throw new Error('TabsTrigger must be used within a Tabs component');

  const isActive = context.activeTab === value;

  return (
    <button
      className={`px-4 py-2 ${isActive ? 'border-b-2 border-blue-500 font-bold' : ''}`}
      onClick={() => context.setActiveTab(value)}
    >
      {children}
    </button>
  );
};

// 5. Composant Contenu (Content)
interface TabsContentProps {
  value: string;
  children: ReactNode;
}

const TabsContent: React.FC<TabsContentProps> = ({ value, children }) => {
  const context = useContext(TabsContext);
  if (!context) throw new Error('TabsContent must be used within a Tabs component');

  if (context.activeTab !== value) return null;

  return <div className="tabs-content p-4">{children}</div>;
};

// 6. Utilisation dans l'application
const App = () => {
  return (
    <Tabs defaultValue="tab1">
      <TabsList>
        <TabsTrigger value="tab1">Onglet 1</TabsTrigger>
        <TabsTrigger value="tab2">Onglet 2</TabsTrigger>
      </TabsList>
      <TabsContent value="tab1">
        <p>Contenu de l'onglet 1.</p>
      </TabsContent>
      <TabsContent value="tab2">
        <p>Contenu de l'onglet 2.</p>
      </TabsContent>
    </Tabs>
  );
};

export default App;
```

Ce modèle offre une flexibilité maximale. L'utilisateur du composant peut réorganiser les éléments, ajouter des éléments arbitraires (comme des infobulles autour des déclencheurs) et personnaliser le rendu sans modifier l'implémentation interne du composant `Tabs`.

### Bonnes pratiques (Best practices)

Pour tirer le meilleur parti des modèles de composition, il est recommandé de suivre certaines bonnes pratiques :

1.  **Privilégier la composition à l'héritage** : React recommande fortement d'utiliser la composition pour réutiliser le code entre les composants. L'héritage de composants est rarement nécessaire et conduit souvent à un code complexe et fragile.
2.  **Garder les composants petits et ciblés** : Un composant doit idéalement faire une seule chose. S'il devient trop complexe, il doit être décomposé en composants plus petits.
3.  **Utiliser des noms descriptifs** : Les noms des composants et de leurs propriétés doivent clairement indiquer leur fonction et leur intention.
4.  **Documenter les API des composants** : Utiliser des commentaires JSDoc ou des outils comme Storybook pour documenter les propriétés attendues et le comportement des composants, en particulier pour les composants composés.
5.  **Éviter le "Prop Drilling" excessif** : Si des propriétés doivent être passées à travers de nombreux niveaux de composants, envisager d'utiliser l'API Context ou des bibliothèques de gestion d'état pour rendre les données disponibles globalement.

### Erreurs courantes à éviter (Common mistakes)

Lors de l'utilisation de la composition, certaines erreurs sont fréquemment rencontrées :

*   **Création de composants monolithiques** : Essayer de tout faire dans un seul composant en utilisant de nombreuses propriétés de configuration (le "prop soup"). Cela rend le composant difficile à maintenir et à utiliser.
*   **Mauvaise utilisation de `React.cloneElement`** : Bien que `React.cloneElement` puisse être utilisé pour injecter des propriétés dans les composants enfants, il est souvent préférable d'utiliser l'API Context ou les Render Props pour une meilleure flexibilité et sécurité de typage.
*   **Oubli de la validation des types** : Ne pas utiliser TypeScript ou PropTypes pour valider les propriétés des composants peut entraîner des erreurs d'exécution difficiles à déboguer.
*   **Couplage fort entre les composants** : Créer des composants qui dépendent fortement de l'implémentation interne d'autres composants. Les composants doivent communiquer via des interfaces bien définies (propriétés).

### Techniques avancées

#### Render Props (Propriétés de rendu)

Le modèle des Render Props consiste à passer une fonction en tant que propriété à un composant. Ce composant appelle la fonction pour déterminer ce qu'il doit rendre, lui passant souvent des données ou des fonctions internes.

```tsx
import React, { useState, ReactNode } from 'react';

interface MouseTrackerProps {
  render: (position: { x: number; y: number }) => ReactNode;
}

const MouseTracker: React.FC<MouseTrackerProps> = ({ render }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (event: React.MouseEvent) => {
    setPosition({ x: event.clientX, y: event.clientY });
  };

  return (
    <div style={{ height: '100vh' }} onMouseMove={handleMouseMove}>
      {render(position)}
    </div>
  );
};

// Utilisation
const App = () => (
  <MouseTracker
    render={({ x, y }) => (
      <h1>La souris est à la position ({x}, {y})</h1>
    )}
  />
);
```

Bien que les Hooks aient largement remplacé les Render Props pour le partage de logique d'état, ce modèle reste utile pour l'inversion de contrôle dans le rendu.

#### Composants Polymorphes

Un composant polymorphe est un composant qui peut être rendu en tant qu'élément HTML différent ou en tant qu'autre composant React, tout en conservant ses styles et son comportement. Cela est souvent réalisé à l'aide d'une propriété `as`.

```tsx
import React, { ElementType, ComponentPropsWithoutRef } from 'react';

type TextProps<T extends ElementType> = {
  as?: T;
  children: React.ReactNode;
} & ComponentPropsWithoutRef<T>;

const Text = <T extends ElementType = 'span'>({
  as,
  children,
  ...props
}: TextProps<T>) => {
  const Component = as || 'span';
  return <Component {...props}>{children}</Component>;
};

// Utilisation
const App = () => (
  <>
    <Text as="h1" className="title">Titre Principal</Text>
    <Text as="p">Un paragraphe de texte.</Text>
    <Text as="a" href="https://example.com">Un lien</Text>
  </>
);
```

Cette technique nécessite une utilisation avancée des génériques TypeScript pour garantir que les propriétés passées sont valides pour l'élément spécifié.

### Considérations d'accessibilité, de performance et de sécurité

#### Accessibilité (ARIA)

Lors de la création de composants composés (comme les onglets, les modales, les menus déroulants), il est impératif de gérer correctement les attributs ARIA (Accessible Rich Internet Applications) pour garantir que les composants sont utilisables par les technologies d'assistance (comme les lecteurs d'écran).

Par exemple, dans un composant d'onglets, il faut s'assurer que :
*   La liste des onglets a le rôle `tablist`.
*   Chaque déclencheur a le rôle `tab`, un attribut `aria-selected` indiquant son état, et un attribut `aria-controls` pointant vers l'ID du panneau de contenu correspondant.
*   Chaque panneau de contenu a le rôle `tabpanel` et un attribut `aria-labelledby` pointant vers l'ID du déclencheur correspondant.
*   La navigation au clavier (flèches directionnelles) est correctement implémentée.

La composition facilite la gestion de l'accessibilité en permettant d'encapsuler cette logique complexe dans les sous-composants appropriés.

#### Performance

Comme mentionné précédemment, la composition peut aider à optimiser les performances en évitant des rendus inutiles. Cependant, il faut être prudent lors de l'utilisation de modèles comme les Render Props ou la création de fonctions en ligne dans les propriétés, car cela peut entraîner la création de nouvelles références à chaque rendu, déclenchant ainsi des rendus enfants inutiles. L'utilisation judicieuse de `useCallback` et `useMemo` peut atténuer ce problème.

Avec l'introduction du compilateur React (React Compiler), de nombreuses optimisations de mémorisation seront gérées automatiquement, réduisant ainsi la charge cognitive liée à l'optimisation manuelle des composants composés.

#### Sécurité (XSS)

React protège nativement contre les attaques de type Cross-Site Scripting (XSS) en échappant les valeurs insérées dans le DOM. Cependant, lors de l'utilisation de la composition, il faut être vigilant si l'on utilise des propriétés comme `dangerouslySetInnerHTML`. Il est crucial de s'assurer que tout contenu HTML injecté de cette manière est correctement assaini (sanitized) au préalable.

### Recommandations de production

Pour les applications en production, il est recommandé de :

1.  **Adopter les Composants Composés pour les UI complexes** : Utilisez ce modèle pour les composants tels que les modales, les accordéons, les menus et les onglets. Cela garantit une API flexible et maintenable.
2.  **Utiliser des bibliothèques de composants sans style (Headless UI)** : Des bibliothèques comme Radix UI ou Headless UI fournissent des composants composés robustes, accessibles et non stylisés. Elles gèrent la logique complexe (accessibilité, navigation au clavier) tout en vous laissant le contrôle total sur le rendu et le style via la composition.
3.  **Typer rigoureusement avec TypeScript** : Assurez-vous que toutes les propriétés, les contextes et les enfants sont correctement typés pour éviter les erreurs d'exécution et améliorer l'expérience de développement.
4.  **Tester l'intégration des composants composés** : Écrivez des tests d'intégration pour vérifier que les sous-composants interagissent correctement et que l'état est partagé comme prévu.

### Références

[1] [React Documentation: Composition vs Inheritance](https://legacy.reactjs.org/docs/composition-vs-inheritance.html)
[2] [TypeScript Documentation: Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
[3] [Vercel Academy: Component Composition Patterns](https://vercel.com/academy/nextjs-foundations/component-composition-patterns)
[4] [Frontend Mastery: Advanced React component composition](https://frontendmastery.com/posts/advanced-react-component-composition-guide/)
[5] [Martin Hochel: React children composition patterns with TypeScript](https://medium.com/@martin_hotell/react-children-composition-patterns-with-typescript-56dfc8923c64)