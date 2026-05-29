# HTML
## SEO-Oriented HTML

### Overview
Le **SEO (Search Engine Optimization)** ou référencement naturel regroupe l'ensemble des techniques visant à optimiser la visibilité d'un site web dans les résultats des moteurs de recherche (SERP) [1]. Un code HTML sémantiquement riche, structuré et valide est le prérequis technique indispensable pour permettre aux robots d'indexation (comme Googlebot) de parcourir, comprendre et évaluer la pertinence d'une page web [1] [2].

### Core Concepts & Terminology
*   **Balises de Titre et Description** : Éléments du `<head>` qui forment le "snippet" affiché dans les résultats de recherche [1].
*   **Données Structurées (Schema.org)** : Balisage standardisé permettant de fournir des informations explicites sur le sens de la page aux moteurs de recherche (ex. fiche produit, avis, événement) [2].
*   **Open Graph (OG) & Twitter Cards** : Protocoles de métadonnées permettant de contrôler l'apparence de la page lorsqu'elle est partagée sur les réseaux sociaux (Facebook, LinkedIn, X) [3].
*   **URL Canonique** : Métadonnée indiquant aux moteurs de recherche l'URL officielle et préférée d'une page pour éviter le contenu dupliqué (*duplicate content*) [1].

### Important SEO Elements & Meta Tags

| Élément / Attribut | Rôle Fonctionnel | Limites de Taille Conseillées | Impact SEO |
| :--- | :--- | :--- | :--- |
| `<title>` | Titre principal de la page dans les SERP [1]. | **50 à 60 caractères** (environ 600px) | Majeur. C'est le signal on-page le plus fort [1]. |
| `<meta name="description">` | Résumé du contenu affiché sous le titre [1]. | **150 à 160 caractères** (environ 960px) | Moyen. Influence le taux de clic (CTR) [1]. |
| `<link rel="canonical">` | Indique l'URL de référence officielle [1]. | N/A | Majeur. Prévient les pénalités de contenu dupliqué [1]. |
| `<meta name="robots">` | Donne des instructions d'indexation aux robots [1]. | N/A | Majeur. Permet d'empêcher l'indexation de pages privées [1]. |
| `<h1>` à `<h6>` | Hiérarchise le contenu textuel [1]. | N/A | Établit la structure thématique de la page [1]. |

### Syntax & Code Examples

#### 1. Métadonnées SEO et Réseaux Sociaux Complètes (dans le `<head>`)

```html
<head>
    <meta charset="UTF-8">
    <title>Recette de Tarte au Citron Meringuée Facile - Chef Gourmet</title>
    <meta name="description" content="Réussissez votre tarte au citron meringuée à coup sûr grâce à notre recette pas à pas illustrée. Conseils de chef, astuces de cuisson et meringue parfaite.">
    
    <!-- URL Canonique -->
    <link rel="canonical" href="https://www.example.com/recettes/tarte-citron-meringuee">

    <!-- Métadonnées Open Graph (Facebook / LinkedIn) -->
    <meta property="og:type" content="article">
    <meta property="og:title" content="Tarte au Citron Meringuée Facile - Recette pas à pas">
    <meta property="og:description" content="La recette ultime pour une meringue croustillante et un lemon curd onctueux.">
    <meta property="og:image" content="https://www.example.com/images/tarte-citron.jpg">
    <meta property="og:url" content="https://www.example.com/recettes/tarte-citron-meringuee">
    <meta property="og:site_name" content="Chef Gourmet">

    <!-- Twitter Cards -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Tarte au Citron Meringuée Facile">
    <meta name="twitter:description" content="Conseils de chef et astuces de cuisson pour une tarte parfaite.">
    <meta name="twitter:image" content="https://www.example.com/images/tarte-citron.jpg">
</head>
```

#### 2. Données Structurées au Format JSON-LD (dans le `<head>` ou le `<body>`)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "Tarte au Citron Meringuée Facile",
  "author": {
    "@type": "Person",
    "name": "Chef Gourmet"
  },
  "datePublished": "2026-05-29",
  "description": "La recette ultime pour une meringue croustillante et un lemon curd onctueux.",
  "prepTime": "PT30M",
  "cookTime": "PT45M",
  "recipeYield": "8 portions",
  "recipeCategory": "Dessert"
}
</script>
```

### Best Practices & Common Mistakes
*   **Éviter les titres dupliqués** : Chaque page de votre site doit posséder une balise `<title>` unique et descriptive. Avoir des centaines de pages partageant le même titre perturbe gravement l'indexation de Google.
*   **Ne pas masquer de texte pour manipuler les algorithmes** : Cacher du texte contenant des mots-clés (via `display: none` ou une couleur identique à l'arrière-plan) est une technique de *Black Hat SEO* lourdement pénalisée par les moteurs de recherche (bourrage de mots-clés ou *keyword stuffing*).
*   **Utiliser des URL canoniques auto-référencées** : Même si une page n'a pas de doublons, il est recommandé de lui attribuer une balise canonique pointant vers elle-même pour éviter que des paramètres de tracking d'URL (ex. `?utm_source=twitter`) ne créent du contenu dupliqué accidentel.

### References
*   [1] [Google Search Central - Special Meta Tags and Attributes Supported by Google](https://developers.google.com/search/docs/crawling-indexing/special-tags)
*   [2] [Open Graph Protocol Official Specification](https://ogp.me/)
*   [3] [Schema.org Official Reference](https://schema.org)
