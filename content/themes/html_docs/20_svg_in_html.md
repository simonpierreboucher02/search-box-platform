# HTML
## SVG in HTML

### Overview
Le **Scalable Vector Graphics (SVG)** est un format d'image vectorielle basé sur XML permettant de décrire des graphiques bidimensionnels de manière géométrique [1]. Contrairement aux formats raster (JPEG, PNG), les graphiques SVG sont infiniment redimensionnables sans aucune perte de qualité ou pixellisation [1]. L'intégration native du SVG au sein des documents HTML5 offre une flexibilité totale en permettant de manipuler, styliser et animer les éléments graphiques directement en CSS et JavaScript [1] [2].

### Core Concepts & Terminology
*   **Graphique Vectoriel** : Image définie par des formes géométriques (points, lignes, courbes, polygones) plutôt que par une grille de pixels [1].
*   **SVG Inline (Intégré)** : Pratique consistant à copier le code XML du SVG directement dans le document HTML, l'intégrant ainsi pleinement au DOM de la page [2].
*   **Boîte de Vue (`viewBox`)** : Attribut SVG crucial qui définit les coordonnées et le ratio d'aspect de la zone de dessin vectorielle, indépendamment de sa taille d'affichage réelle [1].

### Methods of Embedding SVG

| Méthode d'Intégration | Syntaxe Exemple | Accès au DOM via JS | Styling CSS Externe | Requête HTTP |
| :--- | :--- | :---: | :---: | :---: |
| **Inline (Intégré)** | `<svg>...</svg>` | **Oui** | **Oui** | **0** (Sauvegardé dans l'HTML) [2]. |
| **Balise Image** | `<img src="logo.svg">` | Non | Non | 1 [2]. |
| **Objet Externe** | `<object data="logo.svg">`| Oui (via `contentDocument`) | Non | 1 [2]. |
| **Arrière-plan CSS** | `background-image: url(...)`| Non | Non | 1 |

### Syntax & Code Examples

#### 1. Intégration d'un SVG Inline Stylisé et Accessible

```html
<!-- SVG Inline avec attributs d'accessibilité indispensables -->
<svg viewBox="0 0 100 100" class="icon-star" width="50" height="50" role="img" aria-labelledby="svg-title svg-desc">
    <title id="svg-title">Étoile de favori</title>
    <desc id="svg-desc">Une icône en forme d'étoile jaune indiquant que cet article est en favori.</desc>
    
    <!-- Forme géométrique dessinée en coordonnées vectorielles -->
    <polygon points="50,5 64,36 98,36 70,57 81,91 50,70 19,91 30,57 2,36 36,36" />
</svg>

<style>
/* Stylisation du SVG directement depuis la feuille de style globale */
.icon-star {
    fill: #ffcc00; /* Remplace background-color */
    stroke: #e6b800; /* Remplace border-color */
    stroke-width: 2px;
    transition: fill 0.3s ease;
}

.icon-star:hover {
    fill: #ffdb4d;
    cursor: pointer;
}
</style>
```

### Best Practices & Common Mistakes
*   **Toujours inclure l'attribut `viewBox`** : Sans l'attribut `viewBox`, le SVG perd sa capacité d'adaptation responsive et s'affichera de manière tronquée ou déformée selon les dimensions CSS qui lui sont appliquées [1].
*   **Ne pas dupliquer les ID dans les SVG Inline** : Les outils d'export vectoriel (Illustrator, Figma) génèrent souvent des ID génériques (ex. `<path id="a">`). Si vous intégrez plusieurs SVG sur la même page, ces ID dupliqués violent la norme HTML et peuvent provoquer des bugs d'affichage majeurs (notamment sur les masques et les dégradés). Veillez à nettoyer et renommer les ID avant intégration.
*   **Nettoyer les balises inutiles** : Les fichiers SVG exportés contiennent souvent des métadonnées volumineuses et inutiles générées par les logiciels de dessin (balises `<metadata>`, commentaires, attributs XML spécifiques). Utilisez un outil d'optimisation comme **SVGO** pour nettoyer le code avant de l'intégrer en production.

### Accessibility Considerations
*   **Rôle d'image** : Ajoutez `role="img"` sur la balise `<svg>` pour indiquer explicitement aux technologies d'assistance que le bloc XML doit être traité comme un élément graphique unique [2].
*   **Titres internes** : Utilisez les balises `<title>` et `<desc>` à l'intérieur du SVG et liez-les à la balise racine via `aria-labelledby` pour fournir une alternative textuelle robuste aux lecteurs d'écran [2].

### References
*   [1] [MDN Web Docs - Including vector graphics in HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Including_vector_graphics_in_HTML)
*   [2] [MDN Web Docs - SVG in HTML Introduction](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_in_HTML)
