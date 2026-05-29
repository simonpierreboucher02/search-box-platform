# Next.js
## Layouts, Templates, and Nested Routes

### Overview
Next.js propose un système de mise en page (layouts) extrêmement puissant et flexible, basé sur l'imbrication naturelle des dossiers du système de fichiers [1]. Les layouts permettent de définir des interfaces utilisateur partagées qui préservent leur état et ne subissent pas de re-rendu inutile lors des navigations, tandis que les templates offrent une alternative pour les cas où un cycle de vie frais est nécessaire à chaque navigation [1].

### Core Concepts
* **Layouts Imbriqués (Nested Layouts)** : Un layout défini dans un sous-dossier enveloppe automatiquement les pages et layouts enfants définis dans les dossiers inférieurs [1]. L'arbre des layouts se superpose naturellement.
* **Root Layout (Layout Racine)** : Le layout situé à la racine du répertoire `app` (`app/layout.tsx`). Il est obligatoire pour toute application Next.js, s'applique à toutes les routes et doit obligatoirement générer les balises structurelles `<html>` et `<body>` [1].
* **Templates** : Similaires aux layouts car ils enveloppent également les composants enfants, mais avec une différence fondamentale : lors de la navigation, une nouvelle instance du composant template est créée, ce qui recrée complètement le DOM, réinitialise l'état et réexécute les hooks d'effet [1].

| Caractéristique | Layout (`layout.tsx`) | Template (`template.tsx`) |
| :--- | :--- | :--- |
| **Persistance de l'état** | Oui (conserve l'état des composants internes) [1]. | Non (réinitialise l'état à chaque navigation) [1]. |
| **Rendu du DOM** | Ne recrée pas les éléments du DOM partagés [1]. | Recrée entièrement le DOM enveloppé à chaque clic [1]. |
| **Effets (`useEffect`)** | Les hooks d'effet ne se réexécutent pas lors des changements de sous-routes [1]. | Les hooks d'effet se réexécutent systématiquement [1]. |
| **Cas d'usage type** | Barres de navigation globales, barres latérales, pied de page [1]. | Animations d'entrée/sortie de page, formulaires de feedback, tracking analytique par page [1]. |

### Terminology
* **Root Layout** : Le layout de plus haut niveau qui englobe toute l'application [1].
* **Nested Layout** : Un layout spécifique à un segment de route qui n'affecte que les sous-routes de ce segment [1].
* **Template** : Un wrapper de route qui ne conserve pas son état entre les navigations et force un re-rendu complet [1].

### Internal Mechanisms & Architecture Principles
Lorsqu'un utilisateur navigue entre deux pages partageant le même layout, Next.js effectue un rendu partiel (Partial Rendering). Seuls les segments de route qui changent sont récupérés et mis à jour, tandis que le layout partagé reste intact, préservant ainsi l'état des composants (comme la saisie dans un champ de recherche ou la position de défilement d'une barre latérale) [1].

```text
Structure des fichiers :
app/
├── layout.tsx (Root Layout)
├── dashboard/
│   ├── layout.tsx (Dashboard Layout)
│   ├── analytics/
│   │   └── page.tsx
│   └── settings/
│       └── page.tsx

Arbre de rendu résultant pour /dashboard/analytics :
<RootLayout>
  <DashboardLayout>
    <AnalyticsPage />
  </DashboardLayout>
</RootLayout>
```

### Common Workflows & Real-World Examples

#### Définition d'un Layout de Dashboard
Le layout reçoit un paramètre `children` qui représente la page ou le layout enfant à afficher [1] :
```tsx
import { ReactNode } from 'react'

type Props = {
  children: ReactNode
}

export default function DashboardLayout({ children }: Props) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-gray-100 p-4 border-r">
        <nav className="flex flex-col gap-2">
          <a href="/dashboard" className="font-semibold">Dashboard</a>
          <a href="/dashboard/settings" className="text-gray-600">Paramètres</a>
        </nav>
      </aside>
      <main className="flex-1 p-6">
        {children}
      </main>
    </div>
  )
}
```

### References
* [1] [Next.js Official Documentation - Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
