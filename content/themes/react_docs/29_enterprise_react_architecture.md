# React
## Enterprise React Architecture

Concevoir l'architecture d'une application React d'entreprise (contenant des dizaines de milliers de lignes de code et maintenue par plusieurs équipes) nécessite une structure rigoureuse, standardisée et hautement évolutive. L'objectif est de maximiser la **maintenabilité**, la **testabilité** et la **vitesse de développement**, tout en minimisant la dette technique et le couplage entre les modules [1].

Avec l'introduction de **React 19** et de l'architecture hybride Serveur/Client (RSC), les frontières de conception évoluent [2]. Cette documentation explore en profondeur les patterns architecturaux d'entreprise, la structure des répertoires, et la gestion des dépendances à grande échelle.

---

### 1. La Structure des Répertoires : L'Architecture par Fonctionnalité (Feature-Based)

Dans les projets de petite taille, il est courant d'organiser les fichiers par "type technique" (un dossier `components/`, un dossier `hooks/`, un dossier `pages/`). Cependant, dans une application d'entreprise, cette structure devient rapidement ingérable car le code d'une même fonctionnalité métier se retrouve dispersé aux quatre coins du projet.

La recommandation pour l'entreprise est d'adopter une **architecture orientée fonctionnalités (Feature-Based Architecture)**, combinée avec les principes du *Screaming Architecture* (où la structure des dossiers révèle immédiatement le domaine métier de l'application) [1].

```
src/
├── assets/                  # Ressources statiques globales (images, polices)
├── components/              # Composants UI globaux et génériques (Design System atomique)
│   ├── Button/
│   ├── Input/
│   └── Modal/
├── config/                  # Configurations globales (constantes, clients API)
├── context/                 # Contextes React globaux (Auth, Thème)
├── features/                # 🚀 Le cœur de l'application (Découpé par domaine métier)
│   ├── billing/             # Domaine Facturation
│   │   ├── components/      # Composants spécifiques à la facturation
│   │   ├── hooks/           # Hooks spécifiques (ex: useInvoice)
│   │   ├── services/        # Appels d'API ou Actions serveur associés
│   │   ├── types/           # Interfaces TypeScript spécifiques
│   │   └── index.ts         # Point d'entrée public (API d'exposition de la feature)
│   └── auth/                # Domaine Authentification
├── hooks/                   # Custom Hooks globaux et réutilisables (ex: useDebounce)
├── layouts/                 # Structures de mise en page globales (Sidebar, Header)
├── lib/                     # Initialisation de bibliothèques tierces (Apollo, Supabase)
├── services/                # Services partagés (analytics, logging)
├── types/                   # Déclarations TypeScript globales
└── main.tsx                 # Point d'entrée de l'application
```

#### Le principe de l'API d'exposition (`index.ts`)
Chaque fonctionnalité sous `features/` doit être traitée comme un module isolé. Elle doit exposer ses composants et fonctions publics via un fichier `index.ts` à sa racine. Les autres parties de l'application ne doivent importer que ce qui est explicitement exposé par cette API publique, interdisant les imports profonds pour réduire le couplage.

```js
// ❌ À proscrire (Import profond qui brise l'isolation)
import { InvoiceCard } from '@/features/billing/components/InvoiceCard';

//  Recommandé (Import propre depuis l'exposition publique)
import { InvoiceCard } from '@/features/billing';
```

---

### 2. Séparation des Responsabilités (SOC) et Pureté Visuelle

Pour maintenir des composants faciles à tester et à réécrire, appliquez strictement le principe de séparation des responsabilités. Un composant visuel ne doit pas contenir de logique métier lourde ou d'appels réseau directs.

```
+--------------------------------------------------------+
|                 Composant de Présentation              |  <--- Reçoit des props, affiche du JSX pur.
+--------------------------------------------------------+
                           ^
                           | (Lit les données et fonctions)
+--------------------------------------------------------+
|                      Custom Hook                       |  <--- Gère l'état local, la validation, la logique.
+--------------------------------------------------------+
                           ^
                           | (Exécute les mutations/requêtes)
+--------------------------------------------------------+
|             Service d'API / Server Action              |  <--- Communique avec le backend ou la base de données.
+--------------------------------------------------------+
```

*   **Le Composant (Vue) :** Il est "bête" et se concentre uniquement sur l'affichage et l'accessibilité. Il reçoit ses données et ses gestionnaires d'événements depuis un Custom Hook.
*   **Le Custom Hook (Contrôleur) :** Il encapsule toute la logique d'état, les validations et les appels de services. Il est facilement testable unitairement.
*   **Le Service / Action (Modèle) :** Gère la communication réseau ou les requêtes directes de base de données (Server Actions sous React 19) [2].

---

### 3. Gestion des Dépendances et Monorepos

À l'échelle de l'entreprise, il est fréquent de diviser les applications en plusieurs sous-projets (par exemple, une application client, un tableau de bord d'administration, et une bibliothèque de composants partagée).

L'utilisation d'un **Monorepo** est la stratégie standard pour gérer cette complexité.

*   **Outils recommandés :** **pnpm Workspaces** combiné avec **Turborepo** pour orchestrer les builds et les caches de manière ultra-rapide.
*   **Avantages :** Partage de code trivial entre projets, versionnage unifié des dépendances tierces, gestion simplifiée des pipelines CI/CD.

---

### 4. Recommandations d'Architecture Moderne pour React 19

**React 19** introduit des changements majeurs qui doivent être intégrés dans vos standards d'architecture d'entreprise [2] :

1.  **Architecture Hybride Native (RSC) :** Ne concevez plus vos applications comme des applications purement côté client. Pensez vos pages comme des **Server Components par défaut** pour maximiser les performances de chargement et la sécurité, et descendez les composants clients (`"use client"`) uniquement aux extrémités de l'arbre pour gérer l'interactivité [3].
2.  **Remplacer les requêtes client par des Server Actions :** Pour toutes vos mutations de données (formulaires, clics d'action), utilisez les **Server Actions** de React 19. Cela élimine le besoin de maintenir des routes d'API REST ou GraphQL intermédiaires uniquement pour faire le pont entre le client et votre base de données [2].
3.  **Exploiter le React Compiler :** Supprimez les directives de mémoïsation manuelle (`useMemo`, `useCallback`) de vos guides de style pour les nouveaux projets. Laissez le compilateur de React 19 optimiser automatiquement le code, ce qui simplifie considérablement les revues de code (code reviews) [4].

---

### 5. Références

*   [1] [Bulletproof React - Modèle d'architecture d'entreprise pour React](https://github.com/alan2207/bulletproof-react)
*   [2] [Annonce officielle de React v19 - Changements d'architecture](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Comprendre l'architecture hybride des Server Components](https://react.dev/reference/rsc/server-components)
*   [4] [Introduction au React Compiler](https://react.dev/learn/react-compiler/introduction)
