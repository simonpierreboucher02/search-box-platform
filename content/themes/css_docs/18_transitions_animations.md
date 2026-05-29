# CSS
## Transitions and Animations

### Overview
CSS Transitions and Animations bring web interfaces to life, transforming static pages into dynamic, interactive experiences. **Transitions** allow properties to change smoothly over a specified duration when triggered by a state change (like hover or focus) [1]. **Animations** allow for complex, multi-stage visual sequences that run automatically using keyframes. When designed correctly, animations improve user experience by guiding focus and providing tactile feedback.

### Core Concepts and Terminology
*   **Transition**: A smooth interpolation between two states of a CSS property [1].
*   **Animation Keyframes (`@keyframes`)**: Named stages of an animation sequence, defining styles at specific percentage checkpoints.
*   **Easing Function (Timing Function)**: A mathematical curve that calculates the acceleration and deceleration of an animation (e.g., `ease-in-out`, `cubic-bezier`).
*   **Composite Properties**: Properties (like `transform` and `opacity`) that are animated directly on the GPU, avoiding expensive Layout and Paint steps [2].

### CSS Transitions
Transitions are applied to the base state of an element. They require a property name, a duration, and an optional easing function [1].

```css
.button {
  background-color: #3b82f6;
  transform: scale(1);
  /* Transition shorthand: property duration easing delay */
  transition: background-color 0.2s ease-in-out, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.button:hover {
  background-color: #1d4ed8;
  transform: scale(1.05); /* Smoothly scales up with spring-like cubic-bezier */
}
```

#### Easing Functions and Performance
*   `linear`: Constant speed (feels robotic).
*   `ease-in`: Starts slow, accelerates (best for exit animations).
*   `ease-out`: Starts fast, decelerates (best for entrance animations).
*   `ease-in-out`: Starts slow, accelerates, then decelerates (best for loop animations).
*   `cubic-bezier(x1, y1, x2, y2)`: Custom curves allowing for organic effects like bouncing or spring physics.

### CSS Keyframe Animations
Keyframe animations are defined using `@keyframes` and bound to an element using the `animation` shorthand.

```css
/* 1. Define the keyframes */
@keyframes slide-in-fade {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 2. Apply to the element */
.toast-notification {
  animation: slide-in-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```

#### Important Animation Properties
*   `animation-iteration-count`: Number of times the animation plays (e.g., `infinite`, `3`).
*   `animation-direction`: Plays forward, backward, or alternates (`alternate`).
*   `animation-fill-mode`: Controls if styles apply before/after the animation plays. **`forwards`** is highly recommended to ensure elements stay in their final animated state rather than snapping back to the beginning.

### Best Practices and Production Recommendations
1.  **Only Animate GPU-Friendly Properties**: To maintain 60+ FPS, only animate **`transform`** and **`opacity`** [2]. Animating layout properties (like `height`, `width`, `margin`, or `top`) forces expensive Reflow/Paint cycles, causing animation lag and battery drain on mobile devices [2].
2.  **Respect User Accessibility Settings**: Always wrap non-essential animations inside a `prefers-reduced-motion` media query to protect users with vestibular disorders.
3.  **Keep Durations Short**: UI transitions should feel snappy. Use **`100ms` to `200ms`** for simple hover states, and **`300ms` to `400ms`** for larger modal entrances or page transitions. Anything longer than `500ms` will feel sluggish to users.

### References
*   [1] MDN Web Docs: [Using CSS Transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Transitions/Using)
*   [2] MDN Web Docs: [Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)
