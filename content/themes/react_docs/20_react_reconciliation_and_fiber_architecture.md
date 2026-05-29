# React
## React Reconciliation and Fiber Architecture

L'algorithme de réconciliation et l'architecture **Fiber** sont le cœur technologique qui permet à React d'exécuter des mises à jour d'interface utilisateur ultra-rapides et fluides. Introduit dans React 16, Fiber est une réécriture complète du moteur de rendu de React, conçue pour surmonter les limitations de l'ancien algorithme de réconciliation synchrone (Stack Reconciler) [1].

Cette documentation explore en profondeur le fonctionnement interne de la réconciliation, la structure de données de l'arbre Fiber, et comment cette architecture permet le rendu concurrent et la planification intelligente dans **React 19** [2].

---

### 1. Qu'est-ce que la Réconciliation ?

La **réconciliation** est l'algorithme par lequel React compare deux arbres de composants (l'ancien Virtual DOM et le nouveau Virtual DOM) pour déterminer l'ensemble minimal de modifications à appliquer au DOM réel du navigateur [3].

#### L'ancien Stack Reconciler et ses limites
Avant React 16, le moteur de réconciliation de React (Stack Reconciler) fonctionnait de manière strictement synchrone et récursive. Lorsqu'un changement d'état survenait, React parcourait l'intégralité de l'arbre de composants et mettait à jour le DOM réel en une seule fois. 

Si l'arbre était grand ou si un composant effectuait un calcul lourd, ce parcours bloquait le thread principal du navigateur (le thread d'exécution JavaScript), provoquant des saccades visuelles (jank) et rendant l'interface utilisateur totalement insensible aux saisies clavier ou aux clics de souris.

---

### 2. L'Architecture Fiber : Le Rendu Interruptible

L'architecture **Fiber** a été conçue pour résoudre cette limitation majeure. Son objectif fondamental est de rendre la phase de calcul (Render) **interruptible** [1].

```
Ancien Stack Reconciler (Synchrone, Bloquant) :
[Début Calcul] ==========================================> [Commit DOM] (Bloque le navigateur)

Nouveau Fiber Reconciler (Asynchrone, Interruptible) :
[Calcul Partiel 1] ---> [Pause (Événement utilisateur)] ---> [Calcul Partiel 2] ---> [Commit DOM]
```

#### Qu'est-ce qu'une "Fiber" ?
Une **Fiber** est une unité de travail (un nœud de l'arbre de composants) représentée sous forme d'un objet JavaScript simple. Chaque composant React possède sa Fiber correspondante. 

Contrairement à la pile d'exécution JavaScript classique (Call Stack) qui ne peut pas être mise en pause une fois lancée, une Fiber stocke son propre contexte de travail, ses props, son état, et ses relations de parenté sous forme de pointeurs explicites. Cela permet à React de traiter l'arbre de composants comme une **liste chaînée de tâches** [1].

```js
// Structure simplifiée d'un nœud Fiber
const fiberNode = {
  type: 'div',          // Type de composant
  key: 'my-key',        // Clé unique pour la réconciliation
  stateNode: domNode,   // Référence physique vers le nœud DOM réel
  child: childFiber,    // Pointeur vers le premier enfant
  sibling: siblingFiber,// Pointeur vers le frère suivant
  return: parentFiber,  // Pointeur vers le parent (permet de remonter)
  memoizedState: state, // État mémoïsé actuel
  lanes: 0b00001,       // Priorité de mise à jour associée (Lanes)
};
```

Grâce à cette structure en liste chaînée, React peut parcourir l'arbre de composants, s'arrêter après avoir traité un nœud pour vérifier si le navigateur a des tâches plus urgentes à effectuer (comme une animation ou une saisie utilisateur), puis reprendre le travail exactement là où il s'était arrêté [1].

---

### 3. Le Modèle de Double Buffering (Work-in-Progress Tree)

Pour éviter que l'utilisateur ne voie une interface utilisateur partiellement mise à jour à l'écran, le moteur Fiber utilise une technique classique de l'infographie appelée **Double Buffering** [1].

React maintient simultanément deux arbres de Fibers en mémoire :

```
[ Écran de l'utilisateur ]
           ^
           | (Affiche)
+-----------------------+
|   Current Fiber Tree  |  <--- Représente l'état actuellement affiché à l'écran.
+-----------------------+
           |
           | (Clonage et mise à jour)
           v
+-----------------------+
| Work-in-Progress Tree |  <--- Arbre de travail créé en mémoire pendant la phase de Render.
+-----------------------+
           |
           | (Une fois terminé, permutation instantanée des pointeurs)
           v
[ Écran mis à jour ]
```

1.  **Current Tree :** Représente l'arbre de composants actuellement affiché à l'écran.
2.  **Work-in-Progress Tree (WIP) :** Un arbre de travail créé en mémoire lors d'un changement d'état. React applique toutes les modifications de la phase de Render sur cet arbre WIP de manière asynchrone et interruptible.

Une fois que l'arbre WIP est entièrement calculé et prêt, React bascule instantanément le pointeur de l'écran vers cet arbre WIP lors de la phase de **Commit** (synchrone et ininterruptible), rendant la mise à jour visuelle immédiate et propre [1].

---

### 4. Réconciliation et Rendu Concurrent dans React 19

Dans **React 19**, l'architecture Fiber est poussée à son maximum grâce à l'unification des priorités par **Lanes** et à l'optimisation du moteur de rendu concurrent [2] :

*   **Time Slicing (Découpage temporel) :** React découpe le travail de rendu en petits segments de 5 millisecondes. Si un segment dépasse cette durée, React rend la main au navigateur pour traiter les événements utilisateurs avant de reprendre le rendu [4].
*   **Suspense et Streaming :** Fiber permet de suspendre le rendu d'un sous-arbre de composants si une ressource asynchrone (promesse lue via `use`) n'est pas encore prête. React 19 pré-chauffe intelligemment les composants suspendus en tâche de fond pour accélérer leur affichage final [2].

---

### 5. Recommandations pour l'Entreprise et Production

Pour tirer le meilleur parti de l'architecture Fiber dans vos applications :

1.  **Respecter scrupuleusement la pureté du Rendu :** Puisque la phase de Render peut être interrompue, annulée ou ré-exécutée plusieurs fois en tâche de fond par le moteur concurrent, toute fonction de composant qui n'est pas pure (par exemple, qui mute une variable globale) provoquera des bugs d'affichage imprévisibles en production.
2.  **Utiliser les clés stables :** Fournissez toujours des clés stables et uniques lors du rendu de listes pour permettre à l'algorithme de réconciliation de réutiliser les nœuds Fiber existants au lieu de les détruire et de les recréer inutilement.
3.  **Adopter `useTransition` :** Pour les filtres de données ou les changements d'onglets complexes, enveloppez vos mises à jour d'état dans `useTransition` pour indiquer à Fiber de traiter ces tâches en priorité basse, préservant la fluidité de l'interface utilisateur.

---

### 6. Références

*   [1] [Architecture React Fiber - Deep Dive technique](https://github.com/acdlite/react-fiber-architecture)
*   [2] [Annonce de React v19 - Améliorations architecturales](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Algorithme de réconciliation - Ancienne documentation de référence](https://legacy.reactjs.org/docs/reconciliation.html)
*   [4] [Rendu concurrent et planification dans React 18](https://react.dev/blog/2022/03/29/react-v18)
