# CSS
## CSS Variables and Custom Properties

### Overview
CSS Custom Properties, commonly referred to as **CSS Variables**, allow developers to store specific values in one place and reuse them throughout a stylesheet [1]. Unlike static variables in preprocessors like Sass, CSS custom properties are fully dynamic: they exist in the browser, participate in the cascade, inherit values from parent elements, and can be manipulated in real-time using JavaScript [1]. This makes them the foundation of modern design systems, theme engines, and component-driven architectures.

### Core Concepts and Terminology
*   **Custom Property**: A developer-defined CSS property prefixed with two dashes (e.g., `--brand-color`) [1].
*   **`var()` Function**: The CSS function used to retrieve the value of a custom property [2].
*   **Fallback Value**: A backup value supplied to `var()` in case the custom property is undefined [2].
*   **`@property` At-Rule**: A modern CSS feature that registers a custom property with type checking, default values, and inheritance control [1].

### Declaring and Referencing Custom Properties
Custom properties can be declared inside any ruleset, which defines their scope [1]. To make a variable globally accessible, declare it on the `:root` pseudo-class (which represents the `<html>` element) [1].

```css
:root {
  /* Global Design Tokens */
  --primary-color: #3b82f6;
  --font-base: 1rem;
}

.card {
  /* Scoped Variable */
  --card-padding: 1.5rem;
  
  /* Reference global and scoped variables */
  padding: var(--card-padding);
  border-top: 4px solid var(--primary-color);
}
```

#### Custom Property Fallbacks
You can provide a fallback value directly inside the `var()` function to prevent layout breakage if a variable fails to load:
```css
.button {
  /* If --btn-bg is undefined, use #000000 as fallback */
  background-color: var(--btn-bg, #000000);
}
```

### Dynamic Theming and Inheritance
Because CSS variables are subject to the cascade, they inherit values from parent elements [1]. This makes dynamic light/dark theming incredibly simple:

```css
:root {
  --bg-color: #ffffff;
  --text-color: #121212;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-color: #121212;
    --text-color: #ffffff;
  }
}

body {
  background-color: var(--bg-color);
  color: var(--text-color);
  transition: background-color 0.3s, color 0.3s;
}
```

### JavaScript Integration
Because CSS variables are live browser properties, you can read and write them dynamically using JavaScript:

```javascript
// Set a new value on the root element
document.documentElement.style.setProperty('--primary-color', '#ff0055');

// Read a variable value
const currentTheme = getComputedStyle(document.documentElement).getPropertyValue('--bg-color');
```

### The `@property` At-Rule (Houdini API)
The modern `@property` at-rule allows developers to define a strict type (syntax), default value, and inheritance rules for a variable. This allows for advanced techniques like animating gradients, which is impossible with standard custom properties.

```css
@property --gradient-color {
  syntax: "<color>";
  inherits: false;
  initial-value: #3b82f6;
}

.animated-gradient {
  background: linear-gradient(to right, var(--gradient-color), #9333ea);
  transition: --gradient-color 0.5s ease-in-out;
}

.animated-gradient:hover {
  --gradient-color: #ef4444; /* Smoothly transitions the gradient color! */
}
```

### Best Practices and Production Recommendations
1.  **Use a Semantic Naming Convention**: Organize your variables into tiers:
    *   **Global Tokens (Raw values)**: `--color-blue-500: #3b82f6;`
    *   **Semantic Tokens (Purpose)**: `--color-primary: var(--color-blue-500);`
    *   **Component Tokens (Scoped)**: `--button-bg: var(--color-primary);`
2.  **Declare Base Variables on `:root`**: Keep global design tokens centralized in a single file or `:root` block for easy maintenance.
3.  **Always Provide Fallbacks for Critical Layouts**: When writing reusable components or utility libraries, always include a fallback value inside the `var()` function to ensure robust rendering.

### References
*   [1] MDN Web Docs: [Using CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)
*   [2] MDN Web Docs: [var() function](https://developer.mozilla.org/en-US/docs/Web/CSS/var)
