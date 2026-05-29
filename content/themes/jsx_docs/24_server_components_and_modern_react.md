# JSX
## Server Components and Modern React

Les composants serveurs React (**React Server Components** ou **RSC**) représentent l'une des évolutions architecturales les plus majeures de l'histoire de la bibliothèque. Introduits de manière stable dans React 19, les RSC permettent de scinder l'arbre de composants JSX en deux catégories distinctes s'exécutant dans des environnements différents : les composants serveurs (Server Components) et les composants clients (Client Components) [1].

### Le Paradigme des React Server Components

Traditionnellement, l'intégralité d'une application React était téléchargée par le navigateur du client sous forme de bundle JavaScript, puis exécutée pour générer l'interface utilisateur. Cette approche augmentait la taille des bundles et provoquait des cascades de requêtes API (Waterfalls) ralentissant le chargement [1].

Avec les RSC, **les composants serveurs s'exécutent exclusivement sur le serveur** (ou lors de la phase de build de l'application) [1]. Ils génèrent une description d'interface utilisateur sous un format de données sérialisé léger (le flux RSC) qui est envoyé au navigateur. Le navigateur interprète ce flux pour l'insérer directement dans l'arbre DOM, sans avoir à télécharger ou à exécuter le code JavaScript original du composant serveur [1].

#### Comparaison des Environnements de Rendu [1] :

| Caractéristique | Composants Serveurs (Server Components) | Composants Clients (Client Components) |
| :--- | :--- | :--- |
| **Lieu d'exécution** | Serveur Node.js / Build CI | Navigateur (et serveur lors de l'étape SSR) |
| **Directive requise** | Aucune (comportement par défaut dans les RSC) | `"use client"` déclarée au sommet du fichier [1] |
| **Accès aux données** | Direct (base de données, système de fichiers) [1] | Via des requêtes API (fetch) |
| **Taille du bundle** | 0 % (le code n'est jamais envoyé au client) [1] | Inclus dans le bundle JavaScript envoyé au client |
| **Interactivité** | Impossible (pas d'état, pas d'événements, pas de hooks) | Totale (useState, useEffect, onClick) [1] |

### Syntaxe et Coexistence en JSX

Les composants serveurs peuvent importer et intégrer des composants clients au sein de leur arbre JSX. L'inverse n'est pas autorisé : un composant client ne peut pas importer directement un composant serveur. Pour afficher un composant serveur au sein d'un composant client, il convient d'utiliser la composition en passant le composant serveur comme enfant (`children`) [1].

#### 1. Déclaration d'un Composant Client (`"use client"`)
Pour indiquer à React qu'un fichier contient un composant client interactif, vous devez impérativement ajouter la directive `"use client"` tout en haut du fichier, avant tout import [1] :

```tsx
"use client"; // Indique que ce composant s'exécute sur le client [1]

import { useState } from 'react';

export default function Expandable({ children }: { children: React.ReactNode }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="expandable-box">
      <button onClick={() => setIsExpanded(!isExpanded)}>
        {isExpanded ? 'Masquer' : 'Afficher'}
      </button>
      {isExpanded && children}
    </div>
  );
}
```

#### 2. Composant Serveur Asynchrone (Server Component)
Les composants serveurs introduisent le support natif des fonctions asynchrones (`async/await`) directement au sein de leur logique de rendu, permettant d'interroger directement une base de données ou de lire des fichiers [1] :

```tsx
// Fichier s'exécutant exclusivement sur le serveur (Server Component par défaut)
import db from './database'; // Accès direct à la base de données
import Expandable from './Expandable'; // Import d'un composant client

export default async function NotesWidget() {
  // Récupération directe des données sans API intermédiaire
  const notes = await db.notes.getAll();

  return (
    <div className="notes-widget">
      <h2>Vos Notes de Réunion</h2>
      <div className="notes-list">
        {notes.map(note => (
          // Composition : Le composant client 'Expandable' enveloppe
          // le contenu rendu par le serveur
          <Expandable key={note.id}>
            <p className="note-text">{note.content}</p>
          </Expandable>
        ))}
      </div>
    </div>
  );
}
```

### Le Rôle de Suspense et du Streaming

Les composants serveurs asynchrones s'intègrent nativement avec les barrières `<Suspense>` de React. Si un composant serveur effectue une requête de données asynchrone lente, React peut diffuser (Streamer) le reste de la page HTML au navigateur tout en affichant un indicateur de chargement à la place du composant en attente. Une fois les données récupérées, le composant serveur est rendu et injecté dynamiquement à sa place dans le DOM, sans rechargement de page [1].

### Références

[1] React Official Documentation, "Server Components": https://react.dev/reference/rsc/server-components
