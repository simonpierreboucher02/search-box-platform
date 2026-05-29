# Next.js
## Routing and Navigation

### Overview
Le système de routage de Next.js repose entièrement sur le système de fichiers (File-system Routing) [1]. Chaque répertoire dans le dossier `app` définit un segment d'URL, et la navigation entre ces segments est optimisée de manière transparente par le framework pour garantir des transitions instantanées sans rechargement complet de la page [1].

### Core Concepts
Le routage et la navigation dans Next.js s'appuient sur plusieurs concepts clés :
* **Routes Statiques et Dynamiques** : Un dossier classique crée une route statique (ex: `app/about/page.tsx` -> `/about`). Un dossier dont le nom est entouré de crochets crée une route dynamique (ex: `app/blog/[slug]/page.tsx` -> `/blog/mon-article`) [1].
* **Navigation Client Optimisée** : Le composant `<Link>` de Next.js remplace la balise HTML `<a>` traditionnelle [1]. Il intercepte les clics pour effectuer des navigations côté client extrêmement rapides [1].
* **Prefetching automatique** : Next.js précharge automatiquement en arrière-plan le code et les données des routes liées par des composants `<Link>` visibles dans le viewport de l'utilisateur, rendant la navigation quasi-instantanée [1].

### Terminology
* **Dynamic Segment** : Un segment de route variable défini par des crochets (ex: `[id]` ou `[slug]`), dont la valeur réelle est passée en paramètre à la page [1].
* **Prefetching** : Le processus de chargement anticipé des ressources d'une route en arrière-plan avant que l'utilisateur ne clique sur le lien [1].
* **Router Cache** : Un cache en mémoire côté client qui stocke le résultat du rendu des segments de route déjà visités et préchargés pour accélérer les navigations futures [2].

### Common Workflows & Real-World Examples

#### Utilisation du composant `<Link>` pour la navigation
Le composant `<Link>` est la méthode recommandée pour naviguer entre les pages [1].
```tsx
import Link from 'next/link'

export default function Navigation() {
  return (
    <nav className="flex gap-4">
      <Link href="/" className="text-blue-500 hover:underline">
        Accueil
      </Link>
      <Link href="/blog" className="text-blue-500 hover:underline">
        Blog
      </Link>
    </nav>
  )
}
```

#### Navigation programmatique avec `useRouter`
Pour naviguer suite à une action utilisateur (comme la soumission d'un formulaire), utilisez le hook `useRouter` dans un Client Component [1] :
```tsx
'use client'

import { useRouter } from 'next/navigation'

export default function LoginButton() {
  const router = useRouter()

  const handleLogin = async () => {
    // Logique de connexion...
    router.push('/dashboard')
  }

  return (
    <button onClick={handleLogin} className="bg-blue-500 text-white p-2 rounded">
      Se connecter
    </button>
  )
}
```

#### Lecture des paramètres de route dynamiques
Dans une page dynamique, les paramètres sont accessibles via la propriété `params` qui est une promesse (Promise) dans les versions récentes de Next.js [1] :
```tsx
type Props = {
  params: Promise<{ slug: string }>
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  
  return (
    <article className="p-6">
      <h1 className="text-2xl font-bold">Article : {slug}</h1>
    </article>
  )
}
```

### Advanced Techniques & Production Recommendations
Pour optimiser les performances de navigation en production, appliquez ces règles :
* **Contrôlez le Prefetching** : Par défaut, `<Link>` précharge l'intégralité de la route cible [1]. Si vous avez un grand nombre de liens sur une page (comme un index ou un grand menu), vous pouvez désactiver le préchargement pour certains liens non prioritaires en passant la propriété `prefetch={false}` [1].
* **Gérez les états de transition** : Utilisez les transitions React (`startTransition`) ou le hook `useTransition` lors de navigations programmatiques complexes pour éviter de bloquer l'interface utilisateur pendant le chargement de la nouvelle route [3].

### References
* [1] [Next.js Official Documentation - Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
* [2] [Next.js Official Documentation - Caching: Client-side Router Cache](https://nextjs.org/docs/app/getting-started/caching)
* [3] [Next.js Official Documentation - Mutating Data: Server Actions and Mutations](https://nextjs.org/docs/app/getting-started/mutating-data)
