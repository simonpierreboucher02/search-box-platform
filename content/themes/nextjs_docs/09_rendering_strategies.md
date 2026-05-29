# Next.js
## Rendering Strategies (SSR, SSG, ISR, CSR)

### Overview
Next.js se distingue par sa capacité à unifier et orchestrer plusieurs stratégies de rendu au sein d'une même application [1]. Grâce à l'App Router et aux fonctionnalités de Partial Prerendering (PPR), le framework permet de choisir la stratégie la plus adaptée (statique, dynamique ou hybride) à l'échelle d'une page ou même d'un composant individuel [2].

### Core Concepts
Next.js propose quatre stratégies de rendu principales :
* **Static Site Generation (SSG - Rendu Statique)** : La page est générée entièrement lors de la phase de build de l'application [1] [3]. Le HTML résultant est stocké et servi instantanément via un réseau de diffusion de contenu (CDN) [1].
* **Server-Side Rendering (SSR - Rendu Dynamique)** : Le HTML de la page est généré à la volée sur le serveur à chaque nouvelle requête utilisateur [1] [3]. C'est la stratégie idéale pour les pages affichant des données personnalisées ou en temps réel.
* **Incremental Static Regeneration (ISR - Régénération Statique Incrémentale)** : Permet de mettre à jour des pages statiques en arrière-plan après le build, sans avoir à reconstruire l'intégralité du site [1] [3].
* **Client-Side Rendering (CSR - Rendu côté Client)** : Le serveur envoie un squelette HTML minimaliste, et le navigateur de l'utilisateur télécharge le bundle JavaScript pour exécuter, récupérer les données et afficher la page [1].

| Stratégie de Rendu | Moment de Génération | Avantages | Inconvénients | Cas d'Usage Type |
| :--- | :--- | :--- | :--- | :--- |
| **SSG** | Build Time [1] [3] | Performances maximales, SEO parfait, hébergement économique. | Données figées jusqu'au prochain build. | Blogs, pages marketing, documentation [1]. |
| **SSR** | Request Time [1] [3] | Données toujours fraîches, accès aux cookies/headers [1]. | Temps de réponse (TTFB) plus long, charge serveur accrue. | Tableaux de bord, profils utilisateurs, paniers d'achat. |
| **ISR** | Build Time + Request Time (arrière-plan) [1] [3] | Excellentes performances, mise à jour automatique des données. | Légère latence de mise à jour pour le premier utilisateur après expiration [1]. | Catalogues e-commerce, grands sites de contenu. |
| **CSR** | Navigateur Client [1] | Interactivité fluide, charge serveur minimale. | SEO médiocre sans pré-rendu, temps de chargement initial (FCP) plus long. | Applications web interactives (SaaS), outils internes. |

### Terminology
* **TTFB (Time to First Byte)** : Le temps qui s'écoule entre la requête de l'utilisateur et la réception du premier octet de données du serveur.
* **Partial Prerendering (PPR)** : Une fonctionnalité de rendu hybride qui combine une coquille statique (static shell) avec des trous dynamiques (dynamic holes) qui sont diffusés (streamés) au fur et à mesure [2].
* **Revalidation** : Le processus consistant à invalider le cache d'une page statique pour la régénérer avec de nouvelles données [1] [3].

### Advanced Techniques & Production Recommendations
Dans Next.js moderne, vous pouvez configurer le comportement de rendu d'une route en exportant des options de configuration de segment directement depuis vos fichiers `page.tsx` ou `layout.tsx` [3] :

#### Forcer le rendu dynamique (SSR)
```tsx
// Force la page à être rendue dynamiquement à chaque requête
export const dynamic = 'force-dynamic'

export default async function DynamicPage() {
  const data = await fetch('https://api.example.com/data')
  // ...
}
```

#### Configurer l'ISR (Régénération Statique Incrémentale)
```tsx
// Revalide et régénère la page en arrière-plan au maximum toutes les 60 secondes
export const revalidate = 60 

export default async function StaticRevalidatedPage() {
  const data = await fetch('https://api.example.com/products')
  // ...
}
```

#### Forcer le rendu statique (SSG)
```tsx
// Force la page à être statique, générant une erreur si des API dynamiques (comme cookies) sont utilisées
export const dynamic = 'force-static'

export default async function StaticPage() {
  // ...
}
```

### References
* [1] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
* [2] [Next.js Official Documentation - Caching & Partial Prerendering](https://nextjs.org/docs/app/getting-started/caching)
* [3] [Next.js Official Documentation - Caching and Revalidating (Previous Model)](https://nextjs.org/docs/app/guides/caching-without-cache-components)
