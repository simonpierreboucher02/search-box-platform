# React
## Accessibility in React

L'accessibilité numérique (a11y) est un critère de qualité fondamental pour toute application web d'entreprise. Elle garantit que l'interface utilisateur peut être consultée, comprise et manipulée par l'ensemble des utilisateurs, y compris les personnes en situation de handicap utilisant des technologies d'assistance (lecteurs d'écran, navigation exclusive au clavier, etc.) [1].

React offre un support complet pour concevoir des applications accessibles, principalement en s'appuyant sur les standards HTML sémantiques et les attributs ARIA [1]. **React 19** renforce cette intégration en améliorant la gestion du focus et le rendu des éléments de formulaire [2]. Cette documentation explore en profondeur les meilleures pratiques d'accessibilité sous React.

---

### 1. HTML Sémantique et Fragments

L'utilisation d'un HTML sémantique est la base absolue de l'accessibilité. Un lecteur d'écran s'appuie sur la structure des balises HTML pour construire l'arbre d'accessibilité de la page.

#### Le piège de la sur-utilisation des `<div>`
Une erreur fréquente en React consiste à envelopper chaque retour de composant dans une balise `<div>` pour satisfaire la règle du nœud racine unique de JSX. Cela brise la sémantique HTML, en particulier au sein de structures strictes comme les listes (`<ul>`, `<ol>`), les tableaux (`<table>`), ou les descriptions (`<dl>`) [1].

```js
// ❌ Incorrect : Brise la sémantique de la liste
function ListItems() {
  return (
    <div>
      <li>Élément 1</li>
      <li>Élément 2</li>
    </div>
  );
}
```

```js
//  Correct : Utilisation d'un Fragment pour préserver la structure
function ListItems() {
  return (
    <>
      <li>Élément 1</li>
      <li>Élément 2</li>
    </>
  );
}
```

---

### 2. Formulaires Accessibles et Gestion des Labels

Tous les éléments de saisie d'un formulaire doivent obligatoirement être associés à un élément `<label>` descriptif pour que les lecteurs d'écran puissent annoncer le rôle du champ lorsque l'utilisateur y navigue [1].

#### Remplacement de `for` par `htmlFor`
Puisque le mot-clé `for` est réservé en JavaScript, React utilise la propriété camelCase **`htmlFor`** pour lier un label à son champ de saisie [1].

```js
function AccessibleForm() {
  return (
    <form className="form-container">
      <div className="form-group">
        {/* Liaison explicite via l'ID */}
        <label htmlFor="email-address">Adresse Email :</label>
        <input 
          type="email" 
          id="email-address" 
          name="email" 
          required 
          aria-describedby="email-help"
        />
        <span id="email-help" className="help-text">
          Nous ne partagerons jamais votre adresse email.
        </span>
      </div>
    </form>
  );
}
```

#### L'attribut `aria-describedby`
Permet d'associer un champ de saisie à un texte d'aide ou à un message d'erreur situé ailleurs dans le DOM, garantissant que le lecteur d'écran lira également cette information d'aide lorsque le champ recevra le focus [1].

---

### 3. Gestion du Focus et Raccourcis Clavier

Une application accessible doit pouvoir être entièrement pilotée au clavier. L'utilisateur doit pouvoir naviguer logiquement d'un élément interactif à un autre en utilisant la touche **Tab**, et déclencher les actions avec les touches **Entrée** ou **Espace**.

#### Gérer le focus dynamiquement avec les Refs
Lors de l'ouverture d'une modale ou de l'affichage d'un message d'erreur, vous devez déplacer manuellement le focus du navigateur vers le nouvel élément interactif pour guider l'utilisateur [3].

```js
import { useEffect, useRef } from 'react';

function AccessibleModal({ isOpen, onClose, children }) {
  const modalRef = useRef(null);

  useEffect(() => {
    if (isOpen && modalRef.current) {
      // Déplace le focus à l'intérieur de la modale dès son ouverture
      modalRef.current.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      ref={modalRef} 
      tabIndex="-1" // Permet de donner le focus à un élément non interactif par défaut (div)
      className="modal-box"
      role="dialog"
      aria-modal="true"
    >
      <button onClick={onClose}>Fermer</button>
      {children}
    </div>
  );
}
```

---

### 4. Améliorations de React 19 sur l'Accessibilité

**React 19** améliore indirectement l'accessibilité en optimisant la gestion des transitions asynchrones et la soumission de formulaires [2]. 

Grâce à l'état `isPending` fourni automatiquement par les **Actions** (`useActionState`), les développeurs peuvent facilement appliquer l'attribut `aria-busy="true"` sur les conteneurs de formulaires en cours de chargement, indiquant de manière standardisée aux technologies d'assistance qu'un traitement est en cours [2]. De plus, la réinitialisation automatique des formulaires gérée par React 19 évite les désynchronisations d'affichage pour les lecteurs d'écran.

---

### 5. Outils et Recommandations pour l'Entreprise

Pour garantir un niveau d'accessibilité maximal dans vos projets d'entreprise :

1.  **Activer l'ESLint d'Accessibilité :** Installez et configurez de manière stricte le plugin **`eslint-plugin-jsx-a11y`** dans votre pipeline de build. Il analysera votre JSX au moment de l'écriture et lèvera des avertissements en cas d'oubli d'attributs ARIA, de labels ou de sémantique incorrecte.
2.  **Utiliser des bibliothèques de composants "Headless" :** Si vous devez concevoir des composants complexes (comme des menus déroulants, des modales ou des onglets), ne réinventez pas la roue. Utilisez des bibliothèques "headless" pré-optimisées pour l'accessibilité comme **Radix UI**, **Headless UI** ou **React Aria**. Ces bibliothèques gèrent nativement l'intégralité des attributs ARIA et des comportements de focus requis.
3.  **Tester avec de vrais outils :** Intégrez des tests d'accessibilité automatisés dans vos tests de composants (en utilisant des outils comme `jest-axe`) et effectuez régulièrement des tests manuels en utilisant uniquement votre clavier et un lecteur d'écran (VoiceOver sur macOS, NVDA ou JAWS sur Windows).

---

### 6. Références

*   [1] [Accessibilité en React - Documentation officielle](https://react.dev/reference/react-dom/components/common#accessibility-attributes)
*   [2] [Annonce de React v19 - Améliorations de formulaires et accessibilité](https://react.dev/blog/2024/12/05/react-19)
*   [3] [Manipuler le DOM avec des Refs et gestion du focus](https://react.dev/learn/manipulating-the-dom-with-refs)
