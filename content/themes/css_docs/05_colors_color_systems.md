# CSS
## Colors and Color Systems

### Overview
Color is a fundamental design token in any web interface. CSS has evolved from simple named colors and hexadecimal values to sophisticated, wide-gamut color spaces. Modern CSS allows developers to manipulate colors dynamically, mix color channels, and target wide-gamut displays using advanced color spaces like Display P3, OKLCH, and HSL.

### Core Concepts and Terminology
*   **Color Space**: A specific organization of colors that allows for reproducible representations of color (e.g., sRGB, Display P3).
*   **Color Gamut**: The range of colors that a device's screen can display.
*   **Perceptual Uniformity**: A color space where the mathematical distance between two colors matches the perceived difference to the human eye (e.g., OKLCH).
*   **Alpha Channel**: The transparency component of a color.

### CSS Color Formats Reference

| Format | Syntax Example | Color Space | Pros / Cons |
| :--- | :--- | :--- | :--- |
| **Hexadecimal** | `#ff0055` | sRGB | Compact and widely used / Hard to read or manipulate manually. |
| **RGB** | `rgb(255 0 85)` | sRGB | Standard format / Hard to adjust brightness or saturation. |
| **HSL** | `hsl(340 100% 50%)` | sRGB | Intuitive for humans / Lacks perceptual uniformity (yellow looks brighter than blue at same lightness). |
| **LCH** | `lch(50% 100 340)` | CIELAB | Wide gamut, perceptually uniform / Complex syntax. |
| **OKLCH** | `oklch(0.6 0.25 340)` | Oklab | Wide gamut, perceptually uniform, intuitive / Newer, requires fallback for very old browsers. |

### Modern Color Functions
Modern CSS introduces powerful built-in functions to manipulate and mix colors dynamically.

#### `color-mix()`
Mixes two colors in a specified color space [1].
```css
.button-hover {
  /* Mixes 20% black into the primary brand color */
  background-color: color-mix(in oklch, var(--brand-color), black 20%);
}
```

#### OKLCH: The Modern Standard
OKLCH is highly recommended for modern design systems. It represents color using:
*   **Lightness (L)**: `0%` (black) to `100%` (white).
*   **Chroma (C)**: The saturation or intensity of the color.
*   **Hue (H)**: The color angle (`0` to `360`).

Because OKLCH is perceptually uniform, changing the hue maintains consistent perceived brightness, making it trivial to programmatically generate accessible color palettes.

```css
:root {
  /* Perceptually uniform theme colors */
  --primary-oklch: oklch(0.6 0.25 140); /* Vibrant Green */
  --secondary-oklch: oklch(0.6 0.25 290); /* Vibrant Purple (same perceived brightness) */
}
```

### Accessibility and Contrast
When styling with color, compliance with the **Web Content Accessibility Guidelines (WCAG)** is mandatory:
*   **Contrast Ratio**: Text must have a contrast ratio of at least **4.5:1** against its background for normal text, and **3:1** for large text.
*   **APCA (Advanced Perceptual Contrast Algorithm)**: The upcoming WCAG 3 standard uses APCA, which better calculates readability based on modern display technology and human perception.

### Best Practices and Production Recommendations
1.  **Use OKLCH for Design Tokens**: OKLCH is the best format for creating color palettes because it is perceptually uniform and supports wide-gamut displays.
2.  **Provide sRGB Fallbacks**: When using wide-gamut colors (like OKLCH or Display P3), provide a fallback for older browsers using `@supports` or custom properties.
3.  **Leverage Custom Properties for Theming**: Define colors as custom properties on `:root` to easily toggle between light and dark themes.

```css
/* Fallback strategy for modern color spaces */
.badge {
  background-color: rgb(0, 150, 255); /* Fallback */
}
@supports (color: oklch(0% 0 0)) {
  .badge {
    background-color: oklch(0.6 0.2 240);
  }
}
```

### References
*   [1] MDN Web Docs: [color-mix()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix)
