# Ruby
## 5. Data Types and Core Classes

## 1. Overview & Introduction

Ruby, a dynamically typed, object-oriented programming language, treats virtually every entity as an object. This fundamental design principle means that even seemingly primitive values, such as numbers and booleans, are instances of classes, possessing their own methods and behaviors. A profound understanding of Ruby's data types and its core class hierarchy is indispensable for any developer aiming to write robust, efficient, and maintainable applications. This document serves as an exhaustive reference, meticulously detailing the intricacies of how Ruby handles data, from basic types to advanced object model internals, catering to the needs of senior developers and backend architects seeking production-grade insights.

## 2. Core Concepts & Terminology

To navigate Ruby's data landscape effectively, a clear grasp of its core concepts and terminology is essential. This section delineates the foundational elements that constitute Ruby's object model.

**Objects** are the fundamental building blocks in Ruby, representing instances of classes. Each object encapsulates data (instance variables) and behavior (methods). For example, the number `5` is an object of the `Integer` class, and the string "hello" is an object of the `String` class. The unique identity of each object can be observed using the `object_id` method [3].

**Classes** in Ruby are blueprints for creating objects. They define the structure (instance variables) and behavior (instance methods) that their instances will possess. Crucially, in Ruby, classes themselves are also objects, instances of the `Class` class. This recursive nature is a cornerstone of Ruby's object model. For instance, `Integer.class` returns `Class`, and `Class.class` also returns `Class`.

**Modules** are collections of methods and constants. Unlike classes, modules cannot be instantiated and do not participate in the inheritance hierarchy in the same way. Their primary purpose is to provide **mixins**, a mechanism for sharing functionality between classes without resorting to multiple inheritance, thereby promoting code reuse and preventing the complexities associated with deep inheritance chains. Modules can be `included` into classes to make their instance methods available, or `extended` to make their methods available as class methods.

Ruby provides a set of **basic data types** that are fundamental to programming. These include various numeric types, boolean values, textual data, and collection types. Each of these corresponds to a specific **core class** within Ruby's standard library. The following table summarizes these basic data types and their corresponding core classes:

| Data Type          | Description                                                                 | Core Class      | Example                               | Mutability                     |
| :----------------- | :-------------------------------------------------------------------------- | :-------------- | :------------------------------------ | :----------------------------- |
| **Numbers**        | Represents numerical values, including integers and floating-point numbers. | `Integer`, `Float`, `Rational`, `Complex` | `42`, `3.14`, `2/3r`, `Complex(1,2)` | Immutable                      |
| **Booleans**       | Represents truth values: `true` or `false`.                                 | `TrueClass`, `FalseClass`, `NilClass` | `true`, `false`, `nil`                | Immutable                      |
| **Strings**        | Sequences of characters, used for textual data.                             | `String`        | `"Hello, Ruby!"`, `\'World\'`           | Mutable (with caveats in Ruby 3.4+) |
| **Symbols**        | Lightweight, immutable identifiers.                                         | `Symbol`        | `:name`, `:status`                    | Immutable                      |
| **Arrays**         | Ordered, integer-indexed collections of objects.                            | `Array`         | `[1, 2, 3]`, `[\'a\', \'b\']`             | Mutable                        |
| **Hashes**         | Collections of key-value pairs, similar to dictionaries.                    | `Hash`          | `{ name: \'Alice\', age: 30 }`          | Mutable                        |

A crucial distinction in Ruby is between **immutability and mutability**. An **immutable** object cannot be changed after it is created. Any operation that appears to modify an immutable object actually returns a new object with the desired changes. **Mutable** objects, conversely, can be modified in place. Understanding this distinction is vital for preventing unexpected side effects and writing predictable code. For instance, numbers and symbols are immutable, while arrays and hashes are mutable. Strings, while generally mutable, have introduced concepts like **chilled strings** in Ruby 3.4 to encourage more conscious mutation practices [2].

## 3. Runtime Behavior & Ruby Object Model Internals

Ruby's runtime environment is characterized by its dynamic nature and a sophisticated object model that underpins every operation. Understanding these internals is key to mastering Ruby and writing high-performance, idiomatic code.

### 3.1. Everything is an Object

The most defining characteristic of Ruby is that **everything is an object**. This is not merely a philosophical statement but a practical reality reflected in the language's design. Every value, from a simple integer to a complex class definition, is an instance of a class and can respond to methods. This can be demonstrated by calling methods like `object_id` (which returns a unique identifier for an object) and `class` (which returns the object's class) on any entity:

```ruby
puts 1.object_id         # => An integer representing the object's unique ID
puts "hello".object_id    # => Another unique integer ID
puts [1, 2, 3].object_id # => Yet another unique integer ID

puts 1.class             # => Integer
puts "hello".class        # => String
puts [1, 2, 3].class     # => Array
puts Integer.class       # => Class
puts Class.class         # => Class
```

This uniformity simplifies the language, as developers interact with a consistent object interface, regardless of the data type.

### 3.2. Class Hierarchy

Ruby's class hierarchy is rooted in `BasicObject`, which is the simplest class in Ruby, containing a minimal set of methods. All other classes, either directly or indirectly, inherit from `Object`, which in turn inherits from `BasicObject`. `Object` is the default root of most Ruby objects and mixes in the `Kernel` module, making many built-in functions globally accessible [4]. This hierarchical structure dictates how methods are inherited and shared across different types.

```mermaid
graph TD
    BasicObject --> Object
    Object --> Class
    Object --> Module
    Object --> Integer
    Object --> Float
    Object --> String
    Object --> Symbol
    Object --> Array
    Object --> Hash
    Object --> TrueClass
    Object --> FalseClass
    Object --> NilClass
```

### 3.3. Singleton Classes (Eigenclasses)

Every object in Ruby has its own anonymous, invisible class called a **singleton class** (also known as an eigenclass or metaclass). This class is where methods defined specifically for that single object reside. When you define a method directly on an object, Ruby adds that method to the object's singleton class. This mechanism enables Ruby's powerful metaprogramming capabilities, allowing developers to add methods to individual objects without affecting other instances of the same class.

```ruby
class MyClass
  def instance_method
    "This is an instance method."
  end
end

obj1 = MyClass.new
obj2 = MyClass.new

def obj1.singleton_method
  "This is a singleton method for obj1."
end

puts obj1.singleton_method # => This is a singleton method for obj1.
# puts obj2.singleton_method # => NoMethodError: undefined method `singleton_method` for #<MyClass:0x...>

puts obj1.singleton_class # => #<Class:#<MyClass:0x...>>
puts obj2.singleton_class # => #<Class:#<MyClass:0x...>>
```

### 3.4. Method Lookup Path (Method Resolution Order)

When a method is called on an object, Ruby follows a specific **method lookup path** to find the appropriate method definition. This path is crucial for understanding inheritance, mixins, and metaprogramming. The lookup order is generally:

1.  The object's singleton class.
2.  The class of the object.
3.  Any modules included in the object's class (in reverse order of inclusion).
4.  The superclass of the object's class.
5.  Any modules included in the superclass.
6.  Up the inheritance chain to `Object`, then `BasicObject`.

This dynamic lookup process allows for flexible method overriding and extension, but also requires careful consideration to avoid unexpected behavior [3].

### 3.5. Mixins

Ruby employs **mixins** as its primary mechanism for code reuse and extending class functionality without the complexities of multiple inheritance. Modules, when `included` into a class, effectively insert their instance methods into the class's method lookup chain, just above the class itself. When a module is `extended` into a class, its methods become class methods of the extending class. This approach promotes a cleaner design by separating concerns and allowing classes to compose behavior from multiple sources.

```ruby
module Greetable
  def greet
    "Hello from Greetable!"
  end
end

class Person
  include Greetable
  def initialize(name)
    @name = name
  end
end

class Robot
  extend Greetable
end

person = Person.new("Alice")
puts person.greet # => Hello from Greetable!

puts Robot.greet # => Hello from Greetable!
# puts Robot.new.greet # => NoMethodError: undefined method `greet` for #<Robot:0x...>
```

### 3.6. Garbage Collection

Ruby utilizes an automatic **garbage collection** (GC) mechanism to manage memory, freeing developers from manual memory allocation and deallocation. The GC identifies and reclaims memory occupied by objects that are no longer reachable by the program. Ruby 3.4 introduces **Modular GC**, allowing alternative garbage collector implementations to be dynamically loaded at runtime. This advancement opens doors for experimentation with high-performance GCs and offers greater flexibility in memory management strategies, particularly for resource-intensive applications [1].

## 4. Language Features (with detailed, real-world code examples using Ruby 3.4+ syntax)

This section will provide an in-depth exploration of Ruby's fundamental data types, accompanied by practical, real-world code examples that leverage Ruby 3.4+ syntax and features. Each data type will be examined for its characteristics, common operations, and specific use cases.

### 4.1. Numbers

Ruby offers a rich set of numeric types, including `Integer`, `Float`, `Rational`, and `Complex`. Historically, `Integer` was subdivided into `Fixnum` and `Bignum`, but these distinctions are now largely internal, with all integers being instances of `Integer`. This subsection will demonstrate arithmetic operations, type conversions, and the handling of large numbers.

```ruby
# Ruby 3.4+ Integer example
# Large integer handling
large_number = 123_456_789_012_345_678_901_234_567_890
puts "Large Number: #{large_number}"
puts "Type: #{large_number.class}"

# Float precision
pi = 3.1415926535
puts "PI: #{pi}"
puts "Type: #{pi.class}"

# Rational numbers
rational_num = 2.to_r + 1.to_r/2
puts "Rational Number: #{rational_num}"
puts "Type: #{rational_num.class}"

# Complex numbers
complex_num = Complex(1, 2)
puts "Complex Number: #{complex_num}"
puts "Type: #{complex_num.class}"
```

### 4.2. Booleans

Ruby's boolean system is based on `true`, `false`, and `nil`. Unlike some other languages, only `false` and `nil` are considered falsy; all other objects, including `0` and empty strings, are truthy. This section will elaborate on truthiness and falsiness, and the `TrueClass`, `FalseClass`, and `NilClass`.

```ruby
# Ruby 3.4+ Boolean example

# Truthiness and Falsiness
if "hello"
  puts "'hello' is truthy"
end

if 0
  puts "0 is truthy"
end

unless nil
  puts "nil is falsy"
end

unless false
  puts "false is falsy"
end

# Class of true, false, nil
puts "true class: #{true.class}"
puts "false class: #{false.class}"
puts "nil class: #{nil.class}"
```

### 4.3. Strings

The `String` class is fundamental for handling textual data. This subsection will cover string literals (single vs. double quotes), string interpolation, and various string manipulation methods. Special attention will be given to **chilled strings** introduced in Ruby 3.4, and the implications of `frozen_string_literal`.

```ruby
# Ruby 3.4+ String example

# String interpolation
name = "World"
puts "Hello, #{name}!"

# String manipulation
message = "ruby programming"
puts message.capitalize
puts message.gsub("ruby", "Ruby")

# Chilled strings (Ruby 3.4+)
# By default, string literals are 'chilled' and warn on mutation
s = "foo"
s << "bar" # This will emit a deprecation warning in Ruby 3.4+ if -W:deprecated is enabled

# To explicitly make a string mutable without warning:
s_mutable = +"another foo" # Using unary + operator
s_mutable << "bar"
puts s_mutable

s_dup = "yet another foo".dup # Using dup method
s_dup << "bar"
puts s_dup

# frozen_string_literal: true
# This comment at the top of a file makes all string literals frozen
# # frozen_string_literal: true
# frozen_s = "frozen string"
# frozen_s << " will raise an error" # This would raise a FrozenError
```

### 4.4. Symbols

Symbols are lightweight, immutable identifiers often used as hash keys or to represent method names. This section will explain their efficiency and common use cases compared to strings.

```ruby
# Ruby 3.4+ Symbol example

# Symbols as hash keys
options = { :name => "Alice", :age => 30 }
puts options[:name]

# Modern hash syntax with symbols
modern_options = { name: "Bob", city: "New York" }
puts modern_options[:city]

# Object ID comparison (demonstrates immutability and uniqueness)
puts ":name.object_id: #{:name.object_id}"
puts ":name.object_id: #{:name.object_id}"
puts "'name'.object_id: #{'name'.object_id}"
puts "'name'.object_id: #{'name'.object_id}"
```

### 4.5. Arrays

Arrays are ordered, integer-indexed collections of any object. This subsection will cover array creation, access, iteration, and common manipulation methods.

```ruby
# Ruby 3.4+ Array example

# Array creation and access
my_array = [1, "hello", :symbol, 3.14]
puts "First element: #{my_array[0]}"
puts "Last element: #{my_array[-1]}"

# Iteration
my_array.each do |element|
  puts "Array element: #{element}"
end

# Array manipulation
my_array << "new element"
puts "Array after append: #{my_array}"
puts "Array size: #{my_array.size}"
```

### 4.6. Hashes

Hashes are dictionary-like collections of key-value pairs, where keys can be any object (though symbols are common) and values can also be any object. This section will detail hash creation, access, and manipulation.

```ruby
# Ruby 3.4+ Hash example

# Hash creation
my_hash = { "name" => "Charlie", "age" => 25, :city => "London" }
puts "Name: #{my_hash["name"]}"
puts "City: #{my_hash[:city]}"

# Iteration
my_hash.each do |key, value|
  puts "#{key}: #{value}"
end

# Adding/modifying elements
my_hash["occupation"] = "Engineer"
puts "Hash after adding: #{my_hash}"

# Hash rendering changes in Ruby 3.4
# Symbol keys are displayed using modern syntax
# Other keys have spaces around =>
puts "Hash rendering: #{my_hash}"
```

### 4.7. `it` block parameter (Ruby 3.4+)

Ruby 3.4 introduces `it` as a default block parameter, simplifying one-line blocks where the parameter is implicitly understood. This provides a more concise syntax similar to `_1` but with improved readability for simple cases [1, 2].

```ruby
# Ruby 3.4+ 'it' block parameter example
# Note: This example requires Ruby 3.4.0 or later to run correctly.
# The current sandbox environment has Ruby 3.0.2, so this code will raise a NameError.

# Using 'it' with map
numbers = [1, 2, 3]
squared_numbers = numbers.map { it * it }
puts "Squared numbers: #{squared_numbers}"

# Using 'it' with then for chaining operations
def process_data(data)
  data.then { it.to_s }
      .then { it.upcase }
      .then { "Processed: #{it}" }
end

puts process_data(123)
```

### 4.8. Prism as default parser (Ruby 3.4+)

Ruby 3.4 adopts **Prism** as its default parser, replacing the traditional `parse.y`. While primarily an internal improvement, this change enhances error tolerance and maintainability, benefiting tooling and future language evolution. Developers should be aware of this foundational change, though direct interaction with the parser is rare for application development [1, 2].

## 5. Common Workflows & Best Practices

Effective Ruby development hinges on understanding and applying best practices related to data types and core classes. This section outlines common workflows and recommended approaches.

*   **Choosing the Right Data Type**: Select the most appropriate data type for the task at hand. For example, use `Integer` for whole numbers, `Float` for decimal numbers, `Symbol` for immutable identifiers, and `String` for mutable text. Using the correct type optimizes memory usage and performance, and improves code clarity.

*   **Effective Use of Symbols**: Leverage symbols (`:symbol`) for hash keys, method names, and other immutable identifiers. Symbols are more memory-efficient and faster to compare than strings because each symbol is stored only once in memory. This is particularly beneficial in large applications or when dealing with many unique identifiers.

*   **Immutability Considerations**: Be mindful of object mutability. For strings, Ruby 3.4's **chilled strings** introduce a warning when mutating literal strings, encouraging explicit intent. Use `String#dup` or the unary `+` operator (`+"string"`) to create mutable copies when modification is intended. For constants or data that should never change, use `Object#freeze` to make objects immutable, preventing accidental modification and enhancing thread safety.

*   **Efficient Array and Hash Manipulation**: Utilize the rich set of methods provided by the `Array` and `Hash` classes for efficient data manipulation. Understand the performance characteristics of various operations (e.g., `Array#push` vs. `Array#unshift`, `Hash#[]` vs. `Hash#fetch`). For large collections, consider methods that avoid creating intermediate arrays or hashes where possible.

*   **Leveraging Core Class Methods**: Familiarize yourself with the extensive methods available in Ruby's core classes. These methods are highly optimized and provide idiomatic ways to perform common tasks, often leading to more concise and readable code than custom implementations.

*   **Writing Idiomatic Ruby Code**: Adhere to Ruby's conventions and style guides (e.g., the Ruby Style Guide). This includes using appropriate naming conventions, leveraging block-based iterators, and favoring Ruby's expressive syntax. Idiomatic code is easier to read, understand, and maintain for other Ruby developers.

## 6. Common Mistakes, Pitfalls & Anti-patterns

Even experienced developers can encounter issues related to Ruby's data types and object model. Awareness of common mistakes and anti-patterns can help prevent subtle bugs and improve code quality.

*   **Confusing Truthiness and Falsiness**: A frequent pitfall is misunderstanding Ruby's truthiness rules. Only `false` and `nil` are falsy. All other objects, including `0`, empty strings (`""`), and empty arrays (`[]`), are truthy. This can lead to incorrect conditional logic if not properly accounted for [5].

    ```ruby
    # Common mistake: assuming 0 or empty string are falsy
    if 0
      puts "This will print, as 0 is truthy in Ruby."
    end

    if ""
      puts "This will also print, as an empty string is truthy."
    end

    # Correct way to check for emptiness or specific values
    my_string = ""
    if my_string.empty?
      puts "String is empty."
    end

    my_number = 0
    if my_number == 0
      puts "Number is zero."
    end
    ```

*   **Modifying Frozen or Chilled Strings Without Explicit Intent**: Prior to Ruby 3.4, attempting to modify a string literal that was implicitly frozen (e.g., due to `frozen_string_literal: true` comment) would raise a `FrozenError`. With Ruby 3.4's **chilled strings**, mutating a literal string without explicit intent (e.g., using `dup` or unary `+`) will emit a deprecation warning. Ignoring these warnings can lead to unexpected behavior or errors in future Ruby versions [2].

*   **Inefficient Use of Mutable Data Structures**: Modifying mutable objects (like arrays and hashes) in place can lead to unintended side effects, especially when objects are shared across different parts of a program or in concurrent environments. Always consider whether a copy (`dup` or `clone`) is necessary before modifying an object that might be referenced elsewhere.

*   **Over-reliance on Global or Class Variables**: While global (`$var`) and class (`@@var`) variables exist, their overuse can lead to tightly coupled code, reduced testability, and difficult-to-track state changes. Prefer instance variables (`@var`) for object-specific state and local variables for method-scoped data. Modules can be used for global constants or utility methods.

*   **Not Understanding the Method Lookup Path**: Misinterpreting how Ruby resolves method calls can lead to `NoMethodError` or, worse, calling an unintended method. A clear understanding of the method lookup path, including singleton classes, inheritance, and module inclusion order, is vital for debugging and predicting program behavior [3].

## 7. Advanced Techniques

Ruby's flexibility and dynamic nature enable several advanced programming techniques that can be powerful when used judiciously.

*   **Metaprogramming**: Ruby excels at metaprogramming, allowing code to write or modify other code at runtime. Techniques include:
    *   `define_method`: Dynamically defines new methods on classes or modules.
    *   `method_missing`: A hook that Ruby calls when an object receives a message for a method it does not explicitly define, enabling dynamic method handling.
    *   `send` and `public_send`: Allows calling methods by name (as a symbol or string), useful for dynamic dispatch.

*   **Refinements**: Introduced to provide a localized way to monkey patch existing classes or modules without globally affecting the entire application. Refinements are activated only within specific lexical scopes, providing a safer alternative to traditional monkey patching.

*   **Custom Data Structures**: Beyond the built-in `Array` and `Hash`, Ruby allows for the creation of custom data structures by extending existing core classes or building new ones from scratch. This can involve implementing custom `Enumerable` modules for iteration or defining specialized collection classes to optimize for specific access patterns or data relationships.

*   **Using `BasicObject`**: For scenarios requiring extremely lightweight objects with minimal overhead, `BasicObject` can serve as a base class. Objects inheriting from `BasicObject` have very few predefined methods, making them ideal for proxy objects or situations where method collisions with `Object` or `Kernel` methods need to be avoided.

## 8. Performance, Security, and Scalability Considerations

Optimizing for performance, ensuring security, and designing for scalability are critical aspects of developing production-ready Ruby applications. The choice and handling of data types and core classes play a significant role in these areas.

### 8.1. Performance

*   **Data Type Choice**: The selection of data types can significantly impact performance. For instance, `Symbol` objects are generally faster for comparisons and hash keys than `String` objects due to their immutability and unique object IDs. Using `Array` for ordered collections and `Hash` for key-value lookups are efficient choices, but understanding their underlying implementations (e.g., array resizing, hash collision handling) is important for large datasets.

*   **YJIT Improvements (Ruby 3.4+)**: Ruby 3.4 continues to bring substantial performance enhancements through **YJIT (Yet Another JIT Compiler)**. YJIT optimizes Ruby code execution by compiling frequently run code into machine code at runtime, leading to significant speedups, especially for CPU-bound workloads. Developers should ensure YJIT is enabled and monitor its impact on their applications [1, 2].

*   **Object Allocation**: Excessive object allocation can lead to increased garbage collection cycles, impacting performance. Techniques like object pooling, reusing mutable objects where appropriate, and minimizing the creation of temporary objects can help reduce GC pressure.

### 8.2. Security

*   **Sanitizing String Inputs**: When dealing with user-provided string inputs, always sanitize and validate them to prevent security vulnerabilities such as SQL injection, cross-site scripting (XSS), or path traversal attacks. Libraries like `ERB::Util` for HTML escaping or dedicated sanitization gems should be used.

*   **Avoiding Code Injection**: Be cautious when using methods like `eval`, `send`, or `instance_eval` with untrusted input, as they can lead to arbitrary code execution vulnerabilities. Prefer explicit method calls or safe alternatives where possible.

*   **Immutability for Security**: Leveraging immutable data types or freezing mutable objects can enhance security by preventing unauthorized or accidental modification of critical data. This is particularly relevant for configuration settings, cryptographic keys, or sensitive user information.

### 8.3. Scalability

*   **Efficient Data Structures for Large Datasets**: For applications handling large volumes of data, the choice of data structure and algorithms becomes paramount. While `Array` and `Hash` are versatile, specialized data structures or external databases might be necessary for optimal performance and scalability. Understanding the time and space complexity of operations on these structures is crucial.

*   **Ractor Improvements (Ruby 3.4+)**: Ruby 3.4 introduces improvements to **Ractors**, Ruby's concurrency model designed for parallel execution without shared mutable state. Ractors enable true parallelism by allowing multiple Ruby execution units to run concurrently, each with its own isolated object space. This can significantly improve the scalability of CPU-bound tasks by leveraging multi-core processors more effectively [1].

## 9. Production Recommendations

Deploying Ruby applications to production requires attention to detail and adherence to best practices to ensure stability, performance, and maintainability.

*   **Consistent Coding Style**: Adopt and enforce a consistent coding style across the development team, ideally using tools like RuboCop, to ensure code readability and maintainability. This consistency extends to how data types are used and manipulated.

*   **Thorough Testing**: Implement comprehensive test suites, including unit, integration, and system tests, to validate the behavior of code involving data manipulations and interactions with core classes. This helps catch bugs early and ensures the application behaves as expected under various conditions.

*   **Performance Monitoring**: Continuously monitor the performance of your Ruby applications in production. Utilize APM (Application Performance Monitoring) tools to identify bottlenecks, especially in data-intensive operations. Pay attention to garbage collection metrics, object allocations, and method execution times to pinpoint areas for optimization.

*   **Stay Updated with Ruby Versions**: Regularly update to the latest stable Ruby versions. Each release, such as Ruby 3.4, often includes performance improvements (e.g., YJIT), security fixes, and new language features that can benefit your application. Staying current ensures access to the latest optimizations and a vibrant ecosystem [1, 2].

*   **Dependency Management**: Carefully manage external gem dependencies. Regularly audit dependencies for security vulnerabilities and keep them updated. Use `Gemfile.lock` to ensure consistent dependency resolution across environments.

## 10. Official References

This document draws upon a variety of authoritative sources to provide accurate and comprehensive information. For further reading and in-depth exploration, consult the following references:

*   [1] [Ruby 3.4.0 Released](https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/) - The official news release announcing Ruby 3.4.0, detailing new features and improvements.
*   [2] [What's new in Ruby 3.4 by Nithin Bekal](https://nithinbekal.com/posts/ruby-3-4/) - A detailed blog post summarizing the key changes and features introduced in Ruby 3.4.
*   [3] [Understanding the Ruby Object Model In Depth by Honeybadger](https://www.honeybadger.io/blog/ruby-object-model/) - An in-depth article explaining the intricacies of Ruby's object model, including class hierarchy and method lookup.
*   [4] [Ruby Object Documentation](https://docs.ruby-lang.org/en/master/Object.html) - Official Ruby documentation for the `Object` class, detailing its methods and role as the root of most Ruby objects.
*   [5] [Ruby | Data Types - GeeksforGeeks](https://www.geeksforgeeks.org/ruby/ruby-data-types/) - An introductory guide to Ruby data types, covering basic concepts and examples.
*   [6] [Ruby DataTypes: An In-Depth Analysis - The Knowledge Academy](https://www.theknowledgeacademy.com/blog/ruby-data-types/) - A blog post exploring the fundamentals of Ruby data types with descriptions and use cases.
*   [7] [Built-In Data Types - Ruby for Beginners](http://ruby-for-beginners.rubymonstas.org/built_in_classes.html) - A beginner-friendly overview of Ruby's built-in data types and classes.
*   [8] [Ruby-Lang.org Official Documentation](https://www.ruby-lang.org/en/documentation/) - The official portal for Ruby programming language documentation.