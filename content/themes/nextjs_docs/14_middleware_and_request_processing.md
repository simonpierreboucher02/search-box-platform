# Next.js
## Middleware and Request Processing

### Overview
Le Middleware de Next.js permet d'exécuter du code sur le serveur **avant** qu'une requête ne soit traitée par le système de routage ou les Route Handlers [1]. S'exécutant sur l'Edge Runtime (un environnement léger et ultra-rapide basé sur V8), il est idéal pour intercepter, analyser, rediriger ou modifier les requêtes entrantes, offrant ainsi une solution performante pour l'authentification globale, la redirection de pays ou l'A/B testing [1].

### Core Concepts
* **Fichier unique `middleware.ts`** : Le middleware doit être défini dans un fichier unique nommé `middleware.ts` (ou `middleware.js`) placé à la racine du projet (ou dans le dossier `src` si utilisé) [1].
* **Edge Runtime par défaut** : Le middleware s'exécute dans un environnement restreint (Edge Runtime) qui ne supporte pas toutes les API Node.js standards (comme l'accès direct au système de fichiers ou certaines bibliothèques npm lourdes) [1]. Cela garantit des temps de réponse extrêmement bas (faible latence).
* **Filtrage des requêtes (Matcher)** : Par défaut, le middleware s'exécute pour chaque route de l'application [1]. Pour optimiser les performances, vous devez utiliser un filtre (`matcher`) afin de cibler uniquement les routes requises (ex: exclure les fichiers statiques, les images et l'API) [1].

### Terminology
* **Edge Runtime** : Un runtime JavaScript basé sur V8, hautement optimisé pour s'exécuter à la périphérie du réseau (Edge), garantissant des performances maximales avec une consommation mémoire minimale [1].
* **NextResponse** : Une extension de l'objet Response du Web fournie par Next.js, permettant d'effectuer facilement des redirections, des réécritures d'URL (rewrites) ou de modifier les en-têtes et cookies [1].
* **Matcher** : Une configuration exportée du middleware définissant précisément les chemins d'URL sur lesquels le middleware doit s'activer [1].

### Common Workflows & Real-World Examples

#### Structure type d'un Middleware d'authentification et de redirection
```typescript
// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/request'

export function middleware(request: NextRequest) {
  // 1. Récupération du token de session depuis les cookies
  const token = request.cookies.get('session-token')?.value
  const { pathname } = request.nextUrl

  // 2. Protection des routes du dashboard
  if (pathname.startsWith('/dashboard')) {
    if (!token) {
      // Redirection vers la page de connexion si l'utilisateur n'est pas authentifié
      const loginUrl = new URL('/login', request.url)
      // Conserve l'URL d'origine pour y retourner après connexion
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // 3. Redirection des utilisateurs connectés qui tentent d'accéder au login
  if (pathname === '/login' && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Autorise la requête à continuer vers sa destination d'origine
  return NextResponse.next()
}

// Configuration du Matcher pour cibler uniquement les routes applicatives
export const config = {
  matcher: [
    /*
     * Match toutes les routes sauf celles qui commencent par :
     * - api (API routes)
     * - _next/static (fichiers statiques)
     * - _next/image (optimisation d'images)
     * - favicon.ico (icône du site)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
```

### Advanced Techniques & Production Recommendations
* **Utilisation des Rewrites (Réécriture d'URL)** : Contrairement à une redirection qui change l'URL dans la barre d'adresse du navigateur de l'utilisateur, une réécriture d'URL (`NextResponse.rewrite`) modifie le chemin en interne sur le serveur sans que l'utilisateur ne s'en rende compte. C'est idéal pour l'A/B testing ou l'internationalisation (i18n).
* **Limitez la taille du code** : L'Edge Runtime impose des limites strictes sur la taille du bundle compilé du middleware (généralement moins de 1 Mo). Évitez d'importer de grosses dépendances tierces et privilégiez les API Web natives.

### References
* [1] [Next.js Official Documentation - Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
