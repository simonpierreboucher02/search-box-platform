# HTML
## Accessibility and ARIA

### Overview
L'accessibilité numérique consiste à concevoir des sites web utilisables par tous, y compris les personnes en situation de handicap (moteur, visuel, auditif ou cognitif) [1]. L'HTML sémantique est le fondement absolu de l'accessibilité [1]. Lorsque l'HTML natif ne suffit pas pour décrire des composants d'interface riches ou dynamiques, la spécification **WAI-ARIA (Accessible Rich Internet Applications)** intervient pour enrichir l'arbre d'accessibilité du navigateur [1] [2].

### Core Concepts & Terminology
*   **L'Arbre d'Accessibilité (Accessibility Tree)** : Une structure de données générée par le navigateur à partir du DOM, exposant les rôles, états et propriétés de chaque élément aux technologies d'assistance (lecteurs d'écran, plages braille).
*   **ARIA (Accessible Rich Internet Applications)** : Un ensemble d'attributs spéciaux (commençant par `aria-`) et de rôles permettant de combler les lacunes sémantiques de l'HTML [1].
*   **Rôle ARIA (`role="..."`)** : Définit la nature d'un élément (ex. `role="tabpanel"`, `role="progressbar"`) [2].
*   **États et Propriétés ARIA** : Attributs dynamiques décrivant l'état d'un composant (ex. `aria-expanded="true"`, `aria-hidden="false"`) [3].

### The Golden Rules of ARIA
> **La Première Règle d'ARIA** :
> "Si vous pouvez utiliser un élément ou un attribut HTML natif possédant déjà la sémantique et le comportement requis, faites-le plutôt que de réutiliser un élément neutre et d'y ajouter du code ARIA pour le rendre accessible." [1]

> **La Deuxième Règle d'ARIA** :
> "Pas d'ARIA vaut mieux qu'un mauvais ARIA." Un balisage ARIA incorrect ou mal synchronisé induit en erreur les technologies d'assistance et détériore gravement l'accessibilité de la page [1].

### Important ARIA Attributes

| Attribut | Rôle Fonctionnel | Valeurs Communes | Exemple d'Usage |
| :--- | :--- | :--- | :--- |
| `aria-label` | Définit une étiquette textuelle invisible pour remplacer ou enrichir le texte de l'élément [3]. | Chaîne de caractères libre | `<button aria-label="Fermer le menu">X</button>` |
| `aria-labelledby` | Lie l'élément à un autre élément servant d'étiquette via son `id` [3]. | Identifiant (`id`) d'un autre élément | `<div role="dialog" aria-labelledby="modal-title">` |
| `aria-describedby` | Lie l'élément à un texte descriptif plus long (ex. une aide à la saisie) [3]. | Identifiant (`id`) d'un autre élément | `<input id="pwd" aria-describedby="pwd-help">` |
| `aria-expanded` | Indique si un composant repliable (menu, accordéon) est ouvert ou fermé [3]. | `true`, `false` | Bouton déclencheur d'un menu déroulant. |
| `aria-hidden` | Masque l'élément et ses enfants pour les technologies d'assistance [3]. | `true`, `false` | Icônes purement décoratives ou menus masqués. |

### Syntax & Code Examples

#### 1. Onglets Interactifs Accessibles (Pattern WAI-ARIA Complet)

```html
<!-- Structure sémantique d'un composant d'onglets -->
<div class="tabs-container">
    <!-- Liste des onglets -->
    <div role="tablist" aria-label="Fonctionnalités du produit">
        <button type="button" role="tab" id="tab-1" aria-selected="true" aria-controls="panel-1">
            Performances
        </button>
        <button type="button" role="tab" id="tab-2" aria-selected="false" aria-controls="panel-2" tabindex="-1">
            Sécurité
        </button>
    </div>

    <!-- Panneaux de contenu associés -->
    <div role="tabpanel" id="panel-1" aria-labelledby="tab-1">
        <p>Le contenu relatif aux performances s'affiche ici.</p>
    </div>
    <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden>
        <p>Le contenu relatif à la sécurité s'affiche ici.</p>
    </div>
</div>
```

### Best Practices & Common Mistakes
*   **Ne pas dupliquer les rôles natifs** : Écrire `<nav role="navigation">` ou `<button role="button">` est inutile et redondant. Les navigateurs modernes attribuent automatiquement ces rôles implicites aux éléments sémantiques natifs [1].
*   **Gérer le focus clavier** : Si vous construisez un composant interactif personnalisé avec ARIA (ex. un interrupteur personnalisé avec `role="switch"`), vous devez impérativement gérer la navigation au clavier (touche `Tab`, `Espace`, `Entrée`) via JavaScript et l'attribut `tabindex`.
*   **Ne pas oublier les "Live Regions"** : Pour notifier les utilisateurs de lecteurs d'écran des changements dynamiques de contenu sans déplacer leur focus (ex. un message de succès après soumission AJAX), utilisez l'attribut `aria-live="polite"`.

### References
*   [1] [MDN Web Docs - ARIA Overview](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA)
*   [2] [MDN Web Docs - ARIA Roles Reference](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles)
*   [3] [MDN Web Docs - ARIA Attributes Reference](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes)
*   [4] [W3C - WAI-ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/)
