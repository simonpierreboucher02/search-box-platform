# HTML
## HTML Document Structure

### Overview
La structure d'un document HTML5 constitue le squelette architectural sur lequel repose l'intégralité d'une page web. Elle définit comment les données et métadonnées sont organisées pour être correctement interprétées par les navigateurs, les robots d'indexation et les technologies d'assistance [1]. Une structure standardisée garantit la cohérence du rendu visuel et fonctionnel.

### Core Concepts & Terminology
Un document HTML est structuré de manière hiérarchique sous la forme d'un arbre de nœuds (DOM). Les composants essentiels de cette structure globale sont :
*   **Le Doctype** : La déclaration initiale obligatoire qui détermine le mode de rendu [1].
*   **La Racine (`<html>`)** : L'élément englobant qui contient l'ensemble du document [1].
*   **L'En-tête (`<head>`)** : Le conteneur de métadonnées non visibles destinées au navigateur et aux moteurs de recherche [1].
*   **Le Corps (`<body>`)** : Le conteneur du contenu visible affiché à l'utilisateur [1].

### Syntax & Structural Blueprint
Voici le canevas structurel standard et minimal pour tout projet web moderne en production :

```html
<!DOCTYPE html>
<html lang="fr-FR">
<head>
    <!-- Déclaration de l'encodage des caractères -->
    <meta charset="UTF-8">
    
    <!-- Configuration de la fenêtre d'affichage pour le responsive design -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    
    <!-- Titre unique de la page affiché dans l'onglet du navigateur -->
    <title>Structure de Document Standardisée - Projet Production</title>
    
    <!-- Liens vers les ressources externes (CSS) -->
    <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
    <!-- Le contenu de la page commence ici -->
    <header>
        <h1>Mon Site Web</h1>
    </header>
    <main>
        <p>Contenu principal de la page.</p>
    </main>
    <footer>
        <p>&copy; 2026 Manus AI. Tous droits réservés.</p>
    </footer>
</body>
</html>
```

### Important Elements & Attributes

| Élément | Attributs Clés | Rôle Fonctionnel | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| `<!DOCTYPE html>` | Aucun | Force le navigateur à utiliser le **Standards Mode** plutôt que le **Quirks Mode** [1]. | Doit être la toute première ligne du fichier, sans espace avant [1]. |
| `<html >` | `lang` | Définit la racine du document et spécifie la langue principale du contenu [1]. | L'attribut `lang` est obligatoire pour l'accessibilité et la synthèse vocale [1]. |
| `<head>` | Aucun | Contient toutes les métadonnées de la page [1]. | Placer l'encodage `<meta charset="utf-8">` en tout premier dans le `<head>` [1]. |
| `<body>` | Aucun | Englobe tout le contenu interactif et visuel présenté à l'utilisateur [1]. | Il ne peut y avoir qu'un seul élément `<body>` par document HTML [1]. |

### Best Practices & Common Mistakes
*   **Omission du Doctype** : L'absence de `<!DOCTYPE html>` bascule le navigateur en *Quirks Mode*, ce qui provoque des comportements imprévisibles sur la mise en page CSS et l'interprétation des scripts.
*   **Mauvais positionnement de l'encodage** : Le `<meta charset="utf-8">` doit être déclaré dans les 1024 premiers octets du document (idéalement en première ligne du `<head>`) pour éviter que le navigateur ne commence à parser le titre ou les scripts avec un mauvais jeu de caractères [1].
*   **Omission de l'attribut `lang`** : Ne pas définir `lang="fr"` (ou la langue appropriée) empêche les traducteurs automatiques de fonctionner correctement et nuit gravement à l'expérience des utilisateurs de lecteurs d'écran.

### Accessibility, SEO & Performance
*   **Accessibilité** : L'attribut `lang` permet aux technologies d'assistance de charger le bon dictionnaire de prononciation.
*   **SEO** : Les moteurs de recherche exploitent le `<title>` du `<head>` comme lien principal dans les pages de résultats de recherche (SERP). Un titre descriptif et unique par page est indispensable.
*   **Performance** : Placer les balises `<link rel="stylesheet">` dans le `<head>` permet au navigateur de charger et de construire l'arbre CSSOM parallèlement au parsing de l'HTML, évitant ainsi le phénomène de flash de contenu non stylisé (*FOUC - Flash of Unstyled Content*) [1].

### References
*   [1] [web.dev - Document structure](https://web.dev/learn/html/document-structure)
*   [2] [MDN Web Docs - HTML document structure](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax)
