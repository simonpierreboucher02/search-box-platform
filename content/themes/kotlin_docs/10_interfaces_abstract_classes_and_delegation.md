# Kotlin
## Interfaces, Abstract Classes, and Delegation

### Overview & Core Concepts
In Kotlin, **Interfaces**, **Abstract Classes**, and **Delegation** form the backbone of object-oriented design, polymorphism, and code reuse. They allow developers to define contracts, share common behavior, and compose objects flexibly without the rigid constraints of traditional inheritance. 

- **Interfaces** define contracts that classes must fulfill. Unlike Java 8 interfaces, Kotlin interfaces can contain property declarations and default method implementations, but they cannot store state (they have no backing fields).
- **Abstract Classes** are classes that cannot be instantiated directly. They can contain both abstract members (without implementation) and concrete members (with implementation and state). They serve as a base for closely related classes.
- **Delegation** is a design pattern natively supported by Kotlin through the `by` keyword. It provides a powerful alternative to implementation inheritance, allowing an object to delegate the implementation of an interface to another object, promoting composition over inheritance.

### Terminology
- **Interface**: A blueprint of a class that can contain abstract methods, default implementations, and abstract properties.
- **Abstract Class**: A class declared with the `abstract` keyword that cannot be instantiated and is meant to be subclassed.
- **Delegation**: A mechanism where an object handles a request by delegating it to a second object (the delegate).
- **Property Delegation**: Delegating the getter/setter logic of a property to a separate object (e.g., `lazy`, `observable`).
- **Class Delegation**: Delegating the implementation of an interface to a specified object using the `by` keyword.
- **Multiple Inheritance**: Kotlin supports multiple inheritance of interfaces but restricts classes to single inheritance (a class can extend only one superclass).

### Compiler & Runtime Behavior
Under the hood, the Kotlin compiler (K2) translates these constructs into JVM bytecode (or native/JS equivalents):
- **Interfaces**: Compiled to Java interfaces. Default method implementations are compiled as static methods in a synthetic nested class (e.g., `DefaultImpls` in Kotlin 1.3 and earlier) or directly as Java 8 default methods if the JVM target is 1.8+. Properties in interfaces are compiled into getter (and setter) methods.
- **Abstract Classes**: Compiled directly to Java abstract classes. State (backing fields) is initialized in the constructor.
- **Class Delegation**: The compiler generates boilerplate code for class delegation. When you use `class MyClass(delegate: MyInterface) : MyInterface by delegate`, the compiler generates all the methods of `MyInterface` in `MyClass`, and each method simply calls the corresponding method on the `delegate` instance. This happens at compile time, resulting in zero runtime reflection overhead.

### Type System Behavior
- **Nullability**: Interfaces and abstract classes can define nullable or non-nullable return types and properties. Subclasses must adhere to the nullability contract (e.g., overriding a non-null return type with a non-null type, though overriding a nullable type with a non-null type is allowed due to covariance).
- **Subtyping**: A class implementing an interface or extending an abstract class becomes a subtype of that interface/class. Kotlin enforces the `override` keyword to prevent accidental shadowing of supertype members.
- **Type Safety**: The compiler ensures that all abstract members are implemented before a concrete class can be instantiated. In cases of multiple interface inheritance where multiple interfaces define the same method, the compiler forces the subclass to override the method and explicitly resolve the conflict using `super<InterfaceName>.method()`.

### Language Features & Common Workflows

#### Interfaces
Interfaces can contain abstract methods, default implementations, and properties. Properties in interfaces cannot have backing fields, so they must either be abstract or provide custom accessors.

```kotlin
interface Vehicle {
    val maxSpeed: Int // Abstract property
    val type: String
        get() = "Generic Vehicle" // Property with a default getter (no backing field)

    fun startEngine() // Abstract method
    
    fun stopEngine() { // Method with default implementation
        println("Engine stopped.")
    }
}

class Car(override val maxSpeed: Int) : Vehicle {
    override fun startEngine() {
        println("Car engine started. Max speed: $maxSpeed km/h")
    }
}
```

#### Abstract Classes
Abstract classes can hold state (backing fields) and initialization logic. They are ideal when you have a strong "is-a" relationship and shared state.

```kotlin
abstract class Animal(val name: String) {
    init {
        println("Initializing Animal: $name")
    }

    abstract fun makeSound()

    fun sleep() {
        println("$name is sleeping.")
    }
}

class Dog(name: String) : Animal(name) {
    override fun makeSound() {
        println("Woof!")
    }
}
```

#### Class Delegation
Kotlin natively supports the Delegation pattern, making it trivial to implement the Decorator pattern or favor composition over inheritance.

```kotlin
interface Printer {
    fun printDocument(document: String)
}

class LaserPrinter : Printer {
    override fun printDocument(document: String) {
        println("Laser printing: $document")
    }
}

// Office delegates the Printer interface to the provided printer instance
class Office(printer: Printer) : Printer by printer

fun main() {
    val laserPrinter = LaserPrinter()
    val office = Office(laserPrinter)
    office.printDocument("Annual Report") // Delegates to LaserPrinter
}
```

### Best Practices & Advanced Techniques
- **Favor Composition over Inheritance**: Use class delegation (`by`) instead of extending base classes when you need to reuse behavior. This avoids the fragile base class problem and keeps classes decoupled.
- **Use Interfaces for Contracts**: Define capabilities using interfaces (e.g., `Runnable`, `Serializable`). Use abstract classes only when you need to share state or initialization logic among closely related classes.
- **Sealed Interfaces/Classes**: Use `sealed interface` or `sealed class` when you have a restricted class hierarchy. This allows the compiler to perform exhaustive checks in `when` expressions, making your code safer and more predictable.
- **Avoid State in Interfaces**: Although interfaces can have properties with getters, they cannot have backing fields. Avoid complex logic in interface property getters, as it can lead to unexpected performance hits if the getter is called frequently.

### Common Mistakes & Pitfalls
- **Diamond Problem Resolution**: When implementing multiple interfaces with the same default method, developers often forget to explicitly call the desired super implementation, leading to compiler errors.
  ```kotlin
  interface A { fun foo() { println("A") } }
  interface B { fun foo() { println("B") } }
  class C : A, B {
      override fun foo() {
          super<A>.foo() // Explicitly resolve conflict
          super<B>.foo()
      }
  }
  ```
- **Leaking `this` in Abstract Class Constructors**: Calling an abstract method or an open property inside the `init` block of an abstract class can lead to runtime exceptions or unexpected behavior (`NullPointerException`), as the subclass might not be fully initialized yet.
- **Overusing Abstract Classes**: Defaulting to abstract classes instead of interfaces limits flexibility, as Kotlin classes can only extend one superclass. Always prefer interfaces unless state sharing is strictly required.

### Real-World Examples

#### Production-Grade Repository Pattern with Delegation
Delegation is extremely useful for adding caching or logging layers without modifying the core implementation.

```kotlin
data class User(val id: String, val name: String)

interface UserRepository {
    fun getUser(id: String): User
    fun saveUser(user: User)
}

class NetworkUserRepository : UserRepository {
    override fun getUser(id: String): User {
        println("Fetching from network...")
        return User(id, "Network User")
    }
    
    override fun saveUser(user: User) {
        println("Saving to network...")
    }
}

class CachedUserRepository(
    private val networkRepo: UserRepository,
    private val cache: MutableMap<String, User> = mutableMapOf()
) : UserRepository by networkRepo {
    
    override fun getUser(id: String): User {
        return cache[id] ?: networkRepo.getUser(id).also { 
            println("Caching user...")
            cache[id] = it 
        }
    }
    // saveUser is automatically delegated to networkRepo
}
```

### Non-functional Requirements
- **Performance**: Interface method dispatch is slightly slower than direct method calls due to `invokeinterface` bytecode instructions. However, the JVM's JIT compiler heavily optimizes this (e.g., via inline caching). Class delegation generates direct method calls to the delegate, avoiding reflection overhead and maintaining high performance.
- **Scalability**: Using interfaces and delegation makes the codebase highly modular and testable. It allows easy swapping of implementations (e.g., mocking in unit tests), which is crucial for scaling large codebases.
- **Security**: Exposing interfaces rather than concrete classes hides implementation details, reducing the attack surface and preventing unauthorized access to internal state.

### Production Recommendations
- **Dependency Injection (DI)**: Always inject interfaces rather than concrete classes. Frameworks like Dagger, Hilt, or Koin rely heavily on interfaces to provide mock implementations during testing and manage lifecycles effectively.
- **Decorator Pattern via Delegation**: Use Kotlin's native delegation to implement the Decorator pattern cleanly. It allows adding behavior to individual objects dynamically without affecting other objects from the same class.
- **API Design**: When designing libraries, expose `sealed interfaces` for return types where the exhaustive set of outcomes is known (e.g., `Result.Success`, `Result.Error`). This forces consumers of your API to handle all possible cases.

### Official References
- [Kotlin Interfaces](https://kotlinlang.org/docs/interfaces.html)
- [Kotlin Abstract Classes](https://kotlinlang.org/docs/classes.html#abstract-classes)
- [Kotlin Delegation](https://kotlinlang.org/docs/delegation.html)
- [Kotlin Delegated Properties](https://kotlinlang.org/docs/delegated-properties.html)
