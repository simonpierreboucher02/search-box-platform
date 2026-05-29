# SwiftUI
## SwiftUI Architecture

SwiftUI, introduced by Apple in 2019, represents a profound paradigm shift in application development across all Apple platforms. It is a declarative framework that empowers developers to define user interfaces in a more intuitive and reactive manner, focusing on the application's state rather than the sequential events that modify the interface. This approach stands in stark contrast to previous imperative frameworks like UIKit and AppKit, where developers directly manipulated views and their properties. The architecture of SwiftUI is deeply rooted in the principles of reactive programming and data-driven design, aiming to simplify the development of complex user interfaces and enhance code maintainability.

### Fundamental Principles of SwiftUI Architecture

SwiftUI's architecture is built upon several core pillars that dictate how interfaces are constructed, updated, and interact with data. These principles include **declarative UI definition**, **reactive state management**, and a **lightweight view hierarchy**.

#### Declarative Programming

At the heart of SwiftUI lies declarative programming. Instead of specifying *how* the interface should change in response to events, developers describe *what* the interface should look like for a given application state. SwiftUI then takes on the responsibility of translating this declarative description into a concrete, performant user interface. This abstraction significantly reduces code complexity and the number of bugs related to manual UI manipulation [1].

#### View Hierarchy and Composition

SwiftUI encourages a composable view architecture, where smaller, specialized views are combined to form larger, more complex user interfaces. Each `View` is a lightweight structure that describes a portion of the UI. These views are organized into a hierarchy, where parent views contain child views. This composition promotes high reusability and better code organization. The hierarchy is not one of heavy objects, as in UIKit, but rather a description of the UI structure that is then efficiently rendered by the framework.

```swift
import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack { // A container view that arranges its children vertically
            Text("Hello, SwiftUI!") // A text view
                .font(.largeTitle)
                .padding()
            Button("Click Here") { // A button view with an action
                print("Button clicked")
            }
            .padding()
        }
    }
}

// Preview for Xcode Canvas
#Preview {
    ContentView()
}
```

In this example, `ContentView` is the root view, which contains a `VStack`. The `VStack` in turn contains a `Text` and a `Button`. Each view is a self-contained entity that manages its own rendering and behavior, yet it is aware of its context within the hierarchy.

### Data Flow and State Management

State management is a crucial aspect of any modern application, and SwiftUI provides a rich set of solutions to handle data flow reactively and securely. The goal is to ensure that the user interface always reflects the current state of the application without requiring complex manual updates.

#### Single Source of Truth

SwiftUI promotes the concept of a **single source of truth** for data. This means that every important piece of data in the application should be owned and managed in only one place. When this data changes, SwiftUI automatically propagates these changes to the views that depend on it, triggering a UI update.

#### Property Wrappers for State Management

SwiftUI introduces several **property wrappers** to manage different types of state. These wrappers are powerful mechanisms that allow declarative binding of application state to the user interface. Commonly used ones include `@State`, `@Binding`, `@ObservedObject`, `@StateObject`, `@EnvironmentObject`, and `@AppStorage`.

*   **`@State`**: Used to manage a view's local, private state. When the value of a `@State` property changes, the view is invalidated, and its `body` is recomputed. This is ideal for data that does not need to be shared with other views or is ephemeral.

    ```swift
    import SwiftUI

    struct CounterView: View {
        @State private var count: Int = 0 // Local state for the view

        var body: some View {
            VStack {
                Text("Count: \(count)")
                    .font(.title)
                Button("Increment") {
                    count += 1 // Modifying 'count' triggers a view update
                }
            }
        }
    }

    #Preview {
        CounterView()
    }
    ```

*   **`@Binding`**: Provides a two-way reference to a value owned by another parent view. This allows a child view to modify a property owned by its parent without taking ownership, promoting component reusability.

    ```swift
    import SwiftUI

    struct ParentView: View {
        @State private var isOn: Bool = false

        var body: some View {
            VStack {
                ToggleView(isOn: $isOn) // Passes a binding to the child view
                Text("The toggle is: \(isOn ? "On" : "Off")")
            }
        }
    }

    struct ToggleView: View {
        @Binding var isOn: Bool // Receives a binding

        var body: some View {
            Toggle(isOn: $isOn) {
                Text("Turn On/Off")
            }
            .padding()
        }
    }

    #Preview {
        ParentView()
    }
    ```

*   **`@ObservedObject` and `@StateObject`**: Used to manage complex state that is shared across multiple views or has a longer lifespan than a single view. `@ObservedObject` is used when the object is created and managed by a parent view and passed down to a child view. `@StateObject` is used when the view is responsible for creating and managing the object's lifecycle, ensuring it persists for the view's entire lifespan [2].

    ```swift
    import SwiftUI
    import Combine

    // An observable data model
    class UserSettings: ObservableObject {
        @Published var username: String = "Guest"
    }

    struct SettingsView: View {
        @StateObject var settings = UserSettings() // The view owns the observable object

        var body: some View {
            VStack {
                Text("Username: \(settings.username)")
                TextField("New Name", text: $settings.username)
                    .textFieldStyle(RoundedBorderTextFieldStyle())
                    .padding()
            }
            .navigationTitle("Settings")
        }
    }

    #Preview {
        SettingsView()
    }
    ```

*   **`@EnvironmentObject`**: Allows an observable object to be shared across an entire view hierarchy without having to pass it down manually to each view. This is an efficient way to manage global dependencies or application-wide shared data [3].

    ```swift
    import SwiftUI

    class ThemeSettings: ObservableObject {
        @Published var accentColor: Color = .blue
    }

    struct AppRootView: View {
        @StateObject var theme = ThemeSettings()

        var body: some View {
            NavigationView {
                DetailView()
            }
            .environmentObject(theme) // Makes the object available to all child views
        }
    }

    struct DetailView: View {
        @EnvironmentObject var theme: ThemeSettings // Accesses the shared object

        var body: some View {
            Text("Accent color is: \(theme.accentColor.description)")
                .foregroundColor(theme.accentColor)
        }
    }

    #Preview {
        AppRootView()
    }
    ```

#### The `@Observable` Macro (Swift 5.9+ / iOS 17+)

With the introduction of Swift 5.9 and iOS 17, the `@Observable` macro significantly simplifies state management for classes and actors. It replaces the need to manually conform to `ObservableObject` and use `@Published`, by automatically generating the necessary code for reactivity. This makes the code more concise and less prone to errors [4].

```swift
import SwiftUI

@Observable class UserProfile {
    var name: String = "John Doe"
    var email: String = "john.doe@example.com"
}

struct ProfileView: View {
    @State private var user = UserProfile() // Usage with @State for view ownership

    var body: some View {
        VStack {
            Text("Name: \(user.name)")
            Text("Email: \(user.email)")
            TextField("Edit Name", text: $user.name)
                .textFieldStyle(RoundedBorderTextFieldStyle())
                .padding()
        }
        .navigationTitle("My Profile")
    }
}

#Preview {
    ProfileView()
}
```

The `@Observable` macro is a major advancement for state management in SwiftUI, reducing boilerplate and improving code clarity. It is particularly useful in combination with SwiftData for data persistence.

### Render and Update Cycle

SwiftUI's render and update cycle is a sophisticated process that ensures the user interface remains synchronized with the application's state efficiently. Unlike imperative frameworks where developers manually manage UI updates, SwiftUI automates this process by reacting to state changes.

#### Dependencies and View Invalidation

When a property marked with a state property wrapper (such as `@State`, `@StateObject`, `@ObservedObject`, `@EnvironmentObject`, or a property of an `@Observable` class) is modified, SwiftUI identifies the views that depend on this property. These views are then marked as "invalidated." Invalidation does not mean immediate recreation of the view, but rather a signal to SwiftUI that the view might need to be updated during the next rendering cycle.

#### Comparison Phase (Diffing)

At the beginning of the rendering cycle, SwiftUI compares the new view description (based on the current state) with the previous description. This "diffing" process is optimized to identify the minimal changes required for the user interface. Only the parts of the view hierarchy that have actually changed are rebuilt and updated on the screen. This minimizes rendering overhead and improves performance, especially for complex interfaces [5].

#### View Body Reconstitution

When a view is invalidated, SwiftUI calls its `body` property to obtain a new description of the user interface. It is crucial to understand that a view's `body` property can be called very frequently. Therefore, the code inside `body` must be lightweight and should not perform expensive operations or side effects. SwiftUI is designed to make view hierarchy reconstitution extremely fast, allowing for fluid updates at 60 or 120 frames per second.

```swift
import SwiftUI

struct PerformanceView: View {
    @State private var value: Int = 0

    var body: some View {
        // The view body is recalculated every time 'value' changes.
        // It is important that this calculation is fast.
        let expensiveCalculation = performExpensiveCalculation(for: value) // This is an anti-pattern if the calculation is truly expensive

        return VStack {
            Text("Value: \(value)")
            Text("Calculated Result: \(expensiveCalculation)")
            Button("Increment") {
                value += 1
            }
        }
    }

    // This function should be avoided in the view body if it is costly.
    func performExpensiveCalculation(for input: Int) -> Int {
        // Simulates an expensive calculation
        // Thread.sleep(forTimeInterval: 0.01) // DO NOT do this in the view body
        return input * 2
    }
}

#Preview {
    PerformanceView()
}
```

In the example above, `performExpensiveCalculation` is called with every update of `value`. If this function were truly expensive, it would lead to performance issues. Costly calculations should be moved to data models or methods that are only called when needed, or be cached.

### Layout System

SwiftUI's layout system is a powerful and flexible model that allows for the creation of adaptive user interfaces for different screen sizes and orientations. It is based on a three-step process: **proposal**, **negotiation**, and **positioning**.

#### Three-Step Process

1.  **Parent Proposes**: A parent view proposes a size to its child views. This proposal is a suggestion, not a firm command. For example, a `VStack` might propose to its children to take up the full available width but determine their own height.
2.  **Child Negotiates**: Each child view calculates its ideal size based on the parent's proposal and its own content. A `Text` view might calculate the necessary size to display its text, while an `Image` might have an intrinsic size.
3.  **Parent Positions**: The parent view uses the sizes reported by its children to position them within its own space. The parent is the sole decider of the final position of its children [6].

This model allows for great flexibility. Child views do not need to know the size of their parents, and parents do not need to know the exact content of their children. They communicate only through size proposals and size reports. View modifiers like `.frame()`, `.padding()`, and `.fixedSize()` influence this negotiation process.

```swift
import SwiftUI

struct LayoutExampleView: View {
    var body: some View {
        HStack {
            Text("Small Text")
                .background(Color.red)
            
            Text("Longer Text That Wraps")
                .lineLimit(1)
                .background(Color.green)
            
            Rectangle()
                .fill(Color.blue)
                .frame(width: 50, height: 50)
        }
        .frame(width: 300, height: 100)
        .border(Color.black)
    }
}

#Preview {
    LayoutExampleView()
}
```

In this example, the `HStack` proposes a size to its children. The `Text` views negotiate their sizes based on their content and modifiers (`.lineLimit(1)`). The `Rectangle` has a fixed size. The `HStack` then positions them within its own frame. Understanding this process is key to debugging layout issues and creating efficient, adaptive UIs.

### Environment and Preferences

SwiftUI provides powerful mechanisms for sharing data and behaviors down the view hierarchy without explicit passing: the **Environment** and **Preferences**.

#### Environment

The Environment is a collection of values that SwiftUI provides to views automatically. These values can include system-wide settings (like `colorScheme`, `locale`, `sizeCategory`), as well as custom values that you define. Views can read values from the environment using the `@Environment` property wrapper. This is particularly useful for sharing configuration or theme-related data across many views without cluttering initializers [7].

```swift
import SwiftUI

struct EnvironmentExampleView: View {
    @Environment(\.colorScheme) var colorScheme
    @Environment(\.locale) var locale

    var body: some View {
        VStack {
            Text("Current Color Scheme: \(colorScheme == .dark ? "Dark" : "Light")")
            Text("Current Locale: \(locale.identifier)")
        }
    }
}

#Preview {
    EnvironmentExampleView()
}
```

#### Preferences

While the Environment passes data *down* the view hierarchy, Preferences allow child views to communicate information *up* to their ancestors. This is useful for scenarios where a child view needs to influence a parent's layout or behavior, such as setting a custom navigation bar title or adjusting scroll indicators. Preferences are collected as they bubble up the hierarchy, and parent views can read and react to these values using the `.preference(key:value:)` and `.onPreferenceChange(_:perform:)` modifiers.

```swift
import SwiftUI

struct CustomTitleKey: PreferenceKey {
    static var defaultValue: String = "Default Title"
    static func reduce(value: inout String, nextValue: () -> String) {
        value = nextValue()
    }
}

struct PreferenceExampleView: View {
    @State private var customTitle: String = "Initial Title"

    var body: some View {
        VStack {
            ChildView()
                .preference(key: CustomTitleKey.self, value: "Child View Title")
        }
        .onPreferenceChange(CustomTitleKey.self) { newTitle in
            customTitle = newTitle
        }
        .navigationTitle(customTitle)
    }
}

struct ChildView: View {
    var body: some View {
        Text("This is a child view.")
    }
}

#Preview {
    NavigationView {
        PreferenceExampleView()
    }
}
```

### Concurrency and Asynchronous Operations

Modern applications often involve asynchronous operations, such as network requests, database queries, or long-running computations. SwiftUI, built on Swift's concurrency model, provides robust ways to handle these operations without blocking the UI thread.

#### `async/await` and Actors

Swift's `async/await` syntax simplifies asynchronous code, making it more readable and less prone to errors compared to completion handlers or Grand Central Dispatch (GCD). SwiftUI views can directly use `async/await` within tasks or `Task` modifiers. Actors provide a way to isolate mutable state, preventing data races in concurrent environments [8] [9].

```swift
import SwiftUI

struct AsyncExampleView: View {
    @State private var data: String = "Loading..."

    var body: some View {
        VStack {
            Text(data)
            Button("Fetch Data") {
                Task {
                    await fetchData()
                }
            }
        }
        .task { // Automatically runs when the view appears
            await fetchData()
        }
    }

    func fetchData() async {
        do {
            // Simulate a network request
            try await Task.sleep(for: .seconds(2))
            let fetchedData = "Data fetched successfully!"
            await MainActor.run { // Ensure UI updates happen on the main actor
                self.data = fetchedData
            }
        } catch {
            await MainActor.run {
                self.data = "Error fetching data: \(error.localizedDescription)"
            }
        }
    }
}

#Preview {
    AsyncExampleView()
}
```

#### `Task` Modifier

The `.task` modifier is a convenient way to perform asynchronous operations when a view appears. It automatically cancels the task when the view disappears, preventing potential memory leaks or unnecessary work. This is particularly useful for fetching initial data or setting up observers.

### Performance Optimization in SwiftUI

While SwiftUI is designed for performance, developers must still be mindful of certain practices to ensure smooth and responsive applications. Understanding the render cycle and avoiding common pitfalls is crucial.

#### Lightweight `body` Property

As mentioned earlier, the `body` property of a view can be called frequently. Therefore, it should contain minimal logic and avoid expensive computations. If complex calculations are needed, they should be performed in data models or background tasks and the results passed to the view.

#### Lazy Loading Containers

For potentially long lists of content, using `LazyVStack` and `LazyHStack` is essential. These containers only load and render their child views when they are about to appear on screen, significantly reducing memory consumption and improving scrolling performance [11].

```swift
import SwiftUI

struct LazyLoadingExample: View {
    var body: some View {
        ScrollView {
            LazyVStack {
                ForEach(0..<1000) { index in
                    Text("Item \(index)")
                        .font(.title)
                        .padding()
                        .background(Color.gray.opacity(0.2))
                        .cornerRadius(10)
                }
            }
        }
        .navigationTitle("Lazy Loading")
    }
}

#Preview {
    NavigationView {
        LazyLoadingExample()
    }
}
```

#### Comparison of Property Wrappers for State Management

| Property Wrapper | Primary Use Case             | Lifecycle             | View Recreation Trigger | Stability | Notes                                                              |
| :--------------- | :--------------------------- | :-------------------- | :---------------------- | :-------- | :----------------------------------------------------------------- |
| `@State`         | Local, private view state    | Tied to the view      | Yes, if value changes   | Low       | Ideal for simple value types.                                      |
| `@Binding`       | Two-way reference to another view's state | Tied to parent view   | Yes, if value changes   | Low       | Enables parent-child communication without ownership.              |
| `@ObservedObject`| Observable object created and managed by parent view | Depends on parent     | Yes, if object recreated| Medium    | Object must be created outside the view.                           |
| `@StateObject`   | Observable object created and owned by the view | Tied to the view      | No, object persists     | High      | Preferred for complex objects that need to persist.                |
| `@EnvironmentObject` | Observable object shared across hierarchy | Tied to app or sub-hierarchy | No, object persists     | High      | For global or shared dependencies.                                 |
| `@Observable` (macro) | Modern replacement for `ObservableObject` | Depends on usage      | No, object persists     | High      | Reduces boilerplate, improves clarity.                             |

### Navigation in SwiftUI

Navigation is a fundamental element of any application. SwiftUI has evolved significantly in its handling of navigation, offering more robust and declarative solutions with recent iOS/macOS versions.

#### `NavigationView` (Deprecated) vs. `NavigationStack` and `NavigationSplitView`

Initially, SwiftUI used `NavigationView` for hierarchical navigation. However, `NavigationView` had limitations, particularly in terms of programmatic navigation stack management and flexibility. With iOS 16/macOS 13, Apple introduced `NavigationStack` and `NavigationSplitView`, which offer a more modern and powerful approach to navigation [12].

*   **`NavigationStack`**: Manages a stack of views, allowing push/pop navigation. It is fully programmable, meaning you can manipulate the navigation stack programmatically using an array of data items.

    ```swift
    import SwiftUI

    struct DestinationView: View {
        let text: String

        var body: some View {
            Text(text)
                .navigationTitle(text)
        }
    }

    struct NavigationStackExample: View {
        @State private var path: [String] = [] // The navigation stack is managed by an array

        var body: some View {
            NavigationStack(path: $path) {
                VStack(spacing: 20) {
                    NavigationLink("Go to View A", value: "View A")
                    NavigationLink("Go to View B", value: "View B")

                    Button("Go to View C Programmatically") {
                        path.append("View C")
                    }

                    Button("Back to Root") {
                        path = []
                    }
                }
                .navigationDestination(for: String.self) { value in
                    DestinationView(text: value)
                }
                .navigationTitle("NavigationStack")
            }
        }
    }

    #Preview {
        NavigationStackExample()
    }
    ```

*   **`NavigationSplitView`**: Designed for adaptive interfaces on iPad and macOS, it allows presenting one, two, or three columns of content. It automatically adapts to different screen sizes, providing an optimized user experience for larger displays [13].

    ```swift
    import SwiftUI

    struct Item: Identifiable, Hashable {
        let id = UUID()
        let name: String
    }

    struct NavigationSplitViewExample: View {
        @State private var selectedCategory: String? = "Fruits"
        @State private var selectedItem: Item? = nil

        let categories = ["Fruits", "Vegetables", "Drinks"]
        let items: [String: [Item]] = [
            "Fruits": [Item(name: "Apple"), Item(name: "Banana"), Item(name: "Orange")],
            "Vegetables": [Item(name: "Carrot"), Item(name: "Broccoli"), Item(name: "Spinach")],
            "Drinks": [Item(name: "Water"), Item(name: "Juice"), Item(name: "Coffee")]
        ]

        var body: some View {
            NavigationSplitView {
                List(categories, id: \.self, selection: $selectedCategory) {
                    category in Text(category)
                }
                .navigationTitle("Categories")
            } content: {
                if let selectedCategory = selectedCategory {
                    List(items[selectedCategory] ?? [], selection: $selectedItem) {
                        item in Text(item.name)
                    }
                    .navigationTitle(selectedCategory)
                } else {
                    Text("Select a Category")
                }
            } detail: {
                if let selectedItem = selectedItem {
                    Text("Detail of: \(selectedItem.name)")
                        .navigationTitle(selectedItem.name)
                } else {
                    Text("Select an Item")
                }
            }
        }
    }

    #Preview {
        NavigationSplitViewExample()
    }
    ```

### SwiftData Integration (iOS 17+ / macOS 14+)

SwiftData, introduced with iOS 17 and macOS 14, is a powerful and modern framework for data persistence, built on top of Core Data but designed to integrate seamlessly with Swift and SwiftUI. It leverages Swift's modern features, including macros, to provide a more intuitive and less verbose way to manage your application's model layer [14].

#### Defining Models with `@Model`

With SwiftData, you define your data models as Swift classes conforming to the `PersistentModel` protocol, typically by marking them with the `@Model` macro. This macro automatically generates the necessary Core Data boilerplate, making your models observable and persistent.

```swift
import SwiftData
import Foundation

@Model
final class TodoItem {
    var task: String
    var isComplete: Bool
    var timestamp: Date

    init(task: String, isComplete: Bool = false, timestamp: Date = .now) {
        self.task = task
        self.isComplete = isComplete
        self.timestamp = timestamp
    }
}
```

#### Managing Data in SwiftUI Views

SwiftData integrates with SwiftUI through the `@Query` property wrapper and the `modelContainer` environment modifier. `@Query` allows views to fetch and observe changes to persistent data, automatically updating the UI when data changes.

```swift
import SwiftUI
import SwiftData

struct TodoListView: View {
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \.timestamp, order: .reverse) private var todoItems: [TodoItem]
    @State private var newTask: String = ""

    var body: some View {
        NavigationView {
            VStack {
                HStack {
                    TextField("New Task", text: $newTask)
                        .textFieldStyle(RoundedBorderTextFieldStyle())
                    Button("Add") {
                        addTodoItem()
                    }
                }
                .padding()

                List {
                    ForEach(todoItems) { item in
                        HStack {
                            Text(item.task)
                            Spacer()
                            Image(systemName: item.isComplete ? "checkmark.circle.fill" : "circle")
                                .onTapGesture {
                                    item.isComplete.toggle()
                                }
                        }
                    }
                    .onDelete(perform: deleteTodoItems)
                }
            }
            .navigationTitle("My Todos")
        }
    }

    private func addTodoItem() {
        guard !newTask.isEmpty else { return }
        let newItem = TodoItem(task: newTask)
        modelContext.insert(newItem)
        newTask = ""
    }

    private func deleteTodoItems(offsets: IndexSet) {
        for index in offsets {
            modelContext.delete(todoItems[index])
        }
    }
}

@main
struct TodoApp: App {
    var body: some Scene {
        WindowGroup {
            TodoListView()
        }
        .modelContainer(for: TodoItem.self) // Configure the model container for the app
    }
}

#Preview {
    TodoListView()
        .modelContainer(for: TodoItem.self, inMemory: true) // For previews, use in-memory container
}
```

This example demonstrates how to define a `TodoItem` model, add, display, and delete items using SwiftData and SwiftUI. The `@Query` property wrapper automatically keeps the `todoItems` array up-to-date with changes in the persistent store.

### Conclusion

SwiftUI's architecture provides a robust, declarative, and efficient foundation for building modern applications across Apple's ecosystem. By embracing principles like declarative UI, reactive state management with property wrappers and the `@Observable` macro, a flexible layout system, and modern concurrency features, developers can create highly performant and maintainable user interfaces. The continuous evolution of SwiftUI, with additions like `NavigationStack`, `NavigationSplitView`, and SwiftData, further solidifies its position as the future of Apple platform development. Understanding these core architectural components is paramount for any developer aiming to master SwiftUI and build exceptional user experiences.

### References

[1] Apple Developer Documentation. *Views and Modifiers*. [https://developer.apple.com/documentation/swiftui/views-and-modifiers](https://developer.apple.com/documentation/swiftui/views-and-modifiers)
[2] Apple Developer Documentation. *Managing Model Data in Your App*. [https://developer.apple.com/documentation/swiftui/managing-model-data-in-your-app](https://developer.apple.com/documentation/swiftui/managing-model-data-in-your-app)
[3] Apple Developer Documentation. *Sharing Data with Environment Objects*. [https://developer.apple.com/documentation/swiftui/sharing-data-with-environment-objects](https://developer.apple.com/documentation/swiftui/sharing-data-with-environment-objects)
[4] Apple Developer Documentation. *@Observable*. [https://developer.apple.com/documentation/swiftui/observable](https://developer.apple.com/documentation/swiftui/observable)
[5] Apple Developer Documentation. *App Structure and Presentation*. [https://developer.apple.com/documentation/swiftui/app-structure-and-presentation](https://developer.apple.com/documentation/swiftui/app-structure-and-presentation)
[6] WWDC 2019. *Building Custom Views with SwiftUI*. [https://developer.apple.com/videos/play/wwdc2019/237/](https://developer.apple.com/videos/play/wwdc2019/237/)
[7] Apple Developer Documentation. *The Environment*. [https://developer.apple.com/documentation/swiftui/the-environment](https://developer.apple.com/documentation/swiftui/the-environment)
[8] Apple Developer Documentation. *Concurrency*. [https://developer.apple.com/documentation/swift/concurrency](https://developer.apple.com/documentation/swift/concurrency)
[9] Apple Developer Documentation. *Actors*. [https://developer.apple.com/documentation/swift/actors](https://developer.apple.com/documentation/swift/actors)
[10] WWDC 2021. *Demystify SwiftUI*. [https://developer.apple.com/videos/play/wwdc2021/10022/](https://developer.apple.com/videos/play/wwdc2021/10022/)
[11] Apple Developer Documentation. *LazyVStack*. [https://developer.apple.com/documentation/swiftui/lazyvstack](https://developer.apple.com/documentation/swiftui/lazyvstack)
[12] Apple Developer Documentation. *NavigationStack*. [https://developer.apple.com/documentation/swiftui/navigationstack](https://developer.apple.com/documentation/swiftui/navigationstack)
[13] Apple Developer Documentation. *NavigationSplitView*. [https://developer.apple.com/documentation/swiftui/navigationsplitview](https://developer.apple.com/documentation/swiftui/navigationsplitview)
[14] Apple Developer Documentation. *SwiftData*. [https://developer.apple.com/documentation/swiftdata](https://developer.apple.com/documentation/swiftdata)
