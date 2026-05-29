# HTML
## Headings and Document Outline

### Overview
Les titres (`<h1>` à `<h6>`) définissent la structure hiérarchique et logique d'un document HTML [1]. Ils permettent d'établir un plan de document (*document outline*) clair, indispensable pour la navigation des utilisateurs, l'accessibilité numérique et l'indexation par les moteurs de recherche [2] [3].

### Core Concepts & Terminology
*   **Hiérarchie des Titres** : L'organisation des titres du niveau le plus important (`<h1>`) au niveau le plus bas (`<h6>`) [1].
*   **Plan de Document (Document Outline)** : La structure logique générée par l'imbrication des titres. Contrairement aux spécifications initiales d'HTML5, l'algorithme de plan de document basé sur les éléments de sectionnement (comme `<section>` ou `<article>`) n'a jamais été implémenté par les navigateurs ni par les technologies d'assistance [4]. La hiérarchie repose donc exclusivement sur le choix des balises de titre réelles [4].

```
Plan de Document Typique :
└── <h1> Titre Principal de la Page
    ├── <h2> Section Majeure A
    │   ├── <h3> Sous-section A.1
    │   └── <h3> Sous-section A.2
    └── <h2> Section Majeure B
```

### Important Elements & Attributes

| Élément | Rôle Sémantique | Rendu Visuel par Défaut | Recommandation d'Usage |
| :--- | :--- | :--- | :--- |
| `<h1>` | Titre de niveau 1 (le plus haut) | Taille de police très grande, gras | **Un seul par page**, représentant le sujet principal [3]. |
| `<h2>` | Titre de niveau 2 | Taille de police grande, gras | Délimite les sections principales du document [1]. |
| `<h3>` | Titre de niveau 3 | Taille de police moyenne, gras | Délimite les sous-sections [1]. |
| `<h4>` à `<h6>` | Titres de niveaux 4 à 6 | Tailles de police dégressives, gras | Pour les structures de contenu très imbriquées [1]. |
| `<hgroup>` | Groupe de titres sémantiques | Aucun style spécifique | Permet de grouper un titre avec un sous-titre ou un slogan [2]. |

### Syntax & Code Examples

```html
<!-- Exemple de structure de titres sémantique -->
<header>
    <hgroup>
        <h1>Le Guide Ultime de l'HTML</h1>
        <p>Maîtriser le développement web sémantique</p>
    </hgroup>
</header>

<main>
    <h2>1. Introduction aux technologies du web</h2>
    <p>Le web repose sur trois piliers majeurs...</p>

    <h3>1.1 Le rôle de l'HTML</h3>
    <p>L'HTML structure le contenu...</p>

    <h3>1.2 Le rôle du CSS</h3>
    <p>Le CSS gère la présentation...</p>

    <h2>2. Les bases de la sémantique</h2>
    <p>La sémantique consiste à donner du sens...</p>
</main>
```

### Best Practices & Common Mistakes
*   **Ne jamais sauter de niveau de titre** : La structure doit toujours descendre de manière séquentielle (ex. passer de `<h2>` directement à `<h4>` sans `<h3>` intermédiaire est une erreur grave d'accessibilité) [3].
*   **Ne pas choisir un titre pour sa taille visuelle** : Si vous souhaitez qu'un titre `<h3>` apparaisse visuellement aussi grand qu'un `<h2>`, appliquez-lui une classe CSS (`font-size`). Ne remplacez pas la balise sémantique par une autre uniquement pour des raisons de design [3].
*   **Un seul `<h1>` par page** : Bien que l'HTML5 autorise techniquement plusieurs `<h1>` si chacun est placé dans un élément de sectionnement distinct, la recommandation unanime des experts en accessibilité et SEO est de n'utiliser qu'un seul `<h1>` unique par page, agissant comme le titre principal du document [3].

### Accessibility & SEO Considerations
*   **Accessibilité** : Les utilisateurs de lecteurs d'écran utilisent fréquemment des raccourcis clavier (touche `H` sur NVDA/JAWS) pour lister les titres et sauter directement d'une section à l'autre. Une structure de titres brisée rend la navigation extrêmement difficile pour ces utilisateurs [3].
*   **SEO** : Les moteurs de recherche accordent une importance primordiale au contenu des balises `<h1>` et `<h2>` pour comprendre le sujet traité par la page. Un `<h1>` bien rédigé contenant les mots-clés principaux est l'un des facteurs de référencement on-page les plus puissants.

### References
*   [1] [MDN Web Docs - Heading Elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements)
*   [2] [MDN Web Docs - HTML elements reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements)
*   [3] [W3C WAI - Headings Tutorial](https://www.w3.org/WAI/tutorials/page-structure/headings/)
*   [4] [Adrian Roselli - There Is No Document Outline Algorithm](https://adrianroselli.com/2016/08/there-is-no-document-outline-algorithm.html)
