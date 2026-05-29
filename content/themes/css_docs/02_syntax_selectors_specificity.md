# CSS
## CSS Syntax, Selectors, and Specificity

### Overview
CSS syntax defines the rules for writing stylesheets, while selectors determine which elements are styled. When multiple CSS rules target the same HTML element, the browser uses the **Specificity** algorithm to decide which declaration takes precedence [1]. Understanding selectors and specificity is critical to writing predictable, maintainable, and bug-free CSS.

### Core Concepts and Terminology
*   **Selector**: A pattern of characters used to match elements in the DOM.
*   **Combinator**: A character that explains the relationship between selectors (e.g., space, `>`, `+`, `~`).
*   **Specificity**: A weight or score assigned to a given CSS selector that determines its priority in the cascade [1].
*   **Pseudo-class**: A keyword added to selectors that specifies a special state of the selected elements (e.g., `:hover`).
*   **Pseudo-element**: A keyword added to selectors that lets you style a specific part of the selected elements (e.g., `::before`).

### Syntax and Selector Types
CSS selectors are categorized into several types:

| Selector Type | Syntax Example | Description |
| :--- | :--- | :--- |
| **Universal** | `*` | Matches all elements in the document. |
| **Type (Element)** | `h1` | Matches elements by their HTML tag name. |
| **Class** | `.card` | Matches elements with a specific class attribute. |
| **ID** | `#header` | Matches a unique element with a specific ID attribute. |
| **Attribute** | `[type="text"]` | Matches elements based on the presence or value of an attribute. |
| **Pseudo-class** | `a:hover` | Styles an element based on its state or user interaction [2]. |
| **Pseudo-element** | `p::first-line` | Styles a specific part of an element [2]. |

#### Combinators
Combinators allow developers to target elements based on their position in the DOM hierarchy:
*   **Descendant Combinator (space)**: Matches any descendant (children, grandchildren, etc.). E.g., `div p`.
*   **Child Combinator (`>`)**: Matches only direct children. E.g., `ul > li`.
*   **Adjacent Sibling Combinator (`+`)**: Matches the very next sibling. E.g., `h1 + p`.
*   **General Sibling Combinator (`~`)**: Matches any subsequent sibling. E.g., `h1 ~ p`.

### Specificity Algorithm
Specificity is calculated as a four-part score, represented as `(Inline, ID, Class, Type)`:

1.  **Inline Styles**: Styles declared directly in the HTML `style` attribute have the highest specificity: `(1, 0, 0, 0)`.
2.  **ID Selectors**: Each ID selector adds `(0, 1, 0, 0)`.
3.  **Class, Attribute, and Pseudo-classes**: Each adds `(0, 0, 1, 0)`.
4.  **Type (Element) and Pseudo-elements**: Each adds `(0, 0, 0, 1)`.
5.  **Universal Selector (`*`) and Combinators**: Have no specificity score `(0, 0, 0, 0)`.

> **Note on `:not()`, `:is()`, and `:has()`**: The `:not()` and `:is()` pseudo-classes do not add specificity themselves, but their arguments do. The specificity of `:has()` is equal to the specificity of its most specific argument.

#### Specificity Comparison Table

| Selector | Specificity Score | Explanation |
| :--- | :--- | :--- |
| `h1` | `(0, 0, 0, 1)` | 1 Type selector |
| `div p` | `(0, 0, 0, 2)` | 2 Type selectors |
| `.card` | `(0, 0, 1, 0)` | 1 Class selector |
| `div.card` | `(0, 0, 1, 1)` | 1 Class + 1 Type |
| `#main-nav .menu-item` | `(0, 1, 1, 0)` | 1 ID + 1 Class |
| `style="..."` (Inline) | `(1, 0, 0, 0)` | Bypasses standard selectors |

### The `!important` Rule
The `!important` flag overrides all specificity calculations [1]. If a declaration has `!important` appended, it will override any other normal CSS declaration on that element, regardless of its specificity.
```css
p {
  color: red !important; /* Overrides everything except other !important declarations */
}
```

### Best Practices and Production Recommendations
1.  **Keep Specificity Low**: Favor class selectors over ID selectors. Low specificity makes it much easier to override styles later in the stylesheet.
2.  **Avoid `!important`**: Only use `!important` as a last resort, such as overriding utility classes or inline styles from third-party widgets.
3.  **Use Modern Pseudo-classes**: Leverage `:is()` and `:where()` to manage specificity. `:where()` has a specificity of `(0, 0, 0, 0)`, allowing you to write base styles that are easily overridden.

### Common Mistakes
*   **ID Overuse**: Using IDs for styling leads to highly specific rules that are difficult to override, causing "specificity wars."
*   **Chaining Too Many Selectors**: Writing `.sidebar .nav .item a` increases specificity unnecessarily and tightly couples CSS to HTML structure.

### References
*   [1] MDN Web Docs: [Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity)
*   [2] W3C: [Selectors Level 4 Specification](https://www.w3.org/TR/selectors-4/)
