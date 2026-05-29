# Next.js
## Data Fetching and Data Management

### Overview
La récupération et la gestion des données dans Next.js ont été simplifiées et optimisées grâce à l'intégration native d'API asynchrones au sein des React Server Components [1]. Next.js étend l'API Web standard `fetch` pour fournir un contrôle granulaire sur la mise en cache, la revalidation et la déduplication des requêtes directement sur le serveur [1].

### Core Concepts
* **Récupération côté Serveur par défaut** : En utilisant `async/await` directement dans vos Server Components, vous récupérez vos données au plus près de votre source (base de données, CMS) [1] [2]. Cela élimine le besoin d'API intermédiaires et réduit le JavaScript envoyé au client [2].
* **Extension de `fetch`** : Next.js surcharge la fonction globale `fetch` pour lui ajouter des options de configuration spécifiques à son système de cache (Data Cache) [1].
* **Déduplication automatique (Request Memoization)** : React mémorise automatiquement les requêtes `fetch` identiques effectuées au sein d'un même arbre de composants pour une même requête réseau [1]. Vous pouvez appeler la même fonction `fetch` à plusieurs endroits sans craindre de surcharger votre serveur d'API [1].

### Terminology
* **Data Cache** : Un cache HTTP persistant sur le serveur Next.js qui stocke les résultats des requêtes `fetch` pour les réutiliser lors de requêtes ultérieures [1].
* **Request Memoization** : Un mécanisme de React qui met en cache les requêtes de données en mémoire pendant la durée du rendu d'une seule page [1].
* **On-demand Revalidation** : La mise à jour instantanée du cache réseau déclenchée par un événement spécifique (comme la soumission d'un formulaire) [1].

### Common Workflows & Real-World Examples

#### Récupération de données avec cache (SSG par défaut)
Par défaut, les requêtes `fetch` sont conservées dans le Data Cache indéfiniment [1] :
```tsx
async function getStaticData() {
  // Cette requête est mise en cache indéfiniment (comportement par défaut)
  const res = await fetch('https://api.example.com/posts', { cache: 'force-cache' })
  return res.json()
}

export default async function BlogPage() {
  const posts = await getStaticData()
  return (
    <div className="p-6">
      {posts.map((post: any) => (
        <h2 key={post.id} className="text-xl font-bold">{post.title}</h2>
      ))}
    </div>
  )
}
```

#### Récupération dynamique sans cache (SSR)
Pour récupérer des données fraîches à chaque requête utilisateur, désactivez le cache [1] :
```tsx
async function getDynamicData() {
  // Ne stocke pas le résultat dans le cache, effectue une requête réseau à chaque fois
  const res = await fetch('https://api.example.com/stock', { cache: 'no-store' })
  return res.json()
}
```

#### Récupération avec revalidation temporelle (ISR)
Pour rafraîchir les données périodiquement en arrière-plan [1] :
```tsx
async function getRevalidatedData() {
  // Revalide les données au maximum toutes les heures (3600 secondes)
  const res = await fetch('https://api.example.com/weather', {
    next: { revalidate: 3600 }
  })
  return res.json()
}
```

### Advanced Techniques & Production Recommendations
* **Utilisation de `unstable_cache` pour les bases de données** : Si vous utilisez un ORM (comme Prisma ou Drizzle) qui n'utilise pas l'API `fetch`, enveloppez vos appels de base de données avec `unstable_cache` pour bénéficier des fonctionnalités de mise en cache et de revalidation de Next.js [3] :
```typescript
import { unstable_cache } from 'next/cache'
import { db } from '@/lib/db'

export const getCachedUsers = unstable_cache(
  async () => {
    return await db.select().from(users)
  },
  ['users-list-key'],
  { tags: ['users'], revalidate: 3600 }
)
```
* **Parallélisation des requêtes** : Évitez les goulots d'étranglement (waterfalls) en lançant vos requêtes de données en parallèle à l'aide de `Promise.all` lorsque les requêtes ne dépendent pas les unes des autres.

### References
* [1] [Next.js Official Documentation - Data Fetching, Caching, and Revalidating](https://nextjs.org/docs/14/app/building-your-application/data-fetching/fetching-caching-and-revalidating)
* [2] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
* [3] [Next.js Official Documentation - Caching and Revalidating (Previous Model)](https://nextjs.org/docs/app/guides/caching-without-cache-components)
