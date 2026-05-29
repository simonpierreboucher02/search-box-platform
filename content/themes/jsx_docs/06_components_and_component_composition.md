# JSX
## Components and Component Composition

Les composants sont les briques fondamentales de l'architecture React. En combinant la logique de rendu et le balisage JSX au sein d'une même entité, ils permettent de diviser l'interface utilisateur en pièces indépendantes, réutilisables et hautement testables. La composition de composants consiste à assembler ces briques élémentaires pour concevoir des structures d'application complexes et scalables [1] [2].

### Définition d'un Composant en React 19

Dans le React moderne, un composant est défini sous la forme d'une fonction JavaScript pure qui retourne un élément JSX décrivant sa structure visuelle [1].

```tsx
// Un composant fonctionnel simple
export default function Button() {
  return (
    <button className="btn-primary">
      Cliquez ici
    </button>
  );
}
```

#### Règles cruciales de définition :
1.  **Lettre majuscule initiale obligatoire :** Pour que React puisse distinguer un composant personnalisé d'une balise HTML standard lors de la compilation, son nom doit impérativement commencer par une majuscule (ex: `<Button />` vs `<button />`) [2].
2.  **Pureté :** Un composant doit se comporter comme une fonction pure vis-à-vis de son rendu. Pour les mêmes entrées (propriétés ou `props`), il doit toujours retourner le même JSX, sans modifier de variables globales ni interagir directement avec l'extérieur (effets secondaires) en dehors des phases prévues à cet effet.

### Principes de Composition de Composants

La composition est l'alternative recommandée par React à l'héritage de classes. Elle permet de créer des composants spécialisés en combinant des composants plus génériques.

#### 1. Imbrication Simple
Un composant peut inclure d'autres composants au sein de son propre retour JSX :

```tsx
function Header() {
  return <header><h1>Mon Site</h1></header>;
}

function Page() {
  return (
    <main>
      <Header /> {/* Imbrication du composant Header */}
      <p>Contenu principal</p>
    </main>
  );
}
```

#### 2. Utilisation de la propriété `children`
La propriété spéciale `children` permet à un composant de recevoir et de restituer des éléments JSX arbitraires passés entre ses balises d'ouverture et de fermeture. C'est le fondement des composants de mise en page (Layouts) et des conteneurs (Containers) :

```tsx
interface CardProps {
  children: React.ReactNode;
}

function Card({ children }: CardProps) {
  return (
    <div className="card-wrapper">
      {children} {/* Rendu dynamique des enfants injectés */}
    </div>
  );
}

// Utilisation de la composition via children
function App() {
  return (
    <Card>
      <h2>Titre de la carte</h2>
      <p>Description textuelle de la carte.</p>
    </Card>
  );
}
```

### Avantages de la Composition pour l'Architecture d'Entreprise

L'adoption d'une architecture basée sur la composition de composants offre des avantages décisifs pour les projets d'envergure :
*   **Réutilisabilité :** Les composants atomiques (boutons, entrées de formulaire, icônes) sont définis une seule fois et réutilisés dans toute l'application.
*   **Facilité de maintenance (Maintainability) :** Les modifications apportées à la logique ou au style d'un composant isolé se propagent instantanément partout où il est utilisé.
*   **Isolation et Tests :** Chaque composant encapsule sa propre logique de rendu, ce qui permet de le tester unitairement de manière isolée.

### Exemple Réel de Composition Avancée

L'exemple suivant illustre la création d'un système de mise en page (Layout) flexible utilisant des propriétés de slots pour organiser l'affichage de manière modulaire :

```tsx
import React from 'react';

// Composant de mise en page à slots multiples
interface AppLayoutProps {
  sidebar: React.ReactNode;
  content: React.ReactNode;
  footer?: React.ReactNode;
}

function AppLayout({ sidebar, content, footer }: AppLayoutProps) {
  return (
    <div className="app-grid">
      <aside className="app-sidebar">
        {sidebar}
      </aside>
      <main className="app-content">
        {content}
      </main>
      {footer && (
        <footer className="app-footer">
          {footer}
        </footer>
      )}
    </div>
  );
}

// Composants de contenu spécialisés
const Navigation = () => <nav><ul><li>Accueil</li><li>Profil</li></ul></nav>;
const UserFeed = () => <section><h2>Votre Flux</h2><p>Aucune publication récente.</p></section>;
const Copyright = () => <p>&copy; 2026 Entreprise S.A.</p>;

// Assemblage final par composition
export default function MainApp() {
  return (
    <AppLayout
      sidebar={<Navigation />}
      content={<UserFeed />}
      footer={<Copyright />}
    />
  );
}
```

### Pièges d'Architecture Courants

*   **Composants imbriqués dans d'autres fonctions de composants :** Ne définissez jamais un composant *à l'intérieur* de la fonction d'un autre composant. Cela force React à recréer entièrement le type de composant interne à chaque rendu, détruisant son état local et dégradant sévèrement les performances. Déclarez toujours vos composants au niveau racine de vos modules.
*   **Surcharger un composant de propriétés (Prop Drilling) :** Lorsque la composition devient trop profonde, évitez de passer des propriétés à travers de multiples niveaux intermédiaires qui n'en ont pas besoin. Utilisez la composition par slots (comme dans l'exemple `AppLayout` ci-dessus) ou l'API Context pour partager l'état proprement.

### Références

[1] React Official Documentation, "Writing Markup with JSX": https://react.dev/learn/writing-markup-with-jsx  
[2] TypeScript Official Documentation, "JSX Handbook": https://www.typescriptlang.org/docs/handbook/jsx.html
