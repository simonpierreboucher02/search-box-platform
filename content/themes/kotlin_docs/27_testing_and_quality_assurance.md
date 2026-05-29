# Kotlin
## Testing and Quality Assurance

### Overview & Core Concepts

Testing and Quality Assurance (QA) in Kotlin are foundational to building robust, maintainable, and scalable applications. Kotlin's modern language features—such as null safety, immutability by default, and concise syntax—inherently reduce certain classes of bugs. However, a comprehensive testing strategy is still required to ensure business logic correctness, integration reliability, and performance under load.

In the Kotlin ecosystem, testing spans multiple paradigms:
- **Unit Testing:** Verifying individual functions, classes, or components in isolation.
- **Integration Testing:** Ensuring that different modules, databases, or external services interact correctly.
- **End-to-End (E2E) Testing:** Validating the entire application flow from the user's perspective.
- **Property-Based Testing:** Generating random inputs to verify invariants and edge cases.
- **UI Testing:** Specifically for Android or Compose Multiplatform, verifying user interfaces.

Kotlin provides excellent interoperability with established Java testing frameworks like JUnit and TestNG, while also offering idiomatic Kotlin-first frameworks such as KotlinTest (now Kotest), MockK, and Turbine for coroutines.

### Terminology

- **SUT (System Under Test):** The specific component, class, or function being tested.
- **Mock:** An object pre-programmed with expectations which form a specification of the calls they are expected to receive.
- **Stub:** An object that provides predefined answers to calls made during the test, usually not responding at all to anything outside what's programmed for the test.
- **Spy:** A partial mock that allows you to verify interactions with a real object while still executing its actual methods.
- **Fake:** An object that actually has working implementations, but usually takes some shortcut which makes them not suitable for production (e.g., an in-memory database).
- **Test Double:** A generic term for any case where you replace a production object for testing purposes (includes mocks, stubs, spies, and fakes).
- **Assertion:** A statement that verifies whether a condition is true. If false, the test fails.
- **Test Fixture:** The fixed state of a set of objects used as a baseline for running tests.

### Compiler & Runtime Behavior

When compiling Kotlin test code, the Kotlin compiler (K2) processes test sources similarly to production sources but typically outputs them to a separate directory (e.g., `build/classes/kotlin/test`). 

**Under the Hood:**
- **Annotations:** Frameworks like JUnit rely heavily on annotations (`@Test`, `@Before`, `@After`). The Kotlin compiler translates these into JVM annotations that the test runner (like JUnit Platform) can discover via reflection at runtime.
- **Inline Functions:** Kotlin's `inline` functions (often used in assertion libraries) are expanded at compile time. This means the bytecode for assertions is injected directly into the test method, reducing method call overhead and allowing for features like reified type parameters (e.g., `assertThrows<IllegalArgumentException> { ... }`).
- **Coroutines:** Testing suspending functions requires a coroutine builder. The compiler transforms `suspend` functions into state machines. Test frameworks provide specific builders like `runTest` from `kotlinx-coroutines-test` that skip delays and execute coroutines deterministically on a single thread.
- **Multiplatform:** In Kotlin Multiplatform (KMP), the compiler generates platform-specific test binaries. For JVM, it generates `.class` files; for JS, it generates JavaScript test bundles; for Native, it compiles to standalone executables linked against a test runner.

### Type System Behavior

Kotlin's type system significantly impacts how tests are written:
- **Nullability:** Because Kotlin enforces null safety at compile time, you rarely need to write tests verifying that a function throws a `NullPointerException` when passed a null argument (unless interacting with Java code). The compiler prevents this.
- **Sealed Classes/Interfaces:** Exhaustive `when` statements over sealed hierarchies mean you can confidently test all possible states without worrying about unhandled edge cases.
- **Reified Types:** Testing frameworks leverage `inline` functions with `reified` type parameters to make type checking and casting in tests much cleaner. For example, MockK uses `mockk<MyService>()` instead of `mock(MyService::class.java)`.
- **Internal Visibility:** Kotlin's `internal` modifier restricts visibility to the same module. To test `internal` members, the test source set must be compiled as part of the same module, which Gradle and Maven handle automatically.

### Language Features & Common Workflows

#### 1. Unit Testing with JUnit 5 and Strikt/Truth
JUnit 5 is the standard runner, while assertion libraries like Strikt or Google Truth provide fluent, idiomatic Kotlin APIs.

```kotlin
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.assertThrows

class CalculatorTest {
    private val calculator = Calculator()

    @Test
    fun `addition of two positive numbers returns correct sum`() {
        val result = calculator.add(2, 3)
        assertEquals(5, result, "2 + 3 should equal 5")
    }

    @Test
    fun `division by zero throws exception`() {
        val exception = assertThrows<IllegalArgumentException> {
            calculator.divide(10, 0)
        }
        assertEquals("Cannot divide by zero", exception.message)
    }
}

class Calculator {
    fun add(a: Int, b: Int): Int = a + b
    fun divide(a: Int, b: Int): Int {
        require(b != 0) { "Cannot divide by zero" }
        return a / b
    }
}
```

#### 2. Mocking with MockK
MockK is a Kotlin-first mocking library that fully supports Kotlin features like coroutines, extension functions, and object declarations.

```kotlin
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Assertions.assertEquals

class UserServiceTest {
    // Create a mock of the repository
    private val userRepository = mockk<UserRepository>()
    private val userService = UserService(userRepository)

    @Test
    fun `fetch user returns mapped user data`() = runTest {
        // Arrange: Stub the suspending function
        coEvery { userRepository.getUserById(1) } returns UserEntity(1, "Alice")

        // Act
        val result = userService.getUserProfile(1)

        // Assert
        assertEquals("Alice", result.name)
        
        // Verify the interaction occurred
        coVerify(exactly = 1) { userRepository.getUserById(1) }
    }
}

data class UserEntity(val id: Int, val name: String)
data class UserProfile(val name: String)

interface UserRepository {
    suspend fun getUserById(id: Int): UserEntity?
}

class UserService(private val repository: UserRepository) {
    suspend fun getUserProfile(id: Int): UserProfile {
        val entity = repository.getUserById(id) ?: throw Exception("User not found")
        return UserProfile(entity.name)
    }
}
```

#### 3. Testing Coroutines and Flows with Turbine
Turbine is a small testing library for Kotlin Flows.

```kotlin
import app.cash.turbine.test
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Assertions.assertEquals

class FlowTest {
    
    fun numberFlow(): Flow<Int> = flow {
        emit(1)
        delay(100)
        emit(2)
        delay(100)
        emit(3)
    }

    @Test
    fun `flow emits correct sequence of numbers`() = runTest {
        numberFlow().test {
            assertEquals(1, awaitItem())
            assertEquals(2, awaitItem())
            assertEquals(3, awaitItem())
            awaitComplete()
        }
    }
}
```

#### 4. Property-Based Testing with Kotest
Kotest provides powerful property-based testing, allowing you to define properties that must hold true for a wide range of generated inputs.

```kotlin
import io.kotest.core.spec.style.StringSpec
import io.kotest.property.checkAll
import io.kotest.matchers.shouldBe

class StringPropertiesTest : StringSpec({
    "string reversal should be symmetric" {
        checkAll<String> { str ->
            str.reversed().reversed() shouldBe str
        }
    }
    
    "string concatenation length should equal sum of lengths" {
        checkAll<String, String> { a, b ->
            (a + b).length shouldBe (a.length + b.length)
        }
    }
})
```

### Best Practices & Advanced Techniques

1. **Use Backticks for Test Names:** Kotlin allows spaces and special characters in function names if enclosed in backticks. This makes test names highly readable (e.g., ``fun `when user is unauthenticated then return 401`()``).
2. **Prefer Fakes over Mocks:** While MockK is powerful, over-mocking leads to brittle tests tied to implementation details. For complex dependencies like databases or external APIs, implement a lightweight in-memory "Fake" that adheres to the interface contract.
3. **Test Behavior, Not Implementation:** Assert on the outputs and observable state changes rather than verifying that specific internal methods were called.
4. **Use `runTest` for Coroutines:** Always use `kotlinx-coroutines-test` and its `runTest` builder. It automatically skips `delay()` calls, making tests fast while preserving coroutine semantics.
5. **Inject Dispatchers:** Never hardcode `Dispatchers.IO` or `Dispatchers.Default` in your classes. Inject a `CoroutineDispatcher` or a custom `DispatcherProvider` so you can replace them with a `StandardTestDispatcher` or `UnconfinedTestDispatcher` during testing.

### Common Mistakes & Pitfalls

- **Leaking State Between Tests:** Using Kotlin `object` declarations (singletons) or companion objects to store mutable state can cause tests to interfere with each other. Always reset state in `@BeforeEach` or `@AfterEach`.
- **Ignoring Coroutine Exceptions:** If a coroutine launched inside a test fails, it might not fail the test immediately if it's not properly awaited or if the exception handler swallows it. Ensure all coroutines complete before the test finishes.
- **Overusing `mockk(relaxed = true)`:** Relaxed mocks return default values for all methods. This can hide bugs where a method is called unexpectedly. Prefer strict mocks and explicitly stub required behavior.
- **Testing Private Methods:** Avoid using reflection to test private methods. If a private method is complex enough to require testing, it likely belongs in its own class with public visibility (Extract Class refactoring).

### Real-World Examples

#### Testing a Ktor API Endpoint
Testing an HTTP endpoint using Ktor's `testApplication` engine.

```kotlin
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.routing
import io.ktor.server.testing.testApplication
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Assertions.assertEquals

class HealthCheckApiTest {

    @Test
    fun `health endpoint returns OK`() = testApplication {
        // Setup the application module
        application {
            routing {
                get("/health") {
                    call.respondText("OK")
                }
            }
        }

        // Make a request
        val response = client.get("/health")

        // Assertions
        assertEquals(HttpStatusCode.OK, response.status)
        assertEquals("OK", response.bodyAsText())
    }
}
```

### Non-functional Requirements

- **Performance:** Test suites must be fast to provide immediate feedback. Avoid thread sleeps (`Thread.sleep`); use coroutine virtual time (`runTest`). Run tests in parallel where possible (JUnit 5 supports parallel execution).
- **Scalability:** As the codebase grows, organize tests by feature rather than strictly mirroring the source package structure. Use tags (`@Tag("integration")`) to separate fast unit tests from slow database/network tests.
- **Security:** Ensure that test environments do not use production credentials. Use tools like Testcontainers to spin up isolated, ephemeral databases (e.g., PostgreSQL, Redis) for integration testing without risking data leaks.

### Production Recommendations

- **Continuous Integration (CI):** Integrate your test suite into a CI pipeline (GitHub Actions, GitLab CI, Jenkins). Configure the pipeline to fail if tests fail or if code coverage drops below a defined threshold (using tools like Kover or JaCoCo).
- **Testcontainers:** For integration tests involving databases or message brokers, use Testcontainers. It provides lightweight, throwaway instances of common databases running in Docker containers.
- **Code Coverage:** Use JetBrains Kover, the official Kotlin code coverage tool. It natively understands Kotlin constructs like inline functions and coroutines better than older Java tools.
- **Architecture Fitness Functions:** Use tools like Konsist to write tests that enforce architectural rules (e.g., "classes in the `domain` package must not import classes from the `data` package").

### Official References

- [Kotlin Official Documentation: Testing](https://kotlinlang.org/docs/jvm-test-using-junit.html)
- [Kotlinx Coroutines Testing](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-test/)
- [MockK Documentation](https://mockk.io/)
- [Kotest Framework](https://kotest.io/)
- [Turbine by Cash App](https://github.com/cashapp/turbine)
- [Ktor Testing](https://ktor.io/docs/testing.html)
- [JetBrains Kover](https://github.com/Kotlin/kotlinx-kover)
- [Konsist Architectural Linter](https://docs.konsist.lemonappdev.com/)
