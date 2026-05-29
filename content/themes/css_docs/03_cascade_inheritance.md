# CSS
## The Cascade and Inheritance

### Overview
The **Cascade** and **Inheritance** are the twin engines of CSS. The cascade is the algorithm that determines which CSS rule is applied when multiple rules conflict [1]. Inheritance is the mechanism by which certain CSS properties are passed down from parent elements to their children [2]. Together, they control how styles flow through the document tree.

### Core Concepts and Terminology
*   **Cascade**: An algorithm that combines property values originating from different sources and determines the winning declaration [1].
*   **Inheritance**: The process where a property value on an element is passed to its children [2].
*   **Origin**: The source of a stylesheet (User-Agent, User, or Author) [1].
*   **Cascade Layer (`@layer`)**: A feature that allows developers to group CSS rules into structured layers of precedence [1].

### The Cascade Algorithm
When resolving style conflicts, the cascade evaluates declarations in a strict hierarchical order [1]:

#### 1. Relevance
The browser filters out declarations that do not match the current media type, viewport width, or element selector [1].

#### 2. Origin and Importance
Declarations are sorted by where they come from (origin) and whether they are marked `!important` [1]. The order of precedence from lowest to highest is:

| Precedence | Origin | Importance |
| :--- | :--- | :--- |
| 1 (Lowest) | User-Agent (Browser defaults) | Normal |
| 2 | User (User preferences) | Normal |
| 3 | Author (Developer styles) | Normal |
| 4 | CSS Animations | - |
| 5 | Author (Developer styles) | `!important` |
| 6 | User (User preferences) | `!important` |
| 7 | User-Agent (Browser defaults) | `!important` |
| 8 (Highest) | CSS Transitions | - |

#### 3. Specificity
If origins are equal, the browser compares the specificity of the selectors. The selector with the highest specificity wins [1].

#### 4. Order of Appearance
If specificity is also equal, the declaration that appears last in the stylesheet wins [1].

### Cascade Layers (`@layer`)
Introduced in modern CSS, cascade layers give developers explicit control over the cascade [1]. Styles inside a layer have lower precedence than unlayered styles.

```css
@layer base, components, utilities;

@layer components {
  .button {
    background-color: blue; /* Applied second */
  }
}

@layer base {
  .button {
    background-color: red; /* Applied first, overridden by components */
  }
}

.button {
  background-color: green; /* Unlayered style, overrides all layers */
}
```

### Inheritance
Not all CSS properties inherit by default.
*   **Inherited Properties**: Generally relate to text and typography, such as `color`, `font-family`, `line-height`, and `text-align` [2].
*   **Non-Inherited Properties**: Generally relate to layout and the box model, such as `margin`, `padding`, `border`, `width`, and `height` [2].

#### Explicit Inheritance Keywords
CSS provides four keywords to control inheritance explicitly on any property:
*   `inherit`: Forces an element to take the value of its parent [2].
*   `initial`: Resets the property to its official W3C default value [2].
*   `unset`: Acts as `inherit` if the property is naturally inherited, or `initial` if it is not [2].
*   `revert`: Rolls back the style to the previous cascade origin (e.g., User-Agent defaults) [2].

```css
/* Force all elements to inherit box-sizing */
html {
  box-sizing: border-box;
}
*, *::before, *::after {
  box-sizing: inherit;
}
```

### Best Practices and Production Recommendations
1.  **Use `@layer` for Architecture**: Organize CSS into layers (e.g., `reset`, `base`, `theme`, `components`, `utilities`) to prevent specificity conflicts between global styles and components.
2.  **Leverage Inheritance**: Define global typographic styles (like `font-family` and `color`) on the `body` or `:root` element so they naturally cascade down.
3.  **Avoid Over-nesting**: Deeply nested selectors artificially increase specificity, breaking the natural cascade.

### Common Mistakes
*   **Assuming All Properties Inherit**: Trying to inherit `border` or `background` on child elements without explicitly using `inherit`.
*   **Ignoring User-Agent Styles**: Forgetting that browsers have default margins, paddings, and button styles that must be explicitly reset.

### References
*   [1] MDN Web Docs: [Introduction to the CSS Cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction)
*   [2] W3C: [CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/)
