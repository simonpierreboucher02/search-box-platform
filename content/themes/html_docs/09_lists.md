# HTML
## Lists

### Overview
Les listes permettent de regrouper et d'organiser des éléments d'information de manière structurée et logique [1]. L'HTML propose trois types de listes sémantiques distinctes, chacune répondant à un cas d'usage précis : les listes non ordonnées, les listes ordonnées et les listes de description [1].

### Core Concepts & Terminology
*   **Liste Non Ordonnée (`<ul>`)** : Utilisée pour les collections d'éléments dont l'ordre n'a pas d'importance sémantique (ex. une liste de courses) [1].
*   **Liste Ordonnée (`<ol>`)** : Utilisée lorsque l'ordre des éléments est crucial pour la compréhension (ex. les étapes d'une recette de cuisine) [2].
*   **Liste de Description (`<dl>`)** : Utilisée pour associer des termes à leurs définitions ou des clés à des valeurs (ex. un glossaire ou des caractéristiques techniques) [1].

### Important Elements & Attributes

| Élément | Description Sémantique | Parent Autorisé | Enfants Autorisés |
| :--- | :--- | :--- | :--- |
| `<ul>` | Déclare une liste non ordonnée [1]. | Tout élément de bloc | Exclusivement `<li>` ou `<script>`/`<template>` [1]. |
| `<ol>` | Déclare une liste ordonnée [2]. | Tout élément de bloc | Exclusivement `<li>` ou `<script>`/`<template>` [2]. |
| `<li>` | Représente un élément de liste [1]. | `<ul>`, `<ol>` ou `<menu>` | Tout élément de bloc ou en ligne [1]. |
| `<dl>` | Déclare une liste de description [1]. | Tout élément de bloc | `<dt>`, `<dd>`, ou des conteneurs `<div>` [1]. |
| `<dt>` | Représente le terme à définir [1]. | `<dl>` ou `<div>` enfant de `<dl>` | Contenu en ligne principalement [1]. |
| `<dd>` | Représente la définition ou valeur [1]. | `<dl>` ou `<div>` enfant de `<dl>` | Tout élément de bloc ou en ligne [1]. |

### Syntax & Code Examples

#### 1. Liste Ordonnée Personnalisée (Étapes)

```html
<!-- Liste ordonnée commençant à un nombre spécifique et inversée -->
<ol start="5" reversed>
    <li>Étape finale</li>
    <li>Étape intermédiaire</li>
    <li>Étape initiale</li>
</ol>
```

#### 2. Liste de Description Structurée (Glossaire)

```html
<dl>
    <div>
        <dt>HTML</dt>
        <dd>HyperText Markup Language, le langage de structure du web.</dd>
    </div>
    <div>
        <dt>CSS</dt>
        <dd>Cascading Style Sheets, le langage de présentation du web.</dd>
    </div>
</dl>
```

### Best Practices & Common Mistakes
*   **Imbrication correcte des listes** : C'est l'une des erreurs les plus fréquentes en HTML. Une liste imbriquée doit être un enfant direct d'un élément `<li>`, et non d'un élément `<ul>` ou `<ol>`.

```html
<!-- CORRECT -->
<ul>
    <li>Fruits
        <ul>
            <li>Pomme</li>
            <li>Banane</li>
        </ul>
    </li>
    <li>Légumes</li>
</ul>

<!-- INCORRECT -->
<ul>
    <li>Fruits</li>
    <ul> <!-- Erreur : ul ne peut pas être enfant direct de ul -->
        <li>Pomme</li>
    </ul>
</ul>
```

*   **Ne pas utiliser de listes uniquement pour le retrait visuel** : N'utilisez pas `<ul>` ou `<ol>` si votre contenu n'est pas une liste sémantique, uniquement pour bénéficier de la marge de retrait par défaut du navigateur. Utilisez des styles CSS (`padding-left`) à la place.
*   **Structurer les listes de description avec des `<div>`** : L'HTML moderne autorise l'utilisation d'éléments `<div>` comme enfants directs de `<dl>` pour regrouper des paires `<dt>`/`<dd>`. Cela facilite grandement la mise en page CSS (notamment avec Flexbox ou Grid) tout en conservant une sémantique parfaite.

### Accessibility Considerations
Les technologies d'assistance annoncent aux utilisateurs de lecteurs d'écran le type de liste rencontré et le nombre total d'éléments qu'elle contient (ex. "Liste de 5 éléments"). Cela permet aux utilisateurs malvoyants de se situer et de sauter la liste s'ils le souhaitent. Si vous simulez une liste visuelle à l'aide de balises `<br>` ou de paragraphes successifs, ces précieuses métadonnées de navigation sont perdues.

### References
*   [1] [MDN Web Docs - Lists Guide](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Lists)
*   [2] [MDN Web Docs - Ordered list element (ol)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/ol)
