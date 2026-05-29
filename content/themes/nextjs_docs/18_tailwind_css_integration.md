# Next.js
## Tailwind CSS Integration

### Overview
Tailwind CSS est le framework CSS utilitaire recommandé et intégré par défaut lors de la création d'un projet Next.js via `create-next-app` [1] [2]. Next.js optimise automatiquement le flux de compilation de Tailwind CSS en utilisant son compilateur SWC ou Turbopack pour purger, minifier et injecter les styles de manière ultra-performante en production [1].

### Core Concepts
* **Purge automatique (Content Scanning)** : Tailwind CSS analyse l'ensemble des fichiers de votre projet (composants, pages, layouts) pour détecter les classes utilitaires utilisées et générer un fichier CSS minimaliste contenant uniquement le CSS nécessaire [1].
* **Conception Mobile-First** : Tailwind encourage l'utilisation de préfixes réactifs (ex: `md:`, `lg:`) pour concevoir des interfaces réactives fluides directement dans le code HTML/TSX de vos composants.
* **Compatibilité RSC** : Puisque Tailwind CSS génère des classes CSS statiques lors de la phase de build, il est **100% compatible avec les React Server Components** [1]. Il ne nécessite aucun JavaScript côté client pour fonctionner, ce qui garantit des performances maximales.

### Terminology
* **Utility-First** : Philosophie de conception consistant à styliser les éléments en combinant de petites classes utilitaires à usage unique (ex: `flex`, `pt-4`, `text-center`) directement dans le balisage.
* **JIT (Just-In-Time) Compiler** : Le moteur de Tailwind CSS qui génère les styles à la volée au fur et à mesure que vous écrivez vos classes dans votre code pendant le développement.
* **Purge CSS** : Le processus de suppression de toutes les classes inutilisées du fichier CSS final de production pour réduire sa taille au strict minimum.

### Common Workflows & Real-World Examples

#### Fichier de configuration standard de Tailwind CSS
```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}', // Analyse l'ensemble du dossier app
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          500: '#0070f3',
          900: '#00419e',
        },
      },
    },
  },
  plugins: [],
}

export default config
```

#### Fichier CSS global intégrant Tailwind
```css
/* app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Vos styles globaux personnalisés éventuels */
```

#### Utilisation dans un composant Next.js (RSC)
```tsx
// app/ui/card.tsx
export default function ProductCard({ title, price, imageUrl }: { title: string, price: number, imageUrl: string }) {
  return (
    <div className="max-w-sm rounded-lg overflow-hidden shadow-lg border border-gray-200 bg-white hover:shadow-xl transition-shadow duration-300">
      <img className="w-full h-48 object-cover" src={imageUrl} alt={title} />
      <div className="px-6 py-4">
        <h3 className="font-bold text-xl mb-2 text-gray-800">{title}</h3>
        <p className="text-gray-600 text-base">
          Découvrez notre nouveau produit de qualité supérieure, conçu pour durer.
        </p>
      </div>
      <div className="px-6 pt-4 pb-6 flex justify-between items-center">
        <span className="text-2xl font-extrabold text-brand-900">{price} €</span>
        <button className="bg-brand-500 hover:bg-brand-900 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200">
          Acheter
        </button>
      </div>
    </div>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Utilisation de `tailwind-merge` et `clsx`** : Lors de la création de composants réutilisables acceptant des classes personnalisées en propriétés, utilisez `clsx` pour gérer les classes conditionnelles et `tailwind-merge` pour fusionner correctement les classes Tailwind sans conflits :
```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```
* **Thème Sombre Natif (Dark Mode)** : Activez le mode sombre basé sur les classes dans votre configuration Tailwind pour basculer facilement de thème en ajoutant simplement la classe `dark` sur l'élément `<html>`.

### References
* [1] [Next.js Official Documentation - Styling: Tailwind CSS](https://nextjs.org/docs/app/building-your-application/styling/tailwind-css)
* [2] [Next.js Official Documentation - Getting Started: Installation](https://nextjs.org/docs/app/getting-started)
