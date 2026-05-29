# JSX
## JSX Patterns and Architecture

La conception d'une architecture de composants robuste et scalable est essentielle pour maintenir la clarté et la flexibilité d'un projet d'envergure. En JSX, plusieurs patterns de conception (Design Patterns) se sont imposés pour séparer proprement les préoccupations, structurer le partage de logique et concevoir des composants hautement réutilisables [1] [2].

### Les Principaux Patterns d'Architecture en JSX

#### 1. Le Pattern Container / Presentational (Séparation de la logique et du rendu)
Ce pattern classique consiste à diviser les composants en deux catégories distinctes :
*   **Les composants conteneurs (Containers) :** Gèrent la logique métier, l'état, la récupération des données et les effets secondaires. Ils ne contiennent généralement aucun balisage de style ou CSS, et se contentent de passer les données à un composant de présentation.
*   **Les composants de présentation (Presentational/Dumb Components) :** Se concentrent exclusivement sur l'affichage visuel. Ils reçoivent toutes leurs données et leurs gestionnaires d'événements sous forme de propriétés (`props`) et décrivent l'interface en JSX.

```tsx
// Composant de Présentation (Dumb)
interface UserListProps {
  users: string[];
  onSelectUser: (name: string) => void;
}

function UserList({ users, onSelectUser }: UserListProps) {
  return (
    <ul className="user-list">
      {users.map(user => (
        <li key={user} onClick={() => onSelectUser(user)}>
          {user}
        </li>
      ))}
    </ul>
  );
}

// Composant Conteneur (Smart)
import { useState, useEffect } from 'react';

export default function UserListContainer() {
  const [users, setUsers] = useState<string[]>([]);

  useEffect(() => {
    // Récupération des données
    setUsers(['Alice', 'Bob', 'Charlie']);
  }, []);

  const handleSelect = (name: string) => {
    console.log(`Utilisateur sélectionné : ${name}`);
  };

  return <UserList users={users} onSelectUser={handleSelect} />;
}
```

#### 2. Le Pattern Render Props (Partage de logique dynamique)
Ce pattern consiste à passer une fonction en propriété à un composant. Cette fonction reçoit des données internes et retourne un élément JSX, permettant à l'utilisateur du composant de décider librement de la structure de rendu final [1].

```tsx
interface MouseTrackerProps {
  render: (position: { x: number; y: number }) => React.ReactNode;
}

function MouseTracker({ render }: MouseTrackerProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent) => {
    setPosition({ x: e.clientX, y: e.clientY });
  };

  return (
    <div style={{ height: '200px', border: '1px solid' }} onMouseMove={handleMouseMove}>
      {render(position)} {/* Délégation du rendu JSX */}
    </div>
  );
}

// Utilisation du pattern Render Props
export function App() {
  return (
    <MouseTracker 
      render={({ x, y }) => (
        <p>Position de la souris : X={x}, Y={y}</p>
      )} 
    />
  );
}
```

#### 3. Les Composants Composés (Compound Components)
Ce pattern permet de concevoir des composants complexes et hautement configurables qui collaborent de manière implicite via un contexte partagé. C'est l'approche privilégiée pour concevoir des éléments de design system comme des menus déroulants (Dropdowns), des onglets (Tabs) ou des fenêtres modales [1] [2].

```tsx
import React, { createContext, useContext, useState } from 'react';

const TabsContext = createContext<{
  activeTab: string;
  setActiveTab: (id: string) => void;
} | null>(null);

// 1. Composant Parent
export function Tabs({ children, defaultTab }: { children: React.ReactNode; defaultTab: string }) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  return (
    <TabsContext value={{ activeTab, setActiveTab }}>
      <div className="tabs-container">{children}</div>
    </TabsContext>
  );
}

// 2. Composant Enfant déclencheur
export function TabTrigger({ id, label }: { id: string; label: string }) {
  const context = useContext(TabsContext);
  if (!context) throw new Error('TabTrigger doit être utilisé dans Tabs');

  return (
    <button
      className={`tab-btn ${context.activeTab === id ? 'active' : ''}`}
      onClick={() => context.setActiveTab(id)}
    >
      {label}
    </button>
  );
}

// 3. Composant Enfant de contenu
export function TabContent({ id, children }: { id: string; children: React.ReactNode }) {
  const context = useContext(TabsContext);
  if (!context) throw new Error('TabContent doit être utilisé dans Tabs');

  if (context.activeTab !== id) return null;
  return <div className="tab-panel">{children}</div>;
}
```

#### Utilisation des Composants Composés en JSX :
```tsx
export default function TabsDemo() {
  return (
    <Tabs defaultTab="profile">
      <div className="tabs-header">
        <TabTrigger id="profile" label="Mon Profil" />
        <TabTrigger id="settings" label="Paramètres" />
      </div>
      <div className="tabs-body">
        <TabContent id="profile">
          <p>Informations du profil utilisateur...</p>
        </TabContent>
        <TabContent id="settings">
          <p>Configuration de votre compte...</p>
        </TabContent>
      </div>
    </Tabs>
  );
}
```

### Références

[1] React Official Documentation, "Passing Props to a Component": https://react.dev/learn/passing-props-to-a-component  
[2] React Official Documentation, "Passing Data Deeply with Context": https://react.dev/learn/passing-data-deeply-with-context
