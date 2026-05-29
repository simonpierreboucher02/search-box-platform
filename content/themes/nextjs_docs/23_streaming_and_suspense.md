# Next.js
## Streaming and Suspense

### Overview
Le Streaming et React Suspense représentent des innovations majeures de l'App Router pour optimiser l'expérience utilisateur et les temps de chargement perçus [1]. En permettant de découper une page web en plusieurs segments indépendants, Next.js peut envoyer immédiatement une coquille statique rapide (static shell) et diffuser (streamer) progressivement les composants dynamiques lourds au client au fur et à mesure de la récupération de leurs données [1] [2].

### Core Concepts
* **Rendu bloquant traditionnel** : Dans une application web classique, le serveur doit attendre d'avoir récupéré l'intégralité des données de la page avant de pouvoir commencer à générer et envoyer le HTML au client. Si une seule requête d'API est lente, toute la page est bloquée [2].
* **Le Streaming** : Permet de briser ce goulot d'étranglement [2]. Next.js divise la page en morceaux (chunks). La partie statique de la page (comme la barre de navigation) est envoyée instantanément, tandis que les composants lents affichent un état de chargement temporaire avant d'être diffusés progressivement sur la même connexion HTTP [2].
* **React Suspense** : Le composant de base de React utilisé pour délimiter les frontières de chargement [1]. Il intercepte les promesses non résolues d'un composant asynchrone enfant et affiche une interface utilisateur de secours (fallback) en attendant sa résolution [1] [2].

```text
Rendu traditionnel :
[Récupération Données (Lent)] ──► [Génération HTML] ──► [Envoi HTML] ──► [Affichage Client (Saut de chargement)]

Rendu avec Streaming (Next.js) :
[Envoi Shell Statique (Rapide)] ──► Affichage instantané du Layout (Navigation, Squelettes)
                                      │
[Récupération Données Composant A] ───┼──► Diffusion Progressive ──► Rendu du Composant A
[Récupération Données Composant B] ───┘──► Diffusion Progressive ──► Rendu du Composant B
```

### Terminology
* **Streaming** : Technique de transfert de données consistant à envoyer le contenu du serveur au client de manière progressive sur une seule connexion HTTP ouverte [2].
* **Suspense Boundary (Frontière Suspense)** : La délimitation logique créée par le composant `<Suspense>` autour d'un composant asynchrone pour intercepter son chargement [1].
* **Fallback UI** : L'interface de remplacement (squelette, spinner, texte de chargement) affichée temporairement pendant la résolution de la promesse du composant enfant [1].

### Common Workflows & Real-World Examples

#### Utilisation de `loading.tsx` pour un segment entier
Next.js fournit une convention de fichier spéciale `loading.tsx` qui enveloppe automatiquement la page associée dans une frontière Suspense de manière transparente [1] :
```tsx
// app/dashboard/loading.tsx
export default function DashboardLoading() {
  return (
    <div className="p-6 space-y-4 animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-1/4"></div>
      <div className="grid grid-cols-3 gap-4">
        <div className="h-32 bg-gray-200 rounded"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
      </div>
    </div>
  )
}
```

#### Utilisation fine de `<Suspense>` pour des composants individuels
Pour éviter de bloquer toute la page à cause d'un seul composant lent (par exemple, les recommandations de produits), isolez-le dans sa propre frontière Suspense [2] :
```tsx
// app/products/[id]/page.tsx
import { Suspense } from 'react'
import ProductDetails from '@/components/ProductDetails'
import RecommendedProducts from '@/components/RecommendedProducts' // Composant lent

export default function ProductPage({ params }: { params: { id: string } }) {
  return (
    <main className="p-6 space-y-8">
      {/* Les détails du produit s'affichent rapidement */}
      <ProductDetails id={params.id} />
      
      <hr />
      
      <h2 className="text-xl font-bold">Produits Recommandés</h2>
      {/* Le composant lent est enveloppé dans Suspense pour ne pas bloquer le reste de la page */}
      <Suspense fallback={<div className="h-40 bg-gray-100 animate-pulse rounded-lg">Chargement des recommandations...</div>}>
        <RecommendedProducts id={params.id} />
      </Suspense>
    </main>
  )
}
```

### References
* [1] [Next.js Official Documentation - Server and Client Components: Streaming](https://nextjs.org/docs/app/getting-started/server-and-client-components#on-the-server)
* [2] [Next.js Official Documentation - Caching & Partial Prerendering (PPR)](https://nextjs.org/docs/app/getting-started/caching)
