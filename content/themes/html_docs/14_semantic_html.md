# HTML
## Semantic HTML

### Overview
L'HTML sémantique consiste à utiliser des balises HTML qui décrivent précisément la nature, le sens et le rôle du contenu qu'elles englobent, plutôt que son apparence visuelle [1]. L'introduction d'HTML5 a considérablement enrichi le langage en proposant des éléments structurels dédiés qui permettent de définir l'architecture logique d'une page web moderne [1] [2].

### Core Concepts & Terminology
*   **Sémantique** : L'étude du sens des mots et des symboles. En développement web, cela signifie utiliser "le bon élément pour le bon travail" [1].
*   **Éléments Non Sémantiques** : Éléments neutres qui n'apportent aucune information sur leur contenu (ex. `<div>`, `<span>`) [1]. Ils ne doivent être utilisés que pour des besoins de mise en page (CSS) ou de regroupement technique.
*   **Éléments Sémantiques** : Éléments qui indiquent clairement leur rôle au navigateur, aux moteurs de recherche et aux technologies d'assistance (ex. `<article>`, `<nav>`, `<main>`) [1] [2].

### Structural Layout Blueprint
Voici comment s'organise l'architecture d'une page web moderne en utilisant exclusivement des éléments sémantiques :

```
┌────────────────────────────────────────────────────────┐
│                        <header>                        │
│   Logo, Titre du Site, Formulaire de Recherche         │
│   ┌────────────────────────────────────────────────┐   │
│   │                     <nav>                      │   │
│   └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────┐
│                         <main>                         │
│   Contenu Principal Unique du Document                 │
│   ┌──────────────────────────┐ ┌───────────────────┐   │
│   │        <article>         │ │      <aside>      │   │
│   │   Contenu Autonome       │ │   Barre Latérale  │   │
│   │   et Réutilisable        │ │   Contenu Lié     │   │
│   └──────────────────────────┘ └───────────────────┘   │
└────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────┐
│                        <footer>                        │
│   Copyright, Mentions Légales, Liens de Contact        │
└────────────────────────────────────────────────────────┘
```

### Important Semantic Elements

| Élément | Rôle Sémantique | Recommandation de Production |
| :--- | :--- | :--- |
| `<header>` | En-tête d'introduction contenant des logos, des titres ou des aides à la navigation [2]. | Peut être utilisé au niveau du document ou à l'intérieur d'un `<article>` [2]. |
| `<nav>` | Section contenant des liens de navigation majeurs [2]. | À réserver pour les menus principaux, pas pour les listes de liens secondaires du footer [2]. |
| `<main>` | Contient le contenu dominant et unique du document [2]. | **Un seul par page**. Ne doit pas être imbriqué dans `<article>` ou `<aside>` [2]. |
| `<article>` | Composition autonome et réutilisable indépendamment (ex. article de blog, fiche produit) [2]. | Doit idéalement posséder son propre titre (`<h2>` à `<h6>`) [2]. |
| `<section>` | Regroupement thématique générique de contenu [2]. | À utiliser uniquement si le contenu a un thème précis et possède un titre [2]. |
| `<aside>` | Contenu indirectement lié au sujet principal (barre latérale, encadré publicitaire) [2]. | Peut être retiré de la page sans nuire à la compréhension du contenu principal [2]. |
| `<footer>` | Pied de page contenant des métadonnées, des droits d'auteur ou des liens de contact [2]. | Généralement placé en bas de page, mais peut aussi clore un `<article>` [2]. |

### Best Practices & Common Mistakes
*   **Éviter la "Divite" (*Divitis*)** : Pratique consistant à structurer l'intégralité d'une page à l'aide d'éléments `<div>` imbriqués à l'infini (ex. `<div class="header">`, `<div class="nav">`). Remplacez ces conteneurs neutres par leurs équivalents sémantiques natifs [2].
*   **Ne pas confondre `<section>` et `<div>`** : L'élément `<section>` n'est pas un conteneur générique pour appliquer des styles CSS. Si vous avez besoin d'envelopper du contenu uniquement pour le centrer ou lui appliquer un arrière-plan, utilisez une `<div>`. Utilisez `<section>` uniquement si le bloc regroupe un thème sémantique précis et commence par un titre [2].
*   **Ne pas imbriquer `<main>` de manière incorrecte** : L'élément `<main>` représente le cœur du document. Il ne doit jamais être imbriqué à l'intérieur d'éléments de sectionnement comme `<article>`, `<aside>`, `<header>` ou `<nav>` [2].

### References
*   [1] [MDN Web Docs - Semantics Glossary](https://developer.mozilla.org/en-US/docs/Glossary/Semantics)
*   [2] [MDN Web Docs - HTML elements reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements)
*   [3] [Dev.to - Ditch the dreaded div](https://dev.to/kieran6roberts/ditch-the-dreaded-div-semantic-html-elements-we-should-use-instead-1k60)
