# TSX
## Context API and Typed Contexts

### 1. Aperçu (Overview) et Concepts clés

L'API Context de React est un mécanisme fondamental permettant de partager des valeurs (telles que des thèmes, des préférences utilisateur ou des données d'authentification) entre des composants sans avoir à passer explicitement des props à chaque niveau de l'arbre de composants. Ce problème est communément appelé le "prop drilling". En 2025/2026, avec l'évolution de React 19 et l'adoption généralisée de TypeScript, l'utilisation de l'API Context est devenue plus robuste et typée, offrant une meilleure maintenabilité et une expérience développeur améliorée.

**Concepts clés :**

*   **Contexte (Context)** : Un objet créé par `createContext` qui contient la valeur partagée. Il ne contient pas d'informations en soi, mais représente le canal par lequel les composants lisent ou fournissent une valeur.
*   **Fournisseur de Contexte (Context Provider)** : Un composant qui "fournit" la valeur du contexte à tous ses enfants, quelle que soit leur profondeur dans l'arbre. En React 19, le fournisseur est représenté par l'objet `SomeContext` lui-même (par exemple, `<ThemeContext value={theme}>`). Dans les versions antérieures, c'était `<SomeContext.Provider>`.
*   **Consommateur de Contexte (Context Consumer)** : Un composant qui "lit" la valeur du contexte. Traditionnellement, cela se faisait via `useContext` (le hook recommandé) ou `SomeContext.Consumer` (une méthode plus ancienne et moins utilisée).
*   **`useContext` Hook** : Le hook standard pour lire la valeur d'un contexte dans un composant fonctionnel. Il s'abonne aux changements de contexte et déclenche un re-rendu du composant lorsque la valeur du contexte change.
*   **`use` API (React 19)** : Une nouvelle API introduite dans React 19 qui permet de lire des ressources (y compris des contextes) pendant le rendu. Contrairement à `useContext`, `use` peut être appelé de manière conditionnelle, ce qui offre plus de flexibilité.
*   **Contextes Typés (Typed Contexts)** : L'intégration de TypeScript avec l'API Context permet de définir des types stricts pour les valeurs de contexte, garantissant la sécurité des types à la compilation et améliorant l'autocomplétion et la détection d'erreurs dans l'IDE.

### 2. Terminologie

| Terme | Définition |
| :--- | :--- |
| **Prop Drilling** | Le processus de passage de données d'un composant parent à un composant enfant profondément imbriqué via des props, souvent à travers des composants intermédiaires qui n'ont pas besoin de ces données. |
| **Context Object** | L'objet retourné par `createContext()`. Il sert de référence pour le fournisseur et le consommateur. |
| **Provider** | Le composant qui enveloppe une partie de l'arbre de composants et rend la valeur du contexte disponible à tous ses descendants. |
| **Consumer** | Un composant qui s'abonne aux changements de contexte. |
| **Default Value** | La valeur initiale fournie à `createContext()`. Elle est utilisée uniquement lorsqu'un composant tente de lire le contexte sans qu'aucun Provider correspondant ne soit présent dans l'arbre parent. |
| **Type Inference** | La capacité de TypeScript à déduire automatiquement le type d'une variable ou d'une valeur de contexte en fonction de sa valeur par défaut ou de son utilisation. |
| **Type Assertion** | L'utilisation de `as` en TypeScript pour forcer le compilateur à traiter une valeur comme étant d'un type spécifique, souvent utilisé lors de l'initialisation d'un contexte sans valeur par défaut. |

### 3. Comportement du système de types (Type system behavior)

L'intégration de TypeScript avec l'API Context de React modifie considérablement la façon dont les développeurs interagissent avec les contextes, en introduisant une rigueur qui prévient de nombreuses erreurs d'exécution.

**Définition du type de contexte :**
Lors de la création d'un contexte avec `createContext<T>(defaultValue)`, TypeScript exige que la valeur par défaut (`defaultValue`) corresponde au type `T`. Si le type n'est pas explicitement fourni, TypeScript l'inférera à partir de la valeur par défaut.

**Gestion de l'absence de valeur par défaut :**
Un défi courant avec les contextes typés est la gestion de l'état initial. Souvent, un contexte est conçu pour être fourni par un composant parent, et il n'y a pas de valeur par défaut logique au moment de la création. Dans ce cas, il est courant d'utiliser `undefined` ou `null` comme valeur par défaut, ce qui nécessite de définir le type du contexte comme `T | undefined` ou `T | null`.

```tsx
interface UserContextType {
  user: User | null;
  login: (username: string) => void;
  logout: () => void;
}

// Le type est explicitement défini comme UserContextType | undefined
const UserContext = createContext<UserContextType | undefined>(undefined);
```

**Consommation sécurisée (Type-Safe Consumption) :**
Lorsque le type du contexte inclut `undefined` (comme dans l'exemple ci-dessus), l'utilisation de `useContext(UserContext)` retournera une valeur de type `UserContextType | undefined`. TypeScript forcera le développeur à vérifier si la valeur est définie avant de l'utiliser.

Pour simplifier ce processus et garantir la sécurité des types, il est fortement recommandé de créer un hook personnalisé pour consommer le contexte. Ce hook encapsule la vérification de nullité et lève une erreur explicite si le contexte est utilisé en dehors de son Provider.

```tsx
export function useUserContext(): UserContextType {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUserContext doit être utilisé à l'intérieur d'un UserProvider");
  }
  // À ce stade, TypeScript sait que 'context' est de type UserContextType
  return context;
}
```

Cette approche garantit que le composant consommateur reçoit toujours une valeur valide du type attendu, éliminant ainsi le besoin de vérifications de nullité répétitives dans chaque composant.

### 4. Comportement du rendu (Rendering behavior)

Le comportement de rendu est un aspect crucial de l'API Context, car une mauvaise gestion peut entraîner des problèmes de performance significatifs. Comprendre comment React réagit aux changements de contexte est essentiel pour optimiser les applications.

**Rendu des consommateurs :**
Lorsqu'un composant consommateur utilise `useContext` pour lire une valeur de contexte, il s'abonne aux changements de cette valeur. Si la valeur fournie par le `Provider` change (même si la valeur est fonctionnellement la même mais que la référence de l'objet est différente), tous les composants qui consomment ce contexte seront re-rendus. Cela peut être une source d'inefficacité si le contexte contient des objets ou des fonctions qui sont recréés à chaque rendu du `Provider`.

**Optimisation avec `useMemo` et `useCallback` :**
Pour éviter les re-rendus inutiles, il est impératif de **mémoïser la valeur du contexte** fournie par le `Provider`. En utilisant `useMemo` pour les objets et `useCallback` pour les fonctions, on s'assure que la référence de la valeur du contexte ne change que lorsque ses dépendances changent réellement.

```tsx
// Sans mémoïsation, 'value' est un nouvel objet à chaque rendu du Provider
function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const toggleTheme = () => setTheme(prev => (prev === 'light' ? 'dark' : 'light'));

  // Ceci recréera l'objet 'value' à chaque rendu, forçant les consommateurs à re-rendre
  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
}

// Avec mémoïsation, 'value' ne change que si 'theme' ou 'toggleTheme' change
function OptimizedThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []); // toggleTheme est stable car il n'a pas de dépendances changeantes

  const contextValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext value={contextValue}>{children}</ThemeContext>;
}
```

**Impact de l'API `use` (React 19) :**
L'introduction de l'API `use` dans React 19 modifie légèrement la perception du comportement de rendu. Bien que `use` permette de lire un contexte de manière conditionnelle, le principe de base reste le même : si la valeur du contexte change, le composant qui utilise `use(SomeContext)` sera re-rendu. La flexibilité de `use` réside dans sa capacité à être appelé dans des blocs conditionnels, ce qui n'était pas possible avec `useContext`, mais cela n'altère pas le mécanisme de re-rendu sous-jacent lié aux changements de valeur du contexte.

**Séparation des contextes :**
Pour minimiser l'impact des re-rendus, il est souvent judicieux de diviser un grand contexte en plusieurs contextes plus petits, chacun gérant un aspect spécifique de l'état global. De cette manière, un changement dans un contexte n'affectera que les composants qui consomment ce contexte spécifique, plutôt que tous les composants abonnés à un contexte monolithique.

### 5. Architecture des composants

L'API Context influence directement l'architecture des composants en React, en encourageant une séparation claire des préoccupations et en facilitant la gestion de l'état global. Une architecture bien pensée autour de l'API Context permet de créer des applications plus modulaires, maintenables et performantes.

**Le Modèle Provider-Consumer :**
L'architecture typique de l'API Context repose sur le modèle Provider-Consumer. Un composant **Provider** est responsable de la création et de la gestion de la valeur du contexte, puis de la rendre disponible à ses enfants. Les composants **Consumer** (ou les hooks `useContext` / `use`) accèdent à cette valeur sans se soucier de la manière dont elle est fournie.

```tsx
// 1. Définition du Contexte et de son Type
interface AuthContextType {
  isAuthenticated: boolean;
  user: { id: string; name: string } | null;
  login: (credentials: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 2. Le Composant Provider
// Il gère l'état d'authentification et fournit les fonctions de manipulation.
function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);

  const login = useCallback(async (credentials: any) => {
    // Logique d'authentification (appel API, etc.)
    const fetchedUser = { id: '123', name: 'John Doe' }; // Exemple
    setIsAuthenticated(true);
    setUser(fetchedUser);
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  const contextValue = useMemo(() => ({ isAuthenticated, user, login, logout }), [isAuthenticated, user, login, logout]);

  return (
    <AuthContext value={contextValue}>
      {children}
    </AuthContext>
  );
}

// 3. Le Hook Consumer (pour une consommation simplifiée et typée)
function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
}

// 4. Un Composant Consommateur
function UserProfile() {
  const { isAuthenticated, user, logout } = useAuth();

  if (!isAuthenticated) {
    return <p>Veuillez vous connecter.</p>;
  }

  return (
    <div>
      <h2>Bienvenue, {user?.name}</h2>
      <button onClick={logout}>Déconnexion</button>
    </div>
  );
}

// Utilisation dans l'application
function App() {
  return (
    <AuthProvider>
      <Header />
      <UserProfile />
      <Footer />
    </AuthProvider>
  );
}
```

**Séparation des préoccupations :**
L'API Context encourage la séparation des préoccupations en permettant de distinguer les composants qui gèrent l'état global (les Providers) de ceux qui l'utilisent (les Consumers). Cela rend les composants plus petits, plus faciles à comprendre et à tester.

**Arbre de composants et positionnement des Providers :**
Les Providers doivent être placés aussi haut que possible dans l'arbre de composants, mais pas nécessairement à la racine de l'application, afin de minimiser leur portée et les re-rendus inutiles. Si un contexte n'est nécessaire que pour une sous-partie de l'application, son Provider doit être placé à la racine de cette sous-partie.

**Contextes multiples :**
Les applications modernes utilisent souvent plusieurs contextes pour différents domaines (authentification, thème, données utilisateur, etc.). Il est courant d'imbriquer ces Providers au niveau supérieur de l'application ou dans un composant `AppProvider` agrégateur pour une meilleure organisation.

```tsx
function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

function App() {
  return (
    <AppProviders>
      <MainLayout />
    </AppProviders>
  );
}
```

Cette architecture favorise la réutilisabilité et la modularité, car chaque contexte gère un aspect spécifique de l'état, et les composants peuvent choisir de s'abonner uniquement aux contextes dont ils ont besoin.

### 6. Syntaxe et règles d'écriture

La syntaxe de l'API Context est relativement simple, mais son utilisation avec TypeScript introduit des règles spécifiques pour garantir la sécurité des types et la clarté du code. Les versions récentes de React, notamment React 19, ont également apporté des simplifications syntaxiques.

**1. Création du Contexte (`createContext`) :**

Le contexte est créé en dehors de tout composant. Il prend une valeur par défaut comme argument.

```tsx
import { createContext } from 'react';

// Contexte non typé (à éviter avec TypeScript)
const MyUntypedContext = createContext('default value');

// Contexte typé avec une valeur par défaut complète
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}
const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {},
});

// Contexte typé sans valeur par défaut significative (nécessite un Provider)
interface UserContextType {
  user: { id: string; name: string } | null;
  login: (username: string) => void;
}
const UserContext = createContext<UserContextType | undefined>(undefined);
```

*   **Règle :** Toujours typer `createContext` avec `createContext<TypeDuContexte | undefined>(undefined)` si le contexte n'a pas de valeur par défaut logique et sera toujours fourni par un `Provider`.

**2. Fourniture du Contexte (Provider) :**

Le composant `Provider` rend la valeur du contexte disponible à ses enfants. En React 19, la syntaxe a été simplifiée.

```tsx
// Avant React 19
function OldThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);
  const contextValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

// Avec React 19 (syntaxe simplifiée)
function NewThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);
  const contextValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext value={contextValue}> {/* Utilisation directe de l'objet contexte */}
      {children}
    </ThemeContext>
  );
}
```

*   **Règle :** La valeur passée à la prop `value` du `Provider` doit correspondre au type défini pour le contexte. Utiliser `useMemo` et `useCallback` pour mémoïser les objets et fonctions passés afin d'éviter les re-rendus inutiles des consommateurs.

**3. Consommation du Contexte (`useContext` et `use`) :**

Les hooks `useContext` et `use` permettent de lire la valeur du contexte.

```tsx
import { useContext, use } from 'react';

// Utilisation de useContext (avant et après React 19)
function ThemeSwitcherButton() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  return (
    <button onClick={toggleTheme}>
      Thème actuel : {theme}
    </button>
  );
}

// Utilisation de l'API `use` (React 19 uniquement)
function ConditionalDisplay() {
  // `use` peut être appelé conditionnellement
  if (someCondition) {
    const { user } = use(UserContext);
    return <p>Utilisateur connecté : {user?.name}</p>;
  }
  return <p>Non connecté</p>;
}
```

*   **Règle :** `useContext` doit toujours être appelé au niveau supérieur d'un composant fonctionnel ou d'un hook personnalisé. `use` peut être appelé conditionnellement, mais uniquement dans les composants fonctionnels ou les hooks personnalisés. Pour les contextes potentiellement `undefined`, il est impératif de créer un hook personnalisé qui gère la vérification de nullité et lève une erreur explicite.

**4. Hooks Personnalisés pour le Contexte :**

C'est la pratique recommandée pour consommer des contextes typés.

```tsx
// Hook personnalisé pour ThemeContext
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme doit être utilisé à l\'intérieur d\'un ThemeProvider');
  }
  return context;
}

// Utilisation
function AnotherThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme}>
      Changer de thème : {theme}
    </button>
  );
}
```

*   **Règle :** Toujours créer un hook personnalisé pour chaque contexte afin d'encapsuler la logique de vérification de nullité et de fournir une interface typée et conviviale aux consommateurs.

### 7. Workflows communs et Exemples concrets du monde réel

Cette section présente des exemples concrets et typés de l'utilisation de l'API Context en React, en tenant compte des pratiques modernes et de React 19.

#### 7.1. Création d'un Contexte Thème Typé

Un cas d'usage classique de l'API Context est la gestion du thème (clair/sombre) d'une application. Cet exemple montre comment créer un contexte typé pour le thème, son fournisseur et un hook personnalisé pour sa consommation.

```tsx
// src/contexts/ThemeContext.tsx
import React, { createContext, useState, useMemo, useCallback, ReactNode } from 'react';

// 1. Définition du type de la valeur du contexte
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

// 2. Création du contexte avec une valeur par défaut 'undefined'
// Cela force les consommateurs à utiliser le hook personnalisé qui vérifie la présence du Provider.
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 3. Le composant ThemeProvider
// Il gère l'état du thème et fournit la valeur mémoïsée aux enfants.
interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Mémoïser la fonction toggleTheme pour éviter les re-créations inutiles
  const toggleTheme = useCallback(() => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  }, []);

  // Mémoïser l'objet de la valeur du contexte
  // La valeur ne change que si 'theme' ou 'toggleTheme' change.
  const contextValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext value={contextValue}>
      {children}
    </ThemeContext>
  );
}

// 4. Le hook personnalisé useTheme
// Il simplifie la consommation du contexte et assure la sécurité des types.
export function useTheme(): ThemeContextType {
  const context = React.useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme doit être utilisé à l\'intérieur d\'un ThemeProvider');
  }
  return context;
}

// Exemple d'utilisation dans App.tsx
// import { ThemeProvider } from './contexts/ThemeContext';
// function App() {
//   return (
//     <ThemeProvider>
//       <MyAppContent />
//     </ThemeProvider>
//   );
// }
```

**Explication :**

*   **`ThemeContextType`** : Définit la structure exacte de la valeur que le contexte fournira, incluant le thème actuel et une fonction pour le basculer.
*   **`createContext<ThemeContextType | undefined>(undefined)`** : Le contexte est initialisé avec `undefined`. Cela est crucial pour TypeScript, car cela indique que le contexte pourrait ne pas être défini si `useTheme` est appelé en dehors d'un `ThemeProvider`. C'est une pratique courante pour éviter de fournir une valeur par défaut "factice" qui ne serait jamais utilisée en production.

#### 7.2. Utilisation du Contexte avec `useContext` et `use` (React 19)

Une fois le contexte défini et fourni, les composants peuvent y accéder de différentes manières. Cet exemple illustre l'utilisation des hooks `useContext` et de la nouvelle API `use` de React 19.

```tsx
// src/components/ThemeSwitcher.tsx
import React from 'react';
import { useTheme } from '../contexts/ThemeContext'; // Importer le hook personnalisé

function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme(); // Utilisation du hook personnalisé

  return (
    <button
      onClick={toggleTheme}
      style={{
        backgroundColor: theme === 'light' ? '#fff' : '#333',
        color: theme === 'light' ? '#333' : '#fff',
        border: '1px solid #ccc',
        padding: '10px 20px',
        borderRadius: '5px',
        cursor: 'pointer',
      }}
    >
      Basculer vers le thème {theme === 'light' ? 'sombre' : 'clair'}
    </button>
  );
}

export default ThemeSwitcher;

// src/components/Greeting.tsx
import React, { use } from 'react'; // Importer 'use' de React 19
import { ThemeContext } from '../contexts/ThemeContext'; // Importer le contexte directement

interface GreetingProps {
  userName: string;
}

function Greeting({ userName }: GreetingProps) {
  // Utilisation de l'API 'use' de React 19 pour lire le contexte
  // 'use' peut être appelé conditionnellement, contrairement à useContext.
  const { theme } = use(ThemeContext);

  return (
    <h1 style={{ color: theme === 'light' ? 'black' : 'white' }}>
      Bonjour, {userName}! Votre thème actuel est : {theme}
    </h1>
  );
}

export default Greeting;

// src/App.tsx (utilisation des composants)
import React from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import ThemeSwitcher from './components/ThemeSwitcher';
import Greeting from './components/Greeting';

function App() {
  return (
    <ThemeProvider>
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-color)', // Utilisation de variables CSS pour le thème
        color: 'var(--text-color)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <style>{`
          body {
            margin: 0;
            font-family: sans-serif;
          }
          :root {
            --bg-color: #f0f0f0;
            --text-color: #333;
          }
          .dark {
            --bg-color: #333;
            --text-color: #f0f0f0;
          }
        `}</style>
        <Greeting userName="Alice" />
        <ThemeSwitcher />
      </div>
    </ThemeProvider>
  );
}

export default App;
```

**Explication :**

*   **`ThemeSwitcher`** : Utilise le hook personnalisé `useTheme` pour accéder à la valeur du contexte. C'est la méthode recommandée car elle est typée et gère l'erreur si le contexte n'est pas fourni.
*   **`Greeting`** : Démontre l'utilisation de l'API `use` de React 19. Notez que `use` prend directement l'objet contexte (`ThemeContext`) et peut être appelé dans des conditions, ce qui offre une flexibilité accrue par rapport à `useContext`.
*   **`App.tsx`** : Le `ThemeProvider` enveloppe l'ensemble de l'application, rendant le thème disponible à tous les composants enfants. L'utilisation de variables CSS est une bonne pratique pour appliquer le thème globalement.
#### 7.3. Optimisation des Performances avec `useMemo` et `useCallback`

L'optimisation des performances est cruciale lors de l'utilisation de l'API Context, car des re-rendus inutiles peuvent dégrader l'expérience utilisateur. Les hooks `useMemo` et `useCallback` sont des outils essentiels pour prévenir ces problèmes.

**Problématique :**
Lorsque la valeur passée au `value` prop d'un `Context.Provider` est un objet ou une fonction créée à chaque rendu du `Provider`, tous les composants consommateurs de ce contexte seront re-rendus, même si les propriétés internes de l'objet ou le comportement de la fonction n'ont pas changé. Cela est dû au fait que JavaScript considère deux objets ou fonctions comme différents s'ils n'ont pas la même référence en mémoire.

**Solution : `useMemo` pour les objets et `useCallback` pour les fonctions :**

*   **`useMemo`** : Mémoïse une valeur calculée. Il ne recalcule la valeur que si l'une de ses dépendances a changé. Il est idéal pour les objets de contexte.
*   **`useCallback`** : Mémoïse une fonction de rappel. Il ne recrée la fonction que si l'une de ses dépendances a changé. Il est essentiel pour les fonctions passées dans le contexte.

```tsx
// src/contexts/OptimizedAuthContext.tsx
import React, { createContext, useState, useMemo, useCallback, ReactNode } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  user: { id: string; name: string } | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);

  // Mémoïser la fonction login
  const login = useCallback(async (username: string, password: string) => {
    // Simuler un appel API
    return new Promise<void>(resolve => {
      setTimeout(() => {
        if (username === 'test' && password === 'password') {
          setIsAuthenticated(true);
          setUser({ id: 'user-123', name: username });
          resolve();
        } else {
          console.error('Login failed');
          // Gérer l'erreur de connexion
          resolve();
        }
      }, 500);
    });
  }, []); // Aucune dépendance externe, donc la fonction est stable

  // Mémoïser la fonction logout
  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
  }, []); // Aucune dépendance externe, donc la fonction est stable

  // Mémoïser l'objet de la valeur du contexte
  // L'objet ne sera recréé que si isAuthenticated, user, login ou logout changent.
  const contextValue = useMemo(() => ({
    isAuthenticated,
    user,
    login,
    logout,
  }), [isAuthenticated, user, login, logout]);

  return (
    <AuthContext value={contextValue}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextType {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
}

// src/App.tsx (utilisation)
import React from 'react';
import { AuthProvider, useAuth } from './contexts/OptimizedAuthContext';

function LoginForm() {
  const { login, isAuthenticated } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(username, password);
  };

  if (isAuthenticated) {
    return null; // Le formulaire disparaît après connexion
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nom d'utilisateur" />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" />
      <button type="submit">Se connecter</button>
    </form>
  );
}

function UserInfo() {
  const { user, logout, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <p>Non connecté</p>;
  }

  return (
    <div>
      <p>Bienvenue, {user.name}!</p>
      <button onClick={logout}>Déconnexion</button>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <div>
        <h1>Application d'Authentification</h1>
        <LoginForm />
        <UserInfo />
      </div>
    </AuthProvider>
  );
}

export default App;
```

**Explication :**

*   Les fonctions `login` et `logout` sont enveloppées dans `useCallback`. Comme elles n'ont pas de dépendances qui changent entre les rendus (ou que les dépendances sont stables), elles sont créées qu'une seule fois.
*   L'objet `contextValue` est enveloppé dans `useMemo`. Il ne sera recréé que si `isAuthenticated`, `user`, `login` ou `logout` changent. Étant donné que `login` et `logout` sont stables grâce à `useCallback`, l'objet `contextValue` ne changera que si `isAuthenticated` ou `user` changent, minimisant ainsi les re-rendus des consommateurs.
#### 7.4. Gestion de l'Authentification

La gestion de l'authentification est un cas d'usage parfait pour l'API Context, car l'état d'authentification (utilisateur connecté, jeton d'accès, rôles) doit être accessible à de nombreux composants à travers l'application. Cet exemple montre comment structurer un contexte d'authentification typé.

```tsx
// src/contexts/AuthContext.tsx
import React, { createContext, useState, useMemo, useCallback, ReactNode, useEffect } from 'react';

// 1. Définition du type de la valeur du contexte d'authentification
interface User {
  id: string;
  username: string;
  roles: string[];
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

// 2. Création du contexte avec une valeur par défaut 'undefined'
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 3. Le composant AuthProvider
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Pour gérer l'état de chargement initial

  // Simuler la vérification de session au chargement de l'application
  useEffect(() => {
    const checkSession = async () => {
      // Ici, on pourrait vérifier un token en localStorage ou faire un appel API
      // Pour l'exemple, on simule un délai
      await new Promise(resolve => setTimeout(resolve, 500));
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
      }
      setIsLoading(false);
    };
    checkSession();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    try {
      // Simuler un appel API de connexion
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (username === 'admin' && password === 'password') {
        const loggedInUser: User = { id: '1', username: 'admin', roles: ['admin', 'user'] };
        setUser(loggedInUser);
        setIsAuthenticated(true);
        localStorage.setItem('user', JSON.stringify(loggedInUser));
      } else {
        throw new Error('Identifiants incorrects');
      }
    } catch (error) {
      console.error('Erreur de connexion:', error);
      setUser(null);
      setIsAuthenticated(false);
      throw error; // Propager l'erreur pour que le composant appelant puisse la gérer
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setIsLoading(true);
    // Simuler un appel API de déconnexion
    new Promise(resolve => setTimeout(resolve, 300)).then(() => {
      setUser(null);
      setIsAuthenticated(false);
      localStorage.removeItem('user');
      setIsLoading(false);
    });
  }, []);

  const contextValue = useMemo(() => ({
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  }), [user, isAuthenticated, isLoading, login, logout]);

  return (
    <AuthContext value={contextValue}>
      {children}
    </AuthContext>
  );
}

// 4. Le hook personnalisé useAuth
export function useAuth(): AuthContextType {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
}

// src/components/AuthStatus.tsx
import React from 'react';
import { useAuth } from '../contexts/AuthContext';

function AuthStatus() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return <p>Chargement de l'état d'authentification...</p>;
  }

  if (isAuthenticated && user) {
    return (
      <div>
        <p>Connecté en tant que: {user.username} (Rôles: {user.roles.join(', ')})</p>
        <button onClick={logout}>Déconnexion</button>
      </div>
    );
  }

  return <p>Non connecté</p>;
}

export default AuthStatus;

// src/components/LoginForm.tsx
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { login, isAuthenticated, isLoading } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion');
    }
  };

  if (isAuthenticated) {
    return null; // Ne pas afficher le formulaire si déjà connecté
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Connexion</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <div>
        <label htmlFor="username">Nom d'utilisateur:</label>
        <input
          type="text"
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={isLoading}
        />
      </div>
      <div>
        <label htmlFor="password">Mot de passe:</label>
        <input
          type="password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isLoading}
        />
      </div>
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Connexion en cours...' : 'Se connecter'}
      </button>
    </form>
  );
}

export default LoginForm;

// src/App.tsx (utilisation)
import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import AuthStatus from './components/AuthStatus';
import LoginForm from './components/LoginForm';

function App() {
  return (
    <AuthProvider>
      <div style={{
        fontFamily: 'sans-serif',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        alignItems: 'center',
      }}>
        <h1>Application d'Authentification</h1>
        <AuthStatus />
        <LoginForm />
      </div>
    </AuthProvider>
  );
}

export default App;
```

**Explication :**

*   **`AuthContextType`** : Définit l'interface complète de la valeur du contexte, incluant l'utilisateur, l'état d'authentification, un indicateur de chargement, et les fonctions `login` et `logout`.
*   **`AuthProvider`** : Gère l'état d'authentification (`user`, `isAuthenticated`, `isLoading`). Il utilise `useEffect` pour vérifier une session existante au montage et `useCallback` pour mémoïser les fonctions `login` et `logout`. L'objet `contextValue` est mémoïsé avec `useMemo`.
*   **`useAuth`** : Le hook personnalisé pour consommer le contexte, assurant la sécurité des types et gérant l'erreur si le `Provider` est manquant.
*   **`AuthStatus` et `LoginForm`** : Des exemples de composants qui utilisent le hook `useAuth` pour afficher l'état d'authentification et permettre la connexion/déconnexion. Ils gèrent les états de chargement et les erreurs de manière appropriée.

### 8. Bonnes pratiques (Best practices)

L'utilisation efficace de l'API Context, surtout avec TypeScript et les versions modernes de React, repose sur l'adhésion à un ensemble de bonnes pratiques. Celles-ci visent à améliorer la performance, la maintenabilité et la robustesse du code.

*   **Typage Strict des Contextes :** Toujours définir des interfaces ou des types pour la valeur du contexte. Utiliser `createContext<Type | undefined>(undefined)` pour les contextes qui n'ont pas de valeur par défaut significative et qui seront toujours fournis par un `Provider`.

*   **Hooks Personnalisés pour la Consommation :** Créer un hook personnalisé (`useMonContexte`) pour chaque contexte. Ce hook doit encapsuler la logique de `useContext` et inclure une vérification de l'existence du `Provider` (par exemple, en levant une erreur si le contexte est `undefined`). Cela garantit la sécurité des types et une meilleure expérience développeur.

*   **Mémoïsation de la Valeur du Contexte :** Utiliser `useMemo` pour l'objet de la valeur du contexte et `useCallback` pour les fonctions incluses dans cette valeur. Cela empêche les re-rendus inutiles des composants consommateurs lorsque la référence de l'objet ou de la fonction change sans que ses dépendances n'aient été modifiées.

*   **Granularité des Contextes :** Éviter les "contextes géants" qui contiennent trop de données non liées. Diviser l'état global en plusieurs contextes plus petits et spécifiques à un domaine (par exemple, `AuthContext`, `ThemeContext`, `SettingsContext`). Cela réduit l'impact des changements de contexte sur les re-rendus des composants.

*   **Positionnement Stratégique des Providers :** Placer les `Provider` aussi bas que possible dans l'arbre de composants, tout en garantissant que tous les consommateurs nécessaires sont enveloppés. Cela limite la portée du contexte et minimise les re-rendus des parties de l'application qui n'ont pas besoin de ces données.

*   **Éviter le Contexte pour l'État Fréquemment Mis à Jour :** L'API Context n'est pas optimisée pour la gestion d'un état qui change très fréquemment (par exemple, les entrées de formulaire, les animations). Pour ces cas, `useState`, `useReducer` ou des bibliothèques de gestion d'état dédiées (comme Zustand, Jotai, Recoil) sont plus appropriées.

*   **Considérer les Selecteurs de Contexte (pour les cas avancés) :** Pour des scénarios où un contexte est grand et que les consommateurs n'ont besoin que d'une petite partie de sa valeur, des bibliothèques comme `use-context-selector` peuvent être utilisées. Elles permettent aux composants de s'abonner uniquement aux parties spécifiques du contexte dont ils dépendent, réduisant ainsi les re-rendus.

*   **Documentation Claire :** Documenter clairement l'objectif de chaque contexte, les types de données qu'il gère et les fonctions qu'il expose. Cela est particulièrement important dans les grandes équipes ou pour les projets à long terme.

### 9. Erreurs courantes à éviter (Common mistakes)

L'API Context, bien que puissante, peut être source d'erreurs si elle n'est pas utilisée correctement, surtout en combinaison avec TypeScript. Voici une liste des erreurs courantes à éviter :

*   **Oublier de Mémoïser la Valeur du Provider :** C'est l'erreur de performance la plus fréquente. Si l'objet `value` passé au `Provider` n'est pas mémoïsé avec `useMemo` (et les fonctions avec `useCallback`), un nouvel objet sera créé à chaque rendu du `Provider`. Cela forcera tous les composants consommateurs à re-rendre, même si les données sous-jacentes n'ont pas changé, entraînant des performances médiocres.

*   **Utiliser un Contexte pour un État Fréquemment Mis à Jour :** L'API Context n'est pas conçue pour gérer des mises à jour à haute fréquence. Chaque mise à jour du contexte entraîne un re-rendu de tous les consommateurs. Pour des états locaux ou des données qui changent très souvent (comme les entrées de formulaire), `useState`, `useReducer` ou des bibliothèques de gestion d'état dédiées sont plus appropriés.

*   **Créer un "God Context" (Contexte Géant) :** Mettre toutes les données globales de l'application dans un seul contexte monolithique. Cela rend le contexte difficile à maintenir, augmente la probabilité de re-rendus inutiles (car un changement dans une petite partie du contexte re-rendra tous les consommateurs) et rend le code moins modulaire.

*   **Ne Pas Utiliser de Hook Personnalisé pour la Consommation :** Accéder directement au contexte via `useContext(MonContext)` sans encapsuler la logique de vérification de `undefined`. Cela rend le code moins lisible, moins réutilisable et peut entraîner des erreurs d'exécution si le contexte n'est pas fourni.

*   **Ignorer le Typage TypeScript :** Ne pas définir d'interface pour la valeur du contexte ou utiliser `any`. Cela annule les avantages de TypeScript en termes de sécurité des types, d'autocomplétion et de détection précoce des erreurs.

*   **Fournir une Valeur par Défaut Inappropriée :** Utiliser une valeur par défaut factice ou incomplète pour `createContext` alors que le contexte est censé être toujours fourni par un `Provider`. Il est préférable d'utiliser `undefined` et de gérer la vérification dans un hook personnalisé.

*   **Placer le Provider Trop Bas ou Trop Haut :** Placer le `Provider` trop bas peut empêcher certains composants d'accéder au contexte. Le placer trop haut (par exemple, à la racine de l'application pour un contexte qui n'est utilisé que dans une petite section) peut entraîner des re-rendus inutiles de grandes parties de l'application.

*   **Modifier Directement l'État du Contexte :** Le contexte doit fournir des fonctions pour modifier l'état, plutôt que d'exposer directement les setters d'état. Cela garantit que les modifications sont contrôlées et que la logique métier reste encapsulée dans le `Provider`.

### 10. Techniques avancées

Au-delà des usages de base, l'API Context, combinée à d'autres fonctionnalités de React et de l'écosystème, permet des techniques avancées pour des scénarios plus complexes.

**1. Combinaison de Context avec `useReducer` :**

Pour gérer des états de contexte plus complexes avec des logiques de transition bien définies, l'API Context peut être efficacement combinée avec le hook `useReducer`. Cela centralise la logique de mise à jour de l'état et la rend plus prévisible et testable.

```tsx
// src/contexts/TodoContext.tsx
import React, { createContext, useReducer, useMemo, useCallback, ReactNode } from 'react';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

interface TodoState {
  todos: Todo[];
}

type TodoAction =
  | { type: 'ADD_TODO'; payload: string }
  | { type: 'TOGGLE_TODO'; payload: string }
  | { type: 'REMOVE_TODO'; payload: string };

const todoReducer = (state: TodoState, action: TodoAction): TodoState => {
  switch (action.type) {
    case 'ADD_TODO':
      return {
        todos: [...state.todos, { id: Date.now().toString(), text: action.payload, completed: false }],
      };
    case 'TOGGLE_TODO':
      return {
        todos: state.todos.map(todo =>
          todo.id === action.payload ? { ...todo, completed: !todo.completed } : todo
        ),
      };
    case 'REMOVE_TODO':
      return {
        todos: state.todos.filter(todo => todo.id !== action.payload),
      };
    default:
      return state;
  }
};

interface TodoContextType {
  state: TodoState;
  dispatch: React.Dispatch<TodoAction>;
}

const TodoContext = createContext<TodoContextType | undefined>(undefined);

interface TodoProviderProps {
  children: ReactNode;
}

export function TodoProvider({ children }: TodoProviderProps) {
  const [state, dispatch] = useReducer(todoReducer, { todos: [] });

  const contextValue = useMemo(() => ({ state, dispatch }), [state, dispatch]);

  return (
    <TodoContext value={contextValue}>
      {children}
    </TodoContext>
  );
}

export function useTodo(): TodoContextType {
  const context = React.useContext(TodoContext);
  if (context === undefined) {
    throw new Error('useTodo doit être utilisé à l\'intérieur d\'un TodoProvider');
  }
  return context;
}

// src/components/TodoList.tsx
import React, { useState } from 'react';
import { useTodo } from '../contexts/TodoContext';

function TodoList() {
  const { state, dispatch } = useTodo();
  const [newTodoText, setNewTodoText] = useState('');

  const handleAddTodo = () => {
    if (newTodoText.trim()) {
      dispatch({ type: 'ADD_TODO', payload: newTodoText });
      setNewTodoText('');
    }
  };

  return (
    <div>
      <input
        type="text"
        value={newTodoText}
        onChange={(e) => setNewTodoText(e.target.value)}
        placeholder="Ajouter une nouvelle tâche"
      />
      <button onClick={handleAddTodo}>Ajouter</button>
      <ul>
        {state.todos.map(todo => (
          <li key={todo.id} style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}>
            {todo.text}
            <button onClick={() => dispatch({ type: 'TOGGLE_TODO', payload: todo.id })}>
              {todo.completed ? 'Défaire' : 'Terminer'}
            </button>
            <button onClick={() => dispatch({ type: 'REMOVE_TODO', payload: todo.id })}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TodoList;

// src/App.tsx
import React from 'react';
import { TodoProvider } from './contexts/TodoContext';
import TodoList from './components/TodoList';

function App() {
  return (
    <TodoProvider>
      <h1>Ma Liste de Tâches</h1>
      <TodoList />
    </TodoProvider>
  );
}

export default App;
```

**2. Utilisation de `use-context-selector` pour des Re-rendus Granulaires :**

Dans les cas où un contexte contient un grand objet d'état et que les composants consommateurs n'ont besoin que de petites parties de cet état, `use-context-selector` (une bibliothèque tierce) peut aider à optimiser les re-rendus. Il permet aux composants de s'abonner uniquement aux parties spécifiques du contexte dont ils dépendent, évitant ainsi les re-rendus lorsque d'autres parties du contexte changent.

```tsx
// Exemple conceptuel avec use-context-selector
// (Nécessite l'installation de la bibliothèque: npm install use-context-selector)

import { createContext, useContextSelector } from 'use-context-selector';

interface ComplexAppState {
  user: { name: string; id: string } | null;
  theme: 'light' | 'dark';
  notifications: number;
  settings: { sound: boolean; language: string };
}

const AppContext = createContext<ComplexAppState | undefined>(undefined);

// Provider (similaire à un Provider React standard)
function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ComplexAppState>({
    user: { name: 'Alice', id: '1' },
    theme: 'light',
    notifications: 5,
    settings: { sound: true, language: 'fr' },
  });

  // ... logique de mise à jour de l'état ...

  const contextValue = useMemo(() => state, [state]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

// Composant qui ne se re-rend que si 'user.name' change
function UserNameDisplay() {
  const userName = useContextSelector(AppContext, state => state?.user?.name);
  return <p>Nom d'utilisateur: {userName}</p>;
}

// Composant qui ne se re-rend que si 'notifications' change
function NotificationCount() {
  const count = useContextSelector(AppContext, state => state?.notifications);
  return <p>Notifications: {count}</p>;
}
```

**3. Server Components et Context (React 19) :**

Avec React 19 et l'avènement des Server Components, l'interaction avec l'API Context évolue. Les Server Components peuvent lire les contextes, mais il est important de noter que les contextes ne sont pas réactifs dans les Server Components de la même manière que dans les Client Components. Les valeurs de contexte sont lues une seule fois lors du rendu initial sur le serveur. Pour les interactions dynamiques côté client, les Client Components continueront d'utiliser les mécanismes de contexte traditionnels.

L'API `use` de React 19 est particulièrement pertinente ici, car elle permet de lire des contextes (et d'autres ressources) de manière synchrone dans les Server Components, facilitant l'accès aux données sans passer par les props.

```tsx
// Exemple conceptuel de Server Component utilisant 'use'
// (Ceci est une simplification, l'environnement réel des Server Components est plus complexe)

// Supposons que ThemeContext est défini dans un fichier partagé
// et peut être importé par les Server Components.
import { use } from 'react';
import { ThemeContext } from './ThemeContext'; // Un contexte partagé

async function ServerPage() {
  // 'use' peut être utilisé dans un Server Component pour lire un contexte
  // La valeur sera celle du contexte au moment du rendu du serveur.
  const { theme } = use(ThemeContext);

  return (
    <div style={{ backgroundColor: theme === 'dark' ? 'black' : 'white', color: theme === 'dark' ? 'white' : 'black' }}>
      <h1>Bienvenue sur la page serveur!</h1>
      <p>Le thème actuel est: {theme}</p>
      {/* D'autres Client Components peuvent être imbriqués ici */}
    </div>
  );
}
```

Cette approche permet de pré-rendre des parties de l'UI avec des données contextuelles sur le serveur, améliorant ainsi les performances initiales et le SEO.

### 11. Considérations d'accessibilité, de performance et de sécurité

L'intégration de l'API Context dans une application React moderne doit prendre en compte des aspects cruciaux tels que la performance, l'accessibilité et la sécurité pour garantir une expérience utilisateur optimale et un système robuste.

#### 11.1. Performance

Les considérations de performance sont primordiales avec l'API Context, car une mauvaise implémentation peut entraîner des re-rendus excessifs et une dégradation des performances de l'application.

*   **Mémoïsation systématique :** Comme mentionné précédemment, l'utilisation de `useMemo` pour l'objet de valeur du contexte et de `useCallback` pour les fonctions est la pierre angulaire de l'optimisation des performances. Cela garantit que les consommateurs ne se re-rendent que lorsque les données qu'ils utilisent changent réellement.
*   **Granularité des contextes :** Éviter les contextes monolithiques. En divisant l'état global en contextes plus petits et thématiques, un changement dans un contexte n'affectera qu'un sous-ensemble de composants, réduisant ainsi le nombre total de re-rendus.
*   **Positionnement des Providers :** Placer les `Provider` aussi bas que possible dans l'arbre de composants. Un `Provider` placé trop haut peut forcer un re-rendu de branches entières de l'arbre qui n'ont pas besoin de la valeur du contexte.
*   **Éviter les mises à jour fréquentes :** L'API Context n'est pas un substitut aux solutions de gestion d'état locales (`useState`, `useReducer`) ou aux bibliothèques optimisées pour les mises à jour à haute fréquence. Utiliser le contexte pour des données qui changent rarement ou qui sont globales à l'application.
*   **Utilisation de `use-context-selector` (si nécessaire) :** Pour les contextes complexes où les consommateurs n'ont besoin que de parties spécifiques de l'état, des bibliothèques comme `use-context-selector` peuvent fournir une optimisation plus fine en permettant aux composants de s'abonner uniquement aux sélecteurs pertinents, évitant ainsi les re-rendus inutiles.
*   **React DevTools :** Utiliser les React DevTools pour profiler les re-rendus et identifier les goulots d'étranglement liés à l'API Context. Cela permet de visualiser quels composants se re-rendent et pourquoi.

#### 11.2. Accessibilité

L'API Context elle-même n'a pas d'impact direct sur l'accessibilité au niveau du DOM ou de l'interface utilisateur. Cependant, la manière dont les données de contexte sont utilisées pour construire l'interface peut avoir des implications importantes.

*   **Gestion du focus :** Si le contexte gère l'état d'éléments interactifs (par exemple, un menu déroulant, une modale), s'assurer que le focus est correctement géré pour les utilisateurs naviguant au clavier ou avec des lecteurs d'écran. Cela inclut le déplacement du focus vers l'élément pertinent lors de l'ouverture/fermeture et le maintien de l'ordre de tabulation.
*   **Attributs ARIA :** Utiliser les attributs ARIA (`aria-live`, `aria-labelledby`, `role`, etc.) de manière appropriée pour communiquer l'état et la sémantique des composants aux technologies d'assistance. Par exemple, un contexte de notification pourrait déclencher des mises à jour dans une région `aria-live`.
*   **Contraste des couleurs et tailles de police :** Si le contexte gère le thème (clair/sombre), s'assurer que les thèmes respectent les directives d'accessibilité en matière de contraste des couleurs et de lisibilité des polices.
*   **Tests d'accessibilité :** Intégrer des tests d'accessibilité (manuels et automatisés) dans le workflow de développement pour valider que les changements de contexte n'introduisent pas de régressions d'accessibilité.

#### 11.3. Sécurité

L'API Context n'est pas intrinsèquement une faille de sécurité, mais la nature des données qu'elle gère et la manière dont elles sont traitées peuvent avoir des implications en matière de sécurité.

*   **Données sensibles :** Ne jamais stocker de données sensibles (mots de passe, jetons d'authentification non chiffrés, informations personnelles identifiables) directement dans le contexte côté client. Si des jetons sont nécessaires, ils doivent être gérés de manière sécurisée (par exemple, via des cookies HTTP-only) et le contexte ne devrait exposer que les informations nécessaires pour l'interface utilisateur (par exemple, `isAuthenticated: true`).
*   **Validation des données :** Si le contexte reçoit des données de sources externes (par exemple, API), s'assurer que ces données sont validées et nettoyées avant d'être utilisées pour prévenir les attaques par injection (par exemple, XSS). Bien que le contexte ne soit pas le lieu principal de la validation, il est le point de distribution de ces données.
*   **Autorisation et rôles :** Si le contexte fournit des informations sur les rôles ou les permissions de l'utilisateur, ces informations doivent être utilisées uniquement pour des décisions d'affichage côté client. Les vérifications d'autorisation critiques doivent toujours être effectuées côté serveur.
*   **Éviter l'exposition de fonctions dangereuses :** Le contexte ne devrait pas exposer de fonctions qui pourraient être utilisées de manière abusive par des composants malveillants ou non intentionnels. Les fonctions exposées doivent être limitées aux actions nécessaires pour interagir avec l'état du contexte de manière contrôlée.

### 12. Recommandations de production

Pour les applications en production, l'utilisation de l'API Context avec TypeScript doit suivre des directives strictes pour garantir la stabilité, la performance et la maintenabilité à long terme.

*   **Audit de Performance Régulier :** Utiliser des outils de profilage (comme React DevTools) pour surveiller l'impact des contextes sur les performances de l'application. Identifier et optimiser les re-rendus inutiles causés par des changements de contexte non mémoïsés ou des contextes trop larges.

*   **Tests Unitaires et d'Intégration :** Tester rigoureusement les `Provider` et les hooks personnalisés de contexte. S'assurer que les valeurs sont correctement fournies, que les fonctions de mise à jour fonctionnent comme prévu et que les erreurs sont gérées (par exemple, l'appel d'un hook de contexte sans `Provider`).

*   **Documentation Interne :** Maintenir une documentation claire et à jour pour chaque contexte, décrivant son objectif, les types de données qu'il gère, les fonctions qu'il expose et les dépendances. Cela est essentiel pour l'onboarding des nouveaux développeurs et la maintenance continue.

*   **Gestion des Erreurs Robuste :** Implémenter des mécanismes de gestion des erreurs pour les contextes, notamment en utilisant des `Error Boundaries` autour des composants qui consomment des contextes critiques. Cela permet de gracefully gérer les erreurs qui pourraient survenir si un contexte n'est pas correctement fourni ou si ses données sont corrompues.

*   **Stratégie de Chargement des Données :** Pour les contextes qui dépendent de données asynchrones (par exemple, données utilisateur chargées depuis une API), implémenter une stratégie de chargement claire, incluant des états de chargement (`isLoading`), d'erreur (`isError`) et de données (`data`). Le contexte doit exposer ces états pour que les composants consommateurs puissent afficher des indicateurs de chargement ou des messages d'erreur appropriés.

*   **Sécurité des Données :** S'assurer que les données sensibles ne sont jamais exposées via le contexte côté client. Toutes les vérifications d'autorisation et d'authentification critiques doivent être effectuées côté serveur. Le contexte ne doit distribuer que les informations nécessaires à l'interface utilisateur, après que les contrôles de sécurité aient été passés.

*   **Mises à Jour et Compatibilité :** Rester informé des mises à jour de React et de TypeScript, notamment des changements concernant l'API Context (comme l'introduction de l'API `use` dans React 19). Planifier les migrations et les mises à niveau pour maintenir la compatibilité et bénéficier des dernières optimisations et fonctionnalités.

### 13. Références officielles

*   [React Dev - Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context)
*   [React Dev - `createContext`](https://react.dev/reference/react/createContext)
*   [React Dev - `useContext`](https://react.dev/reference/react/useContext)
*   [React Dev - `use` (React 19)](https://react.dev/reference/react/use)
*   [React Dev - React v19 Blog Post](https://react.dev/blog/2024/12/05/react-19)
*   [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
*   [React TypeScript Cheatsheet - Context](https://react-typescript-cheatsheet.netlify.app/docs/basic/getting-started/context)