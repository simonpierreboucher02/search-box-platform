# HTML
## Links and Navigation

### Overview
Les liens hypertexte constituent l'essence même du web (le "HT" de HTML pour *HyperText*) [1]. Ils permettent de connecter des documents entre eux, de naviguer au sein d'une même page ou de déclencher des actions spécifiques (comme l'envoi d'un e-mail ou un appel téléphonique) [1]. L'organisation de ces liens au sein d'éléments de navigation sémantiques est cruciale pour l'architecture de l'information d'un site [2].

### Core Concepts & Terminology
*   **L'Ancre (`<a>`)** : L'élément HTML utilisé pour créer un lien [1].
*   **La Cible (Destination)** : L'adresse URL ou l'identifiant interne vers lequel pointe le lien [1].
*   **Le Lien d'Ancre (Jump Link)** : Un lien pointant vers un identifiant (`id`) spécifique au sein du même document [3].
*   **La Navigation (`<nav>`)** : Un élément sémantique regroupant un ensemble de liens de navigation majeurs [2].

### Important Elements & Attributes

| Élément / Attribut | Type | Rôle Fonctionnel | Valeurs Communes |
| :--- | :--- | :--- | :--- |
| `<a>` | Élément | Crée un lien hypertexte [1]. | Contenu textuel ou image [1]. |
| `href` | Attribut | Spécifie la destination du lien [1]. | URL, `#id`, `mailto:`, `tel:` [1]. |
| `target` | Attribut | Détermine où ouvrir le lien [1]. | `_self` (par défaut), `_blank` (nouvel onglet) [1]. |
| `rel` | Attribut | Définit la relation avec la cible [1]. | `noopener`, `noreferrer`, `nofollow` [1]. |
| `<nav>` | Élément | Regroupe les liens de navigation principaux [2]. | Menus de navigation, tables des matières [2]. |

### Syntax & Code Examples

```html
<!-- Exemple de menu de navigation sémantique -->
<nav aria-label="Navigation principale">
    <ul>
        <li><a href="/">Accueil</a></li>
        <li><a href="/a-propos">À propos</a></li>
        <li><a href="/services">Services</a></li>
        <li><a href="#contact">Contact (Ancre interne)</a></li>
    </ul>
</nav>

<!-- Lien externe sécurisé s'ouvrant dans un nouvel onglet -->
<p>
    Pour en savoir plus, consultez les 
    <a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">Ressources MDN</a>.
</p>

<!-- Liens d'action spécifiques -->
<p>
    Contactez-nous par <a href="mailto:contact@example.com">e-mail</a> 
    ou par <a href="tel:+33102030405">téléphone</a>.
</p>
```

### Best Practices & Common Mistakes
*   **Sécuriser l'ouverture dans un nouvel onglet** : Lors de l'utilisation de `target="_blank"`, il est impératif d'ajouter l'attribut `rel="noopener noreferrer"`. Sans cela, la page cible obtient un accès au contexte d'exécution de la page d'origine via l'objet JavaScript `window.opener`, ce qui pose un risque de sécurité majeur (vulnérabilité de détournement d'onglet) [1].
*   **Éviter les intitulés de liens génériques** : Les textes de liens comme "Cliquez ici" ou "En savoir plus" sont des erreurs majeures d'accessibilité et de SEO. Le texte du lien doit être explicite et décrire précisément la destination, même s'il est lu hors contexte [1].
*   **Ne pas utiliser de liens vides** : Évitez les syntaxes de type `<a href="#">` ou `<a href="javascript:void(0)">` pour déclencher des actions JavaScript. Si l'élément ne navigue pas vers une URL, utilisez un élément `<button>` [1].

### Accessibility & SEO Considerations
*   **Accessibilité** : Les utilisateurs de lecteurs d'écran naviguent souvent en extrayant la liste complète des liens de la page. Si tous les liens s'appellent "En savoir plus", la page devient inutilisable. De plus, si un lien ouvre un nouvel onglet, il est recommandé d'en avertir l'utilisateur, par exemple via une icône avec un texte alternatif approprié ou un avertissement textuel invisible (ex. `(s'ouvre dans un nouvel onglet)`).
*   **SEO** : L'attribut `href` doit contenir des URL valides que les moteurs de recherche peuvent suivre pour découvrir et indexer d'autres pages. Le texte d'ancrage (le texte cliquable du lien) est utilisé par les algorithmes de recherche pour évaluer la pertinence de la page cible par rapport à un mot-clé donné.

### References
*   [1] [MDN Web Docs - Anchor element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a)
*   [2] [MDN Web Docs - Navigation element (nav)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/nav)
*   [3] [WWU - How to Create an Anchor (Jump) Link](https://marcom.wwu.edu/how-create-anchor-jump-link)
