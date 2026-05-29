# CSS
## CSS Preprocessors (Sass, SCSS, Less)

### Overview
CSS preprocessors are scripting languages that extend the capabilities of vanilla CSS. Introduced during an era when native CSS lacked basic programming features, preprocessors like Sass (Syntactically Awesome Style Sheets), SCSS, and Less added powerful abstractions, including nesting, variables, mixins, functions, and file splitting. While modern CSS has natively adopted many of these features, preprocessors remain heavily utilized in legacy codebases and large-scale enterprise design systems.

### Core Concepts and Terminology
*   **Preprocessor**: A tool that compiles an extended stylesheet language (like `.scss`) into standard, browser-readable `.css` files.
*   **Nesting**: Nesting CSS selectors inside one another to mimic HTML hierarchy.
*   **Mixin**: A reusable block of CSS declarations that can be injected into other rulesets, optionally accepting arguments.
*   **Partials**: Split-up, modular stylesheet files (prefixed with an underscore, e.g., `_buttons.scss`) that are compiled into a single production file.

### Core Preprocessor Features (SCSS Syntax)

#### 1. Nesting
Nesting allows you to group related selectors together, reducing repetitive code:
```scss
/* SCSS Input */
.nav-bar {
  background-color: #333;
  padding: 1rem;

  .nav-item {
    color: #fff;

    &:hover {
      color: #3b82f6; /* '&' references the parent selector (.nav-item) */
    }
  }
}
```

#### 2. Mixins and Arguments
Mixins act like functions, allowing you to bundle reusable CSS declarations:
```scss
/* Define a reusable flex-center mixin with default arguments */
@mixin flex-center($direction: row) {
  display: flex;
  flex-direction: $direction;
  justify-content: center;
  align-items: center;
}

/* Use the mixin */
.hero-content {
  @include flex-center(column);
}
```

#### 3. Mathematical Operations
Preprocessors allow performing mathematical calculations during compilation:
```scss
$grid-width: 1200px;
$column-width: $grid-width / 12; /* Evaluated to 100px at compile-time */
```

### Preprocessors vs. Modern Native CSS
Modern CSS has natively adopted several key features that historically required a preprocessor. It is critical to understand these distinctions:

| Feature | Preprocessor (Sass/SCSS) | Modern Native CSS |
| :--- | :--- | :--- |
| **Variables** | `$color: red;` (Compiled statically, cannot change in browser). | `--color: red;` (Dynamic, participates in cascade, modifiable by JS) [1]. |
| **Nesting** | Supported for over a decade. | Native nesting is now widely supported in all modern browsers. |
| **Calculations** | Evaluated at compile-time (static). | `calc()`, `clamp()` evaluated in real-time in the browser [2]. |
| **Imports** | `@use` merges files at compile-time (no network overhead). | `@import` triggers separate HTTP requests (bad for performance) [3]. |

### Best Practices and Production Recommendations
1.  **Do Not Over-Nest**: Limit nesting to a maximum of **three levels deep**. Deep nesting generates highly specific, bloated CSS selectors (e.g., `.sidebar .menu .item a:hover`) that are extremely difficult to override and maintain.
2.  **Prefer CSS Custom Properties over Sass Variables**: Use native CSS variables (`--var`) instead of Sass variables (`$var`). Native variables allow for dynamic runtime features like instant dark mode toggling and JavaScript integration.
3.  **Use `@use` instead of `@import` in Sass**: The `@import` rule in Sass is deprecated. Use `@use` and `@forward` to import partials, which ensures private namespaces and prevents variable name collisions.

### References
*   [1] MDN Web Docs: [Using CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)
*   [2] MDN Web Docs: [CSS Values and Units](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Values_and_Units)
*   [3] MDN Web Docs: [Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)
