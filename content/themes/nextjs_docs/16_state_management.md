# Next.js
## State Management in Next.js Applications

### Overview
La gestion de l'état dans Next.js a profondément évolué avec l'introduction de l'App Router [1]. Contrairement aux applications React traditionnelles où tout l'état est géré côté client, Next.js encourage une approche hybride : le serveur devient la source de vérité pour l'état des données (Data State), tandis que le client se concentre uniquement sur l'état de l'interface utilisateur (UI State) et l'interactivité éphémère [1] [2].

### Core Concepts
* **Le serveur comme source de vérité** : En exploitant les Server Components, les données de votre application sont récupérées et mises en cache directement sur le serveur [1] [2]. Il n'est plus nécessaire de stocker ces données dans un store global côté client (comme Redux) pour les partager entre les pages [2].
* **L'état dans l'URL (URL State)** : L'URL (chemins et paramètres de recherche) est la méthode recommandée pour stocker l'état global de navigation, de filtrage ou de pagination [3]. Cela permet aux utilisateurs de partager des liens menant exactement au même état d'affichage de l'application [3].
* **L'état local et global client** : Pour l'interactivité de l'interface (comme l'ouverture d'une modale ou le thème sombre), utilisez l'état local (`useState`) ou le contexte React (`useContext`) à l'intérieur de composants client dédiés [1].

### Terminology
* **Data State (État des Données)** : Les données récupérées depuis une base de données ou une API externe, gérées et mises en cache sur le serveur dans l'App Router [2].
* **UI State (État de l'Interface)** : L'état éphémère de l'interface utilisateur (ex: menu ouvert, champ de saisie actif, onglet sélectionné) géré côté client [1].
* **React Context** : API de React permettant de partager des données entre composants sans passer explicitement des propriétés (props) à chaque niveau de l'arbre.

### Common Workflows & Real-World Examples

#### Utilisation de l'URL comme gestionnaire d'état (Filtrage)
Dans un Server Component, vous pouvez lire les paramètres de recherche (`searchParams`) pour filtrer les données à la source [3] :
```tsx
// app/products/page.tsx
import { db } from '@/lib/db'

type Props = {
  searchParams: Promise<{ category?: string }>
}

export default async function ProductsPage({ searchParams }: Props) {
  const { category } = await searchParams
  
  // Le serveur filtre directement les données en fonction de l'URL
  const products = category 
    ? await db.getProductsByCategory(category)
    : await db.getAllProducts()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Nos Produits</h1>
      <div className="flex gap-2 mb-4">
        <a href="/products" className="border p-2 rounded">Tous</a>
        <a href="/products?category=electronics" className="border p-2 rounded">Électronique</a>
        <a href="/products?category=clothing" className="border p-2 rounded">Vêtements</a>
      </div>
      <ul className="grid grid-cols-3 gap-4">
        {products.map((product: any) => (
          <li key={product.id} className="border p-4 rounded">{product.name}</li>
        ))}
      </ul>
    </div>
  )
}
```

#### Utilisation du Contexte React dans les composants client
Puisque le contexte React n'est pas supporté directement dans les Server Components, vous devez créer un fournisseur (Provider) dans un fichier Client Component dédié [1] :
```tsx
// app/providers/theme-provider.tsx
'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState('light')

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className={theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-black'}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
```

Vous pouvez ensuite envelopper votre application avec ce fournisseur dans le Root Layout (qui reste un Server Component) [1] :
```tsx
// app/layout.tsx
import { ThemeProvider } from './providers/theme-provider'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
```

### References
* [1] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
* [2] [Next.js Official Documentation - Data Fetching, Caching, and Revalidating](https://nextjs.org/docs/14/app/building-your-application/data-fetching/fetching-caching-and-revalidating)
* [3] [Next.js Official Documentation - Layouts and Pages: Search Params](https://nextjs.org/docs/app/getting-started/layouts-and-pages#rendering-with-search-params)
