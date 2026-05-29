# Kotlin
## Error Handling and Exception Management

### Overview & Core Concepts
Error handling is a critical aspect of software development, ensuring that applications can gracefully recover from unexpected conditions or fail safely when recovery is impossible. In Kotlin, error handling is primarily achieved through exceptions, similar to Java, but with significant philosophical and practical differences. Kotlin does not have checked exceptions; all exceptions are unchecked. This design choice simplifies code, reduces boilerplate, and aligns better with modern programming paradigms, especially functional programming and asynchronous execution.

Kotlin provides standard `try`, `catch`, `finally` blocks, and `throw` expressions. Furthermore, Kotlin's type system and standard library offer functional approaches to error handling, such as the `Result` class, which encapsulates either a successful outcome or a failure, allowing for more composable and predictable error management.

### Terminology
- **Exception**: An event that occurs during the execution of a program that disrupts the normal flow of instructions.
- **Throwing an Exception**: The act of signaling that an error has occurred by creating an exception object and handing it to the runtime system.
- **Catching an Exception**: The process of intercepting a thrown exception and executing a block of code to handle it.
- **Unchecked Exception**: An exception that is not checked at compile-time. In Kotlin, all exceptions are unchecked.
- **Checked Exception**: An exception that must be either caught or declared in the method signature. Java has checked exceptions, but Kotlin explicitly omits them.
- **`Nothing` Type**: A special type in Kotlin that has no instances. It is used to represent a value that never exists, often used as the return type of functions that always throw an exception or enter an infinite loop.
- **`Result<T>`**: A standard library class that represents the result of an operation that can either succeed with a value of type `T` or fail with a `Throwable`.

### Compiler & Runtime Behavior
Under the hood, the Kotlin compiler (K2) translates Kotlin exception handling constructs into JVM bytecode that is largely identical to Java's exception handling. 
- **`throw`**: Translated to the `athrow` JVM instruction.
- **`try-catch-finally`**: Translated using exception tables in the JVM bytecode. The JVM uses these tables to determine which `catch` or `finally` block to execute when an exception is thrown.
- **No Checked Exceptions**: The Kotlin compiler does not enforce catching or declaring exceptions. When compiling to JVM bytecode, Kotlin functions do not include a `throws` clause in their signature by default. If interoperability with Java requires a `throws` clause, the `@Throws` annotation must be used.
- **`Nothing` Type**: The compiler uses the `Nothing` type for control flow analysis. If a function returns `Nothing`, the compiler knows that any code following a call to that function is unreachable.

### Type System Behavior
Kotlin's type system interacts with error handling in several unique ways:
- **`throw` is an Expression**: In Kotlin, `throw` is an expression of type `Nothing`. This means it can be used as part of a larger expression, such as the right-hand side of an Elvis operator (`?:`).
- **`try` is an Expression**: The `try` construct is also an expression. Its value is the last expression in the `try` block if no exception occurs, or the last expression in the matching `catch` block if an exception is caught.
- **Nullability vs. Exceptions**: Kotlin strongly encourages using nullability (`T?`) to represent expected absences of values (e.g., a key not found in a map) rather than throwing exceptions. Exceptions should be reserved for truly exceptional, unexpected conditions.

### Language Features & Common Workflows

#### Basic `try-catch-finally`
```kotlin
import java.io.IOException

fun readFile(path: String): String {
    return try {
        // Simulate reading a file
        "File content from $path"
    } catch (e: IOException) {
        "Error reading file: ${e.message}"
    } finally {
        // Cleanup resources
        println("Cleanup complete")
    }
}
```

#### `throw` as an Expression
```kotlin
data class User(val name: String)

fun processUser(user: User?) {
    val validUser = user ?: throw IllegalArgumentException("User cannot be null")
    println("Processing ${validUser.name}")
}
```

#### The `Result` Class
The `Result` class is used for functional error handling, often preferred in coroutines and complex pipelines.
```kotlin
fun divide(a: Int, b: Int): Result<Int> {
    return if (b == 0) {
        Result.failure(ArithmeticException("Division by zero"))
    } else {
        Result.success(a / b)
    }
}

fun handleResult() {
    val result = divide(10, 0)
    result.onSuccess { value ->
        println("Result: $value")
    }.onFailure { exception ->
        println("Failed: ${exception.message}")
    }
}
```

#### `runCatching`
A convenient standard library function to execute a block of code and encapsulate the result in a `Result` object.
```kotlin
fun parseNumber(input: String) {
    val result = runCatching {
        input.toInt()
    }
    val number = result.getOrDefault(0)
    println("Parsed number: $number")
}
```

### Best Practices & Advanced Techniques
1. **Prefer Null or Sealed Classes for Expected Errors**: If an error is a normal, expected part of the business logic (e.g., invalid user input, network timeout), prefer returning a nullable type or a sealed class representing the outcome.
   ```kotlin
   sealed class NetworkResult<out T> {
       data class Success<out T>(val data: T) : NetworkResult<T>()
       data class Error(val message: String) : NetworkResult<Nothing>()
   }
   ```
2. **Use Exceptions for Logic Bugs**: Reserve exceptions for situations that indicate a bug in the code (e.g., `IllegalArgumentException`, `IllegalStateException`) or unrecoverable system failures (e.g., `OutOfMemoryError`).
3. **Leverage `require` and `check`**: Use the standard library functions `require` (throws `IllegalArgumentException`) and `check` (throws `IllegalStateException`) for preconditions and state validation.
   ```kotlin
   fun setAge(age: Int) {
       require(age >= 0) { "Age cannot be negative" }
       // ...
   }
   ```
4. **Functional Error Handling in Coroutines**: When working with coroutines, `runCatching` and `Result` are highly effective for handling exceptions without breaking the structured concurrency hierarchy.

### Common Mistakes & Pitfalls
- **Swallowing Exceptions**: Catching an exception and doing nothing (or just logging it without rethrowing or handling the state) can lead to silent failures and unpredictable behavior.
  ```kotlin
  // BAD
  try {
      // doSomething()
  } catch (e: Exception) {
      // Ignored
  }
  ```
- **Catching `Exception` or `Throwable` Broadly**: Catching top-level exceptions can accidentally catch `CancellationException` in coroutines or `OutOfMemoryError`, which should generally not be caught. Catch specific exceptions instead.
- **Overusing Exceptions for Control Flow**: Using exceptions to manage normal program flow is inefficient and makes code harder to read. Use `if/else` or functional constructs instead.

### Real-World Examples

#### Robust Network Request Handling
```kotlin
import java.io.IOException

data class UserProfile(val id: String, val name: String)

interface NetworkClient {
    @Throws(IOException::class)
    fun getUser(id: String): UserProfile
}

sealed class ApiResult<out T> {
    data class Success<out T>(val data: T) : ApiResult<T>()
    data class Error(val exception: Exception) : ApiResult<Nothing>()
}

suspend fun fetchUserData(networkClient: NetworkClient, userId: String): ApiResult<UserProfile> {
    return try {
        // Simulate network call
        val user = networkClient.getUser(userId)
        ApiResult.Success(user)
    } catch (e: IOException) {
        // Handle specific network errors
        ApiResult.Error(e)
    } catch (e: Exception) {
        // Handle unexpected errors
        ApiResult.Error(e)
    }
}
```

#### Coroutine Exception Handling
```kotlin
import kotlinx.coroutines.*

fun main() = runBlocking {
    val handler = CoroutineExceptionHandler { _, exception ->
        println("Caught $exception")
    }

    val job = GlobalScope.launch(handler) {
        throw AssertionError("My Custom Exception")
    }
    job.join()
}
```

### Non-functional Requirements
- **Performance**: Throwing exceptions is relatively expensive on the JVM because it requires capturing the stack trace. This reinforces the best practice of not using exceptions for normal control flow. Functional error handling (like returning `Result` or sealed classes) avoids this overhead.
- **Security**: Be cautious about what information is included in exception messages. Stack traces and detailed error messages can leak sensitive information (e.g., database connection strings, internal file paths) if exposed to end-users or logged insecurely.
- **Scalability**: In highly concurrent systems, excessive exception throwing can lead to performance bottlenecks due to stack trace generation and thread contention.

### Production Recommendations
- **Centralized Error Handling**: In applications (like Android apps or Ktor backends), implement centralized error handling mechanisms. For example, use Ktor's `StatusPages` plugin to map exceptions to specific HTTP status codes globally.
- **Structured Logging**: When catching and logging exceptions, use structured logging frameworks (like SLF4J with Logback) to include context (e.g., user ID, request ID) along with the stack trace.
- **Monitoring and Alerting**: Integrate with crash reporting and monitoring tools (e.g., Sentry, Crashlytics, Datadog) to track exception rates and types in production. Set up alerts for unexpected spikes in error rates.
- **Java Interoperability**: If your Kotlin code is consumed by Java, use the `@Throws` annotation on functions that throw exceptions that Java callers should be aware of, improving the developer experience for Java consumers.

### Official References
- [Kotlin Exceptions Documentation](https://kotlinlang.org/docs/exceptions.html)
- [Kotlin Result Class](https://kotlinlang.org/api/latest/jvm/stdlib/kotlin/-result/)
- [Kotlin Coroutines Exception Handling](https://kotlinlang.org/docs/exception-handling.html)
- [Java Interoperability - Checked Exceptions](https://kotlinlang.org/docs/java-to-kotlin-interop.html#checked-exceptions)
