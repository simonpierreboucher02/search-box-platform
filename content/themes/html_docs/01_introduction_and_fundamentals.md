# HTML
## Introduction and Fundamentals

### Overview
Le **HyperText Markup Language (HTML)** est le langage de balisage standard conçu pour structurer et présenter le contenu sur le World Wide Web [1]. Géré conjointement par le **WHATWG (Web Hypertext Application Technology Working Group)** sous la forme d'un standard vivant (*Living Standard*) [2], l'HTML constitue la couche fondamentale de la pile technologique du web, complétée par CSS pour la présentation et JavaScript pour le comportement interactif.

### Core Concepts & Terminology
L'HTML repose sur l'idée de structurer un texte brut à l'aide de balises pour lui conférer une signification sémantique et logique. Les concepts clés incluent :
*   **Le Document HTML** : Un fichier texte portant l'extension `.html` contenant l'ensemble des balises et du texte [3].
*   **La Balise (Tag)** : Un marqueur syntaxique délimité par des chevrons (`<` et `>`). Elles fonctionnent généralement par paires : une balise ouvrante (ex. `<p>`) et une balise fermante (ex. `</p>`) [3].
*   **L'Élément (Element)** : L'ensemble constitué par la balise ouvrante, le contenu interne et la balise fermante [3].
*   **L'Attribut (Attribute)** : Une métadonnée fournie dans la balise ouvrante sous la forme `nom="valeur"`, modifiant le comportement ou l'apparence de l'élément [3].
*   **L'Arbre DOM (Document Object Model)** : La représentation structurée en mémoire du document HTML générée par le navigateur pour permettre l'interaction via JavaScript [2].

### Syntax & Standards
La syntaxe HTML moderne suit les règles définies par le standard vivant du WHATWG. Contrairement au XHTML historique, l'HTML5 est tolérant aux erreurs, mais le respect rigoureux des normes garantit la robustesse en production.

```html
<!-- Exemple de syntaxe standardisée -->
<p class="introduction">Ceci est un paragraphe avec un attribut <strong class="highlight">important</strong>.</p>
```

#### Les Règles de Syntaxe Fondamentales :
1.  **Sensibilité à la casse** : Bien que les balises HTML ne soient pas sensibles à la casse (ex. `<DIV>` est techniquement équivalent à `<div>`), la recommandation professionnelle absolue est d'utiliser exclusivement des minuscules pour assurer la cohérence et la lisibilité du code [3].
2.  **Imbrication correcte** : Les éléments doivent être fermés dans l'ordre inverse de leur ouverture. Une imbrication incorrecte force le navigateur à deviner l'intention du développeur, ce qui peut provoquer des anomalies de rendu majeures [3].

```html
<!-- CORRECT -->
<p>Ceci est <em>important</em>.</p>

<!-- INCORRECT -->
<p>Ceci est <em>important.</p></em>
```

3.  **Attributs booléens** : Certains attributs n'ont pas besoin de valeur. Leur simple présence équivaut à `true`, tandis que leur absence équivaut à `false` (ex. `disabled`, `required`, `checked`) [3].

### Common Workflows & Elements
Le flux de travail standard pour créer un document HTML commence par la déclaration du type de document et la mise en place de la structure racine.

```html
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Introduction à l'HTML</title>
</head>
<body>
    <h1>Bienvenue sur le Web</h1>
    <p>Le contenu visible s'écrit ici.</p>
</body>
</html>
```

#### Éléments de Base Indispensables :
*   `<!DOCTYPE html>` : Indique au navigateur d'utiliser le mode de rendu standard plutôt que le mode de compatibilité historique (*quirks mode*) [4].
*   `<html>` : L'élément racine du document [4].
*   `<head>` : Contient les métadonnées non visibles directement, telles que l'encodage, le titre et les liens vers les feuilles de style [4].
*   `<body>` : Contient tout le contenu destiné à être affiché à l'utilisateur [4].

### Best Practices & Common Mistakes
*   **Toujours spécifier l'attribut `lang`** sur l'élément `<html>` [4]. Cela permet aux moteurs de recherche d'indexer correctement la langue de la page et aux lecteurs d'écran d'adopter la bonne prononciation synthétique.
*   **Éviter l'omission des guillemets** autour des valeurs d'attributs. Bien que l'HTML5 l'autorise dans certains cas, cela introduit des risques d'erreurs de parsing si la valeur contient des espaces [3].
*   **Ne pas confondre balises physiques et sémantiques** : Utiliser `<strong>` au lieu de `<b>` pour l'importance, et `<em>` au lieu de `<i>` pour l'emphase sémantique [5] [6].

### Accessibility & SEO Considerations
L'HTML est le fondement de l'accessibilité web. Un balisage sémantiquement correct permet aux technologies d'assistance (comme les lecteurs d'écran JAWS ou NVDA) de naviguer de manière autonome dans le document. L'utilisation d'éléments natifs garantit également un meilleur référencement naturel (SEO), car les robots d'indexation des moteurs de recherche s'appuient sur la structure sémantique pour comprendre le sujet et la hiérarchie de la page.

### Browser Compatibility
L'HTML5 bénéficie d'une compatibilité universelle sur l'ensemble des navigateurs modernes (Chrome, Firefox, Safari, Edge). Les éléments obsolètes (comme `<font>` ou `<center>`) ne doivent plus être utilisés car ils sont retirés des spécifications actives et peuvent cesser d'être supportés.

### References
*   [1] [WHATWG HTML Living Standard - Introduction](https://html.spec.whatwg.org/multipage/introduction.html)
*   [2] [MDN Web Docs - HTML basics](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax)
*   [3] [MDN Web Docs - Basic HTML syntax](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax)
*   [4] [web.dev - Document structure](https://web.dev/learn/html/document-structure)
*   [5] [MDN Web Docs - Strong element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/strong)
*   [6] [MDN Web Docs - Emphasis element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/em)
