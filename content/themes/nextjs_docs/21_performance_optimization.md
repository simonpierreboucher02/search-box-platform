# Next.js
## Performance Optimization

### Overview
L'optimisation des performances est intégrée par défaut au cœur de la philosophie de Next.js [1]. En combinant des techniques de compilation de pointe (SWC/Turbopack), le chargement différé intelligent (Lazy Loading), et des composants d'optimisation natifs (Images, Polices, Scripts), Next.js permet d'atteindre des scores d'excellence sur les métriques Core Web Vitals sans nécessiter de configuration complexe [1] [2].

### Core Concepts
* **Optimisation des Polices (`next/font`)** : Next.js intègre une gestion révolutionnaire des polices de caractères [2]. Il télécharge et héberge automatiquement vos polices (y compris Google Fonts) localement lors du build, éliminant ainsi toute requête réseau externe vers des serveurs tiers au chargement et évitant le décalage de texte (FOUT - Flash of Unstyled Text) [2].
* **Lazy Loading (Chargement Différé)** : Next.js permet de découper votre code et de ne charger certains composants client ou bibliothèques tierces que lorsqu'ils sont strictement nécessaires (par exemple, au clic sur un bouton ou lors du défilement) [2].
* **Optimisation des Scripts (`next/script`)** : Permet de charger des scripts tiers (analytique, publicitaire) de manière optimisée en contrôlant précisément leur priorité de chargement pour ne pas bloquer le rendu visuel de la page [2].

| Composant d'Optimisation | Rôle Architectural | Bénéfice Performance |
| :--- | :--- | :--- |
| **`next/font`** | Auto-hébergement et sous-ensemblement des polices au build [2]. | Zéro requête tierce, aucun saut de police (FOUT/FOIT) [2]. |
| **`next/image`** | Redimensionnement et conversion à la volée en WebP/AVIF [1]. | Réduction drastique du poids des images, CLS à 0 [1]. |
| **`next/script`** | Chargement asynchrone contrôlé des scripts tiers (ex: Google Analytics) [2]. | Empêche le blocage du thread principal (TBT amélioré). |
| **`dynamic()`** | Découpage du code (Code Splitting) côté client [2]. | Bundle JavaScript initial beaucoup plus léger. |

### Terminology
* **Core Web Vitals** : Trois métriques clés définies par Google pour mesurer l'expérience utilisateur réelle d'une page web (LCP, CLS, INP).
* **FOUT (Flash of Unstyled Text)** : Phénomène visuel désagréable où le navigateur affiche brièvement une police système par défaut avant de charger la police personnalisée, provoquant un décalage visuel.
* **Code Splitting (Découpage de code)** : Technique consistant à diviser l'application en plusieurs morceaux (bundles) chargés à la demande plutôt que de charger un seul gros fichier JavaScript initial.

### Common Workflows & Real-World Examples

#### Optimisation des polices Google avec `next/font`
Déclarez votre police dans votre layout racine pour l'appliquer proprement et sans impact de performance [2] :
```tsx
// app/layout.tsx
import { Inter } from 'next/font/google'
import './globals.css'

// Configuration de la police Google Inter
const inter = Inter({
  subsets: ['latin'],
  display: 'swap', // Évite le blocage visuel du texte pendant le chargement
  variable: '--font-inter', // Optionnel : définit une variable CSS
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body className="font-sans">
        {children}
      </body>
    </html>
  )
}
```

#### Découpage de code dynamique avec `next/dynamic`
Pour charger un composant lourd uniquement lorsqu'il est requis (par exemple, un graphique interactif) [2] :
```tsx
'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'

// Chargement dynamique du composant de graphique lourd côté client uniquement
const HeavyChart = dynamic(() => import('@/components/HeavyChart'), {
  loading: () => <p>Chargement du graphique...</p>,
  ssr: false, // Désactive le pré-rendu serveur si le composant dépend strictement d'API navigateur
})

export default function Dashboard() {
  const [showChart, setShowChart] = useState(false)

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Tableau de Bord</h1>
      <button 
        onClick={() => setShowChart(true)}
        className="bg-blue-600 text-white p-2 rounded mb-4"
      >
        Afficher les statistiques détaillées
      </button>
      
      {showChart && <HeavyChart />}
    </div>
  )
}
```

### References
* [1] [Next.js Official Documentation - Images Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
* [2] [Next.js Official Documentation - Optimizing Fonts, Scripts, and Lazy Loading](https://nextjs.org/docs/app/building-your-application/optimizing)
