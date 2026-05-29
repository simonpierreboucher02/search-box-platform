# CSS
## Introduction and Fundamentals

### Overview
Cascading Style Sheets (CSS) is a declarative stylesheet language used to describe the presentation of a document written in HTML or XML [1]. Alongside HTML and JavaScript, CSS forms the triad of core technologies that power the World Wide Web. While HTML provides the structural foundation and semantics of a webpage, CSS governs its visual layout, aesthetics, and rendering across various media, including screens, paper, and speech [1].

### Core Concepts and Terminology
To understand CSS, one must grasp its foundational paradigm: the separation of concerns. By decoupling document content from its visual presentation, web developers can maintain consistent design languages across thousands of pages, optimize loading performance, and improve accessibility.

Key terminology includes:
*   **Ruleset**: A single block of CSS containing a selector and declarations.
*   **Selector**: The pattern used to identify the HTML elements to be styled.
*   **Declaration**: A single styling instruction consisting of a property and a value (e.g., `color: blue;`).
*   **Property**: The specific visual characteristic to be modified (e.g., `font-size`, `margin`).
*   **Value**: The precise setting applied to the property (e.g., `16px`, `relative`).

### Internal Browser Behavior
When a browser loads an HTML document, it initiates a complex sequence known as the **Critical Rendering Path (CRP)** [2]. The browser parses the raw HTML bytes into the **Document Object Model (DOM)** tree [2]. Simultaneously, as it encounters stylesheet links or `<style>` blocks, it requests and parses CSS resources to construct the **CSS Object Model (CSSOM)** tree [2]. 

Unlike DOM construction, which is incremental, CSSOM construction is **render-blocking** [2]. The browser cannot render the page until the CSSOM is fully built because subsequent styles can overwrite previous ones [2]. Once both trees are complete, they are combined into the **Render Tree**, which contains only the visible elements and their computed styles [2]. The browser then performs **Layout** (calculating positions and geometry) and **Paint** (converting nodes to pixels on the screen) [2].

### Syntax and Basic Structure
The basic syntax of a CSS ruleset is highly structured:

```css
selector {
  property: value;
  another-property: another-value;
}
```

CSS allows multiple declarations within a single ruleset, separated by semicolons. Whitespace is ignored, allowing developers to format stylesheets for readability.

### Evolution and Standards
CSS has evolved from a single monolithic specification to a modular system.
*   **CSS1 (1996)**: Established basic properties like fonts, colors, and margins.
*   **CSS2 (1998) & CSS2.1 (2011)**: Added positioning, z-index, and media types.
*   **CSS3 and Beyond**: The W3C abandoned monolithic versioning. Instead, CSS is now developed as independent **modules** (e.g., CSS Color, CSS Grid), each progressing at its own pace through "Levels" (e.g., CSS Color Module Level 5) [1].

### Common Workflows and Best Practices
1.  **Use External Stylesheets**: Link CSS files via the HTML `<link>` tag to maximize browser caching.
2.  **Employ CSS Resets or Normalizers**: Use tools like `normalize.css` to mitigate default styling discrepancies across different browser user-agents [1].
3.  **Minify Production CSS**: Compress CSS files to reduce bytes transferred over the network, optimizing the Critical Rendering Path [2].

### Common Mistakes
*   **Forgetting Semicolons**: Omitting a semicolon at the end of a declaration can invalidate the entire ruleset or subsequent rules.
*   **Overusing Inline Styles**: Writing styles directly in HTML `style` attributes bypasses the browser's ability to cache styles and makes maintenance extremely difficult.

### Accessibility and Performance Considerations
*   **Accessibility**: Ensure sufficient color contrast between text and backgrounds (minimum 4.5:1 for normal text under WCAG AA guidelines). Do not rely solely on color to convey information.
*   **Performance**: Minimize the number of critical CSS resources [2]. Use media attributes on `<link>` tags to download stylesheets conditionally (e.g., `media="print"`), preventing them from blocking the initial render of the screen layout [2].

### Real-World Example
A clean, production-ready implementation of a basic layout:

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exemple Fondamentaux CSS</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="main-header">
    <h1>Introduction au CSS</h1>
  </header>
</body>
</html>
```

```css
/* styles.css */
:root {
  --primary-color: #0066cc;
  --text-color: #333333;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  color: var(--text-color);
  line-height: 1.5;
  margin: 0;
}

.main-header {
  background-color: var(--primary-color);
  color: #ffffff;
  padding: 2rem;
  text-align: center;
}
```

### References
*   [1] MDN Web Docs: [CSS Cascading Style Sheets](https://developer.mozilla.org/en-US/docs/Web/CSS)
*   [2] MDN Web Docs: [Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)
