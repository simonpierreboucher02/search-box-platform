# React
## Event Handling and User Interaction

La gestion des événements est le mécanisme par lequel une application React interagit avec l'utilisateur. Qu'il s'agisse d'un clic sur un bouton, d'une saisie au clavier ou de la soumission d'un formulaire, React propose un système d'événements unifié et performant appelé **Synthetic Events** [1].

Cette documentation explore en profondeur le fonctionnement du système d'événements de React, la propagation et la délégation des événements, les meilleures pratiques de développement, et comment **React 19** unifie la gestion des événements de formulaires avec les nouvelles API d'Actions [2].

---

### 1. Le Système d'Événements Synthétiques (Synthetic Events)

Pour garantir une cohérence parfaite du comportement des événements sur l'ensemble des navigateurs web (Chrome, Firefox, Safari, Edge), React n'utilise pas directement les événements natifs du navigateur. Il les enveloppe dans un objet appelé **`SyntheticEvent`** [1].

```js
// Gestion d'un événement simple en React
function ClickButton() {
  const handleClick = (event) => {
    // 'event' est un SyntheticEvent conforme aux spécifications W3C
    event.preventDefault(); // Annule le comportement par défaut
    console.log("Type d'événement :", event.type);
  };

  return <button onClick={handleClick}>Cliquez-ici</button>;
}
```

#### Caractéristiques clés des Synthetic Events
*   **Compatibilité Cross-Browser :** Vous utilisez les mêmes propriétés et méthodes (comme `stopPropagation()` et `preventDefault()`) indépendamment du navigateur de l'utilisateur.
*   **Performance par Délégation :** React n'attache pas de gestionnaires d'événements individuels sur chaque nœud du DOM réel. À la place, il attache un gestionnaire unique à la racine de l'application (le conteneur de `createRoot`) et utilise la délégation d'événements pour distribuer les actions aux bons composants [3].

---

### 2. Propagation, Capture et Comportement par Défaut

Les événements dans React suivent le modèle standard de propagation du W3C, composé de deux phases principales : la phase de **Capture** (descente) et la phase de **Bouillonnement (Bubbling)** (remontée) [1].

```
       [ Phase de Capture (onClickCapture) ]
                       |
                       v
         +---------------------------+
         |          Parent           |
         +---------------------------+
                       |
                       v
         +---------------------------+
         |          Enfant           |  <--- Cible de l'événement
         +---------------------------+
                       |
                       v
       [ Phase de Bouillonnement (onClick) ]
```

*   **Bouillonnement (Bubbling - Par défaut) :** L'événement se déclenche d'abord sur la cible, puis remonte vers les parents. On l'écoute avec des props comme `onClick` ou `onChange`.
*   **Capture :** L'événement descend de la racine vers la cible. On l'écoute en ajoutant le suffixe `Capture` (ex: `onClickCapture`).
*   **Arrêter la propagation :** Pour empêcher un événement de remonter vers les composants parents, utilisez `event.stopPropagation()`.

```js
function ParentComponent() {
  return (
    <div onClick={() => console.log("Clic Parent")}>
      <button onClick={(e) => {
        e.stopPropagation(); // Empêche le déclenchement du clic parent
        console.log("Clic Enfant");
      }}>
        Enfant
      </button>
    </div>
  );
}
```

---

### 3. Passer des Arguments aux Gestionnaires d'Événements

Il est fréquent de devoir passer des paramètres spécifiques (comme l'identifiant d'une ligne de tableau) à un gestionnaire d'événements. Deux syntaxes principales permettent d'y parvenir :

```js
// Option 1 : Utilisation d'une fonction fléchée en ligne
// Note : Recrée une fonction à chaque rendu (optimisé automatiquement par React 19 Compiler)
return <button onClick={() => handleDelete(user.id)}>Supprimer</button>;

// Option 2 : Utilisation de la méthode bind
// Note : Légèrement plus complexe à lire
return <button onClick={handleDelete.bind(this, user.id)}>Supprimer</button>;
```

---

### 4. Révolution des Événements de Formulaires dans React 19

Dans les versions précédentes, la soumission de formulaires via l'événement `onSubmit` nécessitait l'annulation manuelle du comportement par défaut et la gestion fastidieuse des états de chargement.

**React 19** introduit une intégration native des formulaires avec les **Actions** [2]. Vous pouvez désormais passer directement une fonction asynchrone à la prop `action` d'un élément `<form>`. React gère automatiquement l'annulation de l'événement natif, la collecte des données via `FormData` et la gestion de la transition asynchrone [2].

```js
// Soumission de formulaire moderne et sécurisée avec React 19
function SubscriptionForm() {
  const subscribeAction = async (formData) => {
    const email = formData.get("email");
    await api.registerNewsletter(email);
    // Le formulaire est automatiquement réinitialisé en cas de succès !
  };

  return (
    <form action={subscribeAction}>
      <input type="email" name="email" required placeholder="Votre email" />
      <button type="submit">S'abonner</button>
    </form>
  );
}
```

---

### 5. Recommandations d'Interaction pour l'Entreprise

Pour concevoir des interactions utilisateurs fluides, accessibles et sécurisées :

1.  **Prévenir le Double-Clic (Debouncing / Throttling) :** Pour les actions critiques (comme un bouton de paiement), désactivez systématiquement le bouton pendant que l'action asynchrone est en cours (`isPending` de `useActionState` ou `useTransition`) pour éviter les soumissions multiples.
2.  **Accessibilité Clavier :** Assurez-vous que toutes les actions interactives déclenchées par un clic de souris sont également accessibles au clavier. Utilisez des éléments interactifs sémantiques (`<button>`, `<a>`) plutôt que d'attacher des événements `onClick` sur des `<div>` ou des `<span>`.
3.  **Sécurité (XSS) :** Ne passez jamais de données utilisateur non nettoyées dans des gestionnaires d'événements qui manipulent directement le DOM ou exécutent du code dynamique.

---

### 6. Références

*   [1] [Répondre aux événements - Documentation officielle](https://react.dev/learn/responding-to-events)
*   [2] [Annonce de React v19 - Intégration des formulaires et Actions](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Délégation d'événements dans React 17+](https://react.dev/blog/2020/10/20/react-v17.0#changes-to-event-delegation)
