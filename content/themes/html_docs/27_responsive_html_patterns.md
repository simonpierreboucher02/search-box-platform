# HTML
## Responsive HTML Patterns

### Overview
Le **Responsive Web Design (RWD)** est une approche de conception visant à offrir une expérience de lecture et de navigation optimale sur une large gamme d'appareils (ordinateurs de bureau, tablettes, smartphones) [1]. Bien que la mise en page responsive repose principalement sur CSS (Flexbox, Grid, Media Queries), la structure HTML sous-jacente constitue la fondation indispensable pour permettre au design de s'adapter de manière fluide et sémantique [1] [2].

### Core Concepts & Terminology
*   **La Métadonnée Viewport** : Une balise `<meta>` indispensable dans le `<head>` qui indique au navigateur comment contrôler les dimensions et l'échelle de la page sur les appareils mobiles [1].
*   **Mobile-First** : Pratique consistant à structurer l'HTML et le CSS de base pour les plus petits écrans en premier, puis à enrichir la mise en page pour les écrans plus grands via des media queries [2].
*   **Grille Sémantique** : Structure HTML logique utilisant des éléments sémantiques qui facilitent l'application de grilles CSS réorganisables (Grid et Flexbox) [1].

### Important Elements & Attributes

| Élément / Attribut | Rôle Fonctionnel | Valeur Conseillée | Impact Responsive |
| :--- | :--- | :--- | :--- |
| `<meta name="viewport">` | Configure la fenêtre d'affichage mobile [1]. | `width=device-width, initial-scale=1.0` | **Indispensable**. Sans elle, le site s'affiche en version bureau miniature [1]. |
| `<picture>` | Gère la direction artistique des images [3]. | Enveloppe `<source>` et `<img>` | Permet d'adapter l'image selon la largeur de l'écran [3]. |
| `srcset` et `sizes` | Propose des résolutions d'images adaptées [3]. | Descripteurs de largeur (`w`) | Optimise le poids des images chargées sur mobile [3]. |

### Syntax & Code Examples

#### 1. Configuration Indispensable du Viewport (dans le `<head>`)

```html
<head>
    <meta charset="UTF-8">
    <!-- Indique au navigateur d'adopter la largeur physique de l'appareil et un zoom de 100% -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Structure Responsive Standard</title>
</head>
```

#### 2. Pattern de Grille de Cartes Responsive (HTML Sémantique)

```html
<!-- Structure sémantique propre, facile à styliser de manière responsive en CSS -->
<section class="products-section" aria-labelledby="section-title">
    <h2 id="section-title">Nos Produits Vedettes</h2>
    
    <div class="products-grid">
        <!-- Chaque produit est un article autonome -->
        <article class="product-card">
            <picture>
                <source media="(min-width: 800px)" srcset="assets/images/prod1-desktop.jpg">
                <img src="assets/images/prod1-mobile.jpg" alt="Cafetière expresso en acier inoxydable" loading="lazy">
            </picture>
            <h3>Cafetière Expresso</h3>
            <p>Préparez un café de qualité professionnelle à la maison.</p>
            <button type="button">Acheter</button>
        </article>

        <article class="product-card">
            <picture>
                <source media="(min-width: 800px)" srcset="assets/images/prod2-desktop.jpg">
                <img src="assets/images/prod2-mobile.jpg" alt="Mousseur à lait électrique" loading="lazy">
            </picture>
            <h3>Mousseur à Lait</h3>
            <p>Une mousse onctueuse en quelques secondes seulement.</p>
            <button type="button">Acheter</button>
        </article>
    </div>
</section>

<style>
/* CSS d'accompagnement (Mobile-First) */
.products-grid {
    display: grid;
    grid-template-columns: 1fr; /* Une seule colonne sur mobile */
    gap: 20px;
}

/* Écrans larges (Tablettes et ordinateurs) */
@media (min-width: 768px) {
    .products-grid {
        grid-template-columns: repeat(2, 1fr); /* Deux colonnes */
    }
}
@media (min-width: 1024px) {
    .products-grid {
        grid-template-columns: repeat(3, 1fr); /* Trois colonnes */
    }
}
</style>
```

### Best Practices & Common Mistakes
*   **Ne jamais désactiver le zoom utilisateur** : Évitez absolument d'ajouter `user-scalable=no` dans la balise viewport. Bloquer la capacité de zoomer empêche les personnes malvoyantes de lire confortablement votre contenu, ce qui rend votre site non conforme aux normes d'accessibilité (WCAG).
*   **Éviter les structures HTML trop rigides** : Ne créez pas de structures HTML complexes basées sur des tableaux de mise en page ou des éléments imbriqués à l'excès qui forcent une largeur fixe en pixels. Gardez l'HTML fluide et laissez le CSS réorganiser les blocs de manière flexible.
*   **Utiliser des unités relatives** : Bien que cela concerne le CSS, concevez vos éléments HTML en pensant à l'utilisation d'unités relatives (`em`, `rem`, `%`, `vw`, `vh`) plutôt que de valeurs absolues en pixels (`px`), pour garantir une mise à l'échelle harmonieuse du texte et des espacements.

### References
*   [1] [MDN Web Docs - Responsive Web Design Guide](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)
*   [2] [MDN Web Docs - Media query fundamentals](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Media_queries)
*   [3] [MDN Web Docs - Responsive Images Guide](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images)
