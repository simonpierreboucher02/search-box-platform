# Next.js
## Observability, Monitoring, and Logging

### Overview
L'observabilité est un pilier essentiel pour maintenir la fiabilité, la sécurité et les performances d'une application Next.js en production. Next.js intègre des API et des points d'ancrage natifs permettant de mesurer l'expérience utilisateur réelle (Core Web Vitals), de collecter des métriques serveur détaillées et d'exporter des journaux d'erreurs (logs) vers des plateformes de surveillance tierces de manière standardisée [1].

### Core Concepts
* **Mesure des Core Web Vitals (`useReportWebVitals`)** : Next.js fournit un hook client dédié pour capturer et analyser en temps réel les performances de chargement et d'interactivité de l'application directement depuis le navigateur des utilisateurs réels (RUM - Real User Monitoring) [1].
* **Fichier d'initialisation `instrumentation.ts`** : Next.js propose une convention de fichier spéciale permettant d'exécuter du code d'initialisation dès le démarrage du serveur Node.js [1]. C'est l'endroit idéal pour intégrer des outils de traçage et d'observabilité APM (comme OpenTelemetry, Sentry, Datadog ou Dynatrace) [1].
* **Logging structuré** : En production, les journaux d'activité (logs) du serveur doivent être structurés (souvent au format JSON) pour être facilement indexés et analysés par des agrégateurs de logs (comme Winston, Pino, ou des services comme Logflare et Axiom).

| Métrique Observabilité | Type de Mesure | Outil Standard | Rôle de Surveillance |
| :--- | :--- | :--- | :--- |
| **Core Web Vitals** | Client (RUM) | `useReportWebVitals` [1] | Mesure l'expérience utilisateur réelle (LCP, CLS, INP). |
| **Erreurs d'Exécution** | Client & Serveur | Sentry / LogRocket | Capture et alerte instantanément lors de crashs applicatifs. |
| **Traçage APM** | Serveur (Requêtes) | OpenTelemetry [1] | Analyse le temps de réponse des requêtes DB et API. |
| **Journaux (Logs)** | Serveur | Pino / Winston | Enregistre l'activité système et les erreurs d'exécution. |

### Terminology
* **RUM (Real User Monitoring)** : Technique de surveillance consistant à capturer et analyser l'activité et les performances de l'application directement depuis les navigateurs des utilisateurs réels.
* **OpenTelemetry** : Un standard open-source de l'industrie fournissant des API et des SDK pour collecter, générer et exporter des données d'observabilité (métriques, logs, traces) de manière universelle [1].
* **APM (Application Performance Monitoring)** : Logiciel de surveillance spécialisé dans la mesure des performances et de la disponibilité des applications logicielles.

### Common Workflows & Real-World Examples

#### Capture des Core Web Vitals côté Client
Utilisez le hook `useReportWebVitals` dans un composant client dédié importé dans votre layout racine [1] :
```tsx
// app/components/web-vitals.tsx
'use client'

import { useReportWebVitals } from 'next/navigation'

export function WebVitals() {
  useReportWebVitals((metric) => {
    // Exemple d'envoi des métriques vers votre service d'analyse (ex: Google Analytics)
    const body = JSON.stringify({
      name: metric.name,
      value: metric.value.toString(),
      id: metric.id,
    })
    
    // Utilise sendBeacon si disponible pour envoyer les données de manière non-bloquante
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics', body)
    } else {
      fetch('/api/analytics', { body, method: 'POST', keepalive: true })
    }
  })

  return null
}
```

#### Initialisation d'OpenTelemetry via `instrumentation.ts`
Activez d'abord la fonctionnalité expérimentale d'instrumentation dans votre configuration Next.js [1] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    instrumentationHook: true, // Active le support du fichier instrumentation.ts
  },
}

export default nextConfig
```

Créez ensuite le fichier d'instrumentation à la racine du projet [1] :
```typescript
// instrumentation.ts
export async function register() {
  // Cette fonction s'exécute une seule fois au démarrage du serveur de production Next.js
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Importation dynamique requise pour éviter d'importer du code Node.js dans le runtime Edge
    const { NodeSDK } = await import('@opentelemetry/sdk-node')
    const { OTLPTraceExporter } = await import('@opentelemetry/exporter-trace-otlp-grpc')
    
    const sdk = new NodeSDK({
      traceExporter: new OTLPTraceExporter(),
    })
    
    sdk.start()
    console.log('OpenTelemetry initialisé avec succès sur le serveur.')
  }
}
```

### References
* [1] [Next.js Official Documentation - Optimizing: Analytics and Instrumentation](https://nextjs.org/docs/app/building-your-application/optimizing/analytics)
