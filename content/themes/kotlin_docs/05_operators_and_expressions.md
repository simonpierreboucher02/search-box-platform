"""# Kotlin
## Operators and Expressions

### Overview & Core Concepts

In Kotlin, **operators** are special symbols or keywords that perform operations on one or more operands. **Expressions** are combinations of values, variables, operators, and function calls that evaluate to a single value. Kotlin provides a rich set of operators, many of which can be overloaded, allowing for intuitive and readable code. Understanding operators and expressions is fundamental to writing any program logic, as they form the building blocks of computations and control flow.

Kotlin's operators are largely similar to those found in Java and C++, but with some key differences and enhancements, particularly regarding null safety and extension functions. The language aims for conciseness and clarity, often allowing operators to be used in a more expressive way than in other languages.

### Terminology

*   **Operator**: A symbol or keyword that performs an operation. Examples include `+` (addition), `=` (assignment), `==` (equality), `&&` (logical AND).
*   **Operand**: The value or variable on which an operator performs its operation. In `a + b`, `a` and `b` are operands.
*   **Expression**: A construct that evaluates to a single value. `5 + 3`, `x > y`, `myFunction()` are all expressions.
*   **Infix Function**: A function marked with the `infix` keyword that can be called using infix notation (without the dot and parentheses). Many operators are syntactic sugar for infix functions.
*   **Operator Overloading**: The ability to redefine the behavior of operators for custom types. In Kotlin, this is achieved by implementing specific member or extension functions with a `operator` modifier.
*   **Unary Operator**: An operator that operates on a single operand (e.g., `!a`, `-b`).
*   **Binary Operator**: An operator that operates on two operands (e.g., `a + b`, `x == y`).
*   **Ternary Operator**: Kotlin does not have a direct ternary operator like `condition ? true_val : false_val`. Instead, `if` as an expression is used.

### Compiler & Runtime Behavior

Kotlin's compiler, K2 (the new frontend for Kotlin), plays a crucial role in how operators and expressions are handled. When Kotlin code is compiled, operators are often translated into method calls. For instance, `a + b` might be compiled into `a.plus(b)` if `a` is an object with an overloaded `plus` operator, or a static `plus` method call for primitive types.

**JVM Backend**: For the JVM, Kotlin expressions are compiled into JVM bytecode. This bytecode is then executed by the Java Virtual Machine. Operator overloading in Kotlin maps directly to method calls, which are standard JVM operations. This ensures efficient execution and seamless interoperability with Java libraries.

**Kotlin/Native Backend**: When targeting native platforms, Kotlin code, including operators and expressions, is compiled directly to machine code using LLVM. This eliminates the need for a VM, resulting in high performance and smaller binaries. Operator overloading is resolved at compile time and translated into appropriate function calls in the generated machine code.

**Kotlin/JS Backend**: For JavaScript targets, Kotlin code is transpiled into JavaScript. Operators and expressions are converted into their JavaScript equivalents. Operator overloading is translated into JavaScript function calls, maintaining the defined behavior in the browser or Node.js environment.

### Type System Behavior

Kotlin's robust type system heavily influences how operators and expressions behave, particularly concerning **nullability** and **type safety**.

*   **Nullability**: Kotlin's null safety features prevent `NullPointerException`s at compile time. Operators that might involve nullable types often require explicit null checks or safe call (`?.`) / non-null assertion (`!!`) operators. For example, `a + b` will not compile if `a` or `b` are nullable types unless they are explicitly handled.

    ```kotlin
    var a: Int? = 10
    var b: Int = 5
    // var sum = a + b // Compile-time error: Operator call corresponds to a dot-qualified call 'a.plus(b)' which is not allowed on a nullable receiver 'a'.
    var sum = (a ?: 0) + b // Safe way to handle nullable 'a'
    println(sum) // Output: 15

    var s: String? = "Hello"
    // println(s.length) // Compile-time error
    println(s?.length) // Safe call, prints 5 or null
    println(s!!.length) // Non-null assertion, throws NPE if s is null
    ```

*   **Subtyping**: Kotlin supports subtyping, where a type `S` is a subtype of `T` if an instance of `S` can be used wherever an instance of `T` is expected. This impacts expressions, especially when dealing with polymorphic types. Operators will resolve to the most specific implementation available based on the static type of the operands.

*   **Type Safety Rules**: Kotlin enforces strict type safety. Implicit type conversions are generally not allowed, preventing common errors. For example, you cannot directly add an `Int` to a `Double` without explicit conversion.

    ```kotlin
    val intValue: Int = 10
    val doubleValue: Double = 20.5
    // val result = intValue + doubleValue // Compile-time error: Type mismatch
    val result = intValue.toDouble() + doubleValue // Explicit conversion
    println(result) // Output: 30.5
    ```

### Language Features & Common Workflows

Kotlin provides a comprehensive set of operators, categorized as follows:

#### 1. Arithmetic Operators

These perform mathematical calculations.

| Operator | Description    | Example      | Result |
| :------- | :------------- | :----------- | :----- |
| `+`      | Addition       | `5 + 3`      | `8`    |
| `-`      | Subtraction    | `10 - 4`     | `6`    |
| `*`      | Multiplication | `2 * 6`      | `12`   |
| `/`      | Division       | `10 / 3`     | `3`    |
| `%`      | Modulus        | `10 % 3`     | `1`    |

```kotlin
fun arithmeticExamples() {
    val a = 10
    val b = 3
    println("a + b = ${a + b}") // 13
    println("a - b = ${a - b}") // 7
    println("a * b = ${a * b}") // 30
    println("a / b = ${a / b}") // 3 (integer division)
    println("a.toDouble() / b = ${a.toDouble() / b}") // 3.333...
    println("a % b = ${a % b}") // 1
}
```

#### 2. Assignment Operators

These are used to assign values to variables.

| Operator | Example      | Equivalent to |
| :------- | :----------- | :------------ |
| `=`      | `x = 5`      | `x = 5`       |
| `+=`     | `x += 3`     | `x = x + 3`   |
| `-=`     | `x -= 2`     | `x = x - 2`   |
| `*=`     | `x *= 4`     | `x = x * 4`   |
| `/=`     | `x /= 2`     | `x = x / 2`   |
| `%=`     | `x %= 3`     | `x = x % 3`   |

```kotlin
fun assignmentExamples() {
    var x = 10
    x += 5 // x is now 15
    println("x after +=: $x")
    x -= 3 // x is now 12
    println("x after -=: $x")
    x *= 2 // x is now 24
    println("x after *=: $x")
    x /= 4 // x is now 6
    println("x after /=: $x")
    x %= 5 // x is now 1
    println("x after %=: $x")
}
```

#### 3. Unary Operators

These operate on a single operand.

| Operator | Description         | Example   | Result |
| :------- | :------------------ | :-------- | :----- |
| `+`      | Unary plus          | `+5`      | `5`    |
| `-`      | Unary minus         | `-10`     | `-10`  |
| `++`     | Increment           | `x++`     | `x + 1`|
| `--`     | Decrement           | `x--`     | `x - 1`|
| `!`      | Logical NOT         | `!true`   | `false`|

```kotlin
fun unaryExamples() {
    var a = 5
    println("Unary plus: ${+a}") // 5
    println("Unary minus: ${-a}") // -5
    println("Prefix increment: ${++a}") // a becomes 6, then 6 is printed
    println("Postfix increment: ${a++}") // 6 is printed, then a becomes 7
    println("a after postfix increment: $a") // 7
    println("Logical NOT: ${!true}") // false
}
```

#### 4. Comparison Operators

These compare two operands and return a `Boolean` result.

| Operator | Description              | Example        | Result |
| :------- | :----------------------- | :------------- | :----- |
| `==`     | Equal to                 | `5 == 5`       | `true` |
| `!=`     | Not equal to             | `10 != 5`      | `true` |
| `<`      | Less than                | `3 < 7`        | `true` |
| `>`      | Greater than             | `8 > 2`        | `true` |
| `<=`     | Less than or equal to    | `5 <= 5`       | `true` |
| `>=`     | Greater than or equal to | `10 >= 9`      | `true` |

```kotlin
fun comparisonExamples() {
    val x = 10
    val y = 20
    println("x == y: ${x == y}") // false
    println("x != y: ${x != y}") // true
    println("x < y: ${x < y}")   // true
    println("x > y: ${x > y}")   // false
    println("x <= 10: ${x <= 10}") // true
    println("y >= 20: ${y >= 20}") // true

    val str1 = "Kotlin"
    val str2 = "kotlin"
    println("str1 == str2: ${str1 == str2}") // false (case-sensitive)
}
```

#### 5. Logical Operators

These combine `Boolean` expressions.

| Operator | Description | Example             | Result |
| :------- | :---------- | :------------------ | :----- |
| `&&`     | Logical AND | `true && false`     | `false`|
| `||`     | Logical OR  | `true || false`     | `true` |
| `!`      | Logical NOT | `!true`             | `false`|

```kotlin
fun logicalExamples() {
    val isAdult = true
    val hasLicense = false
    println("isAdult && hasLicense: ${isAdult && hasLicense}") // false
    println("isAdult || hasLicense: ${isAdult || hasLicense}") // true
    println("!isAdult: ${!isAdult}") // false
}
```

#### 6. Range Operators

Kotlin provides operators for creating and checking ranges.

| Operator | Description       | Example       |
| :------- | :---------------- | :------------ |
| `..`     | Range creation    | `1..5`        |
| `in`     | Check if in range | `x in 1..10`  |
| `!in`    | Check if not in range | `x !in 1..10` |

```kotlin
fun rangeExamples() {
    val number = 7
    val range = 1..10
    println("number in range: ${number in range}") // true
    println("15 !in range: ${15 !in range}") // true

    for (i in 1..3) {
        print("$i ") // 1 2 3
    }
    println()

    for (i in 10 downTo 1 step 2) {
        print("$i ") // 10 8 6 4 2
    }
    println()
}
```

#### 7. Elvis Operator (`?:`)

This operator provides a default value when a nullable expression is `null`.

```kotlin
fun elvisOperatorExample() {
    val name: String? = null
    val defaultName = name ?: "Guest"
    println("Name: $defaultName") // Output: Name: Guest

    val length = name?.length ?: 0
    println("Length: $length") // Output: Length: 0
}
```

#### 8. Safe Call Operator (`?.`)

Used to safely access members of a nullable object, returning `null` if the object is `null`.

```kotlin
fun safeCallOperatorExample() {
    val text: String? = "Kotlin"
    val length1 = text?.length // length1 is 6
    println("Length1: $length1")

    val nullText: String? = null
    val length2 = nullText?.length // length2 is null
    println("Length2: $length2")
}
```

#### 9. Non-null Assertion Operator (`!!`)

Converts any value to a non-nullable type and throws an `NullPointerException` if the value is `null`.

```kotlin
fun nonNullAssertionExample() {
    val nonNullString: String? = "Hello"
    val length = nonNullString!!.length // Safe, nonNullString is not null
    println("Length: $length")

    val nullableString: String? = null
    // val anotherLength = nullableString!!.length // Throws NullPointerException
    // println("Another Length: $anotherLength")
}
```

#### 10. Operator Overloading

Kotlin allows you to overload a predefined set of operators for your own classes by providing member functions or extension functions with the `operator` modifier.

```kotlin
data class Point(val x: Int, val y: Int) {
    operator fun plus(other: Point): Point {
        return Point(x + other.x, y + other.y)
    }

    operator fun unaryMinus(): Point {
        return Point(-x, -y)
    }

    operator fun compareTo(other: Point): Int {
        val thisMagnitude = x * x + y * y
        val otherMagnitude = other.x * other.x + other.y * other.y
        return thisMagnitude.compareTo(otherMagnitude)
    }
}

fun operatorOverloadingExample() {
    val p1 = Point(1, 2)
    val p2 = Point(3, 4)

    val p3 = p1 + p2 // Calls p1.plus(p2)
    println("p1 + p2 = $p3") // Output: Point(x=4, y=6)

    val p4 = -p1 // Calls p1.unaryMinus()
    println("-p1 = $p4") // Output: Point(x=-1, y=-2)

    println("p1 < p2: ${p1 < p2}") // Calls p1.compareTo(p2) < 0
}
```

### Best Practices & Advanced Techniques

*   **Use `if` as an expression**: Instead of the ternary operator, leverage `if` as an expression for concise conditional assignments.

    ```kotlin
    val max = if (a > b) a else b
    ```

*   **Leverage `when` as an expression**: For more complex conditional logic, `when` as an expression is powerful and readable.

    ```kotlin
    val result = when (x) {
        1 -> "One"
        2 -> "Two"
        else -> "Other"
    }
    ```

*   **Operator Overloading Judiciously**: While powerful, don't overuse operator overloading. Only overload operators when it significantly improves readability and aligns with the conventional meaning of the operator. Avoid surprising behavior.

*   **Extension Functions for Operators**: Use extension functions to overload operators for types you don't own, promoting cleaner code without modifying original classes.

*   **Prefer Safe Calls (`?.`) and Elvis (`?:`)**: These are idiomatic Kotlin for handling nullability, leading to more robust and readable code than `!!`.

*   **Use `in` for Range Checks**: For checking if a value falls within a range, `in` is more expressive than manual comparisons.

*   **Destructuring Declarations**: While not strictly an operator, destructuring declarations (`val (x, y) = point`) are often used with data classes and can make expressions more concise.

### Common Mistakes & Pitfalls

*   **Ignoring Nullability**: Forgetting to handle nullable types with operators can lead to compile-time errors or runtime `NullPointerException`s if `!!` is misused.
*   **Misunderstanding Integer Division**: In Kotlin (like Java), dividing two integers results in an integer, truncating any decimal part. Explicitly convert to `Double` or `Float` for floating-point division.
*   **Overusing `!!`**: The non-null assertion operator (`!!`) should be used sparingly, only when you are absolutely certain a value is not null. Overuse indicates a potential design flaw or a lack of proper null handling.
*   **Confusing `==` with Reference Equality**: For primitive types, `==` checks value equality. For objects, `==` is translated to a call to `equals()`. To check for reference equality, use `===`.

    ```kotlin
    val list1 = listOf(1, 2, 3)
    val list2 = listOf(1, 2, 3)
    println("list1 == list2: ${list1 == list2}") // true (calls equals())
    println("list1 === list2: ${list1 === list2}") // false (different references)
    ```

*   **Incorrect Operator Precedence**: While Kotlin's operator precedence is generally intuitive, complex expressions might require parentheses to ensure the desired order of operations.

### Real-World Examples

#### Example 1: Custom Money Class with Operator Overloading

```kotlin
import java.math.BigDecimal

data class Money(val amount: BigDecimal, val currency: String) {
    init {
        require(amount >= BigDecimal.ZERO) { "Amount cannot be negative" }
        require(currency.isNotBlank()) { "Currency cannot be blank" }
    }

    operator fun plus(other: Money): Money {
        require(currency == other.currency) { "Cannot add different currencies" }
        return Money(amount.add(other.amount), currency)
    }

    operator fun minus(other: Money): Money {
        require(currency == other.currency) { "Cannot subtract different currencies" }
        return Money(amount.subtract(other.amount), currency)
    }

    operator fun times(multiplier: BigDecimal): Money {
        return Money(amount.multiply(multiplier), currency)
    }

    operator fun div(divisor: BigDecimal): Money {
        require(divisor != BigDecimal.ZERO) { "Cannot divide by zero" }
        return Money(amount.divide(divisor, BigDecimal.ROUND_HALF_UP), currency)
    }

    operator fun compareTo(other: Money): Int {
        require(currency == other.currency) { "Cannot compare different currencies" }
        return amount.compareTo(other.amount)
    }

    override fun toString(): String = "$currency ${amount.toPlainString()}"
}

fun moneyOperations() {
    val salary = Money(BigDecimal("5000.00"), "USD")
    val bonus = Money(BigDecimal("1000.50"), "USD")
    val expenses = Money(BigDecimal("2500.75"), "USD")

    val totalIncome = salary + bonus
    println("Total Income: $totalIncome") // USD 6000.50

    val netIncome = totalIncome - expenses
    println("Net Income: $netIncome") // USD 3499.75

    val halfSalary = salary / BigDecimal("2")
    println("Half Salary: $halfSalary") // USD 2500.00

    val doubleBonus = bonus * BigDecimal("2")
    println("Double Bonus: $doubleBonus") // USD 2001.00

    println("Is salary greater than expenses? ${salary > expenses}") // true
}
```

#### Example 2: Custom Date Range with `contains` Operator

```kotlin
import java.time.LocalDate

data class DateRange(val start: LocalDate, val end: LocalDate) : Iterable<LocalDate> {
    init {
        require(start <= end) { "Start date must be before or equal to end date" }
    }

    operator fun contains(date: LocalDate): Boolean {
        return date >= start && date <= end
    }

    override fun iterator(): Iterator<LocalDate> = object : Iterator<LocalDate> {
        var current = start
        override fun hasNext(): Boolean = current <= end
        override fun next(): LocalDate {
            if (!hasNext()) throw NoSuchElementException()
            val result = current
            current = current.plusDays(1)
            return result
        }
    }
}

fun dateRangeExample() {
    val holidaySeason = DateRange(LocalDate.of(2026, 12, 20), LocalDate.of(2027, 1, 5))
    val christmas = LocalDate.of(2026, 12, 25)
    val newYear = LocalDate.of(2027, 1, 1)
    val randomDay = LocalDate.of(2026, 11, 15)

    println("Is Christmas in holiday season? ${christmas in holidaySeason}") // true
    println("Is New Year in holiday season? ${newYear in holidaySeason}") // true
    println("Is random day in holiday season? ${randomDay in holidaySeason}") // false

    println("Days in holiday season:")
    for (date in holidaySeason) {
        print("$date ")
    }
    println()
}
```

### Non-functional Requirements

*   **Performance**: Kotlin operators are generally highly optimized. For primitive types, they compile down to direct CPU instructions. For overloaded operators on custom types, performance depends on the underlying implementation of the `operator` functions. Using `BigDecimal` for financial calculations, as shown in the example, is crucial for precision, though it comes with a slight performance overhead compared to primitive `Double`.
*   **Security**: Operator overloading, if not done carefully, can introduce subtle bugs or vulnerabilities by altering expected behavior. Always ensure overloaded operators behave intuitively and consistently with their mathematical or logical counterparts. Null safety features inherently improve security by reducing `NullPointerException` vulnerabilities.
*   **Scalability**: The use of operators and expressions does not directly impact scalability in terms of distributed systems. However, well-structured and readable expressions contribute to maintainable code, which is essential for large-scale projects. Efficient use of operators (e.g., avoiding unnecessary object allocations in overloaded operators) can contribute to overall application performance, which indirectly supports scalability.

### Production Recommendations

*   **Consistency in Operator Overloading**: If you overload operators for custom types, ensure their behavior is consistent and follows mathematical or logical conventions. Document any non-standard behavior.
*   **Code Review Focus**: Pay close attention to operator usage during code reviews, especially with nullable types and custom operator overloads, to catch potential issues early.
*   **Leverage Standard Library**: Before implementing custom operator logic, check if the Kotlin standard library or existing third-party libraries provide suitable solutions. For example, `BigDecimal` for financial operations already provides robust arithmetic.
*   **Immutable Data Structures**: When designing classes that use operators, prefer immutable data structures (like `data class` with `val` properties) to avoid side effects and make reasoning about expressions easier.
*   **Testing Operator Overloads**: Thoroughly test any custom operator overloads to ensure they behave as expected under various conditions, including edge cases and null inputs.

### Official References

*   **Kotlin Documentation - Operators**: [https://kotlinlang.org/docs/operator-overloading.html](https://kotlinlang.org/docs/operator-overloading.html)
*   **Kotlin Documentation - Expressions**: [https://kotlinlang.org/docs/basic-syntax.html#expressions](https://kotlinlang.org/docs/basic-syntax.html#expressions)
*   **Kotlin Documentation - Null Safety**: [https://kotlinlang.org/docs/null-safety.html](https://kotlinlang.org/docs/null-safety.html)
*   **Kotlin Documentation - Control Flow**: [https://kotlinlang.org/docs/control-flow.html](https://kotlinlang.org/docs/control-flow.html)
*   **Kotlin Documentation - Type Checks and Casts**: [https://kotlinlang.org/docs/typecasts.html](https://kotlinlang.org/docs/typecasts.html)
"""
