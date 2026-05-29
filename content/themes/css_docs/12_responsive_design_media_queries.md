# CSS
## Responsive Design and Media Queries

### Overview
Responsive Web Design (RWD) is a design philosophy and development methodology that ensures web content renders perfectly across an infinite spectrum of screen sizes, resolutions, and devices. Historically popularized by Ethan Marcotte, responsive design relies on three core pillars: fluid grids, flexible media, and **Media Queries** [1]. Modern responsive design has expanded beyond screen dimensions to adapt to user accessibility preferences, data settings, and container-specific constraints.

### Core Concepts and Terminology
*   **Breakpoint**: A specific screen width threshold where the layout changes via a media query.
*   **Viewport**: The user's visible area of a webpage, controlled in HTML using the `<meta name="viewport">` tag [1].
*   **Mobile-First**: A development strategy where base styles are written for small screens, and media queries are added progressively to scale the layout up.
*   **Container Queries**: A modern CSS feature that allows styling elements based on the size of their parent container rather than the viewport.

### Media Query Syntax
A media query consists of an optional **media type** and any number of **media features**, combined with logical operators (`and`, `not`, `only`) [1].

```css
/* Modern range-based media query syntax */
@media screen and (width >= 768px) {
  .sidebar {
    display: block; /* Show sidebar on tablets and larger */
  }
}
```

#### Media Types
*   `all` (default): Matches all devices [1].
*   `screen`: Intended for computer screens, tablets, and smartphones [1].
*   `print`: Intended for printed documents and print preview mode [1].

### User Preference Media Features
Modern responsive design goes beyond layout sizing to respect user settings and improve accessibility [2]:

*   **`prefers-color-scheme`**: Detects if the user prefers a light or dark theme.
    ```css
    @media (prefers-color-scheme: dark) {
      body {
        background-color: #121212;
        color: #ffffff;
      }
    }
    ```
*   **`prefers-reduced-motion`**: Detects if the user has requested to minimize non-essential animations due to vestibular motion disorders or performance reasons [2].
    ```css
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-delay: -1ms !important;
        animation-duration: 1ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0s !important;
        scroll-behavior: auto !important;
      }
    }
    ```

### Container Queries: The Next Frontier
While media queries inspect the global browser viewport, **Container Queries** inspect the size of a specific container element. This allows you to build highly modular, component-driven design systems.

```css
/* 1. Define the parent container */
.card-wrapper {
  container-type: inline-size;
  container-name: card-container;
}

/* 2. Style the child based on container size */
@container card-container (width >= 400px) {
  .card {
    display: flex; /* Switch to horizontal layout when container is wide */
  }
}
```

### Best Practices and Production Recommendations
1.  **Always Design Mobile-First**: Write clean, simple styles for mobile devices first. Use `@media (width >= min-width)` to add complexity for larger screens. This reduces CSS file sizes and improves loading speeds on mobile networks.
2.  **Avoid Device-Specific Breakpoints**: Do not target specific devices (like "iPhone 15" or "iPad Pro"). Instead, define breakpoints based on where your content naturally breaks or looks awkward.
3.  **Establish a Standard Breakpoint Scale**: Use a consistent set of design tokens for your breakpoints across your codebase:
    *   Mobile / Base: `< 640px`
    *   Tablet / Small Desktop: `640px` to `1024px`
    *   Large Desktop: `> 1024px`

### References
*   [1] MDN Web Docs: [Using Media Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using)
*   [2] Web.dev: [Responsive Web Design](https://web.dev/learn/design/media-queries)
