# Kotlin
## Kotlin Multiplatform

### Overview & Core Concepts
Kotlin Multiplatform (KMP) is a technology developed by JetBrains that allows developers to share code across multiple platforms, including iOS, Android, Web, Desktop, and Server. Unlike traditional cross-platform frameworks that require writing the entire application in a single framework (often leading to compromises in UI or performance), KMP focuses on sharing the business logic, networking, and data layers while allowing the UI to remain native to each platform. This approach maximizes code reuse without sacrificing the native user experience or performance.

### Terminology
- **KMP (Kotlin Multiplatform):** The overarching technology for sharing Kotlin code across different platforms.
- **KMM (Kotlin Multiplatform Mobile):** A subset of KMP specifically focused on sharing code between iOS and Android.
- **Common Code:** Code written in pure Kotlin that is shared across all target platforms. It cannot use platform-specific APIs directly.
- **Platform-Specific Code:** Code written in Kotlin that targets a specific platform (e.g., Kotlin/JVM for Android, Kotlin/Native for iOS) and can access platform-specific APIs.
- **expect/actual:** A language mechanism in Kotlin Multiplatform that allows common code to define an expected declaration (`expect`), which must be implemented (`actual`) in each platform-specific module.
- **Kotlin/Native:** A technology for compiling Kotlin code to native binaries, which can run without a virtual machine. It is primarily used for iOS, macOS, Linux, and Windows targets.
- **Kotlin/JS:** A technology for compiling Kotlin code to JavaScript, used for web targets.
- **Kotlin/Wasm:** A newer target for compiling Kotlin to WebAssembly.

### Compiler & Runtime Behavior
The Kotlin compiler (K2) handles multiplatform projects by compiling the common code and platform-specific code into the appropriate artifacts for each target.
- **JVM Targets (Android, Server):** The compiler generates JVM bytecode (`.class` files). The runtime behavior is identical to standard Kotlin/JVM, running on the Java Virtual Machine or Android Runtime (ART).
- **Native Targets (iOS, Desktop):** The Kotlin/Native compiler (based on LLVM) compiles the code directly into native binaries (e.g., `.framework` for iOS, `.exe` for Windows). The runtime includes a lightweight memory manager (the new Kotlin/Native memory manager introduced in 1.6.20 and stabilized in 1.7.20) that handles garbage collection and memory sharing across threads, eliminating the strict immutability rules of the legacy memory model.
- **JS/Wasm Targets (Web):** The compiler translates Kotlin code into JavaScript or WebAssembly. The runtime relies on the browser's JavaScript engine or Wasm VM.

### Type System Behavior
The type system in KMP is fundamentally the same as standard Kotlin, with strict null safety and strong typing. However, when interacting with platform-specific code, certain rules apply:
- **Objective-C/Swift Interoperability:** When Kotlin/Native code is compiled to an iOS framework, Kotlin types are mapped to Objective-C/Swift types. For example, Kotlin `String` becomes `NSString`, and Kotlin interfaces become Objective-C protocols. Nullability is preserved through annotations (`_Nullable`, `_Nonnull`).
- **Java Interoperability:** On JVM targets, Kotlin types map to Java types seamlessly, with nullability handled via `@Nullable` and `@NotNull` annotations.
- **JS Interoperability:** Kotlin/JS provides dynamic types and the `external` modifier to interact with JavaScript libraries, requiring careful handling of type safety at the boundary.

### Language Features & Common Workflows

#### The `expect` / `actual` Mechanism
This is the core feature for accessing platform-specific APIs from common code.

```kotlin
// Common module (commonMain)
expect class Platform() {
    val name: String
}

expect fun getPlatformName(): String

// Android module (androidMain)
actual class Platform {
    actual val name: String = "Android ${android.os.Build.VERSION.SDK_INT}"
}

actual fun getPlatformName(): String = Platform().name

// iOS module (iosMain)
import platform.UIKit.UIDevice

actual class Platform {
    actual val name: String = UIDevice.currentDevice.systemName() + " " + UIDevice.currentDevice.systemVersion
}

actual fun getPlatformName(): String = Platform().name
```

#### Shared Business Logic
A typical workflow involves creating a shared module that handles networking (using Ktor), serialization (using kotlinx.serialization), and database access (using SQLDelight or Room).

```kotlin
// commonMain
import io.ktor.client.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

class UserRepository(private val httpClient: HttpClient) {
    fun fetchUsers(): Flow<List<User>> = flow {
        try {
            val response: HttpResponse = httpClient.get("https://api.example.com/users")
            // Assume proper deserialization here
            emit(emptyList()) // Placeholder for actual data
        } catch (e: Exception) {
            // Handle error
            emit(emptyList())
        }
    }
}
```

### Best Practices & Advanced Techniques
- **Maximize Common Code:** Aim to put as much logic as possible in the `commonMain` source set. Only use `expect`/`actual` or interfaces when absolutely necessary to access platform APIs.
- **Use Interfaces over `expect`/`actual`:** For complex platform dependencies, define an interface in common code and inject the platform-specific implementation via Dependency Injection (e.g., using Koin). This is often more flexible and easier to test than `expect`/`actual`.
- **Leverage Multiplatform Libraries:** Use established KMP libraries like Ktor (networking), kotlinx.coroutines (concurrency), kotlinx.serialization (JSON parsing), SQLDelight/Room (database), and Multiplatform Settings (key-value storage).
- **Compose Multiplatform:** Consider using Compose Multiplatform to share UI code across Android, iOS, Desktop, and Web, further increasing code reuse.

### Common Mistakes & Pitfalls
- **Overusing `expect`/`actual`:** Creating too many `expect` declarations can lead to boilerplate and maintenance overhead. Prefer dependency injection for complex platform integrations.
- **Ignoring the iOS Boundary:** Kotlin/Native compiles to Objective-C headers for iOS consumption. Features like default arguments, sealed classes, and coroutines (Flows) don't always map perfectly to Swift. Use tools like SKIE (Swift Kotlin Interface Enhancer) or write wrapper classes to improve the Swift API experience.
- **Memory Leaks in Native:** While the new memory manager simplifies concurrency, cyclic references between Kotlin and Swift/Objective-C can still cause memory leaks. Be mindful of strong reference cycles across the language boundary.
- **Build Configuration Complexity:** Gradle configuration for KMP can be complex. Keep build scripts organized, use convention plugins, and rely on the Kotlin Multiplatform Wizard for initial setup.

### Real-World Examples

#### Shared ViewModel / Presenter Logic
Using a shared view model pattern allows you to manage state and business logic in common code, exposing state flows to the native UI.

```kotlin
// commonMain
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class UserViewModel(private val repository: UserRepository) {
    // Use a custom scope or expect/actual for platform-specific main dispatchers if needed
    private val scope = CoroutineScope(Dispatchers.Default)

    private val _uiState = MutableStateFlow<UiState>(UiState.Loading)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    init {
        loadUsers()
    }

    private fun loadUsers() {
        scope.launch {
            try {
                repository.fetchUsers().collect { users ->
                    _uiState.value = UiState.Success(users)
                }
            } catch (e: Exception) {
                _uiState.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }
}

sealed class UiState {
    object Loading : UiState()
    data class Success(val data: List<User>) : UiState()
    data class Error(val message: String) : UiState()
}
```

### Non-functional Requirements
- **Performance:** KMP offers near-native performance because it compiles to native binaries on iOS and JVM bytecode on Android. The overhead of crossing the language boundary (e.g., Kotlin to Swift) is minimal but should be considered in performance-critical loops.
- **Security:** Security practices apply as they would in native development. Shared code ensures that security logic (e.g., encryption algorithms, token management) is implemented consistently across platforms, reducing the risk of platform-specific vulnerabilities.
- **Scalability:** KMP scales well for large teams. By modularizing the shared code, different teams can work on different features independently. The strict separation of UI and business logic enforces a clean architecture.

### Production Recommendations
- **Architecture:** Adopt a Clean Architecture or MVI (Model-View-Intent) pattern. Keep the shared module focused on Use Cases, Repositories, and Data Sources.
- **Testing:** Write extensive unit tests in the `commonTest` source set to verify business logic across all platforms simultaneously. Use platform-specific tests only for platform-specific implementations.
- **CI/CD:** Set up robust CI/CD pipelines using GitHub Actions, GitLab CI, or Bitrise to build and test all targets (Android, iOS, Desktop) on every pull request. Ensure macOS runners are available for compiling iOS targets.
- **Gradual Adoption:** You don't need to rewrite your entire app to use KMP. Start by sharing a single, self-contained module (e.g., analytics, data models, or a specific feature's repository) and gradually expand.

### Official References
- [Kotlin Multiplatform Official Documentation](https://kotlinlang.org/docs/multiplatform.html)
- [Kotlin Multiplatform Mobile (KMM)](https://kotlinlang.org/docs/multiplatform-mobile-getting-started.html)
- [Kotlin/Native Memory Management](https://kotlinlang.org/docs/native-memory-manager.html)
- [Compose Multiplatform](https://www.jetbrains.com/lp/compose-multiplatform/)
- [Ktor Multiplatform Networking](https://ktor.io/docs/client-create-multiplatform-application.html)
