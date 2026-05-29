# SwiftUI
## Stacks (HStack, VStack, ZStack)

Stacks are the foundational layout containers in SwiftUI. They represent the primary mechanism through which views are composed into complex interfaces, and they are the first building blocks that every SwiftUI developer encounters. `HStack`, `VStack`, and `ZStack` each arrange their children along a different axis — horizontal, vertical, and depth respectively — and together they can express virtually any two-dimensional layout. Understanding their internal mechanics, performance characteristics, and interaction with the broader layout system is essential for building correct and efficient SwiftUI applications. [1]

### HStack — Horizontal Layout Container

`HStack` arranges its child views in a horizontal line from leading to trailing. It participates in SwiftUI's three-phase layout protocol as a parent: it proposes sizes to its children, collects their reported sizes, and then positions them sequentially along the horizontal axis.

**Space Distribution Algorithm.** When an `HStack` has a fixed available width, it distributes that width among its children using a priority-based algorithm. First, it identifies the child with the highest `layoutPriority` and offers it the remaining space after subtracting the minimum sizes of all other children. Then it moves to the next priority level, and so on. Children with equal priority share the remaining space equally. `Spacer` views are always the last to receive space, as they have no minimum size requirement.

```swift
import SwiftUI

struct HStackDemoView: View {
    var body: some View {
        VStack(spacing: 24) {

            // Basic HStack with default center alignment
            HStack {
                Image(systemName: "person.circle.fill")
                    .font(.title)
                    .foregroundStyle(.blue)
                Text("John Appleseed")
                    .font(.headline)
                Spacer()
                Text("Admin")
                    .font(.caption)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(.blue.opacity(0.15), in: Capsule())
            }
            .padding()
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))

            // HStack with top alignment — useful when mixing text sizes
            HStack(alignment: .top, spacing: 16) {
                VStack(alignment: .leading) {
                    Text("PRICE")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text("$99")
                        .font(.largeTitle)
                        .fontWeight(.black)
                }

                VStack(alignment: .leading) {
                    Text("DESCRIPTION")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text("Annual subscription with unlimited access to all features and priority support.")
                        .font(.body)
                }
                .layoutPriority(1) // This view resists compression more than the price view
            }
            .padding()
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))

            // HStack with firstTextBaseline alignment
            // Aligns all views to the baseline of the first text element
            HStack(alignment: .firstTextBaseline) {
                Text("Large")
                    .font(.largeTitle)
                Text("Medium")
                    .font(.title2)
                Text("Small")
                    .font(.caption)
            }
        }
        .padding()
    }
}

#Preview {
    HStackDemoView()
}
```

**Alignment Options for HStack.** The `alignment` parameter of `HStack` controls how children are aligned along the vertical axis. The available `VerticalAlignment` values include `.top`, `.center` (default), `.bottom`, `.firstTextBaseline`, and `.lastTextBaseline`. The text baseline alignments are particularly useful when mixing views of different sizes, as they align the text content rather than the view frames.

### VStack — Vertical Layout Container

`VStack` arranges its child views in a vertical column from top to bottom. Its layout algorithm mirrors that of `HStack` but operates along the vertical axis. It is the most commonly used stack type, forming the backbone of most screen-level layouts.

```swift
import SwiftUI

struct VStackDemoView: View {
    @State private var username: String = ""
    @State private var password: String = ""
    @State private var rememberMe: Bool = false

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {

            // Header section
            VStack(alignment: .leading, spacing: 4) {
                Text("Welcome Back")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                Text("Sign in to continue")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            // Form fields
            VStack(spacing: 12) {
                TextField("Username", text: $username)
                    .textFieldStyle(.roundedBorder)
                    .autocorrectionDisabled()
                    .textInputAutocapitalization(.never)

                SecureField("Password", text: $password)
                    .textFieldStyle(.roundedBorder)
            }

            // Options row
            HStack {
                Toggle("Remember me", isOn: $rememberMe)
                    .toggleStyle(.switch)
                    .labelsHidden()
                Text("Remember me")
                    .font(.subheadline)
                Spacer()
                Button("Forgot password?") {
                    // Navigate to password reset
                }
                .font(.subheadline)
            }

            // Primary action
            Button {
                // Perform sign in
            } label: {
                Text("Sign In")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)

            Spacer() // Push all content toward the top
        }
        .padding(24)
    }
}

#Preview {
    VStackDemoView()
}
```

**Alignment Options for VStack.** The `alignment` parameter of `VStack` accepts `HorizontalAlignment` values: `.leading`, `.center` (default), and `.trailing`. Unlike `HStack`, `VStack` does not offer baseline alignment options, as baselines are a horizontal concept.

**The Role of `Spacer` in Stacks.** `Spacer` is a greedy view that expands to fill all available space along the primary axis of its containing stack. In a `VStack`, a `Spacer` expands vertically; in an `HStack`, it expands horizontally. Multiple `Spacer` views in the same stack share the available space equally. `Spacer(minLength:)` can be used to specify a minimum size, preventing the spacer from collapsing to zero in constrained layouts.

### ZStack — Depth-Axis Layout Container

`ZStack` overlays its child views along the Z axis (depth). The first child is rendered at the bottom of the stack, and each subsequent child is rendered on top of the previous one. The `ZStack` itself sizes to encompass the largest child view, unless constrained by a `frame` modifier.

```swift
import SwiftUI

struct ZStackDemoView: View {
    @State private var isLoading: Bool = false

    var body: some View {
        VStack(spacing: 32) {

            // Card with background, content, and badge overlay
            ZStack(alignment: .topTrailing) {
                // Layer 1: Background gradient
                RoundedRectangle(cornerRadius: 20)
                    .fill(
                        LinearGradient(
                            colors: [.blue, .purple],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: 280, height: 160)
                    .shadow(color: .blue.opacity(0.4), radius: 12, y: 6)

                // Layer 2: Card content
                VStack(alignment: .leading, spacing: 8) {
                    Text("Premium Plan")
                        .font(.title2)
                        .fontWeight(.bold)
                        .foregroundStyle(.white)
                    Text("Unlimited access to all features")
                        .font(.subheadline)
                        .foregroundStyle(.white.opacity(0.85))
                    Spacer()
                    Text("$9.99/month")
                        .font(.title3)
                        .fontWeight(.semibold)
                        .foregroundStyle(.white)
                }
                .padding(20)
                .frame(width: 280, height: 160, alignment: .leading)

                // Layer 3: Badge overlay at top-trailing corner
                Text("POPULAR")
                    .font(.caption2)
                    .fontWeight(.bold)
                    .foregroundStyle(.blue)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(.white, in: Capsule())
                    .padding(12)
            }

            // Loading overlay pattern
            ZStack {
                // Primary content
                Image(systemName: "photo.fill")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 200, height: 150)
                    .foregroundStyle(.secondary)
                    .background(Color(.systemGray6), in: RoundedRectangle(cornerRadius: 12))

                // Conditional loading overlay
                if isLoading {
                    RoundedRectangle(cornerRadius: 12)
                        .fill(.ultraThinMaterial)
                        .frame(width: 200, height: 150)

                    ProgressView()
                        .scaleEffect(1.5)
                        .tint(.primary)
                }
            }
            .onTapGesture {
                withAnimation(.easeInOut(duration: 0.3)) {
                    isLoading.toggle()
                }
            }
        }
    }
}

#Preview {
    ZStackDemoView()
}
```

**ZStack Alignment.** The `alignment` parameter of `ZStack` accepts a two-dimensional `Alignment` value, which combines both `HorizontalAlignment` and `VerticalAlignment`. The default is `.center`. This alignment affects how all children are positioned when they are smaller than the `ZStack`'s bounds. Individual children can override this by using the `frame(alignment:)` modifier or by specifying explicit offsets.

### Comparative Analysis

The following table summarizes the key behavioral differences between the three stack types.

| Property | HStack | VStack | ZStack |
|---|---|---|---|
| **Primary axis** | Horizontal | Vertical | Depth (Z) |
| **Default alignment** | `.center` (vertical) | `.center` (horizontal) | `.center` (2D) |
| **Alignment parameter type** | `VerticalAlignment` | `HorizontalAlignment` | `Alignment` |
| **Space distribution** | Divides available width | Divides available height | No distribution; overlaps |
| **Size determination** | Max height of children | Max width of children | Max size of any child |
| **Spacer behavior** | Expands horizontally | Expands vertically | No effect |
| **Typical use case** | Toolbars, rows, labels | Forms, screens, columns | Cards, overlays, badges |

### Nesting Stacks for Complex Layouts

The true power of SwiftUI's stack system emerges when stacks are nested. A `VStack` containing multiple `HStack` rows is the idiomatic pattern for building list-style layouts, forms, and multi-column content.

```swift
import SwiftUI

struct NestedStacksExample: View {
    let items = [
        ("figure.walk", "Steps", "8,432", Color.green),
        ("heart.fill", "Heart Rate", "72 BPM", Color.red),
        ("drop.fill", "Water", "1.8 L", Color.blue),
        ("moon.fill", "Sleep", "7h 23m", Color.purple)
    ]

    var body: some View {
        VStack(spacing: 0) {
            // Header
            HStack {
                Text("Health Summary")
                    .font(.title2)
                    .fontWeight(.bold)
                Spacer()
                Text("Today")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            .padding()

            Divider()

            // Grid of health metrics using nested stacks
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 1) {
                ForEach(items, id: \.0) { icon, label, value, color in
                    HStack(spacing: 12) {
                        ZStack {
                            Circle()
                                .fill(color.opacity(0.15))
                                .frame(width: 44, height: 44)
                            Image(systemName: icon)
                                .foregroundStyle(color)
                                .font(.title3)
                        }

                        VStack(alignment: .leading, spacing: 2) {
                            Text(label)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            Text(value)
                                .font(.subheadline)
                                .fontWeight(.semibold)
                        }

                        Spacer()
                    }
                    .padding(12)
                    .background(Color(.systemBackground))
                }
            }
            .background(Color(.systemGray5))
        }
        .background(Color(.systemBackground), in: RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.08), radius: 8, y: 4)
        .padding()
    }
}

#Preview {
    NestedStacksExample()
        .preferredColorScheme(.light)
}
```

### Lazy Variants: LazyHStack and LazyVStack

For large collections of views, SwiftUI provides `LazyHStack` and `LazyVStack`. Unlike their eager counterparts, lazy stacks only instantiate and render the views that are currently visible within a `ScrollView`. This dramatically reduces memory usage and improves performance for lists with hundreds or thousands of items.

```swift
import SwiftUI

struct LazyStackExample: View {
    var body: some View {
        ScrollView {
            // LazyVStack only creates views as they scroll into view
            LazyVStack(spacing: 0, pinnedViews: [.sectionHeaders]) {
                ForEach(0..<26) { sectionIndex in
                    Section {
                        ForEach(0..<10) { itemIndex in
                            HStack {
                                Text("Section \(sectionIndex), Item \(itemIndex)")
                                    .padding()
                                Spacer()
                            }
                            .background(Color(.systemBackground))

                            Divider()
                                .padding(.leading)
                        }
                    } header: {
                        Text("Section \(sectionIndex)")
                            .font(.headline)
                            .padding()
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(.regularMaterial)
                    }
                }
            }
        }
    }
}
```

The `pinnedViews` parameter of `LazyVStack` and `LazyHStack` accepts a `PinnedScrollableViews` option set that specifies whether section headers and/or footers should remain pinned at the top or bottom of the scroll view as the user scrolls past them. This replicates the behavior of `UITableView`'s sticky headers without any additional configuration.

**Key Difference: Eager vs. Lazy.** Eager stacks (`HStack`, `VStack`) instantiate all children immediately during layout. Lazy stacks defer instantiation until a child is about to become visible. The trade-off is that lazy stacks must be embedded in a `ScrollView` to function correctly, and they do not support all alignment and spacing options available in their eager counterparts.

### Performance Considerations

While stacks are highly optimized, certain patterns can degrade performance. The most common pitfall is creating deeply nested stack hierarchies where each level adds minimal layout value. SwiftUI's layout engine must traverse the entire view tree on every layout pass, so unnecessary nesting increases computation time.

Another consideration is the interaction between stacks and `GeometryReader`. Placing a `GeometryReader` inside a stack causes the stack to offer all available space to the reader (since `GeometryReader` is greedy), which may produce unexpected layout results. The preferred pattern is to use `GeometryReader` as a background modifier, reading geometry without affecting the primary layout.

### References

[1]: https://developer.apple.com/documentation/swiftui/building-layouts-with-stack-views "Apple Developer Documentation — Building Layouts with Stack Views"
[2]: https://developer.apple.com/videos/play/wwdc2019/237/ "WWDC 2019 — Building Custom Views with SwiftUI"
[3]: https://developer.apple.com/videos/play/wwdc2021/10056/ "WWDC 2021 — Demystify SwiftUI"
[4]: https://developer.apple.com/design/human-interface-guidelines/layout "Apple Human Interface Guidelines — Layout"
[5]: https://developer.apple.com/documentation/swiftui/lazyvstack "Apple Developer Documentation — LazyVStack"
