# HTML
## Templates and Slots

### Overview
Les éléments `<template>` et `<slot>` sont deux balises HTML fondamentales conçues pour la modularité et la réutilisabilité du balisage [1]. Introduits avec les spécifications Web Components, ils permettent respectivement de définir des structures HTML inertes qui ne sont pas rendues au chargement de la page, et de créer des points d'insertion flexibles pour le contenu dynamique [1] [2].

### Core Concepts & Terminology
*   **Élément `<template>`** : Un conteneur dont le contenu n'est ni affiché, ni évalué par le navigateur (les images ne sont pas téléchargées, les scripts ne sont pas exécutés) tant qu'il n'est pas explicitement instancié via JavaScript [1] [3].
*   **Élément `<slot>`** : Un point de réservation à l'intérieur d'un Shadow DOM que l'utilisateur du composant peut remplir avec son propre balisage personnalisé provenant du document global (Light DOM) [2] [4].
*   **Contenu Projeté (Slotted Content)** : Les éléments du document principal qui sont visuellement déplacés à l'intérieur des slots du Shadow DOM [4].

### Important Elements & Attributes

| Élément / Attribut | Rôle Sémantique | Contexte d'Utilisation | Comportement par Défaut |
| :--- | :--- | :--- | :--- |
| `<template>` | Conteneur de balisage réutilisable et inerte [3]. | Partout dans le document HTML [3]. | Invisible, ignoré par l'arbre de rendu [3]. |
| `<slot>` | Point d'insertion de contenu [4]. | Uniquement dans le Shadow DOM [4]. | Affiche le contenu par défaut s'il est vide [4]. |
| `name` | Attribut de `<slot>` pour l'identification [4]. | Sur l'élément `<slot>` [4]. | Si omis, définit le slot par défaut (sans nom) [4]. |
| `slot` | Attribut liant un élément à un slot nommé [4]. | Sur un élément du Light DOM [4]. | Associe l'élément au slot ayant le même `name` [4]. |

### Syntax & Code Examples

#### 1. Instanciation Dynamique d'un `<template>` en JavaScript

```html
<!-- Définition du template pour une ligne de tableau de données -->
<template id="row-template">
    <tr>
        <td class="col-id"></td>
        <td class="col-name"></td>
        <td class="col-status"></td>
    </tr>
</template>

<table id="data-table">
    <thead>
        <tr><th>ID</th><th>Nom</th><th>Statut</th></tr>
    </thead>
    <tbody>
        <!-- Les lignes seront injectées ici -->
    </tbody>
</table>

<script>
const tableBody = document.querySelector('#data-table tbody');
const template = document.querySelector('#row-template');

// Données fictives à insérer
const users = [
    { id: 1, name: 'Alice', status: 'Actif' },
    { id: 2, name: 'Bob', status: 'Inactif' }
];

users.forEach(user => {
    // Cloner le contenu du template (true pour un clonage profond)
    const clone = template.content.cloneNode(true);
    
    // Remplir les données dans le clone
    clone.querySelector('.col-id').textContent = user.id;
    clone.querySelector('.col-name').textContent = user.name;
    clone.querySelector('.col-status').textContent = user.status;
    
    // Injecter le clone dans le tableau réel
    tableBody.appendChild(clone);
});
</script>
```

#### 2. Utilisation de `<slot>` pour la Projection de Contenu

```html
<!-- Exemple théorique de Shadow DOM interne d'un composant <info-box> -->
<!--
<div class="box">
    <h2><slot name="title">Titre par défaut</slot></h2>
    <div class="content">
        <slot>Contenu par défaut si aucun élément n'est fourni.</slot>
    </div>
</div>
-->

<!-- Utilisation réelle en HTML -->
<info-box>
    <!-- Projeté dans le slot "title" -->
    <span slot="title">Alerte Système</span>
    <!-- Projeté dans le slot par défaut (sans nom) -->
    <p>Le serveur SRV-01 a redémarré avec succès.</p>
</info-box>
```

### Best Practices & Common Mistakes
*   **Toujours cloner le contenu du template** : Lors de l'instanciation d'un `<template>`, utilisez toujours `template.content.cloneNode(true)` pour en faire une copie physique avant de l'injecter dans le DOM. Manipuler ou déplacer directement `template.content` sans le cloner vide le template d'origine, empêchant toute réutilisation ultérieure [3].
*   **Styliser le contenu projeté avec `:slotted()`** : À l'intérieur d'un Shadow DOM, vous pouvez appliquer des styles aux éléments projetés via les slots à l'aide de la pseudo-classe CSS `:slotted(sélecteur)`. Notez cependant que seuls les styles appliqués à l'élément de premier niveau projeté sont modifiables depuis le Shadow DOM.
*   **Ne pas placer de logique lourde dans les templates** : Gardez le balisage des templates aussi simple et générique que possible. La logique de tri, de filtrage ou de formatage des données doit être gérée dans vos scripts JavaScript avant l'injection dans le clone.

### References
*   [1] [MDN Web Docs - Using Templates and Slots](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_templates_and_slots)
*   [2] [web.dev - Custom Elements and Shadow DOM](https://web.dev/learn/html/web-components)
*   [3] [MDN Web Docs - Template Element Reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/template)
*   [4] [MDN Web Docs - Slot Element Reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/slot)
