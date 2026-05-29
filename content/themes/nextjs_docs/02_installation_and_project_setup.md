# Next.js
## Installation and Project Setup

### Overview
La mise en place d'un nouveau projet Next.js est entièrement automatisée grâce à l'outil de ligne de commande officiel `create-next-app` [1]. Cet utilitaire configure un environnement de développement moderne conforme aux meilleures pratiques de l'industrie, incluant le support de TypeScript, l'intégration de Tailwind CSS, l'analyse statique du code (ESLint), et la structure de dossiers recommandée pour l'App Router [1].

### Core Concepts
La configuration initiale d'un projet Next.js repose sur des outils modernes et performants :
* **Compilateur Next.js (SWC)** : Écrit en Rust, SWC remplace Babel pour compiler et minifier le code de manière extrêmement rapide.
* **Turbopack** : Le successeur de Webpack développé par Vercel, optimisé pour les builds incrémentaux et le rechargement à chaud (HMR) ultra-rapide pendant le développement.
* **TypeScript Natif** : Next.js fournit une intégration TypeScript de premier ordre avec un plugin de serveur de langage qui vérifie les types de vos routes, de vos configurations et de vos propriétés de page [2].

### Terminology
* **create-next-app** : Le CLI officiel de Vercel pour échafauder un nouveau projet Next.js avec des options interactives [1].
* **SWC (Speedy Web Compiler)** : Un compilateur extensible basé sur Rust utilisé par Next.js pour accélérer les phases de build et de dev.
* **Turbopack** : Un moteur de build incrémental conçu pour JavaScript et TypeScript, intégré à Next.js via l'option `--turbo`.

### Common Workflows & Real-World Examples

#### Initialisation interactive d'un projet
Pour démarrer un projet, exécutez la commande suivante dans votre terminal :
```bash
npx create-next-app@latest mon-projet-next
```

Lors de l'initialisation, le CLI vous posera une série de questions pour configurer votre environnement :

| Option de Configuration | Recommandation Production | Rôle |
| :--- | :--- | :--- |
| **TypeScript** | Yes | Garantit la sécurité du typage et évite les erreurs d'exécution [2]. |
| **ESLint** | Yes | Valide la qualité du code et le respect des standards React/Next.js. |
| **Tailwind CSS** | Yes | Framework CSS utilitaire standard pour des designs rapides et cohérents. |
| **`src/` directory** | Yes | Sépare le code de l'application des fichiers de configuration racine. |
| **App Router** | Yes (Required for Modern Next.js) | Active l'architecture moderne basée sur les Server Components [1]. |
| **Customize import alias** | Yes (`@/*`) | Simplifie les chemins d'importation (ex: `import Button from '@/components/Button'`). |

#### Script de démarrage du projet
Une fois le projet créé, le fichier `package.json` contient les scripts essentiels pour le cycle de vie du projet :
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```
* `npm run dev` : Lance le serveur de développement local avec rechargement à chaud.
* `npm run build` : Compile et optimise l'application pour la production.
* `npm run start` : Démarre le serveur Node.js de production (exécuté après le build) [3].

### Advanced Techniques & Production Recommendations
Pour les environnements d'entreprise, il est fortement conseillé de configurer le mode de sortie autonome (**Standalone Output**) dans votre fichier `next.config.ts` :
```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
}

export default nextConfig
```
Cette option demande à Next.js de créer un dossier de build minimaliste contenant uniquement les fichiers et dépendances strictement nécessaires pour faire tourner le serveur Node.js de production, réduisant drastiquement la taille de vos conteneurs Docker [3].

### References
* [1] [Next.js Official Documentation - Getting Started: Installation](https://nextjs.org/docs/app/getting-started)
* [2] [Next.js Official Documentation - TypeScript Integration](https://nextjs.org/docs/app/getting-started/layouts-and-pages#route-props-helpers)
* [3] [Next.js Official Documentation - Deploying](https://nextjs.org/docs/app/getting-started/deploying)
