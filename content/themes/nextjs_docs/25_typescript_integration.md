# Next.js
## TypeScript Integration

### Overview
Next.js fournit une intégration TypeScript de premier ordre, offrant une expérience de développement hautement sécurisée et productive [1]. Grâce à un plugin de serveur de langage TypeScript sur mesure et à la génération automatique de types lors de l'exécution des serveurs de développement ou de build, Next.js vérifie de manière statique la validité de vos routes, de vos paramètres de recherche et de vos propriétés de page [1].

### Core Concepts
* **Configuration automatique** : Lorsque vous créez un fichier `tsconfig.json` vide à la racine d'un projet Next.js existant et lancez le serveur de développement (`next dev`), Next.js configure automatiquement l'environnement en y injectant les options recommandées et en créant un fichier de déclaration de types global `next-env.d.ts` [1].
* **Plugin TypeScript Next.js** : Intégré à VS Code et d'autres éditeurs de code, ce plugin fournit une autocomplétion intelligente et une vérification de types avancée pour les chemins d'URL (Typed Links), les propriétés de pages dynamiques (`params`, `searchParams`), et les configurations de segments [1].
* **Sécurité du routage (Typed Links)** : Permet de s'assurer au niveau du compilateur que tous les liens définis dans vos composants `<Link>` pointent vers des routes réelles et valides existant physiquement dans votre application.

### Terminology
* **Typed Links** : Fonctionnalité expérimentale de Next.js permettant de typer statiquement les chemins de navigation pour éviter les erreurs d'URL cassées lors du build [1].
* **`next-env.d.ts`** : Fichier de déclaration de types généré automatiquement par Next.js assurant la prise en charge correcte des fichiers d'assets (images, CSS) par le compilateur TypeScript.
* **Segment Configuration Types** : Types fournis par Next.js pour valider les configurations de routes (ex: `revalidate`, `dynamic`).

### Common Workflows & Real-World Examples

#### Activation des liens typés (Typed Links)
Activez l'option dans votre fichier de configuration Next.js pour typer vos composants de navigation [1] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    typedRoutes: true, // Active le typage statique des routes de navigation
  },
}

export default config
```

Désormais, si vous tentez d'écrire un lien vers une route inexistante, TypeScript générera immédiatement une erreur de compilation :
```tsx
import Link from 'next/link'

export default function Nav() {
  return (
    <nav>
      {/* Valide : la route /about existe */}
      <Link href="/about">À propos</Link>
      
      {/* Erreur TypeScript si la route /aboot n'existe pas dans le projet */}
      <Link href="/aboot">Erreur</Link>
    </nav>
  )
}
```

#### Typage des propriétés de page et de layout (PageProps / LayoutProps)
Next.js expose des types globaux pour typer proprement vos composants de page et de layout dynamiques [1] :
```tsx
// app/blog/[slug]/page.tsx
import { PageProps } from 'next'

// Utilisation du helper global PageProps généré automatiquement pour typer la route dynamique
export default async function BlogPostPage(props: PageProps<'/blog/[slug]'>) {
  const { slug } = await props.params
  
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Article : {slug}</h1>
    </main>
  )
}
```

### References
* [1] [Next.js Official Documentation - Layouts and Pages: Route Props Helpers](https://nextjs.org/docs/app/getting-started/layouts-and-pages#route-props-helpers)
