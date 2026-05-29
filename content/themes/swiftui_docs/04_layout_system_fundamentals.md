# SwiftUI
## Layout System Fundamentals

SwiftUI's layout system represents one of the most significant architectural departures from its predecessor frameworks, UIKit and AppKit. Rather than relying on Auto Layout's constraint-based system or manual frame calculations, SwiftUI introduces a declarative, negotiation-based layout model in which parent views propose sizes to their children, children decide their own sizes, and parents then position those children within the available space. Understanding this three-phase protocol is essential for building correct, performant, and adaptive interfaces across all Apple platforms. [1]

### The Three-Phase Layout Protocol

The SwiftUI layout system operates through a well-defined three-phase protocol that governs every rendering cycle. This protocol is recursive: it begins at the root view and propagates downward through the entire view hierarchy before resolving positions from the bottom up.

**Phase 1 — Parent Proposes a Size.** When a parent view needs to lay out a child, it proposes a `CGSize` representing the available space. This proposal is not a mandate; it is an offer. The parent says, in effect, "here is the space I am willing to give you." A `VStack`, for instance, proposes its full available width and an unconstrained height to each of its children in turn. A `frame(width:height:)` modifier wrapping a child view intercepts this proposal and replaces it with the specified dimensions before passing it along. [2]

**Phase 2 — Child Decides Its Own Size.** Upon receiving the proposal, each view independently determines its ideal size. A `Text` view, for example, measures the string it needs to render given the proposed width and returns the height required to display all lines without truncation. A `Color` view simply accepts the entire proposed size. An `Image` with `resizable()` applied also accepts the full proposal, while a non-resizable `Image` ignores the proposal entirely and returns its intrinsic pixel dimensions. This phase is where the fundamental behavior of each view type is expressed. The child's decision is final and binding; the parent cannot override it. [3]

**Phase 3 — Parent Positions the Child.** After all children have reported their sizes, the parent places each child within its coordinate space. The parent uses its own layout logic — sequential stacking, overlapping, centering — to determine the origin of each child's frame. The child has no say in its own position; positioning is exclusively the parent's responsibility. [4]

This clean separation of concerns — proposal, decision, placement — makes SwiftUI's layout system highly composable and predictable. It also enables the framework to perform layout without a constraint solver, which contributes to its performance characteristics.

### Neutral and Greedy Views

A critical concept in understanding SwiftUI layout is the distinction between views that are **size-neutral** (they take only what they need) and views that are **greedy** (they take all available space).

| View Type | Behavior | Example |
|---|---|---|
| `Text` | Size-neutral; wraps its content | `Text("Hello")` |
| `Image` (non-resizable) | Size-neutral; uses intrinsic size | `Image("photo")` |
| `Color` | Greedy; fills all proposed space | `Color.blue` |
| `Spacer` | Greedy; expands along the primary axis | `Spacer()` |
| `Rectangle` | Greedy; fills all proposed space | `Rectangle()` |
| `Image` (resizable) | Greedy; fills all proposed space | `Image("photo").resizable()` |
| `GeometryReader` | Greedy; fills all proposed space | `GeometryReader { proxy in ... }` |

Understanding this distinction is essential when composing layouts. Placing a greedy view inside a `VStack` alongside size-neutral views will cause the greedy view to consume all remaining vertical space, potentially pushing other views out of the visible area.

### The Role of `frame` Modifiers

The `frame` modifier is one of the most powerful and frequently misunderstood tools in the SwiftUI layout system. It does not set the size of the view it is applied to; rather, it creates a new invisible container view that proposes the specified size to its child and reports that same size to its own parent.

```swift
import SwiftUI

struct FrameExampleView: View {
    var body: some View {
        VStack(spacing: 16) {
            // Fixed frame: the container is exactly 200x100
            // The Text inside receives a 200x100 proposal
            Text("Fixed Frame")
                .frame(width: 200, height: 100)
                .background(Color.blue.opacity(0.3))

            // Min/max frame: flexible sizing with constraints
            // The Text can grow but never exceed 300 points wide
            Text("Flexible Frame with a longer string that may wrap")
                .frame(minWidth: 100, maxWidth: 300, alignment: .leading)
                .background(Color.green.opacity(0.3))

            // Infinite max width: the container becomes greedy
            Text("Full Width")
                .frame(maxWidth: .infinity, alignment: .center)
                .background(Color.red.opacity(0.3))
        }
        .padding()
    }
}

#Preview {
    FrameExampleView()
}
```

When `maxWidth: .infinity` is specified, the `frame` container becomes greedy and claims all available horizontal space from its parent. This is the idiomatic way to make a view span the full width of its container in SwiftUI.

### `fixedSize` and Ideal Sizes

Every view in SwiftUI has an **ideal size** — the size it would prefer to be if given unlimited space. For a `Text` view, the ideal size is the size required to render the full string on a single line without wrapping. The `fixedSize()` modifier instructs a view to use its ideal size regardless of the proposal it receives from its parent.

```swift
import SwiftUI

struct FixedSizeExample: View {
    var body: some View {
        VStack {
            // Without fixedSize: Text wraps within the constrained width
            Text("This is a long string that will wrap in a narrow container.")
                .frame(width: 150)
                .border(Color.red)

            // With fixedSize: Text uses its ideal (unwrapped) size
            // and may overflow its parent's bounds
            Text("This is a long string that will NOT wrap.")
                .fixedSize()
                .frame(width: 150)
                .border(Color.blue)
        }
    }
}
```

`fixedSize(horizontal:vertical:)` accepts two Boolean parameters, allowing selective application along one axis. This is particularly useful for allowing a view to grow vertically to accommodate its content while constraining it horizontally.

### `layoutPriority` and Space Distribution

When a container such as `HStack` or `VStack` has insufficient space to satisfy all of its children at their ideal sizes, it must compress some views. The `layoutPriority(_:)` modifier controls which views are compressed first. Views with higher layout priority are given space first; views with lower priority are compressed before those with higher priority.

```swift
import SwiftUI

struct LayoutPriorityExample: View {
    var body: some View {
        HStack {
            // This view will be compressed first (default priority 0)
            Text("Low Priority Label")
                .layoutPriority(0)
                .lineLimit(1)
                .background(Color.yellow.opacity(0.4))

            // This view will be compressed last (higher priority)
            Text("High Priority Content That Should Not Be Truncated")
                .layoutPriority(1)
                .lineLimit(1)
                .background(Color.green.opacity(0.4))
        }
        .frame(width: 300) // Constrain the HStack to force compression
    }
}
```

The default `layoutPriority` for all views is `0`. Setting a value of `1` or higher causes that view to receive space before lower-priority siblings. Negative values are also valid and cause a view to be compressed even more aggressively.

### `GeometryReader` and Coordinate Spaces

`GeometryReader` is a special container that reads its proposed size and makes it available to its content through a `GeometryProxy`. It is a greedy view that always accepts the full proposed size. The `GeometryProxy` provides access to the container's `size`, `safeAreaInsets`, and the ability to compute frames in various coordinate spaces.

```swift
import SwiftUI

struct GeometryReaderExample: View {
    var body: some View {
        GeometryReader { proxy in
            VStack {
                Text("Container width: \(proxy.size.width, specifier: "%.0f")")
                Text("Container height: \(proxy.size.height, specifier: "%.0f")")

                // Create a view that is exactly half the container's width
                Rectangle()
                    .fill(Color.blue.opacity(0.4))
                    .frame(width: proxy.size.width / 2, height: 50)
            }
        }
        .padding()
    }
}
```

While `GeometryReader` is powerful, it should be used judiciously. Because it is greedy, it can disrupt the natural size negotiation of surrounding views. In many cases, the `.background(GeometryReader { ... })` pattern is preferable, as it reads geometry without affecting the layout of the primary view.

### Alignment and the Alignment Guide System

SwiftUI's alignment system extends beyond simple leading/trailing/center alignment. The framework provides a powerful **alignment guide** mechanism that allows views to define custom alignment points. Alignment guides are used by container views — primarily `HStack`, `VStack`, and `ZStack` — to align their children along a shared axis.

```swift
import SwiftUI

// Define a custom alignment guide
extension VerticalAlignment {
    private enum CustomCenterAlignment: AlignmentID {
        static func defaultValue(in context: ViewDimensions) -> CGFloat {
            context[VerticalAlignment.center]
        }
    }
    static let customCenter = VerticalAlignment(CustomCenterAlignment.self)
}

struct AlignmentGuideExample: View {
    var body: some View {
        HStack(alignment: .customCenter) {
            Text("Aligned")
                .alignmentGuide(.customCenter) { dimensions in
                    // Align this view's top edge to the custom alignment line
                    dimensions[.top]
                }
                .font(.largeTitle)
                .background(Color.blue.opacity(0.3))

            Text("Also Aligned")
                .alignmentGuide(.customCenter) { dimensions in
                    // Align this view's bottom edge to the custom alignment line
                    dimensions[.bottom]
                }
                .font(.caption)
                .background(Color.green.opacity(0.3))
        }
    }
}
```

Custom alignment guides are particularly valuable when building complex, multi-column layouts where standard alignment options are insufficient.

### The `Layout` Protocol

Introduced in iOS 16 and macOS 13, the `Layout` protocol allows developers to implement entirely custom layout algorithms that integrate seamlessly with SwiftUI's layout system. A type conforming to `Layout` must implement two methods: `sizeThatFits(proposal:subviews:cache:)` and `placeSubviews(in:proposal:subviews:cache:)`. [5]

```swift
import SwiftUI

/// A custom layout that arranges views in a radial (circular) pattern.
struct RadialLayout: Layout {
    var radius: CGFloat

    func sizeThatFits(
        proposal: ProposedViewSize,
        subviews: Subviews,
        cache: inout Void
    ) -> CGSize {
        // Report a square size based on the radius
        let diameter = radius * 2 + 60 // 60 points for the subview size
        return CGSize(width: diameter, height: diameter)
    }

    func placeSubviews(
        in bounds: CGRect,
        proposal: ProposedViewSize,
        subviews: Subviews,
        cache: inout Void
    ) {
        let center = CGPoint(x: bounds.midX, y: bounds.midY)
        let angleStep = (2 * .pi) / Double(subviews.count)

        for (index, subview) in subviews.enumerated() {
            let angle = Double(index) * angleStep - .pi / 2
            let x = center.x + radius * cos(angle)
            let y = center.y + radius * sin(angle)

            // Place each subview centered at the calculated point
            subview.place(
                at: CGPoint(x: x, y: y),
                anchor: .center,
                proposal: .init(width: 50, height: 50)
            )
        }
    }
}

struct RadialLayoutExample: View {
    var body: some View {
        RadialLayout(radius: 100) {
            ForEach(0..<8) { index in
                Circle()
                    .fill(Color.blue.opacity(0.6))
                    .overlay(Text("\(index)").foregroundStyle(.white))
            }
        }
        .frame(width: 260, height: 260)
    }
}
```

The `Layout` protocol also supports a `Cache` associated type for storing expensive intermediate computations that are needed by both `sizeThatFits` and `placeSubviews`. This avoids redundant computation when the layout engine calls both methods in sequence.

### Safe Area and Edge Insets

SwiftUI automatically respects safe area insets, ensuring that content is not obscured by system UI elements such as the status bar, home indicator, or notch. Views are laid out within the safe area by default. The `ignoresSafeArea(_:edges:)` modifier allows a view to extend into the safe area for specific edges.

```swift
import SwiftUI

struct SafeAreaExample: View {
    var body: some View {
        ZStack {
            // Background extends behind the status bar and home indicator
            Color.blue
                .ignoresSafeArea(.all)

            // Content remains within the safe area
            VStack {
                Text("Safe Area Content")
                    .foregroundStyle(.white)
                    .font(.title)
                Spacer()
            }
            .padding()
        }
    }
}
```

### Performance Considerations

SwiftUI's layout system is designed to be efficient, but certain patterns can introduce unnecessary overhead. The framework performs layout only when the view's dependencies change, thanks to its diffing mechanism. However, deeply nested view hierarchies, excessive use of `GeometryReader`, and complex custom layouts can increase layout computation time.

The most important performance guideline is to keep view bodies lightweight. Since SwiftUI may call `body` many times per second during animations or state changes, any expensive computation in `body` — including complex layout calculations — will directly impact frame rate. Prefer pre-computed values, lazy containers (`LazyVStack`, `LazyHStack`), and the `Layout` protocol's `Cache` mechanism for computationally intensive layouts.

### References

[1]: https://developer.apple.com/documentation/swiftui/layout "Apple Developer Documentation — Layout"
[2]: https://developer.apple.com/videos/play/wwdc2019/237/ "WWDC 2019 — Building Custom Views with SwiftUI"
[3]: https://developer.apple.com/videos/play/wwdc2021/10056/ "WWDC 2021 — Demystify SwiftUI"
[4]: https://www.swiftbysundell.com/articles/swiftui-layout-system-guide-part-1 "Swift by Sundell — A Guide to the SwiftUI Layout System"
[5]: https://developer.apple.com/documentation/swiftui/layout "Apple Developer Documentation — Layout Protocol (iOS 16+)"
