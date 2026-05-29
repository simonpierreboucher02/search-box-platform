# React
## Concurrent React Features

Le rendu concurrent (Concurrent Rendering) est le fondement technologique de la réactivité et de la fluidité des applications React modernes. Introduit dans React 18 et consolidé dans **React 19**, le mode concurrent permet à React de préparer plusieurs versions de l'interface utilisateur en tâche de fond, sans bloquer le thread principal du navigateur [1].

Cette documentation explore en profondeur les mécanismes du rendu concurrent, le découpage temporel (Time Slicing), les transitions d'état, et les Hooks associés pour concevoir des applications d'entreprise d'une fluidité exceptionnelle [1] [2].

---

### 1. Qu'est-ce que le Rendu Concurrent ?

Dans les versions classiques de React, le rendu était une opération synchrone et bloquante. Une fois lancée, la phase de calcul du Virtual DOM devait se terminer d'une seule traite, empêchant le navigateur de traiter les interactions de l'utilisateur (comme la saisie clavier ou les animations CSS) [1].

Le **rendu concurrent** change fondamentalement ce comportement en rendant la phase de calcul **interruptible** [1].

```
Rendu Classique (Synchrone & Bloquant) :
[Calcul d'un grand tableau (100ms)] ------------------------> [Affichage] (Le navigateur freeze)

Rendu Concurrent (Interruptible) :
[Calcul (10ms)] ---> [Pause pour traiter un Clic] ---> [Calcul (10ms)] ---> [Affichage]
```

#### Le Découpage Temporel (Time Slicing)
React découpe automatiquement les calculs lourds en micro-tâches de 5 millisecondes. Après chaque segment, React "rend la main" au navigateur pour vérifier si des événements utilisateur de haute priorité (saisie clavier, mouvement de souris) sont en attente. Si c'est le cas, React suspend temporairement le rendu en cours pour traiter l'interaction utilisateur immédiatement, garantissant une réactivité maximale [2].

---

### 2. Les Transitions d'État : `useTransition`

L'un des concepts les plus puissants du mode concurrent est la distinction entre les mises à jour d'état **urgentes** (comme l'écriture dans un champ de saisie) et les mises à jour **non urgentes** (comme l'affichage des résultats de recherche filtrés) [3].

Le Hook **`useTransition`** permet d'indiquer à React qu'une mise à jour d'état est non urgente (une transition) et peut être calculée en tâche de fond [3].

```js
import { useState, useTransition } from 'react';

function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isPending, startTransition] = useTransition();

  const handleChange = (e) => {
    // 1. Mise à jour urgente : Afficher immédiatement les caractères saisis
    setQuery(e.target.value);

    // 2. Mise à jour non urgente : Calculer les résultats en tâche de fond
    startTransition(async () => {
      const data = await api.fetchSearchResults(e.target.value);
      setResults(data); // Si ce calcul est lourd, il ne bloquera pas la saisie clavier !
    });
  };

  return (
    <div>
      <input type="text" value={query} onChange={handleChange} />
      {isPending && <p>Chargement des résultats...</p>}
      <ResultsList items={results} />
    </div>
  );
}
```

#### Avantages de `useTransition` :
*   **Fluidité de saisie :** L'utilisateur peut continuer à écrire dans le champ sans subir de ralentissement, même si le filtrage des résultats est extrêmement lourd.
*   **Indicateur de chargement natif :** La variable `isPending` passe automatiquement à `true` pendant que la transition est calculée en tâche de fond, permettant d'afficher un retour visuel propre [3].

---

### 3. Les Hooks du Mode Concurrent

React propose un ensemble de Hooks spécialisés pour tirer parti des capacités du rendu concurrent [3] [4] :

| Hook | Description | Cas d'usage idéal |
| :--- | :--- | :--- |
| **`useTransition`** | Déclare une mise à jour d'état comme non urgente et asynchrone [3]. | Changements d'onglets, filtres complexes, soumissions de formulaires (Actions React 19). |
| **`useDeferredValue`** | Permet de différer la mise à jour d'une valeur non critique pour éviter de bloquer l'interface [4]. | Retarder le re-rendu d'un graphique lourd basé sur une valeur de saisie rapide. |
| **`useActionState` (React 19)** | Intègre les transitions concurrentes directement avec la gestion d'état des formulaires [5]. | Soumission asynchrone de formulaires avec gestion automatique du statut de chargement. |

#### Exemple d'utilisation de `useDeferredValue`
Si vous recevez une valeur rapidement changeante (comme du texte saisi par l'utilisateur) et que vous devez l'utiliser pour effectuer un rendu lourd (comme le rendu d'un graphique complexe), `useDeferredValue` permet de différer la mise à jour du graphique [4].

```js
import { useDeferredValue } from 'react';

function ChartContainer({ query }) {
  // Diffère la valeur de 'query' si le thread principal est surchargé
  const deferredQuery = useDeferredValue(query);

  return <ExpensiveChart query={deferredQuery} />;
}
```

---

### 4. Améliorations de React 19 sur le Mode Concurrent

**React 19** pousse encore plus loin l'intégration du mode concurrent, notamment en unifiant les **Actions** asynchrones avec le système de transitions [5]. 

Désormais, toute fonction asynchrone passée à un formulaire ou exécutée dans une transition bénéficie automatiquement des optimisations de priorité (Lanes) du moteur concurrent. De plus, React 19 introduit le pré-chargement automatique des arbres de composants suspendus pour réduire le temps de chargement perçu par l'utilisateur [5].

---

### 5. Recommandations de Développement pour l'Entreprise

Pour exploiter la puissance du mode concurrent en production :

1.  **Garantir la pureté des composants :** C'est une obligation absolue sous le mode concurrent. Puisque la phase de Render peut être interrompue, annulée ou ré-exécutée plusieurs fois en tâche de fond, toute fonction de composant qui n'est pas pure (par exemple, qui modifie une variable globale) provoquera des bugs d'affichage imprévisibles.
2.  **Utiliser `useTransition` pour les changements de pages :** Enveloppez la navigation ou le changement d'onglets majeurs dans des transitions concurrentes pour éviter les écrans blancs de chargement brusques et offrir une transition visuelle fluide.
3.  **Éviter le blocage manuel :** N'utilisez pas de boucles de calcul bloquantes synchrones à l'intérieur de vos composants. Si un calcul est inévitablement lourd, déportez-le dans un *Web Worker* ou utilisez `useDeferredValue` pour l'exécuter en tâche de fond.

---

### 6. Références

*   [1] [Rendu concurrent dans React 18 - Annonce officielle](https://react.dev/blog/2022/03/29/react-v18)
*   [2] [Planification et découpage temporel (Time Slicing)](https://dev.to/yorgie7/react-scheduler-fiber-architecture-explained-time-slicing-concurrent-rendering-wip-management-3knh)
*   [3] [useTransition - Documentation officielle](https://react.dev/reference/react/useTransition)
*   [4] [useDeferredValue - Documentation officielle](https://react.dev/reference/react/useDeferredValue)
*   [5] [Annonce de React v19 - Actions et transitions asynchrones](https://react.dev/blog/2024/12/05/react-19)
