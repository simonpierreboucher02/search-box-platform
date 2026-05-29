# Next.js
## Caching and Revalidation

### Overview
Next.js intègre un système de cache extrêmement sophistiqué à plusieurs niveaux, conçu pour minimiser les calculs sur le serveur et accélérer les temps de réponse pour l'utilisateur [1]. Ce système de cache s'étend du serveur (Data Cache et Full Route Cache) jusqu'au navigateur de l'utilisateur (Router Cache), offrant un contrôle granulaire sur la mise en cache et la régénération des données à la volée [1] [2].

### Core Concepts
Next.js s'appuie sur quatre mécanismes de cache distincts qui travaillent de concert [1] :
* **Request Memoization (Mémorisation de requête)** : Évite d'effectuer plusieurs requêtes réseau identiques pour une même URL au sein d'un seul cycle de rendu React [1].
* **Data Cache (Cache de données)** : Stocke les résultats des requêtes `fetch` sur le serveur de manière persistante à travers plusieurs requêtes utilisateurs [1].
* **Full Route Cache (Cache de route complet)** : Stocke le HTML et le RSC Payload des pages statiques générées lors du build ou de la revalidation [1].
* **Router Cache (Cache du routeur client)** : Un cache en mémoire côté client dans le navigateur qui stocke temporairement les segments de route visités ou préchargés pour des transitions instantanées [1].

| Niveau de Cache | Emplacement | Durée de Vie | Méthode d'Annulation / Revalidation |
| :--- | :--- | :--- | :--- |
| **Request Memoization** | Serveur (Mémoire du rendu) | Durée d'une seule requête HTTP [1]. | Automatique à la fin du rendu [1]. |
| **Data Cache** | Serveur (Persistant) | Persistant par défaut (infini) [1]. | `revalidatePath`, `revalidateTag` ou temps défini [1]. |
| **Full Route Cache** | Serveur (Persistant) | Persistant par défaut (infini) [1]. | Automatique lors de la revalidation des données associées [1]. |
| **Router Cache** | Client (Mémoire Navigateur) | Éphémère (2 à 5 min selon activité) [1]. | Navigation avec `router.refresh()` ou revalidation serveur [1]. |

### Terminology
* **Data Cache** : Un cache persistant sur le serveur pour stocker les réponses d'API et les requêtes de bases de données [1].
* **On-Demand Revalidation** : Régénération forcée du cache déclenchée par un événement (comme l'appel de `revalidateTag` ou `revalidatePath` dans une Server Action) [1].
* **Time-Based Revalidation** : Régénération automatique du cache après l'expiration d'une durée de vie définie en secondes (ex: `revalidate = 3600`) [1].

### Common Workflows & Real-World Examples

#### Configuration de la revalidation temporelle (Time-Based)
```tsx
// app/products/page.tsx
// Revalider toutes les requêtes fetch de cette page toutes les heures (3600 secondes)
export const revalidate = 3600

export default async function ProductsPage() {
  // Cette requête fetch hérite du revalidate de la page si elle ne spécifie pas le sien
  const res = await fetch('https://api.example.com/products')
  const products = await res.json()

  return (
    <main className="p-6">
      <h1 className="text-xl font-bold">Nos Produits</h1>
      {/* Rendu des produits */}
    </main>
  )
}
```

#### Revalidation à la demande (On-Demand) via les Cache Tags
Associez un tag d'identification à vos requêtes de données [1] :
```tsx
// app/blog/page.tsx
export default async function BlogPage() {
  // Tag de cache associé à cette requête fetch
  const res = await fetch('https://api.example.com/posts', {
    next: { tags: ['posts-list'] }
  })
  const posts = await res.json()

  return (
    <main className="p-6">
      <h1 className="text-xl font-bold">Articles de Blog</h1>
      {/* Rendu des articles */}
    </main>
  )
}
```

Déclenchez la mise à jour instantanée du cache depuis une Server Action après une modification de données [1] :
```typescript
// app/actions.ts
'use server'

import { revalidateTag } from 'next/cache'

export async function createNewPost(formData: FormData) {
  // Logique d'insertion en base de données...
  
  // Force Next.js à purger le cache associé au tag 'posts-list'
  // La page de blog sera mise à jour instantanément pour le prochain utilisateur
  revalidateTag('posts-list')
}
```

### References
* [1] [Next.js Official Documentation - Caching](https://nextjs.org/docs/app/getting-started/caching)
* [2] [Next.js Official Documentation - Data Fetching, Caching, and Revalidating](https://nextjs.org/docs/14/app/building-your-application/data-fetching/fetching-caching-and-revalidating)
