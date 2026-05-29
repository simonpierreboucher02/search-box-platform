# CSS
## Positioning and Layering

### Overview
CSS positioning determines how elements are placed on the page and how they interact with the default document flow. By manipulating positioning, developers can build overlays, sticky navigation bars, floating action buttons, and complex layered layouts. Layering is governed by the **Stacking Context** and the `z-index` property, which determine how elements overlap along the virtual Z-axis.

### Core Concepts and Terminology
*   **Normal Flow**: The default layout model where elements are rendered block-by-block or inline-by-inline.
*   **Containing Block**: The ancestor element that defines the physical boundaries and coordinate system for positioned descendants.
*   **Stacking Context**: A three-dimensional conceptual grouping of elements along the Z-axis relative to the user.
*   **Z-Index**: A property that sets the stack order of a positioned element.

### Positioning Schemes (`position`)

| Value | Behavior | Containing Block | Impact on Document Flow |
| :--- | :--- | :--- | :--- |
| `static` | Default behavior. | Parent element. | Participates normally in the document flow. |
| `relative` | Offset from its normal position using `top`, `bottom`, `left`, `right`. | Its own default position. | Remains in the normal flow; its original space is preserved. |
| `absolute` | Positioned relative to its nearest positioned ancestor. | Closest ancestor with `position` other than `static`. | Removed completely from the normal flow; occupies no space. |
| `fixed` | Positioned relative to the viewport [1]. | Viewport [1]. | Removed completely from the normal flow; stays fixed during scrolling. |
| `sticky` | Hybrid of `relative` and `fixed`. | Nearest scrolling ancestor. | Behaves like `relative` until a scroll threshold is met, then acts like `fixed`. |

### The Stacking Context and `z-index`
Many developers struggle with `z-index` because they treat it as a global layer hierarchy. In reality, `z-index` only works within a **Stacking Context**.

#### How Stacking Contexts are Created
A new stacking context is created by:
*   The root element (`<html>`).
*   An element with `position: relative` or `absolute` and a `z-index` value other than `auto`.
*   An element with `position: fixed` or `sticky`.
*   An element with `opacity` less than `1`.
*   An element with `transform`, `filter`, or `perspective` properties applied.
*   Flex or Grid containers with children having `z-index` other than `auto`.

#### Stacking Order Rules
Within a stacking context, elements are stacked from back to front in the following order:
1.  The stacking context's root element background and borders.
2.  Positioned descendants with negative `z-index`.
3.  Non-positioned block-level elements.
4.  Non-positioned inline elements.
5.  Positioned descendants with `z-index: auto` or `z-index: 0`.
6.  Positioned descendants with positive `z-index`.

> **The Golden Rule**: An element with `z-index: 9999` inside a lower stacking context will *never* stack above an element with `z-index: 1` in a higher stacking context.

### Best Practices and Production Recommendations
1.  **Always Set a Relative Parent for Absolute Children**: To position an element absolutely inside a container, ensure the container has `position: relative` so it acts as the containing block.
2.  **Manage `z-index` with Variables**: Avoid random high numbers (like `99999`). Establish a structured Z-index scale using CSS custom properties on `:root`.
3.  **Use `sticky` for Headers and Sidebars**: Use `position: sticky` instead of complex JavaScript scroll listeners to create sticky navigation bars. Always ensure a sticky element has a positioning offset set (e.g., `top: 0`).

```css
/* Z-Index Design Tokens */
:root {
  --z-index-dropdown: 100;
  --z-index-sticky-header: 200;
  --z-index-modal-overlay: 1000;
  --z-index-modal-content: 1010;
}

.modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: var(--z-index-modal-content);
}
```

### References
*   [1] MDN Web Docs: [Layout Cookbook: Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/Layout_cookbook)
