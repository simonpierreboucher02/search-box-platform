# JSX
## Component Lifecycle and Rendering Flow

Le cycle de vie d'un composant React décrit les différentes étapes par lesquelles il passe, depuis sa création et son insertion dans le DOM réel jusqu'à sa destruction et son retrait du DOM. Comprendre ce flux de rendu (Rendering Flow) et la manière dont les éléments JSX sont évalués, réconciliés et peints par le navigateur est essentiel pour concevoir des applications fluides et exemptes de fuites de mémoire [1] [2].

### Les Trois Phases Majeures du Cycle de Vie

Le cycle de vie d'un composant moderne s'articule autour de trois phases principales, chacune étant associée à des comportements spécifiques de l'arbre JSX [1] :

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Montage (Mounting)                                       │
│    - Initialisation de l'état                               │
│    - Évaluation du JSX                                      │
│    - Insertion initiale dans le DOM réel                    │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Mise à jour (Updating)                                   │
│    - Déclenchée par un changement d'état ou de props        │
│    - Ré-évaluation du JSX                                   │
│    - Calcul des différences (Réconciliation)                 │
│    - Mise à jour minimale du DOM réel                       │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Démontage (Unmounting)                                   │
│    - Retrait du composant de l'arbre JSX                    │
│    - Nettoyage (abonnements, timers)                        │
│    - Retrait physique du DOM réel                           │
└─────────────────────────────────────────────────────────────┘
```

### Le Flux de Rendu Détaillé (Render and Commit)

Lorsqu'un composant doit s'afficher à l'écran, React orchestre un flux de rendu rigoureux divisé en deux étapes internes distinctes : la phase de rendu (Render Phase) et la phase de validation (Commit Phase) [2].

#### 1. Phase de Rendu (Render Phase - Asynchrone et Pure)
Pendant cette phase, React appelle la fonction de votre composant pour obtenir l'élément JSX correspondant.
*   **Évaluation du JSX :** Le code JSX est exécuté et converti en objets d'éléments React.
*   **Génération du DOM Virtuel :** React construit un nouvel arbre d'éléments décrivant l'interface.
*   **Réconciliation (Diffing) :** React compare ce nouvel arbre avec l'arbre précédent pour identifier précisément les nœuds du DOM réel qui doivent être modifiés, ajoutés ou supprimés.
*   *Note importante :* Cette phase ne produit aucun effet secondaire visible dans le navigateur. Elle peut être interrompue ou recalculée par React si nécessaire pour des raisons de performance.

#### 2. Phase de Validation (Commit Phase - Synchrone et Physique)
Une fois les différences calculées, React applique les modifications de manière synchrone au DOM réel.
*   **Mise à jour du DOM :** React insère, modifie ou supprime les nœuds DOM réels requis.
*   **Exécution des Effets (`useEffect`) :** Une fois le DOM mis à jour et peint par le navigateur, React exécute les fonctions d'effets secondaires enregistrées via le hook `useEffect`.

### Exemple de Cycle de Vie avec Nettoyage (Cleanup)

L'exemple suivant montre comment un composant gère son cycle de vie en établissant une connexion avec une API externe lors du montage, puis en nettoyant cette connexion lors de son démontage pour éviter les fuites de mémoire [1] :

```tsx
import { useState, useEffect } from 'react';

interface ChatRoomProps {
  roomId: string;
}

export default function ChatRoom({ roomId }: ChatRoomProps) {
  const [status, setStatus] = useState('Déconnecté');

  useEffect(() => {
    // 1. PHASE DE MONTAGE / MISE À JOUR : Établissement de la connexion
    console.log(`Connexion à la salle : ${roomId}`);
    setStatus('Connexion en cours...');
    
    const connection = {
      connect: () => setStatus('Connecté !'),
      disconnect: () => setStatus('Déconnecté')
    };

    connection.connect();

    // 2. FONCTION DE NETTOYAGE (CLEANUP) : Exécutée lors du démontage ou avant chaque re-rendu
    return () => {
      console.log(`Déconnexion de la salle : ${roomId}`);
      connection.disconnect();
    };
  }, [roomId]); // Dépendance : l'effet se ré-exécute si roomId change

  return (
    <div className="chat-panel">
      <h3>Salle de discussion : {roomId}</h3>
      <p>Statut : <strong>{status}</strong></p>
    </div>
  );
}
```

### Références

[1] React Official Documentation, "Synchronizing with Effects": https://react.dev/learn/synchronizing-with-effects  
[2] React Official Documentation, "Render and Commit": https://react.dev/learn/render-and-commit
