# Next.js
## Client Components

### Overview
Dans l'architecture moderne de Next.js, les Client Components permettent d'ajouter de l'interactivité, de gérer des états locaux complexes, de manipuler des gestionnaires d'événements et d'accéder aux API spécifiques du navigateur [1]. Loin d'être obsolètes, ils coexistent harmonieusement avec les Server Components pour former des applications web hybrides hautement performantes [1].

### Core Concepts
* **La directive `"use client"`** : Pour déclarer un composant comme Client Component, vous devez impérativement ajouter la directive `"use client"` tout en haut du fichier, avant les importations [1].
* **La frontière client (Client Boundary)** : La directive `"use client"` définit une frontière logique dans l'arbre des modules [1]. Dès qu'un fichier est marqué avec `"use client"`, ce fichier ainsi que tous les modules et composants qu'il importe directement deviennent partie intégrante du bundle JavaScript client [1].
* **Le pré-rendu côté serveur** : Contrairement à une idée reçue, les Client Components sont également exécutés sur le serveur lors du premier chargement pour générer du HTML statique (pré-rendu) [1]. Ils s'exécutent ensuite une seconde fois dans le navigateur lors de la phase d'hydratation pour devenir interactifs [1].

### Terminology
* **Client Boundary** : La limite à partir de laquelle le code commence à être inclus dans le bundle JavaScript destiné au navigateur [1].
* **Hydration (Hydratation)** : Le processus par lequel React attache les écouteurs d'événements au HTML statique pré-généré sur le serveur pour rendre l'interface interactive [1].
* **Interactivité** : L'utilisation de fonctionnalités dynamiques telles que la gestion d'états (`useState`), d'effets (`useEffect`) ou d'événements (`onClick`, `onChange`) [1].

### Common Workflows & Real-World Examples

#### Création d'un composant interactif (Compteur)
```tsx
'use client'

import { useState } from 'react'

export default function Counter() {
  const [count, setCount] = useState(0)

  return (
    <div className="p-4 border rounded shadow-sm max-w-xs text-center">
      <p className="mb-2 font-semibold">Likes : {count}</p>
      <button 
        onClick={() => setCount(count + 1)}
        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded transition-colors"
      >
        Aimer
      </button>
    </div>
  )
}
```

#### Composition : Imbrication de Server Components dans des Client Components
Pour imbriquer un Server Component dans un Client Component sans forcer le composant serveur à devenir un composant client, passez-le en tant que propriété `children` ou via un "slot" [1] :
```tsx
// app/ui/modal.tsx (Client Component)
'use client'

import { ReactNode, useState } from 'react'

export default function Modal({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div>
      <button onClick={() => setIsOpen(true)}>Ouvrir la modale</button>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg">
            <button onClick={() => setIsOpen(false)} className="mb-4">Fermer</button>
            {/* children peut être un Server Component rendu sur le serveur */}
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
```

```tsx
// app/page.tsx (Server Component parent)
import Modal from './ui/modal'
import ServerDataList from './ui/server-data-list' // Server Component

export default function Page() {
  return (
    <main className="p-6">
      <Modal>
        {/* Ce composant s'exécute sur le serveur et son résultat est affiché dans la modale client */}
        <ServerDataList />
      </Modal>
    </main>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Minimisez la taille des composants client** : N'ajoutez pas `"use client"` au niveau des layouts globaux ou des pages entières si seule une petite partie (comme un bouton de partage ou une barre de recherche) nécessite de l'interactivité [1]. Créez plutôt un composant interactif dédié et importez-le [1].
* **Accès aux API du navigateur** : Les API comme `window`, `document` ou `localStorage` ne sont pas disponibles lors du pré-rendu sur le serveur. Pour éviter des erreurs de compilation ou d'hydratation, enveloppez leur utilisation dans un hook `useEffect` qui s'exécute exclusivement sur le client [1].

### References
* [1] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
