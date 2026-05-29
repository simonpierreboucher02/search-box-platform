# JSX
## Event Handling in JSX

La gestion des événements en JSX permet de rendre les interfaces utilisateur interactives en capturant les actions de l'utilisateur (clics, saisies, soumissions, survols) et en déclenchant des fonctions JavaScript spécifiques en réponse. Bien que la syntaxe ressemble à la gestion des événements HTML classiques, React utilise un système d'événements synthétiques hautement optimisé et unifié [1].

### Syntaxe de Gestion des Événements en JSX

Pour attacher un gestionnaire d'événements à un élément en JSX, vous devez respecter deux règles syntaxiques fondamentales [1] :

1.  **Utilisation du camelCase :** Les noms des événements doivent être écrits en camelCase (ex: `onClick` au lieu de `onclick`, `onSubmit` au lieu de `onsubmit`, `onChange` au lieu de `onchange`) [1].
2.  **Passage d'une référence de fonction :** Vous devez passer une fonction elle-même comme gestionnaire d'événements, et non pas l'appel de cette fonction. Les accolades `{}` encapsulent la référence de la fonction [1].

#### Passage correct (Référence de fonction) [1] :
```tsx
// La fonction handleClick est passée comme référence. Elle ne s'exécutera que lors du clic.
<button onClick={handleClick}>Cliquez-moi</button>
```

#### Passage incorrect (Appel de fonction immédiat) [1] :
```tsx
// ERREUR : handleClick() s'exécute immédiatement pendant la phase de rendu du composant !
<button onClick={handleClick()}>Cliquez-moi</button>
```

### Fonctions en Ligne (Inline Handlers)

Il est également possible de définir des gestionnaires d'événements directement en ligne au sein du JSX en utilisant des fonctions fléchées. Cette approche est particulièrement utile pour passer des arguments spécifiques à une fonction [1] :

```tsx
// Définition en ligne d'une fonction fléchée
<button onClick={() => alert('Bouton cliqué !')}>
  Alerte
</button>

// Passage d'un argument personnalisé
<button onClick={() => handleUserSelect(user.id)}>
  Sélectionner {user.name}
</button>
```

### Le Système d'Événements Synthétiques (SyntheticEvent)

React n'attache pas directement de gestionnaires d'événements aux éléments du DOM réel sous-jacent. À la place, il utilise un wrapper multi-navigateur appelé **`SyntheticEvent`** conforme à la spécification W3C.

*   **Compatibilité multi-navigateur :** `SyntheticEvent` garantit que les événements se comportent de manière strictement identique sur tous les navigateurs (Chrome, Safari, Firefox, Edge).
*   **Délégation d'événements (Event Delegation) :** React attache un seul gestionnaire d'événements global au conteneur racine de l'application (le nœud géré par `createRoot`). Lorsqu'un événement se produit, React le propage vers le composant cible, réduisant ainsi considérablement la consommation de mémoire.

### Contrôle de la Propagation et du Comportement Par Défaut

Les fonctions de gestion d'événements reçoivent automatiquement un objet d'événement synthétique (`e`) comme premier argument. Cet objet permet de contrôler la propagation et d'annuler les comportements par défaut du navigateur [1] :

```tsx
function Form() {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // Empêche le rechargement complet de la page par défaut lors de la soumission [1]
    console.log('Données du formulaire prêtes à être envoyées.');
  }

  return (
    <form onSubmit={handleSubmit}>
      <button type="submit">Envoyer</button>
    </form>
  );
}
```

#### Méthodes de contrôle clés :
*   `e.preventDefault()` : Annule le comportement par défaut du navigateur associé à l'événement (ex: rechargement de page sur soumission de formulaire, navigation sur clic de lien).
*   `e.stopPropagation()` : Arrête la propagation de l'événement (bubbling) vers les éléments parents de l'arbre JSX, évitant ainsi de déclencher accidentellement des gestionnaires d'événements attachés aux conteneurs supérieurs [1].

### Références

[1] React Official Documentation, "Responding to Events": https://react.dev/learn/responding-to-events
