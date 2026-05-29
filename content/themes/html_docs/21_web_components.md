# HTML
## Web Components

### Overview
Les **Web Components** désignent un ensemble de technologies standards du W3C permettant de créer des éléments HTML personnalisés, réutilisables, encapsulés et dotés de fonctionnalités propres, directement interprétables par le navigateur sans dépendance à un framework externe (comme React ou Vue) [1]. Cette approche modulaire standardise la création de composants d'interface à l'échelle de la plateforme web [1] [2].

### Core Concepts & Terminology
La suite de spécifications Web Components repose sur trois technologies piliers fondamentales :
*   **Custom Elements** : Un ensemble d'API JavaScript permettant de définir de nouvelles balises HTML personnalisées et d'en contrôler le cycle de vie [1] [3].
*   **Shadow DOM** : Un mécanisme d'encapsulation permettant d'isoler le style CSS et la structure DOM du composant pour qu'ils n'interfèrent pas avec le reste du document [1] [4].
*   **HTML Templates and Slots** : Les éléments `<template>` et `<slot>` permettant de définir des fragments de balisage inertes à instancier dynamiquement [1] [5].

```
┌────────────────────────────────────────────────────────┐
│ Document DOM (Light DOM)                               │
│                                                        │
│   <user-card>  (Custom Element)                        │
│        │                                               │
│        └─── #shadow-root (Shadow DOM Encapsulé)        │
│                 ├── <style> (Styles isolés)            │
│                 └── <div class="card">                 │
│                          <slot name="username"></slot> │
└────────────────────────────────────────────────────────┘
```

### Important Elements & Attributes

| Technologie / Élément | Rôle Fonctionnel | API Associée | Portée du Style CSS |
| :--- | :--- | :--- | :--- |
| **Custom Elements** | Enregistre de nouvelles balises personnalisées [3]. | `customElements.define()` | Globale (Light DOM) [3]. |
| **Shadow DOM** | Encapsule l'arborescence DOM et les styles [4]. | `element.attachShadow()` | Totalement isolée (Shadow DOM) [4]. |
| `<template>` | Conteneur de balisage inerte non rendu au chargement [5]. | `HTMLTemplateElement` | N/A (Non évalué tant qu'inactif) [5]. |
| `<slot>` | Point d'insertion dynamique pour le contenu du Light DOM [5]. | `HTMLSlotElement` | Stylisable depuis le Shadow DOM [5]. |

### Syntax & Code Examples

```html
<!-- Exemple d'utilisation du Web Component en HTML -->
<user-card>
    <!-- Contenu inséré dynamiquement dans le slot correspondant -->
    <span slot="username">Jean Dupont</span>
</user-card>

<!-- Définition du template inerte -->
<template id="user-card-template">
    <style>
        /* Ces styles s'appliquent UNIQUEMENT à l'intérieur de ce composant */
        .card {
            font-family: sans-serif;
            background: #f4f4f9;
            width: 250px;
            display: inline-block;
            border-radius: 8px;
            padding: 15px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        h3 {
            color: #333;
            margin: 0 0 10px 0;
        }
    </style>
    <div class="card">
        <h3>Profil Utilisateur</h3>
        <!-- Point d'ancrage pour le contenu externe -->
        <slot name="username">Utilisateur Anonyme</slot>
    </div>
</template>

<script>
// Définition de la classe ES6 héritant de HTMLElement
class UserCard extends HTMLElement {
    constructor() {
        super();
        
        // 1. Création et attachement d'un Shadow Root en mode ouvert
        const shadowRoot = this.attachShadow({ mode: 'open' });
        
        // 2. Récupération du template inerte dans le DOM
        const template = document.getElementById('user-card-template');
        
        // 3. Clonage du contenu du template et injection dans le Shadow DOM
        shadowRoot.appendChild(template.content.cloneNode(true));
    }
}

// 4. Enregistrement officiel du Custom Element auprès du navigateur
customElements.define('user-card', UserCard);
</script>
```

### Best Practices & Common Mistakes
*   **Toujours inclure un tiret (`-`) dans le nom du composant** : C'est une obligation absolue de la spécification pour éviter tout conflit avec de futurs éléments HTML natifs (ex. `<user-card>` est valide, `<usercard>` ne l'est pas) [3].
*   **Ne pas abuser du Shadow DOM en mode fermé** : Bien que `{ mode: 'closed' }` existe, il est fortement déconseillé de l'utiliser car cela complique l'accès au DOM pour les outils de test ou d'automatisation sans apporter de réelle plus-value en termes de sécurité. Utilisez toujours le mode ouvert (`open`) [4].
*   **Gérer le chargement asynchrone** : Pour éviter un flash de contenu non stylisé (*FOUC*) avant l'enregistrement JavaScript du composant, utilisez la pseudo-classe CSS `:defined` pour masquer temporairement l'élément (ex. `user-card:not(:defined) { display: none; }`).

### Accessibility & SEO Considerations
*   **Accessibilité** : L'encapsulation du Shadow DOM peut isoler les ID, ce qui signifie que des attributs d'association comme `aria-labelledby` ne peuvent pas facilement lier un élément situé dans le Light DOM à un élément situé dans le Shadow DOM. Pour pallier cela, utilisez l'API moderne **ElementInternals** pour associer des états d'accessibilité natifs à votre composant.
*   **SEO** : Les moteurs de recherche modernes (comme Googlebot) sont capables d'exécuter JavaScript et de parser le Shadow DOM pour indexer son contenu. Cependant, pour garantir une indexation parfaite et un rendu rapide sur tous les robots, l'utilisation du **Declarative Shadow DOM (DSD)** est recommandée en production (permettant le rendu côté serveur ou SSR des Web Components).

### References
*   [1] [MDN Web Docs - Web Components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
*   [2] [web.dev - Web Components Overview](https://web.dev/learn/html/web-components)
*   [3] [MDN Web Docs - Using Custom Elements](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements)
*   [4] [MDN Web Docs - Using Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM)
*   [5] [MDN Web Docs - Using Templates and Slots](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_templates_and_slots)
