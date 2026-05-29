# Next.js
## Authentication and Authorization

### Overview
La gestion de l'authentification (qui est l'utilisateur) et de l'autorisation (quels sont ses droits) dans Next.js tire parti de l'architecture hybride du framework [1]. En combinant les Server Components, les Server Actions et le Middleware, Next.js permet de mettre en place des flux d'authentification hautement sécurisés, basés sur des sessions de base de données ou des jetons JWT cryptés (JSON Web Tokens), tout en protégeant efficacement les routes et les données sensibles [1] [2].

### Core Concepts
* **Authentification basée sur les Cookies (Session/JWT)** : Pour des raisons de sécurité, les jetons d'authentification ou identifiants de session doivent être stockés dans des cookies configurés avec les attributs `HttpOnly`, `Secure` et `SameSite=Lax` [2]. Cela empêche l'accès aux jetons via des scripts côté client (attaques XSS).
* **Protection multiniveau** : L'autorisation ne doit pas être gérée uniquement côté client [2]. Next.js impose une vérification de sécurité à trois niveaux :
  1. **Au niveau du routage** : Via le Middleware pour intercepter et bloquer l'accès aux pages non autorisées avant même leur rendu [1].
  2. **Au niveau des données** : À l'intérieur des Server Components pour s'assurer que l'utilisateur a le droit de lire les données récupérées [2].
  3. **Au niveau des mutations** : À l'intérieur de chaque Server Action pour vérifier les droits d'écriture avant toute modification en base de données [2].

### Terminology
* **HttpOnly Cookie** : Un cookie inaccessible via l'API JavaScript du navigateur (`document.cookie`), le protégeant contre le vol de session par injection de script (XSS).
* **JWT (JSON Web Token)** : Un jeton auto-contenu et signé cryptographiquement permettant de stocker des informations utilisateur de manière sécurisée sans interroger une base de données à chaque requête.
* **RBAC (Role-Based Access Control)** : Modèle d'autorisation consistant à attribuer des rôles (ex: Admin, Éditeur, Utilisateur) pour restreindre l'accès à certaines fonctionnalités.

### Common Workflows & Real-World Examples

#### Niveau 1 : Protection globale des routes via le Middleware
Le middleware intercepte la requête avant le rendu et redirige si la session est absente [1] :
```typescript
// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const sessionToken = request.cookies.get('auth-session')?.value

  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!sessionToken) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }
  return NextResponse.next()
}
```

#### Niveau 2 : Protection des données dans un Server Component
Même si le middleware protège la route, le composant doit vérifier les droits spécifiques pour afficher les données de manière sécurisée [2] :
```tsx
// app/admin/dashboard/page.tsx
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'

async function getAdminData() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-session')?.value

  if (!token) {
    redirect('/login')
  }

  // Vérification du rôle de l'utilisateur dans la base de données
  const user = await db.getUserByToken(token)
  if (user?.role !== 'ADMIN') {
    redirect('/unauthorized')
  }

  return await db.getSensitiveAnalytics()
}

export default async function AdminDashboard() {
  const data = await getAdminData()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Espace Administrateur</h1>
      {/* Affichage des données sécurisées */}
    </div>
  )
}
```

#### Niveau 3 : Vérification de l'autorisation dans une Server Action (Mutation)
```typescript
// app/actions/admin-actions.ts
'use server'

import { cookies } from 'next/headers'
import { db } from '@/lib/db'

export async function deleteUserAccount(userIdToDelete: string) {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-session')?.value

  if (!token) {
    throw new Error('Non autorisé : Session manquante.')
  }

  const currentUser = await db.getUserByToken(token)
  if (currentUser?.role !== 'ADMIN') {
    throw new Error('Non autorisé : Droits insuffisants.')
  }

  await db.users.delete({ id: userIdToDelete })
}
```

### Advanced Techniques & Production Recommendations
* **Utilisation de bibliothèques éprouvées** : Ne réinventez pas la roue pour l'authentification en production. Utilisez des solutions standards de l'écosystème Next.js comme **Auth.js (NextAuth.js)**, **Clerk**, **Kinde** ou **Supabase Auth** qui gèrent nativement la sécurité, les sessions, les rafraîchissements de jetons et l'authentification sociale (OAuth).
* **Mise à jour sécurisée des cookies** : Lors de l'utilisation de sessions basées sur des jetons à durée de vie limitée, assurez-vous de rafraîchir le cookie de session à intervalles réguliers à l'aide du Middleware ou des Route Handlers.

### References
* [1] [Next.js Official Documentation - Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
* [2] [Next.js Official Documentation - Mutating Data and Server Actions Security](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
