# CSS
## Flexbox Layout System

### Overview
The **Flexible Box Layout Module (Flexbox)** is a highly efficient, one-dimensional layout system designed to distribute space and align items along a single axis (either rows or columns) [1]. Flexbox excels at handling dynamic or unknown item sizes, distributing empty space proportionally, and aligning elements inside navigation bars, card components, and toolbars [1].

### Core Concepts and Terminology
Working with Flexbox requires thinking in terms of two perpendicular axes [1]:
*   **Main Axis**: The primary axis along which flex items are laid out. It is defined by the `flex-direction` property [1].
*   **Cross Axis**: The axis perpendicular to the main axis [1].
*   **Flex Container**: The parent element with `display: flex` or `display: inline-flex` [1].
*   **Flex Items**: The direct children of a flex container [1].

```
                 Main Axis (flex-direction: row)
          ┌─────────────────────────────────────────┐
          │  Flex Item 1   Flex Item 2   Flex Item 3│
Cross Axis│                                         │
          └─────────────────────────────────────────┘
```

### Container Properties
These properties are applied directly to the **Flex Container** to control the overall layout:

*   **`flex-direction`**: Defines the direction of the main axis [1].
    *   `row` (default): Horizontal, left to right (in LTR documents) [1].
    *   `column`: Vertical, top to bottom [1].
    *   `row-reverse` / `column-reverse`: Reverses the direction and flow [1].
*   **`flex-wrap`**: Controls whether flex items wrap onto multiple lines [1].
    *   `nowrap` (default): All items are forced onto a single line, potentially overflowing the container [1].
    *   `wrap`: Items wrap onto multiple lines if space is insufficient [1].
*   **`justify-content`**: Aligns items along the **Main Axis** [2].
    *   `flex-start` (default), `flex-end`, `center`, `space-between`, `space-around`, `space-evenly`.
*   **`align-items`**: Aligns items along the **Cross Axis** for a single line [2].
    *   `stretch` (default): Stretches items to fill the container [1].
    *   `flex-start`, `flex-end`, `center`, `baseline`.
*   **`gap`**: Sets the spacing between flex items (both rows and columns).

### Item Properties
These properties are applied directly to individual **Flex Items** to control their sizing and alignment:

*   **`flex-grow`**: Defines the ability of a flex item to grow if there is available space [1]. Accepts a unitless proportion (default is `0`).
*   **`flex-shrink`**: Defines the ability of a flex item to shrink if space is insufficient [1]. Accepts a unitless proportion (default is `1`).
*   **`flex-basis`**: Defines the default size of an element before remaining space is distributed [1]. (default is `auto`).
*   **`flex`**: Shorthand for `flex-grow`, `flex-shrink`, and `flex-basis` combined. **Highly recommended over individual properties.**
    *   `flex: 1` translates to `flex: 1 1 0%`.
    *   `flex: auto` translates to `flex: 1 1 auto`.
*   **`align-self`**: Overrides the container's `align-items` setting for a specific item.

### Alignment and Space Distribution
Flexbox makes it incredibly easy to center elements, which was historically one of the most difficult tasks in CSS.

```css
/* Perfect horizontal and vertical centering */
.centered-container {
  display: flex;
  justify-content: center;
  align-items: center;
}
```

### Best Practices and Production Recommendations
1.  **Always Use the `flex` Shorthand**: Instead of writing `flex-grow: 1; flex-shrink: 0; flex-basis: auto;`, write `flex: 1 0 auto;`. It is cleaner and prevents edge-case rendering bugs.
2.  **Use `gap` instead of Margins**: For spacing between items, use the `gap` property on the container. It simplifies layout code and automatically prevents extra margins on the outer edges of the list.
3.  **Do Not Use Flexbox for Complex 2D Layouts**: Flexbox is strictly **one-dimensional** [1]. For grid-based, two-dimensional page architectures, use **CSS Grid** instead.

### References
*   [1] MDN Web Docs: [Basic Concepts of Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts)
*   [2] W3C: [CSS Flexible Box Layout Module Level 1](https://www.w3.org/TR/css-flexbox-1/)
