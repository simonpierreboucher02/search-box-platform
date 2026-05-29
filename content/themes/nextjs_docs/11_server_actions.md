# Next.js
## Server Actions

### Overview
Les Server Actions (ou Server Functions) sont des fonctions asynchrones exécutées directement sur le serveur, mais pouvant être appelées de manière transparente depuis le client via des requêtes réseau automatisées [1]. Intégrées nativement dans l'architecture React 19 et Next.js, elles simplifient radicalement la gestion des mutations de données, éliminant le besoin d'écrire manuellement des API REST ou des contrôleurs de route intermédiaires [1].

### Core Concepts
* **La directive `"use server"`** : Une Server Action est définie en plaçant la directive `"use server"` tout en haut du corps de la fonction (pour une action inlinée dans un Server Component) ou au début d'un fichier dédié pour exporter plusieurs actions [1].
* **Sécurité par défaut** : Les Server Actions sont compilées sous forme de points d'entrée (endpoints) HTTP POST uniques [1]. Elles sont donc potentiellement accessibles directement depuis l'extérieur. Next.js garantit la sécurité de ces endpoints en masquant leur URL et en cryptant l'arbre d'appel, mais il incombe au développeur de vérifier l'authentification à l'intérieur de l'action [1].
* **Amélioration Progressive (Progressive Enhancement)** : Par défaut, si une Server Action est passée à la propriété `action` d'un formulaire, celui-ci pourra être soumis même si le JavaScript client n'est pas encore chargé ou s'il est désactivé dans le navigateur [1].

### Terminology
* **Server Function** : Le terme générique de React désignant une fonction asynchrone s'exécutant sur le serveur et appelable depuis le client [1].
* **Server Action** : Une Server Function invoquée spécifiquement dans un contexte de mutation de données ou de soumission de formulaire [1].
* **Progressive Enhancement** : Technique de conception web permettant à une page de rester fonctionnelle (via le HTML standard) même si les scripts côté client échouent ou sont absents [1].

### Common Workflows & Real-World Examples

#### Définition et appel d'une Server Action sécurisée
Il est recommandé de regrouper vos actions dans un fichier séparé (ex: `app/actions.ts`) pour pouvoir les importer aussi bien dans vos composants serveur que client [1] :
```typescript
// app/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { auth } from '@/lib/auth'

export async function createComment(formData: FormData) {
  // 1. Vérification stricte de l'authentification
  const session = await auth()
  if (!session?.user) {
    throw new Error('Vous devez être connecté pour commenter.')
  }

  const articleId = formData.get('articleId') as string
  const content = formData.get('content') as string

  if (!content || content.length < 5) {
    throw new Error('Le commentaire est trop court.')
  }

  // 2. Mutation en base de données
  await db.insertComment({
    userId: session.user.id,
    articleId,
    content,
  })

  // 3. Revalidation du cache pour mettre à jour l'interface utilisateur
  revalidatePath(`/blog/${articleId}`)
}
```

#### Utilisation dans un formulaire client
```tsx
// app/blog/[id]/comment-form.tsx
'use client'

import { createComment } from '@/app/actions'

export default function CommentForm({ articleId }: { articleId: string }) {
  return (
    <form action={createComment} className="flex flex-col gap-2 max-w-md">
      <input type="hidden" name="articleId" value={articleId} />
      <textarea 
        name="content" 
        placeholder="Écrivez un commentaire..." 
        className="border p-2 rounded"
        required
      />
      <button type="submit" className="bg-green-600 text-white p-2 rounded hover:bg-green-700">
        Publier
      </button>
    </form>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Validation rigoureuse des données** : Ne faites jamais confiance aux données provenant du client. Utilisez des bibliothèques de validation de schéma comme **Zod** pour valider la structure et les types des paramètres reçus par vos Server Actions avant toute opération en base de données.
* **Gestion des erreurs** : Les erreurs non gérées dans une Server Action peuvent faire planter l'application ou exposer des détails d'implémentation sensibles (comme des messages d'erreur SQL). Enveloppez toujours vos blocs de code dans des blocs `try/catch` et renvoyez des messages d'erreur clairs et sécurisés à l'utilisateur.

### References
* [1] [Next.js Official Documentation - Mutating Data: Server Actions and Mutations](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
