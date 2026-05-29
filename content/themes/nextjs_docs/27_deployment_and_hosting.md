# Next.js
## Deployment and Hosting

### Overview
Next.js est conçu pour être déployé de manière flexible sur une grande variété d'infrastructures d'hébergement [1]. Bien que la plateforme **Vercel** offre l'expérience de déploiement la plus optimisée et intégrée par défaut (Zero-Config), Next.js peut être compilé et exécuté sans perte de fonctionnalités sous forme de serveur Node.js traditionnel, dans des conteneurs Docker, ou exporté sous forme de site statique (SSG) [1].

### Core Concepts
* **Déploiement Vercel** : Vercel est la plateforme cloud créée par les créateurs de Next.js [1] [2]. Elle optimise automatiquement votre application en convertissant vos Route Handlers et middlewares en fonctions serverless globales (Edge Functions) et en distribuant vos pages statiques sur un réseau de diffusion de contenu (CDN) mondial [1] [2].
* **Serveur Node.js autonome (Self-Hosting)** : Vous pouvez héberger Next.js sur n'importe quel serveur ou plateforme cloud supportant Node.js (AWS, GCP, DigitalOcean, Railway, Render) [1]. Le serveur de production s'exécute en lançant la commande `next start` après la phase de compilation `next build` [1].
* **Conteneurisation Docker** : Next.js fournit des configurations optimisées pour compiler votre application dans une image Docker légère, idéale pour les déploiements sur Kubernetes ou ECS [1].
* **Export Statique (`output: 'export'`)** : Permet de compiler l'application sous forme de fichiers HTML/CSS/JS statiques purs, pouvant être hébergés sur n'importe quel serveur web statique (comme Nginx, Apache ou AWS S3) [1]. Notez que ce mode désactive les fonctionnalités nécessitant strictement un serveur (comme les Server Actions ou les API Routes dynamiques) [1].

### Terminology
* **Serverless / FaaS** : Modèle d'exécution cloud où le fournisseur gère dynamiquement l'allocation des ressources de calcul, exécutant le code uniquement à la demande lors d'une requête.
* **Edge Functions** : Fonctions serverless ultra-légères s'exécutant au plus près de l'utilisateur final sur des serveurs distribués à travers le monde, réduisant la latence au minimum [2].
* **Static Export** : Mode de compilation générant uniquement des fichiers statiques non-serveur [1].

### Common Workflows & Real-World Examples

#### Configuration d'un build autonome (Standalone Output) pour Docker
Pour optimiser l'hébergement autonome ou la création d'images Docker, configurez l'option `output` dans votre fichier de configuration Next.js [1] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone', // Génère un dossier autonome minimaliste contenant uniquement le runtime requis
}

export default nextConfig
```

#### Exemple de fichier Dockerfile optimisé pour Next.js Standalone
Voici un Dockerfile multi-étapes (multi-stage) de production recommandé pour Next.js [1] :
```dockerfile
# Étape 1 : Installation des dépendances
FROM node:18-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Étape 2 : Compilation du projet
FROM node:18-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Étape 3 : Image de production finale minimale
FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# Création d'un utilisateur système non-root pour la sécurité
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copie uniquement les fichiers compilés autonomes requis
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

# Démarrage du serveur autonome
CMD ["node", "server.js"]
```

### References
* [1] [Next.js Official Documentation - Deploying](https://nextjs.org/docs/app/getting-started/deploying)
* [2] [Vercel Frameworks - Next.js](https://vercel.com/docs/frameworks/nextjs)
