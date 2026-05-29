# CSS
## Borders, Shadows, and Decorations

### Overview
Borders, shadows, and decorations define the structural boundaries, tactile depth, and ornamental details of elements. In modern web design, these properties are used to establish depth (elevation), define interactive states, and create polished, high-fidelity user interfaces. Understanding how borders and shadows are calculated and rendered is essential to preventing layout shifts and maintaining optimal rendering performance.

### Core Concepts and Terminology
*   **Border Box**: The physical boundary line of an element, wrapping around the padding [1].
*   **Box Shadow**: A shadow effect projected outside or inside an element's border box [2].
*   **Text Shadow**: A shadow effect applied specifically to text characters.
*   **Outline**: A line drawn outside the border edge, which does not occupy space in the layout (preventing layout shifts).

### Borders and Outlines

#### Borders
Borders occupy physical space in the box model (unless `box-sizing: border-box` is used) [1].
```css
.card {
  border: 1px solid #e2e8f0; /* standard border */
  border-radius: 8px;        /* rounded corners */
}
```

#### Outlines
Outlines are drawn outside the border and do not affect the element's dimensions. They are primarily used for keyboard focus indicators to ensure accessibility.
```css
.button:focus-visible {
  outline: 3px solid #3b82f6; /* accessible focus ring */
  outline-offset: 2px;        /* space between border and outline */
}
```

### Depth and Elevation with `box-shadow`
The `box-shadow` property accepts up to six parameters: `box-shadow: inset offset-x offset-y blur-radius spread-radius color;` [2].

```css
/* Clean, modern elevation scale */
.shadow-sm {
  box-shadow: 0 1px 2px 0 rgba(0 0 0 / 0.05);
}

.shadow-md {
  box-shadow: 0 4px 6px -1px rgba(0 0 0 / 0.1), 0 2px 4px -2px rgba(0 0 0 / 0.1);
}

.shadow-lg {
  box-shadow: 0 10px 15px -3px rgba(0 0 0 / 0.1), 0 4px 6px -4px rgba(0 0 0 / 0.1);
}
```

Using multiple stacked shadows (as shown in `.shadow-md` and `.shadow-lg`) creates a much more realistic, organic depth effect than a single heavy shadow.

### Text Decorations and Modern Styling
The `text-decoration` property has been modernized, allowing for highly stylized links and headings:

```css
a {
  text-decoration-line: underline;
  text-decoration-color: #3b82f6;   /* custom underline color */
  text-decoration-style: wavy;      /* wavy underline */
  text-underline-offset: 4px;       /* space between text and underline */
}
```

### Best Practices and Production Recommendations
1.  **Never Remove Focus Outlines Without a Fallback**: Removing `outline: none` on focus is a severe accessibility violation. If you disable the default browser outline, always provide a custom, high-contrast `:focus-visible` style.
2.  **Use Stacked Shadows for Realism**: Stack multiple soft shadows with low opacity to simulate realistic lighting. Avoid dark, harsh, single-layer shadows (e.g., `box-shadow: 5px 5px 10px black`).
3.  **Use Outlines or Box Shadows to Prevent Layout Shifts on Hover**: Adding a border on hover (e.g., `border: 2px solid blue`) will cause the element to jump because borders occupy layout space. Instead, use an `outline` or an `inset box-shadow` to style hover states without shifting adjacent content.

### References
*   [1] MDN Web Docs: [The Box Model](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model)
*   [2] MDN Web Docs: [box-shadow](https://developer.mozilla.org/en-US/docs/Web/CSS/box-shadow)
