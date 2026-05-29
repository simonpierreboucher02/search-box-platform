# TSX
## CSS Modules and Scoped Styling

### Aperçu et Concepts clés

Les **CSS Modules** représentent une solution élégante et robuste pour encapsuler le style dans les applications web modernes, en particulier celles construites avec des frameworks basés sur des composants comme React. Au cœur de cette approche se trouve le concept de **portée locale (scoped styling)**, qui garantit que les règles CSS définies pour un composant donné n'affectent que ce composant, évitant ainsi les conflits de noms globaux et les effets de bord indésirables. Cette encapsulation est obtenue en transformant les noms de classes et d'identifiants CSS en des noms uniques lors de la compilation, généralement en ajoutant un hachage ou un identifiant unique au nom original.

Traditionnellement, le CSS global peut entraîner des problèmes de spécificité, des collisions de noms et une maintenance difficile à mesure que les bases de code augmentent. Les CSS Modules résolvent ces problèmes en créant un environnement de style modulaire où chaque fichier CSS est traité comme un module JavaScript. Cela signifie que les styles sont importés directement dans les composants, et les noms de classes sont exportés comme des propriétés d'un objet JavaScript, permettant une référence explicite et sécurisée aux styles.

### Terminologie

*   **CSS Module** : Un fichier CSS (par exemple, `Button.module.css`) où toutes les classes et animations sont localisées par défaut. Lors de la compilation, les noms de classes sont transformés pour être uniques au niveau global.
*   **Scoped Styling** : Le principe selon lequel les styles sont appliqués uniquement à un élément ou un composant spécifique, sans affecter d'autres parties de l'application. Les CSS Modules implémentent cette portée via la transformation des noms de classes.
*   **Local Scope** : L'étendue dans laquelle une règle CSS est active. Avec les CSS Modules, les classes sont par défaut dans une portée locale au fichier du module.
*   **Global Scope** : L'étendue dans laquelle une règle CSS est active sur l'ensemble de l'application. Les CSS Modules permettent de définir explicitement des styles globaux si nécessaire, mais la valeur par défaut est locale.
*   **Composition** : Une fonctionnalité des CSS Modules qui permet de réutiliser des styles d'autres modules CSS, favorisant la réutilisabilité et la modularité.
*   **Interoperability (InterOp)** : La capacité des CSS Modules à s'intégrer de manière transparente avec JavaScript, permettant d'importer des styles comme des objets et d'y accéder via des propriétés.

### Comportement du système de types

Dans un environnement TypeScript, l'utilisation des CSS Modules peut être grandement améliorée par la génération de définitions de types pour les fichiers CSS. Des outils comme `typed-css-modules` ou des configurations de bundler (comme Webpack avec `css-loader` et `typescript-plugin-css-modules`) peuvent générer automatiquement des fichiers `.d.ts` pour chaque module CSS. Ces fichiers décrivent l'objet JavaScript exporté par le module CSS, permettant à TypeScript de vérifier l'existence des noms de classes au moment de la compilation.

Par exemple, pour un fichier `Button.module.css` :

```css
.button {
  padding: 10px 20px;
  background-color: blue;
  color: white;
}

.primary {
  background-color: darkblue;
}
```

Un fichier `Button.module.css.d.ts` pourrait être généré comme suit :

```typescript
declare const styles: {
  readonly "button": string;
  readonly "primary": string;
};
export default styles;
```

Cela permet une autocomplétion et une détection d'erreurs dans l'IDE, garantissant que les noms de classes utilisés dans le code TSX correspondent aux classes définies dans le CSS, améliorant ainsi la robustesse et la maintenabilité du code.

### Comportement du rendu

Lors du rendu d'un composant utilisant des CSS Modules, le bundler (par exemple, Webpack, Vite) traite le fichier CSS comme un module. Il génère des noms de classes uniques pour éviter les conflits. Par exemple, `.button` dans `Button.module.css` pourrait être transformé en `Button_button__abc12`. Lorsque le composant est rendu, il utilise ces noms de classes transformés.

Le processus de rendu se déroule comme suit :

1.  **Importation** : Le fichier CSS Module est importé dans le composant React (par exemple, `import styles from './Button.module.css';`).
2.  **Compilation** : Le bundler analyse le fichier CSS, génère des noms de classes uniques et crée un objet JavaScript qui mappe les noms de classes originaux aux noms transformés.
3.  **Injection** : Les styles CSS transformés sont injectés dans le DOM, généralement dans une balise `<style>` ou un fichier CSS externe lié.
4.  **Application** : Le composant React utilise l'objet `styles` pour appliquer les noms de classes transformés aux éléments JSX (par exemple, `<button className={styles.button}>`).

Ce mécanisme garantit que les styles sont appliqués de manière isolée, sans risque de fuite ou de surcharge inattendue d'autres styles dans l'application.

### Architecture des composants

Les CSS Modules encouragent une architecture de composants modulaire et bien organisée. Chaque composant peut avoir son propre fichier CSS Module, ce qui facilite la compréhension de la relation entre le composant et ses styles. Cette approche favorise le principe de **colocation**, où le code, les styles et les tests d'un composant sont regroupés dans le même répertoire.

**Structure de répertoire typique :**

```
src/
├── components/
│   ├── Button/
│   │   ├── Button.tsx
│   │   ├── Button.module.css
│   │   └── Button.test.tsx
│   ├── Card/
│   │   ├── Card.tsx
│   │   ├── Card.module.css
│   │   └── Card.test.tsx
│   └── ...
├── App.tsx
├── index.css  // Styles globaux (optionnel)
└── ...
```

Cette structure rend les composants plus autonomes et portables, car leurs styles sont intrinsèquement liés à eux et ne dépendent pas d'un contexte global.

### Syntaxe et règles d'écriture

La syntaxe des CSS Modules est celle du CSS standard, avec quelques extensions spécifiques pour la composition et les styles globaux.

**1. Classes locales (par défaut) :**

```css
/* Button.module.css */
.button {
  /* Styles spécifiques au bouton */
}

.primary {
  /* Styles pour la variante primaire */
}
```

**2. Classes globales :**

Pour qu'une classe soit globale et ne soit pas transformée, elle doit être déclarée avec `:global`.

```css
/* App.module.css */
:global .body-scroll-lock {
  overflow: hidden;
}

.container {
  max-width: 1200px;
}
```

**3. Composition de styles :**

La règle `composes` permet de réutiliser des styles d'autres classes ou modules.

```css
/* BaseButton.module.css */
.base {
  font-family: sans-serif;
  border-radius: 4px;
}

/* Button.module.css */
.button {
  composes: base from './BaseButton.module.css';
  padding: 10px 20px;
  background-color: blue;
  color: white;
}
```

**4. Variables CSS (Custom Properties) :**

Les variables CSS fonctionnent normalement et peuvent être utilisées pour gérer des valeurs partagées au sein d'un module ou de manière globale.

```css
/* Button.module.css */
:root {
  --button-color: blue;
}

.button {
  background-color: var(--button-color);
}
```

### Workflows communs et Exemples concrets du monde réel

Cet exemple illustre l'utilisation des CSS Modules avec React 19 et TypeScript, en suivant les pratiques modernes de 2025/2026.

**Scénario :** Création d'un composant `Button` réutilisable avec différentes variantes (primaire, secondaire) et un état de chargement.

**1. `src/components/Button/Button.module.css`**

```css
/* src/components/Button/Button.module.css */
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out, color 0.2s ease-in-out;
}

.button:hover {
  opacity: 0.9;
}

.primary {
  background-color: #007bff;
  color: #ffffff;
  border-color: #007bff;
}

.primary:hover {
  background-color: #0056b3;
  border-color: #0056b3;
}

.secondary {
  background-color: #6c757d;
  color: #ffffff;
  border-color: #6c757d;
}

.secondary:hover {
  background-color: #545b62;
  border-color: #545b62;
}

.loading {
  cursor: not-allowed;
  opacity: 0.7;
}

.loading::after {
  content: '';
  display: inline-block;
  width: 16px;
  height: 16px;
  margin-left: 8px;
  border: 2px solid #ffffff;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
```

**2. `src/components/Button/Button.tsx`**

```tsx
// src/components/Button/Button.tsx
import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', isLoading = false, className, ...rest }, ref) => {
    const buttonClasses = [
      styles.button,
      styles[variant],
      isLoading ? styles.loading : '',
      className, // Permet de passer des classes externes si nécessaire
    ].filter(Boolean).join(' ');

    return (
      <button
        ref={ref}
        className={buttonClasses}
        disabled={isLoading || rest.disabled}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
```

**3. `src/App.tsx` (Exemple d'utilisation)**

```tsx
// src/App.tsx
import React, { useState } from 'react';
import Button from './components/Button/Button';
import './App.css'; // Pour des styles globaux ou de mise en page

function App() {
  const [loadingPrimary, setLoadingPrimary] = useState(false);
  const [loadingSecondary, setLoadingSecondary] = useState(false);

  const handlePrimaryClick = () => {
    setLoadingPrimary(true);
    setTimeout(() => setLoadingPrimary(false), 2000);
  };

  const handleSecondaryClick = () => {
    setLoadingSecondary(true);
    setTimeout(() => setLoadingSecondary(false), 2000);
  };

  return (
    <div className="App">
      <h1>Exemple de CSS Modules avec React 19</h1>
      <section style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
        <Button onClick={handlePrimaryClick} isLoading={loadingPrimary}>
          {loadingPrimary ? 'Chargement...' : 'Bouton Primaire'}
        </Button>
        <Button variant="secondary" onClick={handleSecondaryClick} isLoading={loadingSecondary}>
          {loadingSecondary ? 'Chargement...' : 'Bouton Secondaire'}
        </Button>
        <Button disabled>Bouton Désactivé</Button>
      </section>

      <h2>Utilisation de classes externes</h2>
      <section style={{ display: 'flex', gap: '16px' }}>
        <Button className="custom-margin">Bouton avec marge personnalisée</Button>
      </section>
    </div>
  );
}

export default App;
```

**4. `src/App.css` (Exemple de style global)**

```css
/* src/App.css */
.App {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  text-align: center;
  padding: 40px;
  background-color: #f4f7f6;
  min-height: 100vh;
}

h1 {
  color: #333;
  margin-bottom: 30px;
}

.custom-margin {
  margin-left: 30px;
}
```

Dans cet exemple, `styles.button`, `styles.primary`, `styles.secondary` et `styles.loading` sont des noms de classes uniques générés par les CSS Modules, garantissant qu'ils n'entrent pas en conflit avec d'autres styles dans l'application. La propriété `className` permet d'ajouter des classes externes ou globales si nécessaire, offrant une flexibilité.

### Bonnes pratiques

*   **Nommage cohérent** : Utilisez la convention `[NomDuComposant].module.css` pour les fichiers CSS Modules afin de les distinguer des fichiers CSS globaux.
*   **Colocation des styles** : Placez les fichiers CSS Modules à côté de leurs composants respectifs pour une meilleure organisation et maintenabilité.
*   **Utilisation de TypeScript** : Intégrez des définitions de types pour les CSS Modules (`.d.ts`) afin de bénéficier de la vérification de type et de l'autocomplétion.
*   **Composition pour la réutilisabilité** : Utilisez `composes` pour partager des styles entre modules sans dupliquer le code CSS.
*   **Éviter les sélecteurs d'éléments et d'ID** : Concentrez-vous sur les classes pour le style local. Les sélecteurs d'éléments (`div`, `p`) et d'ID (`#my-id`) peuvent potentiellement rompre l'encapsulation si utilisés sans `:global`.
*   **Minimiser les styles globaux** : Réservez les styles globaux (`:global`) aux réinitialisations CSS, aux polices de caractères, aux variables CSS partagées ou aux styles de mise en page de haut niveau qui doivent affecter l'ensemble de l'application.
*   **Variables CSS pour les thèmes** : Utilisez les variables CSS (custom properties) pour gérer les thèmes et les valeurs partagées (couleurs, espacements, typographie) de manière flexible.

### Erreurs courantes à éviter

*   **Oublier d'importer le module CSS** : Les styles ne seront pas appliqués si le fichier `.module.css` n'est pas importé dans le composant TSX.
*   **Utiliser des noms de classes non existants** : Sans TypeScript, il est facile de faire une faute de frappe dans un nom de classe, ce qui entraîne des styles manquants sans erreur visible. TypeScript avec les définitions de types résout ce problème.
*   **Mélanger styles locaux et globaux sans discernement** : Une utilisation excessive de `:global` peut annuler les avantages de l'encapsulation des CSS Modules.
*   **Dépendre de l'ordre d'importation** : Bien que les CSS Modules gèrent l'encapsulation, il est toujours préférable d'éviter les dépendances de spécificité basées sur l'ordre d'importation des fichiers CSS.
*   **Ne pas gérer les classes conditionnelles correctement** : Lors de l'application conditionnelle de classes (par exemple, `isLoading ? styles.loading : ''`), assurez-vous que les chaînes vides ou `undefined` sont filtrées avant de joindre les classes pour éviter des attributs `className` mal formés.

### Techniques avancées

*   **Thématisation dynamique** : Combinez les CSS Modules avec les variables CSS pour créer des systèmes de thématisation dynamiques. Les variables peuvent être définies globalement ou au niveau du composant et modifiées via JavaScript.
*   **Intégration avec des préprocesseurs CSS** : Les CSS Modules fonctionnent parfaitement avec des préprocesseurs comme Sass ou Less. Il suffit de nommer les fichiers avec l'extension appropriée (par exemple, `Button.module.scss`).
*   **CSS-in-JS hybride** : Pour des cas d'utilisation très spécifiques, il est possible de combiner les CSS Modules avec des bibliothèques CSS-in-JS (comme `styled-components` ou `Emotion`) pour des styles dynamiques basés sur les props, tout en conservant l'encapsulation des styles statiques.
*   **Optimisation du chargement** : Les bundlers modernes (Webpack, Vite) peuvent optimiser le chargement des CSS Modules en extrayant les styles dans des fichiers CSS séparés pour le cache du navigateur et en ne chargeant que les styles nécessaires pour les composants rendus.

### Considérations d'accessibilité, de performance et de sécurité

*   **Accessibilité (ARIA, etc.)** : Les CSS Modules n'ont pas d'impact direct sur l'accessibilité sémantique. L'utilisation correcte des attributs ARIA et des éléments HTML sémantiques reste primordiale. Cependant, en garantissant des styles prévisibles, ils peuvent aider à maintenir une interface utilisateur cohérente et accessible.
*   **Performance (optimisations, compilateur React, etc.)** : Les CSS Modules contribuent à la performance en permettant un meilleur découpage du CSS. Les bundlers peuvent effectuer du **tree-shaking** sur les styles inutilisés et optimiser le chargement en parallèle. Le compilateur React (comme le futur React Forget) peut également bénéficier de la prévisibilité des styles pour des optimisations de rendu.
*   **Sécurité (XSS, etc.)** : Les CSS Modules n'offrent pas de protection directe contre les attaques XSS (Cross-Site Scripting) qui ciblent l'injection de scripts malveillants via le contenu HTML. Cependant, en évitant les styles globaux et en encapsulant les styles, ils réduisent la surface d'attaque potentielle liée à la manipulation de styles globaux par des entrées utilisateur non validées. La protection XSS doit être gérée au niveau de la désinfection des entrées utilisateur et de l'échappement du contenu.

### Recommandations de production

*   **Intégration avec un bundler** : Assurez-vous que votre configuration de bundler (Webpack, Vite, Parcel) est correctement configurée pour prendre en charge les CSS Modules, y compris la génération de noms de classes uniques et l'extraction des styles.
*   **Minification et Purge CSS** : Utilisez des outils de minification CSS et des techniques de **Purge CSS** (comme PurgeCSS) pour supprimer les styles inutilisés en production, réduisant ainsi la taille des fichiers CSS et améliorant les temps de chargement. Les CSS Modules facilitent cette tâche car ils isolent les styles par composant.
*   **Tests unitaires et d'intégration** : Incluez des tests pour vérifier que les classes CSS sont correctement appliquées et que les styles se comportent comme prévu. Des outils comme `Jest` et `React Testing Library` peuvent être utilisés pour tester les composants qui utilisent des CSS Modules.
*   **Surveillance des performances** : Surveillez l'impact des CSS Modules sur les performances de chargement et de rendu de votre application en production. Des outils de développement de navigateur et des services de surveillance des performances peuvent aider à identifier les goulots d'étranglement.
*   **Documentation interne** : Maintenez une documentation claire sur la manière d'utiliser les CSS Modules dans votre projet, y compris les conventions de nommage, les bonnes pratiques et les cas d'utilisation avancés.

### Références officielles

*   [CSS Modules - GitHub](https://github.com/css-modules/css-modules)
*   [React Dev - Styling and CSS](https://react.dev/learn/thinking-in-react#step-5-add-css-and-common-styles)
*   [Webpack - css-loader](https://webpack.js.org/loaders/css-loader/#modules)
*   [TypeScript - Declaration Files](https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html)
*   [MDN Web Docs - CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)