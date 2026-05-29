# Next.js
## React Compiler and Modern React Features

### Overview
Next.js intègre nativement les innovations majeures de React 19, notamment le nouveau compilateur React (React Compiler) [1]. Ce compilateur révolutionnaire automatise entièrement la mémorisation du code, éliminant le besoin pour les développeurs d'utiliser manuellement des hooks complexes comme `useMemo` et `useCallback` pour optimiser les performances de rendu côté client [1].

### Core Concepts
* **React Compiler (React 19+)** : Un outil de build qui analyse statiquement votre code JavaScript/TypeScript pour y injecter automatiquement des optimisations de mémorisation [1]. Il garantit que les composants et les hooks ne se re-rendent que si leurs dépendances réelles ont changé.
* **Simplification du code** : Grâce au compilateur, le code devient plus propre, plus lisible et plus facile à maintenir, car les développeurs n'ont plus à gérer manuellement les tableaux de dépendances complexes des hooks de mémorisation.
* **Nouvelles API React 19** : Next.js tire parti des nouvelles fonctionnalités de React 19, telles que l'API `use` pour consommer des promesses ou du contexte directement dans le flux de rendu, et les Server Functions pour l'intégration transparente du client et du serveur [1] [2].

### Terminology
* **React Compiler** : Compilateur de build automatique conçu par l'équipe React pour optimiser le rendu des composants sans intervention manuelle du développeur [1].
* **Memoization (Mémorisation)** : Technique d'optimisation consistant à stocker le résultat d'un calcul lourd pour le réutiliser lors des appels suivants si les paramètres d'entrée n'ont pas changé.
* **`use` API** : Une nouvelle API de React permettant de lire la valeur d'une ressource (comme une promesse ou un contexte) directement à l'intérieur du rendu, y compris de manière conditionnelle ou dans des boucles.

### Common Workflows & Real-World Examples

#### Activation du React Compiler dans Next.js
Pour activer le compilateur React dans votre projet Next.js, configurez l'option `experimental.reactCompiler` dans votre fichier de configuration [1] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    reactCompiler: true, // Active le compilateur automatique React 19
  },
}

export default nextConfig
```

#### Utilisation de la nouvelle API `use` pour consommer des données
L'API `use` de React 19 permet de consommer des promesses de données directement dans un Client Component [2] :
```tsx
// app/blog/posts-list.tsx
'use client'

import { use } from 'react'

type Post = {
  id: number
  title: string
}

// Ce composant reçoit une promesse en propriété
export default function PostsList({ postsPromise }: { postsPromise: Promise<Post[]> }) {
  // Consomme directement la promesse. React suspend automatiquement le rendu
  // jusqu'à ce que la promesse soit résolue (nécessite un parent <Suspense>)
  const posts = use(postsPromise)

  return (
    <ul className="space-y-2">
      {posts.map((post) => (
        <li key={post.id} className="p-2 border rounded shadow-sm bg-white">
          {post.title}
        </li>
      ))}
    </ul>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Respectez les règles de React (Rules of React)** : Pour que le compilateur React puisse optimiser correctement votre code, vos composants doivent respecter strictement les règles fondamentales de React (pureté des composants, interdiction de modifier directement les variables hors du flux d'état, etc.). Utilisez ESLint avec le plugin officiel de React pour valider la conformité de votre code.
* **Transition progressive** : Le compilateur React est conçu pour être adopté de manière incrémentale. Si un composant spécifique pose problème avec le compilateur, vous pouvez l'exclure temporairement en ajoutant la directive `'use no memo'` tout en haut du fichier du composant.

### References
* [1] [Next.js Official Documentation - React Compiler](https://nextjs.org/docs/app/api-reference/directives/use-client)
* [2] [Next.js Official Documentation - Server and Client Components: Streaming data with the use API](https://nextjs.org/docs/app/getting-started/server-and-client-components#passing-data-from-server-to-client-components)
