# HTML
## Metadata and the Head Element

### Overview
L'élément `<head>` sert de conteneur pour toutes les métadonnées d'un document HTML [1]. Bien que ces informations ne soient pas directement visibles par l'utilisateur final dans la fenêtre d'affichage, elles sont indispensables au bon fonctionnement de la page, à son affichage sur les différents appareils, à sa sécurité, à son référencement et à sa liaison avec les ressources externes (CSS, JS) [1] [2].

### Core Concepts & Terminology
*   **Métadonnées** : Données décrivant d'autres données. En HTML, elles configurent l'encodage, le comportement de la fenêtre d'affichage, le titre de la page et les directives d'indexation [1] [2].
*   **Encodage des Caractères (Charset)** : Le jeu de caractères utilisé pour décoder et afficher correctement le texte (le standard absolu moderne est UTF-8) [2].
*   **Fenêtre d'Affichage (Viewport)** : La zone visible de la page web, cruciale pour configurer le responsive design sur mobile [2].

### Important Head Elements

| Élément | Attributs Clés | Rôle Fonctionnel | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| `<meta charset>` | `charset` | Définit le jeu de caractères du document [2]. | Toujours utiliser `utf-8` et le placer en tout premier dans le `<head>` [2]. |
| `<title>` | Aucun | Définit le titre de la page affiché dans l'onglet du navigateur [2]. | Indispensable. Doit être unique et descriptif pour chaque page [2]. |
| `<meta name="viewport">`| `content` | Contrôle la taille et l'échelle de la fenêtre d'affichage [2]. | Utiliser `width=device-width, initial-scale=1.0` pour le responsive [2]. |
| `<link>` | `rel`, `href`, `type` | Établit une relation avec une ressource externe (CSS, favicons) [1] [2]. | Utiliser pour charger les feuilles de style de manière non bloquante [2]. |
| `<style>` | Aucun | Permet d'intégrer du code CSS directement dans le document [2]. | À éviter pour le CSS global, utile pour les styles critiques de premier rendu [2]. |
| `<script>` | `src`, `defer`, `async` | Charge et exécute du code JavaScript [2]. | Utiliser l'attribut `defer` pour ne pas bloquer le parsing de l'HTML [2]. |

### Syntax & Code Examples

```html
<!DOCTYPE html>
<html lang="fr-FR">
<head>
    <!-- 1. Encodage des caractères (doit être le premier élément) -->
    <meta charset="UTF-8">

    <!-- 2. Configuration du Viewport pour le Responsive Design -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <!-- 3. Titre de la page (SEO et onglet) -->
    <title>Maîtriser les Métadonnées HTML - Guide Expert</title>

    <!-- 4. Métadonnées descriptives standard -->
    <meta name="description" content="Découvrez comment structurer l'en-tête de vos documents HTML5 pour optimiser le SEO, la performance et l'accessibilité de vos pages.">
    <meta name="author" content="Manus AI">

    <!-- 5. Favicons et icônes d'appareils -->
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/icon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">

    <!-- 6. Liaison avec les feuilles de style externes -->
    <link rel="stylesheet" href="assets/css/main.css">

    <!-- 7. Scripts JavaScript chargés de manière non bloquante -->
    <script src="assets/js/app.js" defer></script>
</head>
<body>
    <!-- Contenu visible -->
</body>
</html>
```

### Best Practices & Common Mistakes
*   **Ne pas placer l'encodage trop bas** : Si `<meta charset="utf-8">` est placé après le titre ou après un script volumineux, le navigateur peut commencer à parser le document avec un encodage par défaut incorrect, ce qui provoque l'affichage de caractères corrompus (ex. "g&eacute;n&eacute;ral" au lieu de "général") [2].
*   **Éviter de bloquer le rendu avec du CSS volumineux en ligne** : L'utilisation excessive de la balise `<style>` dans le `<head>` alourdit le document HTML initial. Privilégiez les fichiers CSS externes qui peuvent être mis en cache par le navigateur.
*   **Ne pas désactiver le zoom utilisateur** : Évitez d'ajouter `user-scalable=no` ou `maximum-scale=1.0` dans la configuration du viewport. Cela empêche les personnes malvoyantes de zoomer pour lire le texte, ce qui constitue une violation grave des critères d'accessibilité (WCAG).

### References
*   [1] [web.dev - Document structure](https://web.dev/learn/html/document-structure)
*   [2] [MDN Web Docs - Webpage metadata in the head](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata)
