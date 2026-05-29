# HTML
## Images and Responsive Images

### Overview
L'affichage d'images sur le web a considérablement évolué avec la multiplication des tailles d'écrans et des densités de pixels (écrans Retina/HiDPI). L'HTML moderne propose des solutions robustes pour servir l'image la plus adaptée à chaque appareil, optimisant ainsi à la fois le rendu visuel et la bande passante réseau [1].

### Core Concepts & Terminology
*   **L'Image Standard (`<img>`)** : L'élément de base pour intégrer une image [1].
*   **La Densité de Pixels (Device Pixel Ratio - DPR)** : Le rapport entre les pixels physiques de l'écran et les pixels logiques CSS.
*   **L'Élément `<picture>`** : Un conteneur sémantique permettant de définir plusieurs sources d'images en fonction de critères de mise en page (direction artistique) ou de formats de fichiers (formats modernes comme WebP/AVIF) [1].
*   **La Direction Artistique (Art Direction)** : Pratique consistant à afficher des versions recadrées ou totalement différentes d'une image selon la taille de l'écran (ex. une image large sur ordinateur de bureau et un gros plan vertical sur mobile) [1].

### Important Elements & Attributes

| Élément / Attribut | Rôle Fonctionnel | Valeurs / Syntaxe | Recommandation d'Usage |
| :--- | :--- | :--- | :--- |
| `<img>` | Élément de base d'affichage d'image [1]. | `<img src="..." alt="...">` | Toujours inclure `alt`, `width` et `height` [1]. |
| `srcset` | Définit une liste de sources d'images candidates [1]. | `image-320w.jpg 320w, image-640w.jpg 640w` | Permet au navigateur de choisir selon la largeur d'affichage [1]. |
| `sizes` | Indique la largeur de mise en page occupée par l'image [1]. | `(max-width: 600px) 100vw, 50vw` | Obligatoire si `srcset` utilise les descripteurs de largeur (`w`) [1]. |
| `<picture>` | Conteneur pour sources multiples [1]. | Enveloppe `<source>` et `<img>` | Pour la direction artistique et les formats modernes [1]. |
| `<source>` | Spécifie des ressources alternatives [1]. | `<source media="..." srcset="...">` | Utilisé uniquement à l'intérieur de `<picture>` [1]. |

### Syntax & Code Examples

#### 1. Image Responsive avec Descripteurs de Largeur (Même ratio, tailles différentes)

```html
<img src="assets/images/photo-medium.jpg"
     srcset="assets/images/photo-small.jpg 480w,
             assets/images/photo-medium.jpg 800w,
             assets/images/photo-large.jpg 1200w"
     sizes="(max-width: 600px) 100vw,
            (max-width: 1200px) 50vw,
            800px"
     alt="Un paysage de montagne enneigé au coucher du soleil"
     loading="lazy"
     width="800"
     height="500">
```

#### 2. Utilisation de `<picture>` pour la Direction Artistique et les Formats Modernes

```html
<picture>
    <!-- Format moderne AVIF pour les grands écrans -->
    <source type="image/avif" media="(min-width: 800px)" srcset="assets/images/hero-desktop.avif">
    <!-- Format moderne WebP pour les grands écrans -->
    <source type="image/webp" media="(min-width: 800px)" srcset="assets/images/hero-desktop.webp">
    <!-- Image de repli JPG pour grands écrans -->
    <source media="(min-width: 800px)" srcset="assets/images/hero-desktop.jpg">

    <!-- Version recadrée verticalement pour mobile (AVIF) -->
    <source type="image/avif" srcset="assets/images/hero-mobile.avif">
    <!-- Version recadrée verticalement pour mobile (WebP) -->
    <source type="image/webp" srcset="assets/images/hero-mobile.webp">
    
    <!-- Élément img obligatoire pour le rendu réel et le repli historique -->
    <img src="assets/images/hero-mobile.jpg" alt="Notre équipe de développeurs en plein travail" width="400" height="600" loading="eager">
</picture>
```

### Best Practices & Common Mistakes
*   **Toujours spécifier `width` et `height`** : Déclarer les dimensions intrinsèques de l'image sur l'élément `<img>` permet au navigateur de réserver l'espace nécessaire (ratio d'aspect) avant le téléchargement de l'image. Cela évite le phénomène de décalage de mise en page (*Layout Shift*), améliorant ainsi le score **CLS (Cumulative Layout Shift)** des Core Web Vitals.
*   **Oublier l'attribut `alt`** : L'attribut `alt` doit toujours être présent. S'il s'agit d'une image décorative, écrivez `alt=""`. S'il contient du texte ou du sens, décrivez-le brièvement.
*   **Utiliser `loading="lazy"` sur les images au-dessus de la ligne de flottaison** : Le chargement différé (*lazy loading*) est excellent pour la performance, mais l'appliquer sur l'image principale de la page (comme un bandeau héro) retarde son affichage et détériore le score **LCP (Largest Contentful Paint)**. Utilisez `loading="eager"` pour les images immédiatement visibles.

### Performance & SEO Considerations
*   **Formats Modernes** : Les formats WebP et AVIF offrent des taux de compression nettement supérieurs au JPEG et PNG, réduisant le poids des images de 30% à 50% à qualité visuelle équivalente.
*   **SEO** : Les robots de recherche comme Googlebot indexent les images à partir de l'attribut `src` ou `srcset`. Un attribut `alt` descriptif et pertinent aide à positionner la page dans Google Images.

### References
*   [1] [MDN Web Docs - Responsive Images Guide](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images)
*   [2] [MDN Web Docs - Picture element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture)
