# CSS
## CSS Modules and Scoped Styling

### Overview
In traditional CSS, all stylesheets share a single global namespace. This global scope frequently causes class name collisions, style leakage, and unintended side effects across large web applications. **CSS Modules** and scoped styling methodologies solve this problem by localizing CSS class names to specific components, enabling safe, isolated, and modular frontend development.

### Core Concepts and Terminology
*   **Global Scope**: The default CSS behavior where any class name can affect any element across the entire document.
*   **Local Scope (Scoped Styling)**: Styles that are strictly isolated to a single component or template, guaranteed not to leak outside.
*   **CSS Modules**: A compilation step that hashes class names dynamically, ensuring they are unique at runtime.
*   **Shadow DOM**: A native web standard that encapsulates HTML and CSS inside a private, isolated DOM subtree.

### How CSS Modules Work
CSS Modules are supported natively by modern bundlers (like Vite, Webpack, and Parcel) and meta-frameworks (like Next.js, Nuxt, and Svelte).

#### 1. The CSS File
You write standard CSS, using simple, human-readable class names:
```css
/* Card.module.css */
.card {
  padding: 1.5rem;
  background-color: #ffffff;
  border-radius: 8px;
}

.title {
  font-size: 1.25rem;
  color: #333333;
}
```

#### 2. The Component (React/Vite Example)
You import the CSS file as a JavaScript object and map the classes dynamically:
```jsx
// Card.jsx
import styles from './Card.module.css';

export function Card() {
  return (
    <div className={styles.card}>
      <h2 className={styles.title}>Titre Scoped</h2>
    </div>
  );
}
```

#### 3. The Compiled HTML Output
The bundler automatically compiles the class names into unique, hashed strings:
```html
<div class="_card_1a8f9_1">
  <h2 class="_title_1a8f9_15">Titre Scoped</h2>
</div>
```
Because the class name is appended with a unique hash (`_1a8f9_1`), collisions are mathematically impossible, even if another component also defines a `.card` class.

### Escaping Local Scope
If you need to define a global style inside a CSS Module (such as styling a global body background or a third-party widget), use the `:global` pseudo-selector:

```css
/* Card.module.css */
.card {
  border: 1px solid #ccc;
}

/* This class remains unhashed in the final output */
:global(.third-party-widget) {
  background-color: red;
}
```

### Native Scoped Styling: Shadow DOM
For vanilla web components, the browser provides native style encapsulation via the **Shadow DOM**:

```javascript
class MyComponent extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        /* These styles apply ONLY inside this component */
        p { color: blue; }
      </style>
      <p>Texte encapsulé dans le Shadow DOM</p>
    `;
  }
}
customElements.define('my-component', MyComponent);
```

### Best Practices and Production Recommendations
1.  **Use CSS Modules for Component-Driven Apps**: If you are building applications in React, Vue, or Angular, use CSS Modules or native scoped styling (`<style scoped>` in Vue) as your default styling method.
2.  **Keep Class Names Simple**: Because hashing is handled by the compiler, you do not need long, complex class names (like `.header-navigation-menu-item`). Simple names like `.item` or `.link` are perfectly safe.
3.  **Combine CSS Modules with Global Variables**: Use CSS Modules for component layouts, but continue to reference global design tokens (like `--primary-color`) defined in your global `:root` stylesheet to maintain consistent branding.

### References
*   [1] MDN Web Docs: [Web Components: Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM)
