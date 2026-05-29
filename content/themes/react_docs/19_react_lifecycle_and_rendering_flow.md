# React
## React Lifecycle and Rendering Flow

Comprendre le flux de rendu et le cycle de vie conceptuel de React est indispensable pour écrire des applications performantes et éviter des bugs complexes liés à la désynchronisation de l'état. Contrairement aux anciens composants de classes basés sur des étapes physiques, les composants fonctionnels modernes de React fonctionnent sur un modèle de **synchronisation continue de l'interface avec l'état** [1].

Cette documentation explore en détail le pipeline de rendu de React, la distinction entre le montage, la mise à jour et le démontage, et comment le moteur de rendu concurrent de **React 18 et 19** optimise ce flux grâce à la planification par priorités (Lanes) [2] [3].

---

### 1. Le Flux de Rendu : "Render" vs "Commit"

Chaque mise à jour d'interface utilisateur dans React suit un processus rigoureux divisé en trois phases distinctes [1] :

```
[ Événement Utilisateur / Changement d'État ]
                     |
                     v
+-------------------------------------------+
|          Phase 1: TRIGGER (Déclenchement) |
|  - L'état change via useState/useReducer  |
|  - React planifie un travail de rendu     |
+-------------------------------------------+
                     |
                     v
+-------------------------------------------+
|          Phase 2: RENDER (Calcul)         |  <--- Pure, interruptible, asynchrone
|  - Appels des fonctions de composants     |       Calcule le nouvel arbre en mémoire
|  - Algorithme de réconciliation (Fiber)   |
+-------------------------------------------+
                     |
                     v
+-------------------------------------------+
|          Phase 3: COMMIT (Application)    |  <--- Synchrone, ininterruptible
|  - Application des changements au DOM     |       Modifie physiquement le DOM réel
|  - Exécution des effets (useEffect)       |
+-------------------------------------------+
```

#### Phase 1 : Trigger (Déclenchement)
C'est le point de départ. Un re-rendu est demandé soit lors du chargement initial de l'application (montage), soit suite à une modification d'état (`useState`, `useReducer`, ou changement de valeur de contexte) [1].

#### Phase 2 : Render (Calcul)
React appelle les fonctions de vos composants pour déterminer ce qui doit être affiché à l'écran.
*   **Pureté absolue :** Cette phase doit être totalement pure. Les fonctions de composants ne doivent pas modifier l'état d'autres composants, interagir avec le DOM réel ou exécuter des requêtes réseau [4].
*   **Rendu Concurrent :** Depuis React 18, cette phase peut être mise en pause, annulée ou planifiée en tâche de fond par React pour donner la priorité à des tâches plus critiques (comme la saisie clavier de l'utilisateur) [3].

#### Phase 3 : Commit (Application)
React applique physiquement les modifications calculées au DOM réel.
*   **Synchronisme :** Cette phase est strictement synchrone et ininterruptible pour garantir que l'utilisateur ne voie jamais une interface partiellement mise à jour.
*   **Effets :** Les Hooks `useLayoutEffect` s'exécutent de manière synchrone immédiatement après la mise à jour du DOM mais avant que le navigateur ne dessine l'écran. Les Hooks `useEffect` standards s'exécutent de manière asynchrone après le dessin de l'écran [5].

---

### 2. Montage, Mise à jour et Démontage

Dans les composants fonctionnels, nous ne pensons plus en termes de méthodes physiques de cycle de vie (`componentDidMount`, etc.), mais en termes de présence du composant dans l'arbre.

```
+------------------+         +------------------+         +------------------+
|     MONTAGE      |  ---->  |   MISE À JOUR    |  ---->  |    DÉMONTAGE     |
| (Premier Rendu)  |         | (Re-rendus d'état|         | (Retrait de      |
|                  |         |  ou de props)    |         |  l'arbre DOM)    |
+------------------+         +------------------+         +------------------+
```

1.  **Montage (Mounting) :** Le composant est inséré pour la première fois dans l'arbre de composants. React exécute la fonction, applique le JSX au DOM réel, puis déclenche les effets de bord (`useEffect`).
2.  **Mise à jour (Updating) :** L'état ou les props du composant changent. React ré-exécute la fonction pour obtenir le nouveau JSX, calcule les différences (diffing) avec l'ancien JSX, applique les modifications minimales au DOM, nettoie l'ancien effet puis exécute le nouvel effet.
3.  **Démontage (Unmounting) :** Le composant est retiré de l'arbre. React exécute la fonction de nettoyage (cleanup) de l'effet pour libérer les ressources (mémoire, abonnements, écouteurs d'événements).

---

### 3. Le Rendu Concurrent et la Gestion des Priorités (Lanes)

Pour garantir une réactivité maximale de l'interface utilisateur, même sur des appareils peu puissants ou lors de traitements lourds, React utilise un système de planification basé sur des **Lanes (Couloirs de priorité)** [3].

Chaque mise à jour d'état se voit attribuer un niveau de priorité spécifique :

| Priorité | Description | Exemple d'usage |
| :--- | :--- | :--- |
| **Priorité Immédiate** | Tâches qui doivent s'exécuter de manière synchrone pour éviter tout sentiment de blocage. | Saisie clavier de l'utilisateur, clics sur des boutons interactifs. |
| **Priorité Normale** | Mises à jour d'interface utilisateur classiques qui tolèrent un léger délai de calcul. | Affichage d'une liste de résultats, chargement de données initiales. |
| **Priorité Basse (Transitions)** | Mises à jour lourdes qui peuvent être calculées en tâche de fond sans bloquer l'interface. | Changement d'onglet complet, filtres complexes sur de grands tableaux (gérés avec `useTransition`). |

Grâce à ce système, si l'utilisateur saisit du texte dans un champ de recherche alors qu'un grand tableau est en cours de filtrage en tâche de fond (priorité basse), React interrompt immédiatement le rendu du tableau pour traiter la saisie clavier (priorité immédiate), garantissant une fluidité parfaite [3].

---

### 4. Améliorations de React 19 sur le Flux de Rendu

**React 19** apporte des optimisations majeures au flux de rendu, notamment grâce au **React Compiler** et au pré-chargement de ressources [2] :

*   **Pré-chargement des ressources suspendues (Pre-warming) :** Lorsqu'un arbre de composants est suspendu (en attente d'une promesse via l'API `use`), React 19 pré-charge et pré-exécute intelligemment les composants situés plus bas dans l'arbre pour accélérer l'affichage final dès que la promesse est résolue [2].
*   **Optimisation automatique des dépendances :** Le compilateur élimine les calculs de dépendances superflus lors de la phase de Render, réduisant le coût CPU de chaque cycle de calcul.

---

### 5. Recommandations de Développement pour l'Entreprise

Pour garantir un flux de rendu optimal et éviter les bugs de performance :

1.  **Garder les fonctions de composants pures :** Ne modifiez jamais de variables globales ou de props directement dans le corps du composant. Tout effet de bord doit être isolé dans un `useEffect` ou déclenché par un événement utilisateur.
2.  **Utiliser `useTransition` pour les mises à jour lourdes :** Si une action utilisateur déclenche un traitement lourd (comme le rendu d'un graphique complexe), enveloppez la mise à jour d'état dans `startTransition` pour indiquer à React de la traiter avec une priorité basse, préservant ainsi la réactivité du reste de l'interface.
3.  **Mesurer les temps de rendu :** Utilisez le profiler des React DevTools en production pour identifier les composants qui ont des temps de rendu anormaux ou qui se re-rendent de manière répétitive sans raison fonctionnelle.

---

### 6. Références

*   [1] [Le flux de rendu de React - Documentation officielle](https://react.dev/learn/render-and-commit)
*   [2] [Annonce officielle de React v19 - Améliorations de Suspense](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Rendu concurrent et planification dans React 18](https://react.dev/blog/2022/03/29/react-v18)
*   [4] [Garder les composants purs](https://react.dev/learn/keeping-components-pure)
*   [5] [Synchronisation avec les effets](https://react.dev/learn/synchronizing-with-effects)
