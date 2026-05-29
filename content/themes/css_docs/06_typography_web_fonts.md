# CSS
## Typography and Web Fonts

### Overview
Typography is the cornerstone of web design, as over 90% of all information on the web is in written form. CSS provides robust properties to control type scale, line heights, letter spacing, and font loading. Modern CSS also supports **Variable Fonts**, which allow a single font file to behave like multiple weights and styles, significantly optimizing performance and design flexibility.

### Core Concepts and Terminology
*   **Font Family**: A grouping of related fonts (e.g., Helvetica, Arial, sans-serif).
*   **Variable Fonts**: A single font file that contains multiple variations of a typeface (weight, width, slant) along axes of variation.
*   **Font Display (`font-display`)**: A descriptor that determines how a web font is rendered while the font file is downloading.
*   **Line Height**: The vertical space between baselines of text.

### Essential Typographic Properties
To create readable, beautiful text layouts, developers rely on several core properties:

```css
p {
  font-family: "Inter", system-ui, -apple-system, sans-serif;
  font-size: 1rem; /* Scalable font size */
  font-weight: 400; /* Regular weight */
  line-height: 1.6; /* Optimal reading line-height (1.5 to 1.8 is standard) */
  letter-spacing: -0.01em; /* Tighter letter-spacing for large text, looser for small */
  text-wrap: pretty; /* Modern CSS: prevents orphans at the end of paragraphs */
}
```

### Web Font Loading and Optimization
Loading external web fonts (e.g., Google Fonts, Adobe Fonts) can introduce performance issues if not handled correctly.

#### The `@font-face` At-Rule
To load a custom web font, define it using `@font-face`:
```css
@font-face {
  font-family: "MyCustomFont";
  src: url("/fonts/my-custom-font.woff2") format("woff2"); /* WOFF2 is the modern industry standard */
  font-weight: 100 900; /* Supports variable weights */
  font-display: swap; /* Prevents invisible text during download */
}
```

#### `font-display` Values and Behavior
*   `block`: Hides text until the font loads (causes FOIT - Flash of Invisible Text).
*   `swap`: Uses a system fallback font immediately, then swaps to the custom font once loaded (causes FOUT - Flash of Unstyled Text). **Highly recommended for body copy.**
*   `fallback`: Compromise between block and swap; hides text briefly, then uses fallback if the font isn't loaded.
*   `optional`: Uses the custom font only if it is already cached; otherwise, sticks to fallback (best for performance-critical pages).

### Variable Fonts
Variable fonts allow you to adjust font characteristics along continuous axes using the `font-variation-settings` property or standard CSS properties:

```css
h1 {
  font-family: "Roboto Flex", sans-serif;
  font-weight: 750; /* Dynamic weight adjustment */
  font-stretch: 110%; /* Dynamic width adjustment */
}
```

### Best Practices and Production Recommendations
1.  **Use System Font Stacks**: For optimal performance, use system font stacks (`system-ui`, `-apple-system`, etc.) for UI text, as they load instantly and match the operating system's aesthetic.
2.  **Limit Font Files**: Avoid loading too many font weights and styles. Prefer Variable Fonts to load a single file containing all weights.
3.  **Always Set `line-height` Relatively**: Never use absolute units (like `px`) for `line-height`. Use unitless values (e.g., `line-height: 1.5`) so the line height scales proportionally if the font size changes.
4.  **Set Max-Width for Readability**: Limit the width of text blocks to **45 to 75 characters** per line (approx. `60ch` to `70ch`) to prevent eye strain during reading.

```css
article p {
  max-width: 65ch; /* Perfect reading line length */
}
```

### References
*   [1] MDN Web Docs: [Typography](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_text_styling)
