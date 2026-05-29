# JSX
## JSX in Next.js Applications

Next.js est le framework React de référence pour la production, plébiscité par les entreprises pour sa capacité à gérer le rendu hybride (Server-Side Rendering ou SSR, Static Site Generation ou SSG, et React Server Components). L'intégration de JSX dans Next.js (App Router) repose sur une architecture robuste qui structure la manière dont le balisage est généré, optimisé et hydraté entre le serveur et le client [1].

### L'Architecture de l'App Router et la Structure des Pages

Dans Next.js (App Router), la structure des fichiers définit automatiquement les routes de l'application. Chaque dossier de route contient des fichiers clés écrits en JSX/TSX qui structurent l'interface utilisateur [1] :

*   **`layout.tsx` (Mise en page persistante) :** Définit la structure globale commune à plusieurs pages (ex: barre de navigation, pied de page). Les layouts ne se re-rendent pas lors de la navigation entre les pages sœurs, préservant ainsi l'état et optimisant les performances.
*   **`page.tsx` (Contenu de la route) :** Définit le contenu JSX unique associé à une URL spécifique.
*   **`loading.tsx` (Indicateur de chargement) :** Génère automatiquement une barrière `<Suspense>` autour du composant de la page pour afficher un squelette de chargement (Skeleton) pendant la récupération asynchrone des données par les composants serveurs.

### Exemple de Structure Layout et Page en JSX

L'exemple suivant montre la mise en place d'un layout commun et d'une page de profil utilisateur récupérant ses données de manière asynchrone sur le serveur :

#### Fichier : `app/dashboard/layout.tsx`
```tsx
import React from 'react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard-grid">
      <aside className="dashboard-sidebar">
        <nav>
          <ul>
            <li><a href="/dashboard">Vue d'ensemble</a></li>
            <li><a href="/dashboard/settings">Paramètres</a></li>
          </ul>
        </nav>
      </aside>
      <main className="dashboard-main">
        {children} {/* Rendu dynamique de la page active */}
      </main>
    </div>
  );
}
```

#### Fichier : `app/dashboard/page.tsx`
```tsx
import { Suspense } from 'react';

// Simulation d'une fonction de récupération de données asynchrone sur le serveur
async function fetchUserProfile() {
  const res = await fetch('https://api.example.com/user', { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Échec de la récupération');
  return res.json();
}

// Composant serveur asynchrone
async function ProfileDetails() {
  const user = await fetchUserProfile();

  return (
    <div className="profile-details">
      <h2>Profil de {user.name}</h2>
      <p>Email : {user.email}</p>
    </div>
  );
}

// Page principale de la route
export default function DashboardPage() {
  return (
    <div className="dashboard-page">
      <h1>Votre Tableau de Bord</h1>
      {/* Intégration de Suspense pour gérer le chargement asynchrone */}
      <Suspense fallback={<p>Chargement du profil utilisateur...</p>}>
        <ProfileDetails />
      </Suspense>
    </div>
  );
}
```

### Le Processus d'Hydratation (Hydration)

Pour les composants clients (`"use client"`) au sein de Next.js, le processus d'affichage se déroule en deux étapes :
1.  **Rendu Côté Serveur (SSR) :** Next.js exécute le composant sur le serveur pour générer une structure HTML statique initiale. Cette structure HTML est immédiatement envoyée au navigateur pour que l'utilisateur puisse voir le contenu visuel le plus rapidement possible.
2.  **Hydratation Côté Client :** Une fois le bundle JavaScript téléchargé par le navigateur, React s'exécute sur la structure HTML existante pour y attacher les gestionnaires d'événements interactifs (comme les clics de boutons) et initialiser les états locaux (`useState`). Le document statique devient alors une application réactive dynamique.

### Optimisation des Images et des Polices en JSX

Next.js fournit des composants JSX spécialisés pour optimiser automatiquement les ressources médias de l'application :
*   **`<Image />` (`next/image`) :** Remplace la balise HTML `<img />`. Il effectue automatiquement le redimensionnement des images, convertit les formats vers des extensions modernes (WebP, AVIF), gère le chargement paresseux (Lazy Loading) et prévient les décalages de mise en page (Layout Shift).
*   **Optimisation des polices (`next/font`) :** Télécharge automatiquement les polices Google Fonts au moment du build et les héberge localement pour éliminer les requêtes réseau externes bloquantes lors du chargement.

### Références

[1] Next.js Official Documentation, "App Router Architecture": https://nextjs.org/docs/app (ou guide d'architecture de Next.js)
