# Next.js
## Project Structure and Architecture

### Overview
L'architecture d'un projet Next.js moderne repose sur le répertoire racine `app`, qui introduit le routage basé sur le système de fichiers (File-system Routing) [1]. Comprendre l'organisation de ces répertoires et le rôle de chaque fichier spécial est indispensable pour concevoir des applications évolutives, maintenables et conformes aux standards de production [1].

### Core Concepts
Next.js utilise des conventions de nommage strictes pour structurer les routes et les interfaces utilisateur associées :
* **Répertoires de segments** : Chaque dossier dans le répertoire `app` représente un segment de l'URL de l'application [1].
* **Fichiers spéciaux** : Next.js réserve des noms de fichiers spécifiques pour définir le comportement de chaque segment de route [1]. Ces fichiers doivent exporter par défaut un composant React.

| Nom du Fichier Spécial | Rôle Architectural | Type de Composant par Défaut |
| :--- | :--- | :--- |
| `layout.tsx` | Définit une interface utilisateur partagée par plusieurs pages du segment et conserve son état lors de la navigation [1]. | Server Component |
| `page.tsx` | L'interface utilisateur principale et unique associée à l'URL du segment [1]. | Server Component |
| `loading.tsx` | Gère l'affichage d'un état de chargement (Spinner, Squelette) via React Suspense [1]. | Server Component |
| `error.tsx` | Délimite une frontière d'erreur (Error Boundary) pour intercepter les erreurs d'exécution [1]. | Client Component (requis) |
| `not-found.tsx` | Gère l'affichage d'une page 404 spécifique à un segment de route ou globale. | Server Component |

### Terminology
* **Root Layout** : Le fichier `app/layout.tsx` principal de l'application. Il est obligatoire et doit contenir les balises de base `<html>` et `<body>` [1].
* **Route Segment** : Un dossier individuel dans le chemin d'accès du répertoire `app` qui correspond à une partie de l'URL.
* **Colocation** : La pratique consistant à placer des fichiers non-routables (composants de style, tests, utilitaires) à l'intérieur du répertoire `app` sans qu'ils ne soient exposés publiquement sous forme de routes [1].

### Internal Mechanisms & Architecture Principles
L'architecture de Next.js sépare strictement le routage public de l'implémentation privée grâce au principe de la **Colocation**. Un dossier ne devient une route accessible au public que s'il contient explicitement un fichier `page.tsx` ou `route.ts` [1]. 

Cette séparation permet d'organiser vos composants, styles et tests directement à côté des pages qui les utilisent, sans perturber le routage de l'application :

```text
my-next-app/
├── app/
│   ├── layout.tsx             # Root Layout (obligatoire)
│   ├── page.tsx               # Page d'accueil (/)
│   ├── dashboard/
│   │   ├── components/        # Colocation : Composants internes au dashboard
│   │   │   └── Card.tsx       # Non accessible via l'URL
│   │   ├── layout.tsx         # Layout du dashboard
│   │   ├── page.tsx           # Page du dashboard (/dashboard)
│   │   └── settings/
│   │       └── page.tsx       # Page de paramètres (/dashboard/settings)
├── public/                    # Assets statiques (images, polices)
└── src/                       # Optionnel, regroupe le code de l'application
```

### Advanced Techniques & Production Recommendations
Pour les architectures d'entreprise, il est recommandé de structurer le projet selon un modèle modulaire basé sur des domaines fonctionnels ou des couches logiques bien définies :
* **Dossier `components/ui`** : Regroupez vos composants d'interface utilisateur atomiques et réutilisables (boutons, entrées, modales) souvent gérés par des bibliothèques comme Shadcn/ui.
* **Dossier `lib/`** : Centralisez vos clients de base de données (Prisma, Drizzle), vos configurations d'API et vos utilitaires globaux.
* **Dossier `hooks/`** : Placez vos hooks React personnalisés réutilisables à travers l'application.

### References
* [1] [Next.js Official Documentation - Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
* [2] [Next.js Official Documentation - Project Structure](https://nextjs.org/docs/app/building-your-application/routing)
