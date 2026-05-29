# JSX
## Context and Shared State Rendering

L'API Context de React résout un problème d'architecture courant appelé **Prop Drilling** (le passage en cascade de propriétés). Lorsque plusieurs composants situés à des niveaux différents de l'arbre JSX ont besoin d'accéder à un même état partagé, Context permet de diffuser cet état à l'ensemble de l'arbre sous-jacent sans avoir à le passer explicitement à travers chaque composant intermédiaire [1].

### Le Problème du Prop Drilling dans l'Arbre JSX

```
[ Composant Parent (Détient l'état Theme) ]
                  │
                  ▼
[ Composant Intermédiaire (N'utilise pas Theme) ]  <── Prop Drilling inutile
                  │
                  ▼
[ Composant Enfant (A besoin de Theme) ]
```

En utilisant Context, le composant parent enveloppe l'arbre JSX d'un fournisseur (Provider), et tout composant enfant peut s'abonner directement à cet état partagé.

### Syntaxe et Révolution du Fournisseur dans React 19

Historiquement, pour diffuser un contexte, il était obligatoire d'utiliser la syntaxe `<ThemeContext.Provider value={...}>`.

Dans React 19, **l'utilisation de `.Provider` est obsolète**. Vous pouvez désormais utiliser directement le composant de contexte lui-même comme fournisseur, rendant la structure JSX plus propre et plus lisible [2] :

```tsx
// Syntaxe obsolète (avant React 19) :
<ThemeContext.Provider value="dark">
  <App />
</ThemeContext.Provider>

// Syntaxe moderne (React 19) :
<ThemeContext value="dark">
  <App />
</ThemeContext>
```

### Exemple Complet d'Intégration de Context en JSX

L'exemple suivant montre la création d'un contexte de thème, sa diffusion dans l'arbre JSX, et sa consommation par un composant enfant en utilisant le hook `useContext` [1] [2] :

```tsx
import { createContext, useContext, useState } from 'react';

// 1. Création du contexte avec une valeur par défaut
const ThemeContext = createContext<string>('light');

// 2. Composant Fournisseur de premier niveau
export default function ThemeApp() {
  const [theme, setTheme] = useState('light');

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    // Utilisation directe de ThemeContext comme balise (React 19)
    <ThemeContext value={theme}>
      <div className={`app-container ${theme}`}>
        <button onClick={toggleTheme}>Basculer le thème</button>
        <MainLayout />
      </div>
    </ThemeContext>
  );
}

// Composant intermédiaire qui n'a pas besoin de connaître le thème
function MainLayout() {
  return (
    <main className="layout">
      <Sidebar />
      <ContentArea />
    </main>
  );
}

function Sidebar() {
  return <aside>Menu de navigation</aside>;
}

// 3. Composant consommateur final de niveau profond
function ContentArea() {
  // Consommation du contexte via useContext
  const theme = useContext(ThemeContext);

  return (
    <section className={`content-panel ${theme}`}>
      <h2>Zone de contenu principal</h2>
      <p>Le thème actuel diffusé par le contexte est : <strong>{theme}</strong></p>
    </section>
  );
}
```

### Impact sur les Performances et Recommandations

L'utilisation de Context est puissante mais comporte des implications importantes sur les performances de rendu :
*   **Re-rendu global des consommateurs :** Lorsqu'une nouvelle valeur est passée à la prop `value` du contexte, **tous les composants qui consomment ce contexte (via `useContext`) sont immédiatement re-rendus**, même si leur propre rendu n'est pas directement impacté par la modification.
*   **Recommandation de découpage :** Pour éviter des cascades de re-rendus inutiles, séparez vos contextes par domaine de préoccupation (ex: un `AuthContext` distinct d'un `ThemeContext`), plutôt que de regrouper l'intégralité de l'état global de l'application dans un unique contexte géant.

### Références

[1] React Official Documentation, "Passing Data Deeply with Context": https://react.dev/learn/passing-data-deeply-with-context  
[2] React Official Documentation, "React 19 Upgrade Guide": https://react.dev/blog/2024/04/25/react-19-upgrade-guide
