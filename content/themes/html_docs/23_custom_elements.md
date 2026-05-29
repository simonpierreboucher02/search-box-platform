# HTML
## Custom Elements

### Overview
Les **Custom Elements** constituent la technologie clé des Web Components permettant aux développeurs de définir leurs propres balises HTML personnalisées dotées de comportements et de styles spécifiques [1]. Interprétés nativement par le moteur de rendu du navigateur, ils permettent de créer des composants d'interface hautement réutilisables tout en s'intégrant parfaitement dans le cycle de vie standard du DOM [1] [2].

### Core Concepts & Terminology
Il existe deux catégories de Custom Elements définies par la spécification :
*   **Autonomous Custom Elements (Éléments Personnalisés Autonomes)** : Nouveaux éléments HTML complets héritant de la classe générique `HTMLElement` [1]. Ils s'utilisent avec leur propre nom de balise (ex. `<my-counter>`) [1].
*   **Customized Built-in Elements (Éléments Personnalisés Hérités)** : Éléments qui étendent une balise HTML native existante (ex. un bouton personnalisé étendant `HTMLButtonElement`) [1]. Ils s'utilisent via l'attribut `is` sur la balise d'origine (ex. `<button is="my-button">`) [1].

#### Le Cycle de Vie d'un Custom Element :
Les Custom Elements possèdent des méthodes de rappel (*lifecycle callbacks*) appelées automatiquement par le navigateur à des moments clés [1] :
1.  `constructor()` : Appelé lors de la création de l'élément (initialisation de l'état, attachement du Shadow DOM) [1].
2.  `connectedCallback()` : Appelé lorsque l'élément est inséré pour la première fois dans le DOM du document [1]. C'est l'endroit idéal pour effectuer des requêtes réseau ou ajouter des écouteurs d'événements [1].
3.  `disconnectedCallback()` : Appelé lorsque l'élément est retiré du DOM [1]. Idéal pour nettoyer les écouteurs d'événements et éviter les fuites de mémoire [1].
4.  `attributeChangedCallback()` : Appelé lorsqu'un attribut surveillé de l'élément est ajouté, modifié ou retiré [1].

### Important APIs & Syntax

| Méthode / Propriété | Rôle Fonctionnel | Syntaxe |
| :--- | :--- | :--- |
| `customElements.define()` | Enregistre le Custom Element auprès du navigateur [1]. | `customElements.define('nom-balise', ClasseComponent)` [1]. |
| `observedAttributes` | Propriété statique retournant un tableau des attributs à surveiller [1]. | `static get observedAttributes() { return ['attribut1']; }` [1]. |
| `attributeChangedCallback` | Callback déclenché lors de la modification d'un attribut surveillé [1]. | `attributeChangedCallback(name, oldValue, newValue)` [1]. |

### Syntax & Code Examples

```html
<!-- Utilisation du Custom Element autonome -->
<current-year format="short"></current-year>

<script>
// Définition du composant affichant l'année en cours de manière dynamique
class CurrentYear extends HTMLElement {
    // 1. Déclarer quels attributs doivent déclencher attributeChangedCallback
    static get observedAttributes() {
        return ['format'];
    }

    constructor() {
        super(); // Toujours appeler super() en premier dans le constructeur !
        this.span = document.createElement('span');
    }

    // 2. Exécuté lors de l'insertion dans le DOM
    connectedCallback() {
        this.appendChild(this.span);
        this.render();
    }

    // 3. Exécuté lors de la déconnexion du DOM (nettoyage)
    disconnectedCallback() {
        console.log('Composant retiré du DOM');
    }

    // 4. Exécuté lors de la modification d'un attribut observé
    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue !== newValue && this.span) {
            this.render();
        }
    }

    // Méthode de rendu personnalisée
    render() {
        const year = new Date().getFullYear();
        const format = this.getAttribute('format');
        
        // Logique d'affichage basée sur l'attribut
        if (format === 'short') {
            this.span.textContent = year.toString().slice(-2);
        } else {
            this.span.textContent = year.toString();
        }
    }
}

// 5. Enregistrement de l'élément autonome
customElements.define('current-year', CurrentYear);
</script>
```

### Best Practices & Common Mistakes
*   **Ne jamais oublier d'appeler `super()`** : Dans le constructeur de votre Custom Element, la toute première instruction doit impérativement être `super()`. Sans cela, la chaîne d'héritage de la classe `HTMLElement` est brisée et le navigateur lèvera une erreur d'exécution.
*   **Ne pas manipuler les enfants dans le constructeur** : Le constructeur sert uniquement à initialiser l'état et attacher le Shadow DOM. Vous ne devez pas inspecter ou modifier les attributs ou les éléments enfants à ce stade, car ils ne sont pas encore disponibles dans le DOM. Faites-le dans le `connectedCallback` [1].
*   **Toujours nettoyer les écouteurs d'événements** : Si vous ajoutez des écouteurs d'événements sur des objets globaux (comme `window` ou `document`) à l'intérieur de `connectedCallback`, veillez à les supprimer impérativement dans `disconnectedCallback` pour éviter d'encombrer la mémoire de l'application.

### References
*   [1] [MDN Web Docs - Using Custom Elements](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements)
*   [2] [WHATWG HTML Living Standard - Custom Elements](https://html.spec.whatwg.org/multipage/custom-elements.html)
