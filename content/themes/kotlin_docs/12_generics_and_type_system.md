# Kotlin
## 12. Generics and Type System

### Overview & Core Concepts
Generics are a powerful feature in Kotlin that allow you to define classes, interfaces, and functions with type parameters. This enables you to write flexible, reusable, and type-safe code. By using generics, you can create data structures and algorithms that work with any type while still providing compile-time type safety, eliminating the need for explicit type casting and reducing the risk of `ClassCastException` at runtime.

Kotlin's type system is designed to be expressive and safe. It distinguishes between nullable and non-nullable types, preventing null pointer exceptions. Generics integrate deeply with this type system, allowing for precise control over how types relate to each other, especially through concepts like variance (covariance and contravariance) and type bounds.

### Terminology
- **Type Parameter**: A placeholder for a type, typically denoted by a single uppercase letter (e.g., `T`, `E`, `K`, `V`), used in the declaration of a generic class, interface, or function.
- **Type Argument**: The actual type provided for a type parameter when a generic class is instantiated or a generic function is called (e.g., `String` in `List<String>`).
- **Variance**: How subtyping between more complex types relates to subtyping between their components.
- **Covariance (`out`)**: Preserves the subtyping relation. If `A` is a subtype of `B`, then `Producer<A>` is a subtype of `Producer<B>`. Used when a generic type only produces (returns) values of type `T`.
- **Contravariance (`in`)**: Reverses the subtyping relation. If `A` is a subtype of `B`, then `Consumer<B>` is a subtype of `Consumer<A>`. Used when a generic type only consumes (takes as input) values of type `T`.
- **Invariance**: Neither covariant nor contravariant. `MutableList<A>` is not a subtype of `MutableList<B>`, even if `A` is a subtype of `B`.
- **Type Erasure**: The process by which the Kotlin compiler removes type argument information at runtime to ensure backward compatibility with the JVM.
- **Reified Type Parameters**: A feature in Kotlin (used with `inline` functions) that prevents type erasure, allowing you to access the type argument at runtime.
- **Star-Projection (`*`)**: Used when you don't know the exact type argument but still want to use the generic type safely. It acts as `out Any?` for reading and `in Nothing` for writing.

### Compiler & Runtime Behavior
Under the hood, the Kotlin compiler (K2) performs rigorous type checking during compilation. It ensures that all generic constraints and variance rules are respected. 

However, on the JVM, Kotlin generics are subject to **Type Erasure**. This means that at runtime, instances of generic classes do not retain information about their actual type arguments. For example, `List<String>` and `List<Int>` are both erased to just `List` at runtime. This is why you cannot perform `is` checks on generic types with specific type arguments (e.g., `if (list is List<String>)` is generally a compiler error unless the compiler can infer it).

To work around type erasure, Kotlin provides **reified type parameters** for `inline` functions. When a function is marked as `inline` and its type parameter is marked as `reified`, the compiler inlines the function's bytecode at the call site and replaces the type parameter with the actual type argument. This allows you to perform `is` checks and use the type as a class object (e.g., `T::class.java`) at runtime.

### Type System Behavior
Kotlin's type system enforces strict rules regarding nullability and subtyping with generics.
- **Nullability**: A type parameter `T` can be instantiated with both nullable and non-nullable types. If you want to restrict a type parameter to non-nullable types, you must specify an upper bound of `Any` (e.g., `<T : Any>`). By default, the upper bound is `Any?`.
- **Subtyping and Variance**: In Java, generics are invariant by default, leading to the use of wildcards (`? extends T` and `? super T`) at the use site. Kotlin introduces **declaration-site variance**, allowing you to specify variance annotations (`out` and `in`) directly on the class or interface declaration. This makes the code cleaner and easier to reason about. Kotlin also supports **use-site variance** (type projections) for cases where declaration-site variance is not possible or sufficient.

### Language Features & Common Workflows

#### Generic Classes and Functions
Defining a generic class or function is straightforward.

```kotlin
// Generic Class
class Box<T>(var item: T)

// Generic Function
fun <T> singletonList(item: T): List<T> {
    return listOf(item)
}

fun main() {
    val intBox = Box(10) // Type inferred as Box<Int>
    val stringBox = Box("Hello") // Type inferred as Box<String>
    
    val list = singletonList("Kotlin")
}
```

#### Variance: `out` (Covariance)
Use `out` when the generic class is a producer of `T` and never consumes it.

```kotlin
interface Source<out T> {
    fun nextT(): T
}

fun demo(strs: Source<String>) {
    val objects: Source<Any> = strs // This is valid because T is an out-parameter
    // ...
}
```

#### Variance: `in` (Contravariance)
Use `in` when the generic class is a consumer of `T` and never produces it.

```kotlin
interface Comparable<in T> {
    operator fun compareTo(other: T): Int
}

fun demo(x: Comparable<Number>) {
    x.compareTo(1.0) // 1.0 has type Double, which is a subtype of Number
    // Thus, we can assign x to a variable of type Comparable<Double>
    val y: Comparable<Double> = x // OK!
}
```

#### Type Bounds
You can restrict the types that can be used as type arguments using upper bounds.

```kotlin
// T must be a subtype of Comparable<T>
fun <T : Comparable<T>> sort(list: List<T>) {
    // ...
}

// Multiple upper bounds using 'where' clause
fun <T> copyWhenGreater(list: List<T>, threshold: T): List<String>
    where T : CharSequence,
          T : Comparable<T> {
    return list.filter { it > threshold }.map { it.toString() }
}
```

#### Reified Type Parameters
Used in inline functions to access the type at runtime.

```kotlin
inline fun <reified T> printIfTypeMatch(item: Any) {
    if (item is T) { // Possible because T is reified
        println("Item is of type ${T::class.simpleName}: $item")
    }
}

fun main() {
    printIfTypeMatch<String>("Hello") // Prints: Item is of type String: Hello
    printIfTypeMatch<Int>("Hello")    // Does nothing
}
```

### Best Practices & Advanced Techniques
1. **Prefer Declaration-Site Variance**: Whenever possible, use `in` and `out` on the class/interface declaration rather than at the use site. It makes the API easier to use.
2. **Use Reified Types for Reflection and Type Checks**: Instead of passing `Class<T>` as a parameter (common in Java), use `inline fun <reified T>` for cleaner and more idiomatic Kotlin code.
3. **Restrict Nullability**: If your generic class or function does not support null values, explicitly set the upper bound to `Any` (`<T : Any>`).
4. **Use Star Projections Wisely**: Use `*` when you don't care about the specific type argument, but be aware of the limitations (read as `Any?`, write as `Nothing`).
5. **Type Aliases**: Use type aliases to simplify complex generic types (e.g., `typealias StringMap<V> = Map<String, V>`).

### Common Mistakes & Pitfalls
- **Assuming `List<String>` is a subtype of `MutableList<Any>`**: This is false. `MutableList` is invariant. If it were covariant, you could add an `Int` to a `MutableList<String>` through a `MutableList<Any>` reference, causing a `ClassCastException` later.
- **Forgetting Type Erasure**: Trying to check `if (myList is List<String>)` at runtime will fail to compile. You must check `if (myList is List<*>)` and cast carefully, or use reified types if applicable.
- **Overusing `inline`**: While `inline` with `reified` is powerful, overusing `inline` on large functions can lead to significant bytecode bloat. Only inline small functions or functions that take lambda parameters.

### Real-World Examples

#### A Generic Result Wrapper
A common pattern in Kotlin is to use a generic sealed class to represent the result of an operation (e.g., a network request).

```kotlin
sealed class Result<out T, out E> {
    data class Success<out T>(val data: T) : Result<T, Nothing>()
    data class Error<out E>(val error: E) : Result<Nothing, E>()
    object Loading : Result<Nothing, Nothing>()
}

fun <T> handleResult(result: Result<T, Exception>) {
    when (result) {
        is Result.Success -> println("Data: ${result.data}")
        is Result.Error -> println("Error: ${result.error.message}")
        Result.Loading -> println("Loading...")
    }
}
```

#### A Generic Repository Interface
```kotlin
interface Repository<T : Any, ID> {
    fun findById(id: ID): T?
    fun save(entity: T)
    fun delete(entity: T)
    fun findAll(): List<T>
}

data class User(val id: String, val name: String)

class UserRepository : Repository<User, String> {
    private val users = mutableMapOf<String, User>()

    override fun findById(id: String): User? = users[id]
    override fun save(entity: User) { users[entity.id] = entity }
    override fun delete(entity: User) { users.remove(entity.id) }
    override fun findAll(): List<User> = users.values.toList()
}
```

### Non-functional Requirements
- **Performance**: Generics in Kotlin do not incur runtime overhead compared to non-generic code due to type erasure. However, using `inline` functions with `reified` types can increase the size of the compiled bytecode. This is generally a worthwhile trade-off for the added functionality and avoidance of reflection overhead.
- **Security**: Generics enhance security by providing strict compile-time type checking, preventing injection of incorrect types that could lead to runtime crashes or unexpected behavior.
- **Scalability**: Proper use of generics allows for highly scalable and reusable codebases. By abstracting logic to work with generic types, you reduce code duplication and make the system easier to extend.

### Production Recommendations
- **Design for Reusability**: When building libraries or core modules, leverage generics to create flexible APIs. Use variance annotations (`in`/`out`) to make these APIs as permissive as safely possible.
- **Avoid Unchecked Casts**: Minimize the use of `@Suppress("UNCHECKED_CAST")`. If you find yourself using it frequently, it's a sign that your generic design might be flawed or that you should be using reified types.
- **Document Generic Constraints**: Clearly document why certain type bounds or variance annotations are used, especially in complex generic hierarchies.

### Official References
- [Kotlin Official Documentation: Generics](https://kotlinlang.org/docs/generics.html)
- [Kotlin Official Documentation: Inline Functions and Reified Type Parameters](https://kotlinlang.org/docs/inline-functions.html#reified-type-parameters)
- [Kotlin Official Documentation: Type-Safe Builders](https://kotlinlang.org/docs/type-safe-builders.html)
