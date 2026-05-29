# TSX
## 25. Next.js and TSX Development

Le développement moderne d'applications web avec React a connu une évolution majeure avec l'adoption généralisée de Next.js et de TypeScript (TSX). Cette combinaison offre une architecture robuste, des performances optimisées et une expérience développeur (DX) inégalée. L'intégration de React 19 et des nouvelles fonctionnalités de Next.js redéfinit les standards de l'industrie pour les années 2025 et 2026.

### Aperçu et Concepts clés

Next.js est un framework React qui fournit les blocs de construction nécessaires pour créer des applications web rapides. Il gère la configuration et les outils nécessaires pour React, comme le regroupement (bundling), la compilation, et bien plus encore. L'utilisation de TSX (TypeScript avec JSX) ajoute un typage statique fort, permettant de détecter les erreurs au moment de la compilation plutôt qu'à l'exécution.

Les concepts clés incluent :
- **App Router** : Le nouveau paradigme de routage basé sur les Server Components, offrant des layouts imbriqués, des états de chargement et une gestion des erreurs avancée.
- **React Server Components (RSC)** : Permettent de rendre les composants sur le serveur, réduisant ainsi la taille du bundle JavaScript envoyé au client et améliorant les performances initiales.
- **Actions (Server Actions)** : Introduites avec React 19, elles permettent d'exécuter du code asynchrone directement sur le serveur depuis le client, simplifiant la gestion des formulaires et des mutations de données.
- **Turbopack** : Le bundler par défaut de Next.js, conçu pour être extrêmement rapide, remplaçant progressivement Webpack.

### Terminologie

| Terme | Définition |
| :--- | :--- |
| **TSX** | Extension de fichier pour TypeScript contenant du code JSX (JavaScript XML). |
| **Server Component** | Composant React rendu exclusivement sur le serveur, n'envoyant aucun JavaScript au client. |
| **Client Component** | Composant React rendu sur le client (ou pré-rendu sur le serveur puis hydraté sur le client), nécessitant la directive `'use client'`. |
| **Hydratation** | Processus par lequel React attache des écouteurs d'événements au HTML statique généré par le serveur pour le rendre interactif. |
| **Server Action** | Fonction asynchrone exécutée sur le serveur, pouvant être appelée directement depuis un composant client ou serveur. |

### Comportement du système de types

Le système de types de TypeScript dans un environnement Next.js est particulièrement puissant. Next.js génère automatiquement des types pour les variables d'environnement, les routes et les configurations.

- **Typage strict des routes** : Avec l'option `typedRoutes: true` dans `next.config.ts`, Next.js génère des types pour toutes les routes de l'application, garantissant que les liens (`<Link href="...">`) et les redirections sont valides à la compilation [1].
- **Typage des variables d'environnement** : Next.js génère un fichier `.d.ts` contenant les types des variables d'environnement chargées, offrant une auto-complétion et une validation dans l'éditeur [1].
- **Inférence de types** : TypeScript infère automatiquement les types des props et des retours de fonctions, réduisant le besoin d'annotations explicites tout en maintenant la sécurité.

### Comportement du rendu

Next.js propose plusieurs stratégies de rendu, souvent combinées au sein d'une même application :

- **Static Site Generation (SSG)** : Le HTML est généré au moment du build. Idéal pour les pages dont le contenu change peu.
- **Server-Side Rendering (SSR)** : Le HTML est généré à chaque requête. Nécessaire pour les données dynamiques ou personnalisées par utilisateur.
- **Incremental Static Regeneration (ISR)** : Permet de mettre à jour des pages statiques en arrière-plan sans reconstruire toute l'application.
- **Partial Prerendering (PPR)** : Une fonctionnalité expérimentale combinant un shell statique ultra-rapide avec des composants dynamiques diffusés en continu (streaming).

Avec l'App Router, le rendu par défaut est basé sur les Server Components. Les composants nécessitant une interactivité (hooks comme `useState`, `useEffect`, ou des événements DOM) doivent être explicitement marqués comme Client Components avec la directive `'use client'`.

### Architecture des composants

L'architecture moderne favorise une séparation claire entre les composants serveur et client. Les Server Components sont utilisés pour la récupération de données et la logique métier, tandis que les Client Components gèrent l'interactivité.

Il est recommandé de garder les Client Components aussi bas que possible dans l'arbre des composants pour maximiser les avantages des Server Components. Par exemple, au lieu de rendre une page entière interactive, seul le bouton ou le formulaire spécifique devrait être un Client Component.

### Syntaxe et règles d'écriture

L'écriture de code TSX dans Next.js suit les conventions de React et TypeScript, avec quelques spécificités :

- **Directive `'use client'`** : Doit être placée tout en haut du fichier, avant les imports, pour déclarer un Client Component.
- **Composants asynchrones** : Les Server Components peuvent être définis comme des fonctions asynchrones (`async function`), permettant l'utilisation de `await` directement dans le corps du composant pour la récupération de données.
- **Typage des Props** : Les props doivent être typées à l'aide d'interfaces ou de types TypeScript.

### Workflows communs et Exemples concrets du monde réel

Voici un exemple complet illustrant les pratiques modernes de 2025/2026, incluant React 19 (Server Actions, `useActionState`, `useOptimistic`) et TypeScript.

```tsx
// app/actions.ts
'use server'

import { revalidatePath } from 'next/cache';

export type User = {
  id: string;
  name: string;
};

export async function updateUserName(userId: string, formData: FormData): Promise<{ error?: string; success?: boolean }> {
  const newName = formData.get('name') as string;
  
  if (!newName || newName.length < 3) {
    return { error: 'Le nom doit contenir au moins 3 caractères.' };
  }

  try {
    // Simulation d'un appel API ou d'une mise à jour de base de données
    await new Promise(resolve => setTimeout(resolve, 1000));
    // Logique de mise à jour ici...
    
    revalidatePath('/profile');
    return { success: true };
  } catch (e) {
    return { error: 'Une erreur est survenue lors de la mise à jour.' };
  }
}
```

```tsx
// app/profile/page.tsx
import { Suspense } from 'react';
import ProfileForm from './ProfileForm';

// Server Component asynchrone
export default async function ProfilePage() {
  // Récupération des données côté serveur
  const user = await fetchUser(); 

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">Profil Utilisateur</h1>
      <Suspense fallback={<p>Chargement du formulaire...</p>}>
        <ProfileForm initialUser={user} />
      </Suspense>
    </main>
  );
}

async function fetchUser() {
  // Simulation
  return { id: '123', name: 'Alice' };
}
```

```tsx
// app/profile/ProfileForm.tsx
'use client'

import { useActionState, useOptimistic } from 'react';
import { updateUserName, type User } from '../actions';

type ProfileFormProps = {
  initialUser: User;
};

export default function ProfileForm({ initialUser }: ProfileFormProps) {
  // Utilisation de useOptimistic pour une mise à jour immédiate de l'UI
  const [optimisticUser, addOptimisticUser] = useOptimistic(
    initialUser,
    (state, newName: string) => ({ ...state, name: newName })
  );

  // Utilisation de useActionState (React 19) pour gérer l'état de l'action
  const updateAction = updateUserName.bind(null, initialUser.id);
  const [state, formAction, isPending] = useActionState(
    async (prevState: any, formData: FormData) => {
      addOptimisticUser(formData.get('name') as string);
      return await updateAction(formData);
    },
    null
  );

  return (
    <form action={formAction} className="space-y-4 max-w-md">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Nom actuel : {optimisticUser.name}
        </label>
        <input
          type="text"
          id="name"
          name="name"
          defaultValue={initialUser.name}
          disabled={isPending}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
      
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
      >
        {isPending ? 'Mise à jour...' : 'Mettre à jour'}
      </button>

      {state?.error && (
        <p className="text-sm text-red-600" role="alert">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-green-600" role="status">Profil mis à jour avec succès !</p>
      )}
    </form>
  );
}
```

### Bonnes pratiques

- **Utiliser TypeScript de manière stricte** : Activer `strict: true` dans `tsconfig.json` et éviter l'utilisation de `any`. Préférer `unknown` si le type n'est pas connu.
- **Privilégier les Server Components** : Par défaut, tous les composants doivent être des Server Components. N'utiliser `'use client'` que lorsque c'est strictement nécessaire (interactivité, accès aux API du navigateur).
- **Gérer les états de chargement et d'erreur** : Utiliser `loading.tsx` et `error.tsx` fournis par l'App Router, ainsi que les frontières de suspense (`<Suspense>`) pour une meilleure expérience utilisateur.
- **Optimiser les images et les polices** : Utiliser les composants `next/image` et `next/font` pour garantir des performances optimales et éviter les décalages de mise en page (Cumulative Layout Shift).
- **Séparer la logique métier** : Extraire la logique complexe dans des hooks personnalisés ou des fonctions utilitaires pour garder les composants propres et testables.

### Erreurs courantes à éviter

- **Fuite de données sensibles** : Ne jamais exposer de clés d'API secrètes ou de données sensibles dans les Client Components. Utiliser le préfixe `NEXT_PUBLIC_` uniquement pour les variables destinées au client.
- **Sur-utilisation de `'use client'`** : Placer la directive `'use client'` trop haut dans l'arbre des composants annule les avantages des Server Components pour tous les composants enfants.
- **Mutations directes de l'état** : Toujours utiliser les fonctions de mise à jour d'état (ex: `setState`) plutôt que de modifier directement les variables d'état.
- **Oublier de revalider le cache** : Lors de l'utilisation de Server Actions pour modifier des données, il est crucial d'appeler `revalidatePath` ou `revalidateTag` pour s'assurer que l'interface utilisateur reflète les nouvelles données.

### Techniques avancées

- **Interception de routes et Parallel Routes** : Permettent de créer des interfaces utilisateur complexes, comme des modales qui mettent à jour l'URL sans perdre le contexte de la page sous-jacente.
- **Middleware** : Exécuter du code avant qu'une requête ne soit complétée. Idéal pour l'authentification, la redirection, ou l'A/B testing à la périphérie (Edge).
- **React Compiler** : Introduit avec React 19, le compilateur React automatise la mémoïsation (`useMemo`, `useCallback`), réduisant considérablement le besoin d'optimisation manuelle des rendus [2].

### Considérations d'accessibilité, de performance et de sécurité

**Accessibilité (a11y)** :
- Utiliser des balises HTML sémantiques (`<nav>`, `<main>`, `<article>`).
- Assurer un contraste de couleurs suffisant et une navigation au clavier fonctionnelle.
- Utiliser les attributs ARIA appropriés, notamment pour les états dynamiques (ex: `aria-busy`, `aria-invalid`).

**Performance** :
- Exploiter le streaming avec `<Suspense>` pour afficher l'interface utilisateur progressivement.
- Utiliser Turbopack pour des temps de démarrage du serveur de développement et des rafraîchissements ultra-rapides.
- Minimiser la taille du bundle JavaScript en maximisant l'utilisation des Server Components.

**Sécurité** :
- **XSS (Cross-Site Scripting)** : React échappe automatiquement les chaînes de caractères rendues dans le DOM. Éviter l'utilisation de `dangerouslySetInnerHTML` sauf si le contenu est rigoureusement assaini.
- **CSRF (Cross-Site Request Forgery)** : Les Server Actions intègrent des protections natives contre les attaques CSRF.
- Valider rigoureusement toutes les entrées utilisateur côté serveur, même si une validation côté client est présente.

### Recommandations de production

- Configurer des pipelines CI/CD robustes incluant des tests unitaires (Jest, Vitest), des tests d'intégration et des tests end-to-end (Cypress, Playwright).
- Activer la télémétrie et le monitoring (ex: Vercel Analytics, Sentry) pour suivre les performances (Core Web Vitals) et les erreurs en temps réel.
- Utiliser un linter strict (ESLint avec les règles Next.js) et un formateur de code (Prettier ou Biome) pour maintenir la cohérence du code.

### Références

[1] Next.js Documentation. "TypeScript Configuration". Disponible sur : [https://nextjs.org/docs/pages/api-reference/config/typescript](https://nextjs.org/docs/pages/api-reference/config/typescript)
[2] React Blog. "React v19". Disponible sur : [https://react.dev/blog/2024/12/05/react-19](https://react.dev/blog/2024/12/05/react-19)