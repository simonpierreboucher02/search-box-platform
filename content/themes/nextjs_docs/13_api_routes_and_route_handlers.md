# Next.js
## API Routes and Route Handlers

### Overview
Les Route Handlers (gestionnaires de routes) permettent de créer des API REST personnalisées au sein de l'application Next.js [1]. Remplaçant l'ancien système d'API Routes du Pages Router, ils s'exécutent exclusivement sur le serveur, supportent l'ensemble des méthodes HTTP (GET, POST, PUT, DELETE, etc.) et s'appuient sur les objets standards `Request` et `Response` du Web [1].

### Core Concepts
* **Fichier spécial `route.ts`** : Les Route Handlers sont définis à l'aide d'un fichier nommé `route.ts` (ou `route.js`) placé à l'intérieur du répertoire `app` [1].
* **Conflit de routage** : Un fichier `route.ts` ne peut pas exister dans le même dossier qu'un fichier `page.tsx`, car ils correspondraient à la même URL physique, ce qui générerait un conflit lors de la compilation [1].
* **Comportement de mise en cache** : Par défaut, les requêtes `GET` effectuées sur un Route Handler sont automatiquement mises en cache lors du build (rendu statique) [1]. Pour les rendre dynamiques, le Route Handler doit utiliser des fonctions dynamiques (comme la lecture de cookies ou d'en-têtes) ou être configuré explicitement [1].

| Méthode HTTP | Rôle Standard | Comportement Cache par Défaut |
| :--- | :--- | :--- |
| **GET** | Récupération de données. | Statique (mis en cache) [1]. |
| **POST** | Création de ressources. | Dynamique (jamais mis en cache) [1]. |
| **PUT / PATCH** | Mise à jour de ressources. | Dynamique (jamais mis en cache). |
| **DELETE** | Suppression de ressources. | Dynamique (jamais mis en cache). |

### Terminology
* **Route Handler** : Un gestionnaire de route API défini dans l'App Router à l'aide d'un fichier `route.ts` [1].
* **Web Request / Response API** : Les interfaces standards du W3C utilisées par Next.js pour représenter les requêtes et réponses HTTP de manière universelle [1].
* **Segment Config** : Options exportées sous forme de constantes pour configurer le comportement d'un Route Handler (ex: `export const dynamic = 'force-dynamic'`) [2].

### Common Workflows & Real-World Examples

#### Création d'un Route Handler GET statique (mis en cache)
```typescript
// app/api/info/route.ts
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    status: 'online',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  })
}
```

#### Création d'un Route Handler POST dynamique avec validation et authentification
```typescript
// app/api/posts/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { auth } from '@/lib/auth'

export async function POST(request: NextRequest) {
  // 1. Vérification de l'authentification
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    // 2. Lecture et analyse du corps de la requête
    const body = await request.json()
    const { title, content } = body

    if (!title || !content) {
      return NextResponse.json({ error: 'Titre et contenu requis' }, { status: 400 })
    }

    // 3. Insertion en base de données
    const newPost = await db.posts.create({
      data: {
        title,
        content,
        authorId: session.user.id
      }
    })

    return NextResponse.json(newPost, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}
```

### Advanced Techniques & Production Recommendations
* **Forcer le comportement dynamique** : Si votre Route Handler `GET` doit renvoyer des données fraîches à chaque appel (par exemple, pour interroger une base de données ou un service tiers dynamique), vous devez désactiver explicitement la mise en cache en exportant la configuration suivante [2] :
```typescript
export const dynamic = 'force-dynamic'
```
* **Gestion des CORS (Cross-Origin Resource Sharing)** : Si votre API Next.js doit être appelée depuis d'autres domaines, configurez correctement les en-têtes de réponse CORS (comme `Access-Control-Allow-Origin`) pour sécuriser et autoriser les requêtes cross-origin.

### References
* [1] [Next.js Official Documentation - Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
* [2] [Next.js Official Documentation - Caching and Revalidating (Previous Model)](https://nextjs.org/docs/app/guides/caching-without-cache-components)
