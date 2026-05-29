# HTML
## Performance and Loading Optimization

### Overview
La performance de chargement d'une page web est un facteur déterminant pour l'expérience utilisateur, le taux de conversion et le référencement naturel (SEO) via les indicateurs **Core Web Vitals** de Google [1]. L'HTML moderne propose de nombreuses fonctionnalités déclaratives permettant d'optimiser le chemin critique du rendu, de différer le chargement des ressources non essentielles et d'accélérer la vitesse d'affichage perçue par l'utilisateur [1] [2].

### Core Concepts & Terminology
*   **Chemin Critique du Rendu (Critical Rendering Path)** : La séquence d'étapes que le navigateur effectue pour convertir l'HTML, le CSS et le JavaScript en pixels réels à l'écran [2].
*   **Core Web Vitals** : Trois indicateurs de performance clés mesurés par Google :
    *   **LCP (Largest Contentful Paint)** : Temps nécessaire pour afficher l'élément de contenu principal de la page [1].
    *   **FID / INP (Interaction to Next Paint)** : Mesure de la réactivité de la page aux interactions utilisateur.
    *   **CLS (Cumulative Layout Shift)** : Mesure de la stabilité visuelle de la page (décalages de mise en page) [1].
*   **Chargement Différé (Lazy Loading)** : Pratique consistant à retarder le chargement des ressources non visibles (images, iframes) jusqu'à ce que l'utilisateur fasse défiler la page à proximité [1].

### Important Performance Attributes & Hints

| Élément / Attribut | Rôle Fonctionnel | Valeurs Communes | Impact sur les Core Web Vitals |
| :--- | :--- | :--- | :--- |
| `loading="lazy"` | Diffère le chargement d'images ou d'iframes [1]. | `lazy`, `eager` | Améliore le LCP et réduit la bande passante [1]. |
| `fetchpriority` | Indique la priorité de chargement relative d'une ressource [2]. | `high`, `low`, `auto` | Améliore le LCP si appliqué sur l'image principale [2]. |
| `<link rel="preload">`| Force le téléchargement précoce d'une ressource critique [2]. | `as="font"`, `as="style"` | Évite le blocage du rendu et les flashs visuels [2]. |
| `<link rel="preconnect">`| Anticipe la connexion DNS/TCP/TLS avec un domaine tiers [2]. | URL absolue | Réduit le temps de chargement des polices ou API externes [2]. |
| `width` et `height` | Réserve l'espace d'affichage d'une image avant son chargement [1]. | Dimensions en pixels | **Majeur pour le CLS** (empêche les décalages) [1]. |

### Syntax & Code Examples

#### 1. Optimisation du `<head>` pour un Chargement Ultra-Rapide

```html
<head>
    <meta charset="UTF-8">
    <title>Page Web Haute Performance</title>

    <!-- 1. Connexion anticipée vers les serveurs de polices externes -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

    <!-- 2. Préchargement de la police d'écriture critique -->
    <link rel="preload" href="assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>

    <!-- 3. CSS bloquant minimal placé en haut -->
    <link rel="stylesheet" href="assets/css/main.css">

    <!-- 4. JavaScript applicatif non bloquant -->
    <script src="assets/js/app.js" defer></script>
</head>
```

#### 2. Optimisation des Images au-dessus et en-dessous de la ligne de flottaison

```html
<body>
    <!-- Image principale (Above the Fold) : Chargement immédiat et priorité maximale -->
    <header class="hero">
        <img src="assets/images/hero-banner.jpg" 
             alt="Notre nouveau produit phare" 
             width="1200" 
             height="600" 
             fetchpriority="high" 
             loading="eager">
    </header>

    <!-- Image secondaire (Below the Fold) : Chargement différé pour économiser la bande passante -->
    <main>
        <p>Contenu textuel de la page...</p>
        
        <img src="assets/images/product-details.jpg" 
             alt="Détails des connecteurs du produit" 
             width="600" 
             height="400" 
             loading="lazy">
    </main>
</body>
```

### Best Practices & Common Mistakes
*   **Ne jamais appliquer `loading="lazy"` sur les images du haut de page** : C'est une erreur classique de performance. Appliquer le lazy loading sur l'image principale de la page (ex. le logo du header ou la bannière hero) retarde considérablement son affichage et dégrade lourdement votre score **LCP** [1]. Utilisez toujours `loading="eager"` et `fetchpriority="high"` pour ces éléments.
*   **Toujours déclarer `width` et `height` sur les images** : Même si vous redimensionnez vos images en CSS (ex. `width: 100%; height: auto;`), déclarer les dimensions intrinsèques dans l'HTML permet au navigateur de calculer le ratio d'aspect et de réserver l'espace nécessaire avant le téléchargement de l'image, éliminant ainsi les décalages de mise en page (**CLS**) [1].
*   **Ne pas multiplier les balises de préchargement (`preload`)** : Précharger trop de ressources sature la bande passante réseau au démarrage de la page et retarde le chargement d'autres fichiers critiques. Limitez le préchargement aux polices de caractères principales et à l'image du bandeau hero [2].

### References
*   [1] [MDN Web Docs - Lazy loading for performance](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading)
*   [2] [web.dev - Optimize the Critical Rendering Path](https://web.dev/learn/performance/understanding-the-critical-path)
