# Next.js
## Forms and User Input Handling

### Overview
La gestion des formulaires et des saisies utilisateur dans Next.js exploite pleinement les nouvelles API de React 19 [1]. En combinant les formulaires HTML standards avec les Server Actions, Next.js permet de gérer les états de chargement (pending states), de valider les données côté serveur et de renvoyer des retours d'état (state feedback) sans écrire de code d'écouteur d'événements complexe côté client [1].

### Core Concepts
* **Gestion des formulaires via `action`** : React 19 étend l'élément HTML `<form>` pour accepter une fonction (Server Action) directement dans sa propriété `action` [1].
* **États de chargement natifs** : React fournit des hooks comme `useActionState` (anciennement `useFormState`) et `useFormStatus` pour suivre l'état d'avancement de la soumission du formulaire et afficher des indicateurs visuels de chargement [1].
* **Validation hybride** : Pour une expérience utilisateur optimale, la validation doit être effectuée à la fois côté client (pour un retour immédiat sans requête réseau) et obligatoirement côté serveur (pour garantir la sécurité et l'intégrité des données) [1].

### Terminology
* **`useActionState`** : Un hook React qui permet de mettre à jour l'état d'un formulaire en fonction du résultat d'une Server Action [1].
* **`useFormStatus`** : Un hook React qui fournit des informations sur l'état de soumission du formulaire parent (comme un booléen `pending`), utile pour désactiver les boutons de soumission [1].
* **Form State** : L'état courant du formulaire, souvent modélisé sous la forme d'un objet contenant les erreurs de validation et un message de succès ou d'échec.

### Common Workflows & Real-World Examples

#### Formulaire avec gestion d'état et validation (React 19 / Next.js)
Voici un exemple complet d'implémentation d'un formulaire de création de compte utilisant `useActionState` pour gérer les retours d'erreurs et les états de chargement.

D'abord, définissons l'action de soumission :
```typescript
// app/actions/signup.ts
'use server'

import { z } from 'zod'

const signupSchema = z.object({
  email: z.string().email({ message: "Adresse email invalide." }),
  password: z.string().min(8, { message: "Le mot de passe doit faire au moins 8 caractères." }),
})

export type FormState = {
  errors?: {
    email?: string[]
    password?: string[]
  }
  message?: string
  success?: boolean
}

export async function signupUser(prevState: FormState, formData: FormData): Promise<FormState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // Validation avec Zod
  const validatedFields = signupSchema.safeParse({ email, password })

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: "Veuillez corriger les erreurs ci-dessous.",
    }
  }

  try {
    // Logique d'inscription (ex: db.users.create...)
    return {
      success: true,
      message: "Inscription réussie !",
    }
  } catch (error) {
    return {
      message: "Une erreur est survenue lors de l'inscription.",
    }
  }
}
```

Ensuite, créons le composant de formulaire côté client :
```tsx
// app/signup/signup-form.tsx
'use client'

import { useActionState } from 'react'
import { signupUser, FormState } from '@/app/actions/signup'
import { useFormStatus } from 'react-dom'

const initialState: FormState = {
  message: '',
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button 
      type="submit" 
      disabled={pending}
      className="bg-blue-600 text-white p-2 rounded disabled:bg-blue-300"
    >
      {pending ? 'Inscription en cours...' : "S'inscrire"}
    </button>
  )
}

export default function SignupForm() {
  const [state, formAction] = useActionState(signupUser, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-4 max-w-sm p-6 border rounded shadow">
      <h2 className="text-xl font-bold">Créer un compte</h2>
      
      <div className="flex flex-col gap-1">
        <label htmlFor="email">Email</label>
        <input type="email" id="email" name="email" className="border p-2 rounded" required />
        {state.errors?.email && (
          <p className="text-red-500 text-sm">{state.errors.email[0]}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password">Mot de passe</label>
        <input type="password" id="password" name="password" className="border p-2 rounded" required />
        {state.errors?.password && (
          <p className="text-red-500 text-sm">{state.errors.password[0]}</p>
        )}
      </div>

      {state.message && (
        <p className={state.success ? "text-green-600" : "text-red-500"}>
          {state.message}
        </p>
      )}

      <SubmitButton />
    </form>
  )
}
```

### References
* [1] [Next.js Official Documentation - Mutating Data: Server Actions and Mutations](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
