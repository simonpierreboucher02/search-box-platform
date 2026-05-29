# React
## React Architecture and Mental Model

Comprendre l'architecture interne et le modèle mental de React est indispensable pour concevoir des applications performantes, scalables et exemptes de bugs. Contrairement aux frameworks traditionnels basés sur l'observation des mutations d'objets, React fonctionne sur un paradigme de **re-rendu constant et de synchronisation d'état** [1].

Cette documentation explore en profondeur l'architecture de React, de la structure de ses composants à son modèle mental unifié, en passant par la transition majeure de React 19 qui redéfinit la frontière entre le serveur et le client.

---

### 1. Le Modèle Mental Fondamental de React

Le modèle mental de React repose sur la certitude que l'interface utilisateur n'est pas un ensemble d'éléments persistants que l'on manipule, mais une **projection visuelle de l'état à un instant T** [1].

#### La Pureté du Rendu
Dans ce modèle mental, les fonctions de composants React doivent être traitées comme des **fonctions pures** [2]. Pour les mêmes entrées (`props`, `state`, `context`), un composant doit toujours retourner le même JSX. 

> **Règle d'or : Pas d'effets de bord pendant le rendu**
> Modifier une variable globale, effectuer une requête réseau ou modifier directement le DOM réel au cours de l'exécution de la fonction de rendu viole le principe de pureté et brise la prévisibilité de l'interface, particulièrement sous le moteur de rendu concurrent de React [3].

#### L'Immutabilité de l'État
Pour savoir si l'interface doit être mise à jour, React s'appuie sur la comparaison par référence de ses états. Modifier directement un objet ou un tableau de l'état (`state.user.name = 'Alice'`) ne change pas sa référence mémoire. React ne détectera pas le changement et ne déclenchera pas de re-rendu. L'état doit donc toujours être traité comme **immutable** [2].

```js
// ❌ Mauvaise pratique (Mutation directe)
user.name = 'Alice';
setUser(user); // Pas de re-rendu !

//  Bonne pratique (Immutabilité)
setUser({ ...user, name: 'Alice' }); // Nouvelle référence, re-rendu garanti !
```

---

### 2. L'Architecture en Couches de React

L'architecture de React est modulaire et divisée en plusieurs paquets distincts ayant chacun une responsabilité bien définie. Cette séparation permet à React de fonctionner sur le Web, sur mobile (React Native), ou même dans des environnements de réalité virtuelle.

```
+--------------------------------------------------------+
|                      React Core                        |
|  (Gestion des composants, hooks, réconciliation, etc.)  |
+--------------------------------------------------------+
                           |
                           v
+--------------------------------------------------------+
|                   React Reconciler                     |
|      (Calcul des différences d'arbres - Fiber)         |
+--------------------------------------------------------+
                           |
         +-----------------+-----------------+
         |                                   |
         v                                   v
+------------------+               +------------------+
|    React DOM     |               |   React Native   |
| (Rendu Web, DOM) |               | (Rendu Mobile)   |
+------------------+               +------------------+
```

1.  **React Core :** Contient uniquement les API nécessaires pour définir des composants, telles que `Component`, `useState`, `useEffect`, et la nouvelle API `use` [4]. Il est agnostique de la plateforme de rendu.
2.  **React Reconciler (Fiber) :** C'est le moteur de calcul de React. Il gère l'arbre de composants, planifie le travail (scheduling) et calcule les différences (diffing) entre l'ancien et le nouvel arbre d'éléments [5].
3.  **React Renderers (React DOM, React Native, etc.) :** Reçoivent les instructions du Reconciler et appliquent les modifications physiques sur la plateforme cible (mise à jour des nœuds DOM pour le web, instanciation de vues natives pour iOS/Android).

---

### 3. Les Trois Phases du Cycle de Vie Architectural

Lorsqu'un changement d'état survient, React exécute un pipeline en trois phases pour mettre à jour l'écran [3] :

| Phase | Description | Caractéristiques |
| :--- | :--- | :--- |
| **1. Trigger (Déclenchement)** | Un événement utilisateur ou une action asynchrone modifie l'état d'un composant, demandant à React de recalculer la vue. | Peut être planifié avec différentes priorités (Lanes) [3]. |
| **2. Render (Calcul)** | React appelle les fonctions des composants concernés pour générer le nouvel arbre d'éléments JSX, puis effectue la réconciliation (diffing) avec l'arbre précédent. | Phase pure, sans effets de bord. Peut être interrompue ou suspendue en mode concurrent [3]. |
| **3. Commit (Application)** | React applique les modifications calculées au DOM réel via le Renderer. | Phase synchrone et ininterruptible pour éviter les flashs visuels. Les effets de bord (`useEffect`) sont planifiés ici. |

---

### 4. Le Nouveau Modèle Mental de React 19 : L'Unification Serveur-Client

Avec React 19, l'architecture s'étend pour englober le serveur de manière native grâce aux **React Server Components (RSC)** [4]. Le modèle mental traditionnel "tout s'exécute sur le client" est remplacé par un modèle hybride.

```
[ Serveur (CI / Web Server) ]                [ Client (Navigateur) ]
+----------------------------+              +------------------------+
|  Server Components (RSC)   |              |   Client Components    |
|  - Accès direct DB/FS      | --(JSON)---> |   - État interactif    |
|  - Pas de JS envoyé au nav |              |   - API Navigateur     |
+----------------------------+              +------------------------+
```

*   **Server Components (par défaut) :** S'exécutent exclusivement sur le serveur. Ils peuvent lire directement le système de fichiers, interroger des bases de données et ne consomment aucun octet de JavaScript sur le client [6]. Ils sont parfaits pour le contenu statique ou les données initiales de la page.
*   **Client Components (déclarés avec `"use client"`) :** S'exécutent sur le serveur pour le rendu initial (SSR) puis s'hydratent sur le client pour offrir une interactivité complète (gestion d'état, événements, accès aux API du navigateur) [6].

Ce modèle hybride permet de réduire considérablement la taille des bundles JavaScript envoyés au navigateur tout en préservant une expérience utilisateur fluide et interactive.

---

### 5. Recommandations d'Architecture pour l'Entreprise

Pour concevoir des applications robustes à grande échelle, appliquez ces principes architecturaux :

1.  **Architecture "Screaming" :** Organisez vos fichiers par domaine fonctionnel (ex: `features/billing/`, `features/auth/`) plutôt que par type technique (`components/`, `hooks/`). Cela facilite la colocalisation du code et réduit le couplage.
2.  **Séparation stricte du Serveur et du Client :** Gardez les composants serveurs aussi haut que possible dans l'arbre pour maximiser les performances de chargement de données, et descendez les composants clients uniquement là où l'interactivité (état, événements) est requise.
3.  **Composants Purs et Custom Hooks :** Ne surchargez pas vos composants de logique métier. Déportez toute logique de gestion d'état complexe ou d'appels API dans des custom hooks dédiés.

---

### 6. Références

*   [1] [Le modèle mental de React - Documentation officielle](https://react.dev/learn/thinking-in-react)
*   [2] [Garder les composants purs](https://react.dev/learn/keeping-components-pure)
*   [3] [Rendu concurrent et cycle de rendu](https://react.dev/blog/2022/03/29/react-v18)
*   [4] [Nouveautés de React 19](https://react.dev/blog/2024/12/05/react-19)
*   [5] [Architecture React Fiber et Reconciler](https://github.com/acdlite/react-fiber-architecture)
*   [6] [Comprendre les React Server Components](https://react.dev/reference/rsc/server-components)
