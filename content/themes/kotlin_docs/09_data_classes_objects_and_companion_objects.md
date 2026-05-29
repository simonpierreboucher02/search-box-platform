# Kotlin
## Data Classes, Objects, and Companion Objects

### Overview & Core Concepts
Kotlin provides specialized class types to handle common programming patterns efficiently. **Data classes** are designed specifically to hold data, automatically generating boilerplate code such as `equals()`, `hashCode()`, `toString()`, and `copy()`. **Objects** in Kotlin provide a native way to implement the Singleton pattern, ensuring that only one instance of a class exists. **Companion objects** are tied to a class rather than an instance, serving a role similar to static members in Java, but with the added ability to implement interfaces and hold state.

### Terminology
- **Data Class**: A class whose primary purpose is to hold data. It is marked with the `data` keyword.
- **Object Declaration**: A way to define a Singleton in Kotlin using the `object` keyword.
- **Companion Object**: An object declared inside a class using the `companion object` keywords. Its members can be accessed using the class name as a qualifier.
- **Object Expression**: An anonymous class instance created on the fly using the `object` keyword.
- **Destructuring Declaration**: A syntax that allows unpacking a single object into multiple variables, heavily supported by data classes via generated `componentN()` functions.

### Compiler & Runtime Behavior
Under the hood, the Kotlin compiler (K2) performs significant code generation for these constructs:
- **Data Classes**: The compiler automatically generates `equals()`, `hashCode()`, `toString()`, `copy()`, and `componentN()` functions based on the properties declared in the primary constructor. At runtime on the JVM, a data class is just a regular Java class with these methods implemented.
- **Object Declarations**: The compiler generates a final class with a private constructor and a static `INSTANCE` field. The initialization is thread-safe, leveraging the JVM's class loading mechanism.
- **Companion Objects**: A companion object is compiled as a static inner class named `Companion` (by default) with a static instance field in the enclosing class. Members annotated with `@JvmStatic` are additionally generated as true static methods in the enclosing class for Java interoperability.

### Type System Behavior
- **Nullability**: Properties in data classes can be nullable or non-nullable. The generated `equals()` and `hashCode()` methods safely handle null values.
- **Subtyping**: Data classes cannot be `open`, `abstract`, `sealed`, or `inner`. They can, however, implement interfaces. Object declarations and companion objects can also implement interfaces and extend classes.
- **Type Safety**: The generated `copy()` method in data classes preserves type safety, allowing selective modification of properties while returning a new instance of the exact same type.

### Language Features & Common Workflows

#### Data Classes
Data classes simplify state representation.
```kotlin
data class User(val id: Int, val name: String, val email: String)

fun main() {
    val user1 = User(1, "Alice", "alice@example.com")
    val user2 = user1.copy(email = "alice.new@example.com") // Copying with modification
    
    // Destructuring
    val (id, name, email) = user2
    println("User $name has ID $id")
}
```

#### Object Declarations (Singletons)
Objects are ideal for stateless utility functions or shared state.
```kotlin
object DatabaseConfig {
    const val URL = "jdbc:postgresql://localhost:5432/mydb"
    const val USER = "admin"
    
    fun connect() {
        println("Connecting to $URL")
    }
}
```

#### Companion Objects
Companion objects provide class-level functionality.
```kotlin
class UserProfile private constructor(val userId: String) {
    companion object Factory {
        fun createGuest(): UserProfile {
            return UserProfile("guest_${System.currentTimeMillis()}")
        }
    }
}

val guest = UserProfile.createGuest()
```

#### Object Expressions
Object expressions create anonymous objects.
```kotlin
window.addMouseListener(object : MouseAdapter() {
    override fun mouseClicked(e: MouseEvent) {
        println("Mouse clicked")
    }
})
```

### Best Practices & Advanced Techniques
- **Immutability**: Always prefer `val` over `var` in data classes to ensure thread safety and predictable behavior, especially when used in collections or reactive streams.
- **Interface Implementation**: Use companion objects to implement factory interfaces.
- **Named Companion Objects**: While companion objects can be named, the default name `Companion` is usually sufficient unless the name adds significant domain context.
- **Avoid Heavy Initialization in Objects**: Since object declarations are initialized lazily upon first access, heavy initialization can cause unexpected latency spikes.

### Common Mistakes & Pitfalls
- **Properties Outside Primary Constructor**: The compiler only uses properties defined in the primary constructor for generating `equals()`, `hashCode()`, and `toString()`. Properties defined in the class body are ignored.
  ```kotlin
  data class Person(val name: String) {
      var age: Int = 0 // Ignored in equals/hashCode/toString
  }
  ```
- **Mutable Data Classes in Collections**: Using data classes with `var` properties as keys in a `HashMap` or elements in a `HashSet` can lead to memory leaks or lost elements if the properties are mutated after insertion.
- **Overusing Companion Objects**: Companion objects carry a slight memory overhead. For simple utility functions, prefer top-level functions instead.

### Real-World Examples

#### State Management in UI (MVI/MVVM)
Data classes are heavily used to represent UI state.
```kotlin
data class UiState(
    val isLoading: Boolean = false,
    val data: List<String> = emptyList(),
    val error: String? = null
)

// Updating state
val currentState = UiState(data = listOf("Item 1"))
val newState = currentState.copy(isLoading = true)
```

#### API Response Modeling
```kotlin
import kotlinx.serialization.Serializable

@Serializable
data class ApiResponse<T>(
    val status: Int,
    val message: String,
    val payload: T? = null
)
```

#### Dependency Injection with Objects
```kotlin
object NetworkModule {
    val httpClient: HttpClient by lazy {
        HttpClient {
            // configuration
        }
    }
}
```

### Non-functional Requirements
- **Performance**: Data classes are highly optimized, but excessive use of `copy()` in tight loops can lead to high allocation rates and garbage collection pressure. Object declarations are memory-efficient as they guarantee a single instance.
- **Security**: Singletons (Objects) holding mutable state can introduce security vulnerabilities in concurrent environments due to race conditions. Always use immutable state or proper synchronization.
- **Scalability**: Companion objects are loaded when the class is loaded. In large codebases, excessive use of companion objects can slightly impact startup time.

### Production Recommendations
- **Top-Level Functions vs. Companion Objects**: In Kotlin, prefer top-level functions for utilities. Reserve companion objects for factory methods or constants tightly coupled to the class.
- **Data Classes for DTOs**: Use data classes extensively for Data Transfer Objects (DTOs) across network layers, database entities (e.g., Room or Exposed), and state representation.
- **Sealed Classes with Data Classes**: Combine sealed classes with data classes to model complex, exhaustive state machines or domain events.

### Official References
- [Kotlin Data Classes](https://kotlinlang.org/docs/data-classes.html)
- [Kotlin Object Expressions and Declarations](https://kotlinlang.org/docs/object-declarations.html)
- [Kotlin Coding Conventions](https://kotlinlang.org/docs/coding-conventions.html)
