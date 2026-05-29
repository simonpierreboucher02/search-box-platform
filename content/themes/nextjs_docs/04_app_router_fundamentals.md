# Next.js
## App Router Fundamentals

### Overview
L'App Router, introduit dans Next.js, représente une évolution majeure de l'architecture React pour le web [1]. Construit sur les fondations des React Server Components (RSC), il remplace l'ancien Pages Router en offrant un modèle de rendu hybride par défaut, une gestion native du streaming, et une intégration étroite avec les dernières fonctionnalités de React [1] [2].

### Core Concepts
L'App Router repose sur trois concepts fondamentaux :
* **Server-First par défaut** : Dans l'App Router, tous les composants définis dans le répertoire `app` sont des React Server Components par défaut [1]. Cela signifie qu'ils sont exécutés exclusivement sur le serveur, réduisant la charge de calcul et le bundle JavaScript envoyés au navigateur.
* **Le découpage en segments (Routing Boundaries)** : L'App Router découpe l'interface utilisateur en segments imbriqués correspondant aux répertoires du système de fichiers [1]. Chaque segment de route peut être rendu, mis en cache et diffusé (streamé) indépendamment [1] [3].
* **Le support du Streaming et de Suspense** : L'App Router permet de découper la page en plusieurs parties et de diffuser le HTML au client au fur et à mesure que les données sont prêtes, améliorant considérablement les temps de chargement perçus [1] [3].

### Terminology
* **React Server Components (RSC)** : Une nouvelle architecture de composants React qui s'exécutent uniquement sur le serveur et ne sont jamais envoyés au client [1].
* **Client Components** : Des composants React traditionnels qui peuvent s'exécuter à la fois sur le serveur (pour le pré-rendu) et sur le client (pour l'interactivité), activés par la directive `'use client'` [1].
* **RSC Payload** : Le format de données binaire intermédiaire généré par le serveur contenant l'arbre de composants serveur rendu, utilisé par React sur le client pour mettre à jour le DOM [1].

### Internal Mechanisms & Architecture Principles

L'exécution d'une route sous l'App Router suit un cycle de vie rigoureux :

```text
[Requête Utilisateur]
        │
        ▼
┌────────────────────────────────────────────────────────┐
│                   SERVEUR (Next.js)                    │
│                                                        │
│  1. Exécution des Server Components                    │
│     ├── Génération du RSC Payload                      │
│     └── Récupération directe des données (DB/API)      │
│                                                        │
│  2. Pré-rendu HTML (Server-Side Prerendering)          │
│     └── Combinaison du RSC Payload et des composants   │
│         client pour produire le HTML initial           │
└──────────────────────────┬─────────────────────────────┘
                           │
                           │ Envoi du HTML initial (rapide)
                           │ + RSC Payload + JS Client
                           ▼
┌────────────────────────────────────────────────────────┐
│                   CLIENT (Navigateur)                  │
│                                                        │
│  3. Affichage immédiat du HTML statique (FCP)          │
│                                                        │
│  4. Hydratation React                                  │
│     └── Attachement des écouteurs d'événements aux     │
│         composants client                              │
│                                                        │
│  5. Réconciliation de l'arbre                          │
│     └── Utilisation du RSC Payload pour fusionner les   │
│         arbres serveur et client sans perdre l'état    │
└────────────────────────────────────────────────────────┘
```

### Best Practices & Production Recommendations
* **Comprenez la différence entre Prerendering et Server Components** : Tous les composants (serveur et client) sont pré-rendus en HTML statique sur le serveur lors du premier chargement pour afficher la page le plus vite possible [1]. La différence réside dans le fait que le code JavaScript des Client Components est envoyé au navigateur pour l'hydratation, tandis que celui des Server Components reste sur le serveur [1].
* **Utilisez les frontières d'interactivité** : Conservez la majorité de vos pages comme Server Components et isolez les parties interactives (boutons, formulaires, menus déroulants) dans des Client Components spécifiques [1].

### References
* [1] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
* [2] [React Official Documentation - Server Components](https://react.dev/reference/rsc/server-components)
* [3] [Next.js Official Documentation - Caching](https://nextjs.org/docs/app/getting-started/caching)
