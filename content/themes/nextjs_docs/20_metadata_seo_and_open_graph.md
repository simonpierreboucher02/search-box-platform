# Next.js
## Metadata, SEO, and Open Graph

### Overview
L'optimisation pour les moteurs de recherche (SEO) et le partage sur les réseaux sociaux (Open Graph, Twitter Cards) sont gérés de manière robuste dans Next.js grâce à ses API de métadonnées dédiées [1]. Ces API permettent de définir de manière statique ou dynamique l'ensemble des balises de l'en-tête HTML (`<head>`), garantissant une indexation optimale par les robots d'indexation et des aperçus visuels parfaits lors des partages de liens [1].

### Core Concepts
* **API de Métadonnées (Metadata API)** : Next.js fournit deux façons de définir les métadonnées de vos pages (uniquement prises en charge dans les Server Components) [1] :
  1. **L'objet statique `metadata`** : Idéal pour les pages dont le contenu ne change pas (ex: Accueil, À propos) [1].
  2. **La fonction dynamique `generateMetadata`** : Recommandée pour les pages dynamiques dont les métadonnées dépendent de données récupérées en temps réel (ex: un article de blog spécifique, une fiche produit) [1].
* **Génération d'images Open Graph dynamiques** : Next.js intègre le constructeur `ImageResponse` permettant de concevoir des images Open Graph dynamiques à l'aide de code JSX et CSS, éliminant le besoin de concevoir manuellement des bannières pour chaque page [1].
* **Fichiers de métadonnées spéciaux** : Next.js propose des conventions de fichiers spécifiques pour générer automatiquement des favicons, des fichiers `robots.txt`, des sitemaps XML ou des fichiers `sitemap.xml` [1].

### Terminology
* **Metadata API** : L'interface unifiée de Next.js pour injecter des balises méta dans l'élément `<head>` du document HTML [1].
* **Open Graph (OG)** : Protocole créé par Facebook permettant d'intégrer des métadonnées riches dans une page web pour optimiser son affichage lors de partages sur les réseaux sociaux (titre, description, image) [1].
* **Sitemap** : Fichier XML répertoriant l'ensemble des pages d'un site web pour aider les moteurs de recherche à indexer le site plus efficacement [1].

### Common Workflows & Real-World Examples

#### Définition de métadonnées statiques (Layout ou Page)
```tsx
// app/about/page.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'À Propos - Mon Entreprise',
  description: 'Découvrez notre histoire, notre équipe et nos valeurs fondamentales.',
  openGraph: {
    title: 'À Propos - Mon Entreprise',
    description: 'Découvrez notre histoire, notre équipe et nos valeurs fondamentales.',
    url: 'https://monentreprise.com/about',
    siteName: 'Mon Entreprise',
    images: [
      {
        url: 'https://monentreprise.com/og-about.jpg',
        width: 1200,
        height: 630,
        alt: 'Bannière À Propos',
      },
    ],
    locale: 'fr_FR',
    type: 'website',
  },
}

export default function AboutPage() {
  return <main className="p-6"><h1>Notre Histoire</h1></main>
}
```

#### Définition de métadonnées dynamiques (`generateMetadata`)
```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from 'next'

type Props = {
  params: Promise<{ slug: string }>
}

// Next.js déduplique automatiquement les requêtes fetch identiques entre generateMetadata et la Page
async function getPost(slug: string) {
  const res = await fetch(`https://api.vercel.app/blog/${slug}`)
  return res.json()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)

  return {
    title: `${post.title} | Mon Blog`,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      url: `https://monblog.com/blog/${slug}`,
      type: 'article',
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [
        {
          url: post.coverImageUrl,
          width: 1200,
          height: 630,
        },
      ],
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)

  return (
    <article className="p-6">
      <h1 className="text-3xl font-bold">{post.title}</h1>
      <p className="mt-4">{post.content}</p>
    </article>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Sitemap XML Dynamique** : Créez un fichier `sitemap.ts` à la racine de votre dossier `app` pour générer automatiquement un sitemap à jour à partir de votre base de données [1] :
```typescript
// app/sitemap.ts
import { MetadataRoute } from 'next'
import { db } from '@/lib/db'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await db.getAllPosts()
  
  const blogUrls = posts.map((post) => ({
    url: `https://monblog.com/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [
    {
      url: 'https://monblog.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    ...blogUrls,
  ]
}
```

### References
* [1] [Next.js Official Documentation - Metadata and OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images)
