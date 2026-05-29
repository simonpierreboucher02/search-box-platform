# Next.js
## Security Best Practices

### Overview
La sécurité d'une application Next.js repose sur la compréhension fine de sa nature hybride (Client-Serveur) [1]. En s'appuyant sur l'exécution étanche des Server Components et en appliquant des stratégies de protection rigoureuses au niveau des en-têtes HTTP, de la validation des données et de la gestion des secrets, les développeurs peuvent concevoir des applications robustes et immunisées contre les vulnérabilités du Top 10 de l'OWASP [1] [2].

### Core Concepts
* **Étanchéité des Server Components** : Puisque le code des Server Components s'exécute exclusivement sur le serveur, il est impossible pour un attaquant d'extraire des clés d'API privées ou des requêtes SQL directement depuis le code source compilé de l'application [1]. Cependant, il faut veiller à ne pas importer de variables d'environnement privées dans des composants client [1].
* **En-têtes de sécurité HTTP** : Configurer des en-têtes de sécurité stricts (comme la Content Security Policy - CSP) est indispensable pour limiter l'impact d'éventuelles failles d'injection de script (XSS) ou de détournement de clic (Clickjacking) [2].
* **Sécurisation des Server Actions** : Les Server Actions génèrent automatiquement des points d'entrée HTTP POST [1]. Ils doivent être traités avec la même méfiance que n'importe quelle API REST classique : validation stricte des paramètres d'entrée, vérification systématique de l'authentification et de l'autorisation de l'utilisateur [1].

### Terminology
* **XSS (Cross-Site Scripting)** : Type de vulnérabilité permettant à un attaquant d'injecter des scripts malveillants dans des pages web visitées par d'autres utilisateurs.
* **CSP (Content Security Policy)** : Un en-tête HTTP de sécurité indiquant au navigateur quelles sources de contenu (scripts, images, styles) sont autorisées à être chargées et exécutées sur la page.
* **CSRF (Cross-Site Request Forgery)** : Attaque consistant à forcer un utilisateur connecté à exécuter des actions non désirées sur une application web à son insu. Next.js protège automatiquement ses Server Actions contre les attaques CSRF en vérifiant l'origine de la requête.

### Common Workflows & Real-World Examples

#### Utilisation du package `server-only` pour protéger les secrets
Pour empêcher l'importation accidentelle de code serveur sensible (comme un client de base de données) dans un Client Component, utilisez le package officiel `server-only` [1] :
```bash
npm install server-only
```

Importez-le simplement tout en haut de vos modules serveur critiques [1] :
```typescript
// lib/db.ts
import 'server-only' // Générera une erreur de compilation immédiate si ce fichier est importé côté client

import { PrismaClient } from '@prisma/client'
export const db = new PrismaClient()
```

#### Configuration des en-têtes de sécurité HTTP (CSP, HSTS, etc.)
Configurez vos en-têtes de sécurité globaux directement dans votre fichier de configuration Next.js [2] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const securityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on'
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload' // Force HTTPS
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN' // Protège contre le Clickjacking
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff' // Empêche le reniflage de type MIME
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin'
  }
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Applique ces en-têtes à toutes les routes de l'application
        source: '/path(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
```

#### Validation et désinfection des saisies dans les Server Actions
Utilisez toujours un validateur de schéma robuste (comme Zod) pour nettoyer et valider les paramètres d'entrée avant toute action [1] :
```typescript
// app/actions/contact.ts
'use server'

import { z } from 'zod'
import { db } from '@/lib/db'

const contactSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  message: z.string().min(10).max(1000),
})

export async function submitContactForm(formData: FormData) {
  // Extraction et validation stricte
  const rawData = {
    name: formData.get('name'),
    email: formData.get('email'),
    message: formData.get('message'),
  }

  const result = contactSchema.safeParse(rawData)

  if (!result.success) {
    throw new Error('Données de formulaire invalides.')
  }

  // Insertion sécurisée en base de données (Zod garantit le typage et nettoie les entrées)
  await db.contactMessages.create({
    data: result.data
  })
}
```

### References
* [1] [Next.js Official Documentation - Server and Client Components Security](https://nextjs.org/docs/app/getting-started/server-and-client-components#when-to-use-server-and-client-components)
* [2] [Next.js Official Documentation - Security Best Practices](https://nextjs.org/docs/app/building-your-application/routing/middleware)
