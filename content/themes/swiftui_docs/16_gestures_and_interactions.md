# SwiftUI
## Gestures and Interactions

Gestures and interactions form the bedrock of any fluid, intuitive, and responsive iOS, iPadOS, or macOS application. In SwiftUI, the gesture system is entirely declarative, composable, and deeply integrated with the framework's state management. Unlike UIKit, which relies heavily on the delegate pattern and target-action mechanisms via `UIGestureRecognizer`, SwiftUI abstracts these complexities into a robust, value-driven API. This document provides an exhaustive, production-grade deep dive into SwiftUI gestures, exploring their underlying mechanics, state management, composition strategies, and performance optimization techniques.

### Core Gesture Mechanics and State Management

At its core, a gesture in SwiftUI is a type that conforms to the `Gesture` protocol. Gestures do not inherently possess state; instead, they emit a stream of values over time as the user interacts with the screen. These values are captured and processed using specific modifiers, primarily `.onChanged`, `.onEnded`, and `.updating`.

The `@GestureState` property wrapper is a specialized state management tool designed exclusively for gestures. It differs significantly from `@State` in its lifecycle: `@GestureState` automatically resets to its initial value the moment the gesture concludes or is cancelled. This automatic reset is crucial for transient interactions, such as highlighting a view during a press or tracking a drag offset, ensuring that the UI always returns to a consistent state without manual intervention.

When using `@GestureState`, the `.updating` modifier is employed. This modifier provides a closure with three parameters: the current gesture value, an `inout` reference to the `@GestureState` variable, and an `inout Transaction`. The `Transaction` allows developers to inject specific animations directly into the state update, providing granular control over the visual feedback during the gesture's lifecycle.

### Standard Gestures

SwiftUI provides several built-in gestures, each tailored for specific interaction patterns.

#### TapGesture
The `TapGesture` is the most fundamental interaction. It can be configured to require a specific number of taps (e.g., double-tap) and can operate within different coordinate spaces (`.local`, `.global`, or `.named`).

```swift
import SwiftUI

struct TapGestureExample: View {
    @State private var isActivated = false
    
    var body: some View {
        Circle()
            .fill(isActivated ? Color.green : Color.blue)
            .frame(width: 100, height: 100)
            // Using the convenience modifier for a single tap
            .onTapGesture(count: 2, coordinateSpace: .local) { location in
                print("Double tapped at \(location)")
                isActivated.toggle()
            }
    }
}
```

#### LongPressGesture
The `LongPressGesture` requires the user to hold their touch for a specified `minimumDuration`. It also includes a `maximumDistance` parameter, which dictates how far the finger can move before the gesture is considered cancelled. The `onPressingChanged` closure is vital for providing immediate visual feedback while the user is holding down.

```swift
import SwiftUI

struct LongPressExample: View {
    @State private var isComplete = false
    @State private var isPressing = false
    
    var body: some View {
        Circle()
            .fill(isComplete ? Color.green : Color.blue)
            .frame(width: 100, height: 100)
            .scaleEffect(isPressing ? 1.2 : 1.0)
            .animation(.easeInOut(duration: 0.2), value: isPressing)
            .onLongPressGesture(
                minimumDuration: 1.5,
                maximumDistance: 10
            ) {
                // Triggered when the minimum duration is met
                isComplete.toggle()
            } onPressingChanged: { pressing in
                // Triggered when the press begins or is cancelled
                isPressing = pressing
            }
    }
}
```

#### DragGesture
The `DragGesture` tracks the movement of a touch across the screen. It provides rich data, including `translation` (total distance moved), `location` (current coordinate), `startLocation`, and `velocity`. The `minimumDistance` parameter is often used to prevent accidental drags when a tap was intended.

```swift
import SwiftUI

struct DragGestureExample: View {
    // Using @GestureState for transient offset
    @GestureState private var dragOffset: CGSize = .zero
    @State private var finalPosition: CGSize = .zero
    
    var body: some View {
        Circle()
            .fill(Color.orange)
            .frame(width: 100, height: 100)
            .offset(x: finalPosition.width + dragOffset.width, 
                    y: finalPosition.height + dragOffset.height)
            .gesture(
                DragGesture(minimumDistance: 10)
                    .updating($dragOffset) { value, state, transaction in
                        // Update the transient state
                        state = value.translation
                        // Inject an interactive spring animation for fluid tracking
                        transaction.animation = .interactiveSpring()
                    }
                    .onEnded { value in
                        // Persist the final translation to the permanent state
                        finalPosition.width += value.translation.width
                        finalPosition.height += value.translation.height
                    }
            )
    }
}
```

#### MagnificationGesture and RotationGesture
These gestures handle multi-touch interactions for zooming and rotating. They emit `CGFloat` (scale factor) and `Angle` values, respectively. It is important to note that the values emitted are relative to the start of the gesture, not the current state. Therefore, the emitted value must be multiplied by (for magnification) or added to (for rotation) the previously saved state.

### Gesture Composition

Complex interactions often require combining multiple gestures. SwiftUI provides three primary composition operators:

1.  **`simultaneously(with:)`**: Both gestures are recognized concurrently. This is essential for interactions like pinching and rotating an image at the same time.
2.  **`sequenced(before:)`**: The second gesture is only recognized after the first gesture has successfully completed. A classic example is a long press followed by a drag (e.g., picking up and moving an item in a grid).
3.  **`exclusively(before:)`**: Only one of the gestures can succeed. The system prioritizes the first gesture. If the first gesture fails, the second gesture is evaluated.

```swift
import SwiftUI

struct SequencedGestureExample: View {
    @State private var isDragging = false
    @State private var offset: CGSize = .zero
    
    var body: some View {
        let longPress = LongPressGesture(minimumDuration: 0.5)
            .onEnded { _ in isDragging = true }
        
        let drag = DragGesture()
            .onChanged { value in offset = value.translation }
            .onEnded { _ in
                offset = .zero
                isDragging = false
            }
        
        // The drag will only be recognized if the long press succeeds first
        let combined = longPress.sequenced(before: drag)
        
        Circle()
            .fill(isDragging ? Color.red : Color.blue)
            .frame(width: 100, height: 100)
            .offset(offset)
            .gesture(combined)
            .animation(.spring(), value: isDragging)
            .animation(.spring(), value: offset)
    }
}
```

### Gesture Priority and Hierarchy

When multiple views in a hierarchy have gestures, or when a single view has multiple gestures, conflicts can arise. By default, SwiftUI prioritizes the gesture attached to the innermost (child) view. If a single view has multiple gestures attached via the `.gesture()` modifier, the last one added takes precedence.

To explicitly control this behavior, SwiftUI provides specific modifiers:
*   `.highPriorityGesture()`: Forces the gesture to be recognized before any other gestures in the view hierarchy, overriding the default child-first priority.
*   `.simultaneousGesture()`: Allows the gesture to be recognized alongside other gestures in the hierarchy, rather than competing with them.

### Performance and Best Practices

Handling gestures efficiently is critical for maintaining a smooth 60fps (or 120fps on ProMotion displays) experience.

| Practice | Description | Impact |
| :--- | :--- | :--- |
| **Use `@GestureState`** | Prefer `@GestureState` over `@State` for transient gesture data. It avoids manual cleanup and reduces the risk of state inconsistencies. | High |
| **Minimize `onChanged` Work** | The `.onChanged` closure can fire dozens of times per second. Avoid complex calculations, synchronous network requests, or heavy allocations within this block. | High |
| **Leverage `Transaction`** | Use the `Transaction` provided by `.updating` to apply animations specifically to the gesture's state changes, rather than relying on broad `.animation()` modifiers that might trigger unintended side effects. | Medium |
| **Avoid `AnyView`** | Using `AnyView` within a view that updates frequently during a gesture destroys SwiftUI's ability to diff the view hierarchy efficiently, leading to full redraws and dropped frames. | High |
| **Hardware Acceleration** | Use `.matchedGeometryEffect` or standard modifiers like `.offset`, `.scaleEffect`, and `.rotationEffect` which are heavily optimized and often hardware-accelerated by Core Animation. | High |

### Advanced: UIGestureRecognizerRepresentable (iOS 18+)

While SwiftUI's native gestures cover most use cases, there are scenarios where the granular control of UIKit's `UIGestureRecognizer` is necessary (e.g., accessing raw touch data or complex custom gesture logic). Introduced in iOS 18, `UIGestureRecognizerRepresentable` bridges this gap, allowing developers to wrap UIKit gestures and use them natively within SwiftUI views, resolving long-standing limitations regarding gesture conflicts and deep customization.

### References

1.  Apple Developer Documentation: [Adding Interactivity with Gestures](https://developer.apple.com/documentation/swiftui/adding-interactivity-with-gestures)
2.  WWDC25: [Optimize SwiftUI performance with Instruments](https://developer.apple.com/videos/play/wwdc2025/306/)
3.  Fatbobman's Blog: [Customizing Gestures in SwiftUI](https://fatbobman.com/en/posts/swiftuigesture/)
4.  Apple Human Interface Guidelines: [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)

### MagnificationGesture and RotationGesture — Full Implementation

The following example demonstrates a complete, production-ready implementation of simultaneous magnification and rotation gestures on an image, with proper state accumulation:

```swift
import SwiftUI

struct TransformableImageView: View {
    // Accumulated (persistent) transform values
    @State private var currentScale: CGFloat = 1.0
    @State private var currentRotation: Angle = .zero

    // Transient values during active gesture
    @GestureState private var gestureScale: CGFloat = 1.0
    @GestureState private var gestureRotation: Angle = .zero

    var body: some View {
        Image(systemName: "photo.fill")
            .resizable()
            .scaledToFit()
            .frame(width: 200, height: 200)
            .foregroundStyle(.blue.gradient)
            .scaleEffect(currentScale * gestureScale)
            .rotationEffect(currentRotation + gestureRotation)
            .gesture(
                // Simultaneously recognize magnification and rotation
                MagnificationGesture()
                    .updating($gestureScale) { value, state, _ in
                        state = value
                    }
                    .onEnded { value in
                        currentScale *= value
                        // Clamp scale to reasonable bounds
                        currentScale = max(0.5, min(currentScale, 5.0))
                    }
                    .simultaneously(with:
                        RotationGesture()
                            .updating($gestureRotation) { value, state, _ in
                                state = value
                            }
                            .onEnded { value in
                                currentRotation += value
                            }
                    )
            )
            .animation(.interactiveSpring(), value: gestureScale)
            .animation(.interactiveSpring(), value: gestureRotation)
    }
}

#Preview {
    TransformableImageView()
        .padding(50)
}
```

### Scroll Gesture and ScrollView Integration

SwiftUI 17+ introduced `onScrollGeometryChange` and `scrollTargetBehavior`, providing precise control over scroll interactions without requiring `GeometryReader` hacks.

```swift
import SwiftUI

struct ScrollGestureExample: View {
    @State private var scrollOffset: CGFloat = 0
    @State private var isHeaderVisible: Bool = true

    var body: some View {
        ScrollView {
            LazyVStack(spacing: 0) {
                // Header that fades out as user scrolls
                headerView
                    .opacity(max(0, 1 - scrollOffset / 100))

                ForEach(0..<50) { index in
                    rowView(index: index)
                }
            }
        }
        .onScrollGeometryChange(for: CGFloat.self) { geometry in
            geometry.contentOffset.y
        } action: { _, newValue in
            scrollOffset = max(0, newValue)
            isHeaderVisible = newValue < 50
        }
        .navigationTitle(isHeaderVisible ? "" : "Content")
        .navigationBarTitleDisplayMode(.inline)
    }

    private var headerView: some View {
        VStack(spacing: 8) {
            Image(systemName: "star.fill")
                .font(.system(size: 60))
                .foregroundStyle(.yellow)
            Text("Featured Content")
                .font(.largeTitle)
                .fontWeight(.bold)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 40)
        .background(.blue.gradient)
        .foregroundStyle(.white)
    }

    private func rowView(index: Int) -> some View {
        HStack {
            Text("Item \(index)")
                .padding()
            Spacer()
        }
        .background(index % 2 == 0 ? Color(.systemBackground) : Color(.secondarySystemBackground))
    }
}
```

### Hover Gesture (macOS and iPadOS with Pointer)

On macOS and iPadOS with a connected pointer device, `onHover` and `hoverEffect` provide pointer-tracking capabilities:

```swift
import SwiftUI

struct HoverInteractionExample: View {
    @State private var isHovered: Bool = false

    var body: some View {
        VStack(spacing: 20) {
            // Basic hover effect
            RoundedRectangle(cornerRadius: 12)
                .fill(isHovered ? Color.blue : Color.gray.opacity(0.3))
                .frame(width: 200, height: 80)
                .overlay(
                    Text(isHovered ? "Hovering!" : "Hover over me")
                        .foregroundStyle(isHovered ? .white : .primary)
                )
                .onHover { hovering in
                    withAnimation(.easeInOut(duration: 0.2)) {
                        isHovered = hovering
                    }
                }
                .scaleEffect(isHovered ? 1.05 : 1.0)
                .animation(.spring(response: 0.3), value: isHovered)

            // System hover effect (automatic platform-appropriate styling)
            Button("System Hover Button") { }
                .buttonStyle(.bordered)
                .hoverEffect(.highlight)

            // Custom pointer style (macOS 15+, iPadOS 17.5+)
            Image(systemName: "hand.point.up.fill")
                .font(.title)
                .hoverEffect(.lift)
        }
        .padding()
    }
}
```

### Custom Gesture with the `Gesture` Protocol

For highly specialized interaction requirements, the `Gesture` protocol can be implemented directly. However, this is rarely necessary as the composition operators cover most use cases:

```swift
import SwiftUI

/// A custom gesture that recognizes a specific swipe direction.
struct DirectionalSwipeGesture: Gesture {
    enum Direction { case left, right, up, down }

    var minimumDistance: CGFloat = 50
    var onSwipe: (Direction) -> Void

    var body: some Gesture {
        DragGesture(minimumDistance: minimumDistance)
            .onEnded { value in
                let horizontal = value.translation.width
                let vertical = value.translation.height

                if abs(horizontal) > abs(vertical) {
                    onSwipe(horizontal > 0 ? .right : .left)
                } else {
                    onSwipe(vertical > 0 ? .down : .up)
                }
            }
    }
}

struct SwipeDetectorView: View {
    @State private var lastSwipe: String = "None"

    var body: some View {
        VStack {
            Text("Last swipe: \(lastSwipe)")
                .font(.title2)
                .padding()

            RoundedRectangle(cornerRadius: 20)
                .fill(.blue.gradient)
                .frame(width: 250, height: 250)
                .overlay(
                    Image(systemName: "hand.draw.fill")
                        .font(.system(size: 60))
                        .foregroundStyle(.white)
                )
                .gesture(
                    DirectionalSwipeGesture { direction in
                        withAnimation {
                            switch direction {
                            case .left: lastSwipe = "← Left"
                            case .right: lastSwipe = "→ Right"
                            case .up: lastSwipe = "↑ Up"
                            case .down: lastSwipe = "↓ Down"
                            }
                        }
                    }
                )
        }
    }
}

#Preview {
    SwipeDetectorView()
}
```

### Interaction State Feedback with `ButtonStyle`

Custom `ButtonStyle` implementations provide the most reliable way to implement interactive press feedback, as they receive the `isPressed` state directly from SwiftUI's interaction system:

```swift
import SwiftUI

struct SpringButtonStyle: ButtonStyle {
    var scaleAmount: CGFloat = 0.94

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? scaleAmount : 1.0)
            .opacity(configuration.isPressed ? 0.85 : 1.0)
            .animation(
                configuration.isPressed
                    ? .easeIn(duration: 0.1)
                    : .spring(response: 0.4, dampingFraction: 0.6),
                value: configuration.isPressed
            )
    }
}

struct InteractiveFeedbackDemo: View {
    var body: some View {
        VStack(spacing: 20) {
            Button("Spring Button") {
                print("Tapped")
            }
            .buttonStyle(SpringButtonStyle())
            .padding()
            .background(.blue, in: RoundedRectangle(cornerRadius: 12))
            .foregroundStyle(.white)

            Button("Subtle Spring") {
                print("Tapped")
            }
            .buttonStyle(SpringButtonStyle(scaleAmount: 0.97))
            .padding()
            .background(.green, in: RoundedRectangle(cornerRadius: 12))
            .foregroundStyle(.white)
        }
    }
}

#Preview {
    InteractiveFeedbackDemo()
}
```
