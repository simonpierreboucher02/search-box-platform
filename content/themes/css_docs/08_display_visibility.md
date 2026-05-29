# CSS
## Display and Visibility

### Overview
The `display` and `visibility` properties dictate how elements behave in the document flow, how they render visually, and how they generate layout boxes. The `display` property is the most powerful layout tool in CSS, determining whether an element acts as a block, inline, flex, or grid container. Modern CSS divides `display` into outer and inner values, providing fine-grained control over box generation.

### Core Concepts and Terminology
*   **Block-Level Box**: Starts on a new line and takes up the full available width of its parent container.
*   **Inline Box**: Does not start on a new line; occupies only as much width as its content, and ignores vertical margin and height properties.
*   **Formatting Context**: An environment in which a set of related boxes are laid out (e.g., Block Formatting Context, Flex Formatting Context).
*   **Reflow**: The browser process of recalculating the positions and geometries of elements in the document.

### The `display` Property Values

| Value | Box Generation | Layout Behavior |
| :--- | :--- | :--- |
| `block` | Generates a block-level box. | Starts on a new line; respects `width`, `height`, margins, and padding. |
| `inline` | Generates an inline box. | Sits inline with text; ignores vertical `margin` and `height`. |
| `inline-block` | Generates an inline box with block properties. | Sits inline with text, but respects `width`, `height`, margins, and padding. |
| `flex` | Generates a block-level flex container. | Establishes a Flex Formatting Context for direct children [1]. |
| `grid` | Generates a block-level grid container. | Establishes a Grid Formatting Context for direct children. |
| `none` | Generates no box. | Removes the element and its descendants from the document flow (no space is reserved). |

#### Modern Two-Value `display` Syntax
Modern CSS specifications allow specifying both the **outer** (how the box behaves with its parent) and **inner** (how children behave inside the box) display states:
```css
.container {
  display: inline flex; /* Sits inline like text, but behaves like a flex container inside */
}
```

### Hiding Elements: `display: none` vs. `visibility: hidden`
There are major differences in how these properties hide elements on a webpage:

*   **`display: none`**:
    *   Removes the element entirely from the render tree [2].
    *   No layout box is generated; it occupies **zero space** on the screen [2].
    *   Causes a **Reflow** and **Repaint** when toggled [2].
    *   Hidden from screen readers (not accessible).
*   **`visibility: hidden`**:
    *   The element is invisible, but **still occupies space** in the layout.
    *   Behaves like `opacity: 0` but prevents user interactions (clicks, focus).
    *   Only causes a **Repaint** when toggled (better performance) [2].
    *   Hidden from screen readers.

```css
/* Screen Reader Only (sr-only) - Accessible hiding technique */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}
```

### Best Practices and Production Recommendations
1.  **Use `display: none` for Layout Changes**: Use `display: none` when an element should be completely removed from the layout (e.g., closing a modal or sidebar).
2.  **Use `visibility: hidden` for Animations**: If you want to animate an element's opacity while maintaining its space in the document flow, combine `opacity` with `visibility` to prevent users from accidentally clicking hidden buttons.
3.  **Ensure Accessibility**: Never hide interactive elements (like buttons or links) using opacity alone, as they remain focusable via the keyboard. Use `visibility: hidden` or `display: none` to ensure they are removed from the keyboard tab order.

### References
*   [1] MDN Web Docs: [Basic Concepts of Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts)
*   [2] MDN Web Docs: [Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)
