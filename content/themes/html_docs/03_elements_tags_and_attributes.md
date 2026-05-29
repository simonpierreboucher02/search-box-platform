# HTML
## Elements, Tags, and Attributes

### Overview
Les éléments, les balises et les attributs constituent la syntaxe de base de l'HTML. Comprendre la distinction précise entre ces trois concepts est fondamental pour tout développeur web, car cela régit la manière dont le contenu est structuré, stylisé et rendu interactif par le navigateur [1].

### Core Concepts & Terminology
*   **Balise (Tag)** : C'est l'unité syntaxique de base. Elle commence par `<` et se termine par `>` [1]. Il existe des balises ouvrantes (ex. `<p>`) et des balises fermantes (ex. `</p>`) [1].
*   **Élément (Element)** : C'est le composant complet. Il comprend la balise ouvrante, le contenu textuel ou d'autres éléments imbriqués, et la balise fermante [1].
*   **Élément Vide (Void Element)** : Un élément qui ne peut pas contenir de contenu textuel ni d'autres éléments. Il n'a pas de balise fermante (ex. `<img>`, `<br>`, `<input>`) [1].
*   **Attribut (Attribute)** : Une propriété définie à l'intérieur de la balise ouvrante qui fournit des informations supplémentaires ou configure le comportement de l'élément [1].

```
┌─────────────────────────────── Élément ──────────────────────────────┐
│                                                                      │
  <p class="note">Ceci est un paragraphe d'information.</p>
  └──┬──┘ ──┬──┘  └─────────────────┬────────────────┘ └───┬───┘
   Balise Attribut               Contenu                 Balise
  Ouvrante                                              Fermante
```

### Syntax & Workflows
Les attributs sont toujours déclarés dans la balise ouvrante [1]. Ils se composent d'un nom et d'une valeur, séparés par un signe égal (`=`) [1]. La valeur doit être entourée de guillemets doubles (`"`) ou simples (`'`) [1].

```html
<!-- Exemple d'élément complexe avec attributs multiples -->
<a href="https://example.com" target="_blank" rel="noopener noreferrer" class="cta-link">Visiter le site</a>

<!-- Exemple d'élément vide (Void Element) -->
<img src="assets/images/logo.svg" alt="Logo de l'entreprise" width="150" height="50">
```

### Classification of Attributes

#### 1. Attributs Globaux (Global Attributes)
Ces attributs peuvent être appliqués à n'importe quel élément HTML [2].

*   `class` : Permet de cibler l'élément avec des règles CSS ou des scripts JavaScript [1].
*   `id` : Définit un identifiant unique dans tout le document [1].
*   `style` : Permet d'appliquer des styles CSS directement sur l'élément (déconseillé en production).
*   `title` : Ajoute une info-bulle textuelle au survol.
*   `data-*` : Attributs de données personnalisés permettant de stocker des informations privées pour JavaScript [2].

#### 2. Attributs Spécifiques
Ces attributs ne s'appliquent qu'à certains éléments précis.
*   `href` sur `<a>` (URL de destination) [3].
*   `src` sur `<img>` (source de l'image) [1].
*   `alt` sur `<img>` (texte alternatif pour l'accessibilité) [1].

#### 3. Attributs Booléens
Leur simple présence sur l'élément active la propriété, sans qu'il soit nécessaire de leur attribuer une valeur [1].

```html
<!-- Syntaxe recommandée -->
<input type="text" required disabled>

<!-- Syntaxe alternative valide mais verbeuse -->
<input type="text" required="required" disabled="disabled">
```

### Best Practices & Common Mistakes
*   **Toujours fermer les balises non vides** : Bien que les navigateurs modernes corrigent souvent les balises manquantes, cela peut perturber l'arbre DOM et causer des bugs CSS difficiles à diagnostiquer.
*   **Utiliser des guillemets pour les valeurs d'attributs** : Omettre les guillemets (ex. `<div class=container>`) est techniquement toléré si la valeur ne contient pas d'espaces, mais c'est une mauvaise pratique qui génère des erreurs dès qu'un espace est introduit [1].
*   **Unicité des ID** : L'attribut `id` doit être absolument unique au sein d'une même page HTML. Les doublons cassent la validation HTML, le ciblage CSS et les scripts JavaScript (`document.getElementById`).

### Accessibility Considerations
L'utilisation correcte des attributs est vitale pour l'accessibilité. Par exemple, l'attribut `alt` sur un élément `<img>` doit impérativement décrire le contenu sémantique de l'image pour les lecteurs d'écran [1]. Si l'image est purement décorative, l'attribut `alt` doit être laissé vide (`alt=""`) pour que les technologies d'assistance l'ignorent sciemment [1].

### References
*   [1] [MDN Web Docs - Basic HTML syntax](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax)
*   [2] [MDN Web Docs - HTML attributes reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes)
*   [3] [MDN Web Docs - Anchor element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a)
