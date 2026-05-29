# CSS
## CSS and JavaScript Integration

### Overview
Modern web applications require dynamic coordination between CSS and JavaScript. While CSS excels at declarative rendering, layout, and smooth animations, JavaScript handles state logic, user interactions, and complex data flows. Effective integration between these two languages is critical to building interactive, performant, and maintainable frontend interfaces.

### Core Concepts and Terminology
*   **State Class**: A CSS class toggled by JS to represent a temporary state (e.g., `.is-active`, `.is-loading`).
*   **CSSOM (CSS Object Model)**: The API that allows JavaScript to inspect and manipulate CSS styles programmatically [1].
*   **CSS-in-JS**: A styling technique where CSS is written directly inside JavaScript files (popular in React/styled-components).
*   **Web Animations API (WAAPI)**: A native browser API allowing developers to control CSS animations directly with JavaScript.

### Core Integration Techniques

#### 1. State Toggling via Classes (The Industry Standard)
The cleanest way to integrate JS and CSS is to let JavaScript manage **state classes**, while CSS handles the **visual representation** of those states.

```javascript
// JavaScript: Toggle state class on user click
const menuButton = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('.nav-menu');

menuButton.addEventListener('click', () => {
  const isExpanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', !isExpanded);
  navMenu.classList.toggle('is-open'); // Simple class toggle
});
```

```css
/* CSS: Define visual transitions for the state class */
.nav-menu {
  transform: translateX(-100%);
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.nav-menu.is-open {
  transform: translateX(0); /* Smooth entrance transition */
}
```

#### 2. Manipulating CSS Custom Properties with JS
Because CSS variables are dynamic, JavaScript can read and write them in real-time. This is highly performant and avoids direct inline style manipulation.

```javascript
// JavaScript: Track mouse movement to create a dynamic radial light effect
const card = document.querySelector('.interactive-card');

card.addEventListener('mousemove', (e) => {
  const rect = card.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  // Set CSS variables dynamically
  card.style.setProperty('--mouse-x', `${x}px`);
  card.style.setProperty('--mouse-y', `${y}px`);
});
```

```css
/* CSS: Reference the JS-updated variables inside a gradient */
.interactive-card {
  background: radial-gradient(
    circle 150px at var(--mouse-x, 0px) var(--mouse-y, 0px),
    rgba(255 255 255 / 0.15),
    transparent
  );
}
```

#### 3. Reading Styles with `getComputedStyle()`
To read an element's active CSS values (including inherited or cascaded styles), use the CSSOM API `window.getComputedStyle()` [1]:

```javascript
const element = document.querySelector('.box');
const computedStyles = window.getComputedStyle(element);

// Read specific properties
const currentWidth = computedStyles.width;
const activeColor = computedStyles.getPropertyValue('--primary-color');
```

### CSS-in-JS (Component-Scoped Styling)
Popularized by the React ecosystem, CSS-in-JS libraries (like styled-components or Emotion) compile CSS dynamically inside JavaScript:

```javascript
// React: styled-components example
import styled from 'styled-components';

const StyledButton = styled.button`
  background-color: ${props => props.$primary ? '#3b82f6' : '#e2e8f0'};
  color: ${props => props.$primary ? '#ffffff' : '#333333'};
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
`;
```
While CSS-in-JS provides excellent developer experience and scoped styling, it introduces runtime JavaScript overhead. Modern enterprise architectures are shifting toward compile-time CSS-in-JS or CSS Modules to optimize performance.

### Best Practices and Production Recommendations
1.  **Prefer Class Toggling over Inline Styles**: Avoid writing `element.style.display = 'none'` or `element.style.color = 'red'`. Instead, toggle a class (e.g., `element.classList.add('hidden')`) to keep styling concerns strictly in CSS.
2.  **Use CSS Variables for Dynamic Values**: When a style must be calculated in JavaScript (like mouse coordinates, scroll progress, or a dynamic color picker), write the value to a CSS custom property on the element, and let CSS handle the layout or transition.
3.  **Optimize Event Listeners**: When tracking scroll or mouse movements in JavaScript to update styles, always wrap the callback in a `requestAnimationFrame()` or use **ResizeObserver** / **IntersectionObserver** to prevent layout thrashing and maintain 60 FPS rendering.

### References
*   [1] MDN Web Docs: [CSS Object Model (CSSOM)](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Object_Model)
