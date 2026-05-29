# React
## Context API and Shared State

Dans les applications React de taille moyenne à grande, le passage de données à travers les props (prop drilling) devient rapidement fastidieux et difficile à maintenir lorsque de nombreux composants situés à des niveaux différents de l'arbre ont besoin d'accéder aux mêmes informations (comme le thème graphique, la langue de l'utilisateur, ou les données de session) [1].

Le **Context API** résout ce problème en permettant à un composant parent de diffuser des données à l'ensemble de son sous-arbre, sans avoir à les passer explicitement via des props intermédiaires [1]. **React 19** simplifie radicalement l'utilisation du contexte en introduisant une syntaxe allégée et l'API `use` pour une consommation flexible [2].

---

### 1. Comment Fonctionne le Context API ?

Le Context API repose sur un modèle de type "Producteur / Consommateur" composé de trois étapes simples :

```
1. Création du Contexte (React.createContext)
2. Diffusion de la Valeur (Context.Provider / Context dans React 19)
3. Consommation de la Valeur (use(Context) / useContext)
```

#### Étape 1 : Création du contexte
Vous définissez le contexte en dehors de vos composants, en fournissant éventuellement une valeur par défaut (utilisée uniquement si un composant consomme le contexte sans être enveloppé dans un fournisseur) [1].

```js
import { createContext } from 'react';

export const ThemeContext = createContext('light'); // 'light' est la valeur par défaut
```

#### Étape 2 : Diffusion de la valeur (Syntaxe React 19)
Dans React 19, le composant `<Context.Provider>` historique est simplifié. Vous pouvez désormais utiliser directement le composant de contexte lui-même comme fournisseur via la syntaxe `<Context value={...}>` [3].

```js
import { useState } from 'react';
import { ThemeContext } from './ThemeContext';

function App() {
  const [theme, setTheme] = useState('dark');

  return (
    // Syntaxe moderne de React 19 (plus besoin de ThemeContext.Provider)
    <ThemeContext value={theme}>
      <MainLayout />
    </ThemeContext>
  );
}
```

#### Étape 3 : Consommation de la valeur (Syntaxe React 19)
Alors que l'approche classique imposait l'usage du Hook `useContext` (soumis aux règles strictes des Hooks), **React 19** introduit l'API **`use`** [2]. Elle permet de consommer un contexte de manière flexible, y compris à l'intérieur de blocs conditionnels (`if`) ou de boucles [2].

```js
import { use } from 'react';
import { ThemeContext } from './ThemeContext';

function Button({ children }) {
  // Consommation moderne avec l'API use
  const theme = use(ThemeContext);

  return (
    <button className={`btn-${theme}`}>
      {children}
    </button>
  );
}
```

---

### 2. Le Piège de la Performance du Contexte

Bien que le Context API soit extrêmement puissant, il souffre d'une limitation technique majeure en termes de performance : **chaque fois que la valeur fournie par le contexte change, tous les composants qui consomment ce contexte se re-rendent obligatoirement**, même s'ils n'utilisent qu'une petite partie de l'objet de contexte [1].

```js
// ❌ Piège de performance classique
const AuthContext = createContext({ user: null, settings: {} });

// Si seule la propriété 'settings' change, un composant qui consomme uniquement 'user'
// se re-rendra tout de même inutilement !
```

#### Comment optimiser la performance du contexte ?
1.  **Diviser les contextes (Context Splitting) :** Créez plusieurs contextes spécialisés plutôt qu'un unique contexte géant contenant tout l'état de l'application (ex: `UserContext` d'un côté, `SettingsContext` de l'autre).
2.  **Utiliser le React Compiler (React 19) :** Le nouveau compilateur de React 19 optimise automatiquement les rendus et limite la propagation des re-rendus inutiles aux seuls composants réellement affectés par le changement de valeur [4].

---

### 3. Tableau Comparatif des Solutions de Gestion d'État Partagé

| Solution | Complexité | Idéal pour... | Impact Performance |
| :--- | :--- | :--- | :--- |
| **Prop Drilling** | Nulle (JavaScript standard). | Applications simples, arbre de composants peu profond (1 à 3 niveaux). | Aucun impact (très performant). |
| **Context API** | Faible (intégré nativement dans React). | Données semi-statiques globales (thèmes, traductions, sessions). | Re-rendu de tous les consommateurs lors d'un changement de valeur [1]. |
| **Zustand / Redux** | Moyenne à élevée (bibliothèques externes). | États hautement dynamiques et complexes (paniers d'achat, dashboards). | Optimal (re-rendus fins grâce aux sélecteurs d'état). |

---

### 4. Recommandations d'Architecture pour l'Entreprise

Pour concevoir une architecture d'état partagé robuste et performante :

1.  **Créer des Custom Hooks de Consommation :** Ne laissez pas vos composants importer directement le contexte et l'API `use`. Créez un Custom Hook d'accès pour encapsuler la logique et lever des erreurs explicites si le contexte est consommé en dehors de son fournisseur.
    ```js
    export function useTheme() {
      const context = use(ThemeContext);
      if (context === undefined) {
        throw new Error("useTheme doit être utilisé à l'intérieur d'un ThemeProvider");
      }
      return context;
    }
    ```
2.  **Préférer les bibliothèques externes pour l'état ultra-dynamique :** Si vos données changent plusieurs fois par seconde (comme des coordonnées de curseur ou des flux de données en temps réel), n'utilisez pas le Context API. Tournez-vous vers des solutions d'état atomiques ou basées sur des sélecteurs comme **Zustand** ou **Recoil**.
3.  **Colocaliser les Fournisseurs de Contexte :** Ne montez pas tous vos fournisseurs de contexte à la racine absolue de l'application (`App.tsx`) si seulement une petite partie de l'application les utilise. Enveloppez uniquement le sous-arbre concerné.

---

### 5. Références

*   [1] [Passer des données en profondeur avec le contexte - Documentation officielle](https://react.dev/learn/passing-data-deeply-with-context)
*   [2] [Annonce de React v19 - Présentation de l'API use](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Guide de mise à niveau vers React 19 - Context comme fournisseur](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
*   [4] [Introduction au React Compiler](https://react.dev/learn/react-compiler/introduction)
