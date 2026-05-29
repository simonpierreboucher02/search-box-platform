# SwiftUI
## Custom Components

Custom components are the fundamental unit of reuse and abstraction in SwiftUI. By decomposing complex interfaces into smaller, self-contained, and independently testable view types, developers can build scalable codebases that are easier to maintain, reason about, and collaborate on. This document provides a comprehensive, production-grade exploration of custom component design in SwiftUI, covering the underlying mechanics of view identity and lifetime, state encapsulation strategies, the `@Observable` macro, container view patterns, `UIViewRepresentable` bridging, and design system architecture. [1]

### The View Protocol and Component Structure

Every custom component in SwiftUI must conform to the `View` protocol. This protocol has a single requirement: a `body` property that returns `some View`. The use of an opaque return type (`some View`) is significant — it allows the compiler to infer the concrete type of the view hierarchy at compile time, enabling aggressive type-level optimizations and eliminating the need for runtime type erasure in the common case.

```swift
import SwiftUI

/// A reusable card component that displays a metric with an icon, label, and value.
struct MetricCard: View {
    let icon: String
    let label: String
    let value: String
    let color: Color

    var body: some View {
        HStack(spacing: 14) {
            ZStack {
                Circle()
                    .fill(color.opacity(0.15))
                    .frame(width: 48, height: 48)
                Image(systemName: icon)
                    .font(.title3)
                    .foregroundStyle(color)
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(label)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Text(value)
                    .font(.headline)
                    .fontWeight(.semibold)
            }

            Spacer()
        }
        .padding(14)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
    }
}

#Preview {
    VStack(spacing: 12) {
        MetricCard(icon: "heart.fill", label: "Heart Rate", value: "72 BPM", color: .red)
        MetricCard(icon: "figure.walk", label: "Steps", value: "8,432", color: .green)
        MetricCard(icon: "drop.fill", label: "Hydration", value: "1.8 L", color: .blue)
    }
    .padding()
}
```

### View Identity and Lifetime

SwiftUI maintains a persistent identity for each view in the hierarchy across rendering cycles. This identity is the mechanism through which the framework preserves state, drives animations, and avoids unnecessary work. Understanding identity is critical for building components that behave correctly.

SwiftUI uses two types of identity: **structural identity** and **explicit identity**. Structural identity is derived from the position of a view within the `body` of its parent — a view at a given position in the view tree is considered the same view across renders as long as its type does not change. Explicit identity is assigned using the `.id(_:)` modifier, which forces SwiftUI to treat a view as a new instance whenever the identifier value changes, destroying and recreating its state. [2]

```swift
import SwiftUI

struct IdentityDemoView: View {
    @State private var showAlternate = false

    var body: some View {
        VStack(spacing: 20) {
            // Structural identity: SwiftUI uses an if/else branch
            // The two Text views have DIFFERENT structural identities
            // because they occupy different branches of the conditional
            if showAlternate {
                Text("Alternate View")
                    .foregroundStyle(.red)
                    .transition(.opacity)
            } else {
                Text("Primary View")
                    .foregroundStyle(.blue)
                    .transition(.opacity)
            }

            // Explicit identity: forcing a view to be recreated
            // when the identifier changes (e.g., resetting a TextField)
            TextField("Enter text", text: .constant(""))
                .id(showAlternate) // Recreates the TextField when showAlternate changes

            Button("Toggle") {
                withAnimation {
                    showAlternate.toggle()
                }
            }
        }
        .padding()
    }
}
```

### State Encapsulation Strategies

A well-designed custom component manages its own internal state privately while exposing only the necessary interface to its parent. The choice of state management mechanism directly impacts the component's reusability and the correctness of its behavior.

```swift
import SwiftUI

/// A self-contained expandable section component.
/// Internal expansion state is private; only the content and header are configurable.
struct ExpandableSection<Content: View>: View {
    let title: String
    let content: Content

    @State private var isExpanded: Bool = false

    init(title: String, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            // Header button controls expansion
            Button {
                withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) {
                    isExpanded.toggle()
                }
            } label: {
                HStack {
                    Text(title)
                        .font(.headline)
                        .foregroundStyle(.primary)
                    Spacer()
                    Image(systemName: "chevron.right")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .rotationEffect(.degrees(isExpanded ? 90 : 0))
                }
                .padding(.vertical, 12)
                .padding(.horizontal, 16)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)

            // Conditionally show content
            if isExpanded {
                content
                    .padding(.horizontal, 16)
                    .padding(.bottom, 12)
                    .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
    }
}

#Preview {
    VStack(spacing: 12) {
        ExpandableSection(title: "Account Details") {
            VStack(alignment: .leading, spacing: 8) {
                Text("Email: user@example.com")
                Text("Member since: January 2023")
                Text("Plan: Premium")
            }
            .font(.subheadline)
            .foregroundStyle(.secondary)
        }

        ExpandableSection(title: "Privacy Settings") {
            Toggle("Share analytics", isOn: .constant(true))
            Toggle("Personalized ads", isOn: .constant(false))
        }
    }
    .padding()
}
```

### Generic Components with `@ViewBuilder`

The `@ViewBuilder` function builder attribute enables components to accept arbitrary view content as a trailing closure, following the same pattern used by SwiftUI's built-in containers. This is the correct approach for building container components that wrap or decorate other views.

```swift
import SwiftUI

/// A generic card container that applies consistent styling to any content.
struct StyledCard<Content: View>: View {
    let content: Content
    var padding: CGFloat = 16
    var cornerRadius: CGFloat = 16
    var shadowRadius: CGFloat = 4

    init(
        padding: CGFloat = 16,
        cornerRadius: CGFloat = 16,
        shadowRadius: CGFloat = 4,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.padding = padding
        self.cornerRadius = cornerRadius
        self.shadowRadius = shadowRadius
    }

    var body: some View {
        content
            .padding(padding)
            .background(Color(.systemBackground))
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
            .shadow(color: .black.opacity(0.08), radius: shadowRadius, y: 2)
    }
}

/// A notification banner component with configurable severity.
enum BannerSeverity {
    case info, success, warning, error

    var color: Color {
        switch self {
        case .info: return .blue
        case .success: return .green
        case .warning: return .orange
        case .error: return .red
        }
    }

    var icon: String {
        switch self {
        case .info: return "info.circle.fill"
        case .success: return "checkmark.circle.fill"
        case .warning: return "exclamationmark.triangle.fill"
        case .error: return "xmark.circle.fill"
        }
    }
}

struct BannerView: View {
    let message: String
    let severity: BannerSeverity
    var onDismiss: (() -> Void)? = nil

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: severity.icon)
                .foregroundStyle(severity.color)
                .font(.title3)

            Text(message)
                .font(.subheadline)
                .foregroundStyle(.primary)
                .frame(maxWidth: .infinity, alignment: .leading)

            if let onDismiss {
                Button {
                    onDismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .padding(12)
        .background(severity.color.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
        .overlay(
            RoundedRectangle(cornerRadius: 10)
                .stroke(severity.color.opacity(0.3), lineWidth: 1)
        )
    }
}

#Preview {
    VStack(spacing: 12) {
        BannerView(message: "Your profile has been updated.", severity: .success)
        BannerView(message: "Low storage space remaining.", severity: .warning) {
            print("Dismissed")
        }
        BannerView(message: "Unable to connect to server.", severity: .error)
    }
    .padding()
}
```

### The `@Observable` Macro and Component View Models

Introduced with Swift 5.9 and iOS 17, the `@Observable` macro from the `Observation` framework provides a modern, efficient alternative to `ObservableObject`. It uses property-level observation rather than object-level observation, meaning SwiftUI only re-renders the views that depend on the specific properties that changed — not all views observing the same object. [3]

```swift
import SwiftUI
import Observation

/// A view model for a paginated content feed component.
@Observable
final class FeedViewModel {
    var items: [FeedItem] = []
    var isLoading: Bool = false
    var errorMessage: String? = nil
    private(set) var currentPage: Int = 0

    func loadNextPage() async {
        guard !isLoading else { return }
        isLoading = true
        defer { isLoading = false }

        do {
            let newItems = try await FeedService.shared.fetchPage(currentPage + 1)
            items.append(contentsOf: newItems)
            currentPage += 1
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

struct FeedItem: Identifiable {
    let id: UUID
    let title: String
    let subtitle: String
}

// Placeholder service
enum FeedService {
    static let shared = FeedService()
    func fetchPage(_ page: Int) async throws -> [FeedItem] {
        try await Task.sleep(for: .seconds(1))
        return (0..<10).map { i in
            FeedItem(id: UUID(), title: "Item \(page * 10 + i)", subtitle: "Page \(page)")
        }
    }
}

struct FeedView: View {
    @State private var viewModel = FeedViewModel()

    var body: some View {
        NavigationStack {
            List {
                ForEach(viewModel.items) { item in
                    VStack(alignment: .leading) {
                        Text(item.title).font(.headline)
                        Text(item.subtitle).font(.subheadline).foregroundStyle(.secondary)
                    }
                }

                if viewModel.isLoading {
                    HStack {
                        Spacer()
                        ProgressView()
                        Spacer()
                    }
                } else {
                    Button("Load More") {
                        Task { await viewModel.loadNextPage() }
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .navigationTitle("Feed")
            .task { await viewModel.loadNextPage() }
            .alert("Error", isPresented: .init(
                get: { viewModel.errorMessage != nil },
                set: { if !$0 { viewModel.errorMessage = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.errorMessage ?? "")
            }
        }
    }
}
```

### UIViewRepresentable — Bridging UIKit Components

When a required capability is not yet available in SwiftUI's native API, the `UIViewRepresentable` protocol provides a bridge to UIKit. This is commonly needed for components such as `WKWebView`, `MKMapView`, `PHPickerViewController`, or custom `UIView` subclasses.

```swift
import SwiftUI
import UIKit

/// A SwiftUI wrapper for UITextView that supports attributed text editing.
struct AttributedTextEditor: UIViewRepresentable {
    @Binding var attributedText: NSAttributedString

    func makeUIView(context: Context) -> UITextView {
        let textView = UITextView()
        textView.delegate = context.coordinator
        textView.font = UIFont.preferredFont(forTextStyle: .body)
        textView.isScrollEnabled = true
        textView.backgroundColor = .clear
        return textView
    }

    func updateUIView(_ uiView: UITextView, context: Context) {
        // Only update if the text actually changed to avoid cursor position issues
        if uiView.attributedText != attributedText {
            uiView.attributedText = attributedText
        }
    }

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    /// The Coordinator acts as the UIKit delegate, bridging events back to SwiftUI.
    final class Coordinator: NSObject, UITextViewDelegate {
        var parent: AttributedTextEditor

        init(_ parent: AttributedTextEditor) {
            self.parent = parent
        }

        func textViewDidChange(_ textView: UITextView) {
            parent.attributedText = textView.attributedText
        }
    }
}

struct AttributedEditorDemo: View {
    @State private var text = NSAttributedString(
        string: "Edit this text...",
        attributes: [.font: UIFont.preferredFont(forTextStyle: .body)]
    )

    var body: some View {
        AttributedTextEditor(attributedText: $text)
            .frame(minHeight: 200)
            .padding()
            .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
            .padding()
    }
}
```

### Design System Architecture

At scale, custom components should be organized into a coherent design system. This involves defining a shared token vocabulary for colors, typography, spacing, and shape, and building components that consume these tokens rather than hardcoded values.

```swift
import SwiftUI

// MARK: - Design Tokens

extension Color {
    static let brandPrimary = Color("BrandPrimary")
    static let brandSecondary = Color("BrandSecondary")
    static let surfaceBackground = Color(.systemBackground)
    static let surfaceSecondary = Color(.secondarySystemBackground)
}

extension Font {
    static let displayLarge = Font.system(size: 34, weight: .bold, design: .rounded)
    static let displayMedium = Font.system(size: 28, weight: .semibold, design: .rounded)
    static let bodyRegular = Font.system(size: 17, weight: .regular)
    static let labelSmall = Font.system(size: 12, weight: .medium)
}

// MARK: - Component Library

struct PrimaryButton: View {
    let title: String
    let isLoading: Bool
    let action: () -> Void

    init(_ title: String, isLoading: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.isLoading = isLoading
        self.action = action
    }

    var body: some View {
        Button(action: action) {
            ZStack {
                Text(title)
                    .font(.bodyRegular)
                    .fontWeight(.semibold)
                    .opacity(isLoading ? 0 : 1)

                if isLoading {
                    ProgressView()
                        .tint(.white)
                }
            }
            .frame(maxWidth: .infinity)
            .frame(height: 52)
            .background(Color.brandPrimary, in: RoundedRectangle(cornerRadius: 14))
            .foregroundStyle(.white)
        }
        .disabled(isLoading)
        .animation(.easeInOut(duration: 0.2), value: isLoading)
    }
}

#Preview("Design System") {
    VStack(spacing: 16) {
        PrimaryButton("Continue") { }
        PrimaryButton("Loading...", isLoading: true) { }
    }
    .padding()
}
```

### Accessibility in Custom Components

Every custom component must be designed with accessibility in mind from the outset. SwiftUI's accessibility modifiers allow developers to provide semantic information to assistive technologies such as VoiceOver and Switch Control. [4]

```swift
import SwiftUI

struct RatingView: View {
    @Binding var rating: Int
    let maxRating: Int = 5

    var body: some View {
        HStack(spacing: 8) {
            ForEach(1...maxRating, id: \.self) { star in
                Image(systemName: star <= rating ? "star.fill" : "star")
                    .foregroundStyle(star <= rating ? .yellow : .gray)
                    .font(.title2)
                    .onTapGesture { rating = star }
            }
        }
        // Provide a single, meaningful accessibility element for the entire control
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Rating")
        .accessibilityValue("\(rating) out of \(maxRating) stars")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: if rating < maxRating { rating += 1 }
            case .decrement: if rating > 0 { rating -= 1 }
            @unknown default: break
            }
        }
    }
}
```

### References

[1]: https://developer.apple.com/documentation/swiftui/view "Apple Developer Documentation — View Protocol"
[2]: https://developer.apple.com/videos/play/wwdc2021/10022/ "WWDC 2021 — Demystify SwiftUI"
[3]: https://developer.apple.com/documentation/observation "Apple Developer Documentation — Observation Framework"
[4]: https://developer.apple.com/documentation/swiftui/accessibility-fundamentals "Apple Developer Documentation — Accessibility Fundamentals"
[5]: https://developer.apple.com/documentation/swiftui/uiviewrepresentable "Apple Developer Documentation — UIViewRepresentable"
[6]: https://developer.apple.com/design/human-interface-guidelines/ "Apple Human Interface Guidelines"
