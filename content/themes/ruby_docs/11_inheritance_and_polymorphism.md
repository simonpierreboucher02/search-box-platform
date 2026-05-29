# Ruby
## Inheritance and Polymorphism

### Overview & Introduction

Object-Oriented Programming (OOP) is a fundamental paradigm in modern software development, and Ruby, as a pure object-oriented language, embraces its principles wholeheartedly. Among these principles, **inheritance** and **polymorphism** stand out as crucial mechanisms for building flexible, maintainable, and scalable applications. Inheritance allows for the creation of hierarchical relationships between classes, promoting code reuse and establishing a clear 'is-a' relationship. Polymorphism, on the other hand, enables objects of different classes to be treated as objects of a common type, facilitating dynamic behavior and enhancing flexibility in method invocation. Together, these concepts empower developers to design systems that are both robust and adaptable to change.

This document provides an exhaustive exploration of inheritance and polymorphism in Ruby, delving into their core concepts, runtime behaviors, language features, and practical applications. It aims to serve as a comprehensive reference for senior developers and backend architects, offering insights into best practices, common pitfalls, advanced techniques, and considerations for production environments.

### Core Concepts & Terminology

#### Inheritance

**Inheritance** is a mechanism where a new class (subclass or child class) derives properties and behaviors (attributes and methods) from an existing class (superclass or parent class). This creates a hierarchical classification, where the subclass extends or specializes the functionality of its superclass. In Ruby, a class can inherit from only one superclass, a characteristic known as **single inheritance**. However, Ruby leverages **modules** (mixins) to achieve a form of multiple inheritance of behavior.

*   **Superclass (Parent Class):** The class from which other classes inherit. It defines common attributes and behaviors.
*   **Subclass (Child Class):** The class that inherits from a superclass. It can add new attributes and methods or override existing ones.
*   **`super` keyword:** Used within a subclass method to call the corresponding method in its superclass. This allows for extending or modifying superclass behavior while still leveraging its original implementation.

#### Polymorphism

**Polymorphism**, derived from Greek words meaning 'many forms', is the ability of an object to take on many forms. In OOP, it refers to the ability of different objects to respond to the same message (method call) in their own unique ways. This is primarily achieved through **method overriding** and **duck typing** in Ruby.

*   **Method Overriding:** A subclass provides its own implementation of a method that is already defined in its superclass. When the method is called on an instance of the subclass, the subclass's version is executed.
*   **Duck Typing:** A programming style that determines if an object can be used for a particular purpose by checking if it has the necessary methods or properties, rather than checking its explicit type. If it walks like a duck and quacks like a duck, then it's a duck. This is a cornerstone of Ruby's flexible object model and a key enabler of polymorphism.

### Runtime Behavior & Ruby Object Model Internals

Ruby's object model is unique and highly dynamic. Every object in Ruby is an instance of a class, and every class is an instance of the `Class` class, which itself is an instance of `Class`. This forms a metaclass hierarchy. The inheritance chain in Ruby is managed through a concept called the **method lookup path** or **Method Resolution Order (MRO)**.

When a method is called on an object, Ruby doesn't just look in the object's class. It traverses a specific path to find the method:

1.  **Singleton Class (Eigenclass):** If the object has methods defined directly on it (instance-specific methods), these are stored in its singleton class. This is the first place Ruby looks.
2.  **Object's Class:** Next, Ruby looks in the object's actual class.
3.  **Included Modules (Mixins):** If the class includes any modules, Ruby searches them in reverse order of inclusion (last included, first searched).
4.  **Superclass:** If the method is not found in the class or its included modules, Ruby moves up the inheritance chain to the superclass.
5.  **Superclass's Included Modules:** It then checks any modules included in the superclass.
6.  This process continues recursively up to `Object`, then `BasicObject`.

This dynamic lookup mechanism is what makes Ruby's polymorphism so powerful, allowing for flexible method overriding and module inclusion to alter behavior at runtime. The `ancestors` method can be used on a class to inspect its method lookup path.

```ruby
class Animal
  def speak
    "Generic sound"
  end
end

module Swimmer
  def swim
    "Swimming!"
  end
end

class Duck < Animal
  include Swimmer

  def speak
    "Quack!"
  end
end

puts Duck.ancestors.inspect
# => [Duck, Swimmer, Animal, Object, Kernel, BasicObject]

duck = Duck.new
puts duck.speak # => Quack!
puts duck.swim  # => Swimming!
```

In this example, `Duck` inherits from `Animal` and includes `Swimmer`. The `ancestors` method clearly shows the method lookup order. When `speak` is called on `duck`, Ruby finds the `speak` method in `Duck` first, overriding the `Animal`'s `speak`. When `swim` is called, it's found in the `Swimmer` module.

### Language Features (with detailed, real-world code examples using Ruby 3.4+ syntax)

#### Class Inheritance (`<` operator)

Ruby uses the `<` operator to denote class inheritance. This establishes a direct 'is-a' relationship.

```ruby
# Ruby 3.4+ syntax

class Vehicle
  attr_reader :make, :model

  def initialize(make, model)
    @make = make
    @model = model
  end

  def start_engine
    "The #{make} #{model} engine starts."
  end

  def to_s
    "A #{make} #{model} vehicle."
  end
end

class Car < Vehicle
  attr_reader :num_doors

  def initialize(make, model, num_doors)
    super(make, model) # Calls Vehicle's initialize
    @num_doors = num_doors
  end

  def start_engine
    # Using 'super' without parentheses passes all arguments implicitly
    # In this case, no arguments are passed to Vehicle#start_engine
    super + " Vroom!"
  end

  def drive
    "Driving the #{make} #{model} with #{num_doors} doors."
  end

  def to_s
    # Using 'super()' with empty parentheses calls Vehicle#to_s without arguments
    super() + " It has #{num_doors} doors."
  end
end

my_car = Car.new("Toyota", "Camry", 4)
puts my_car.start_engine # => The Toyota Camry engine starts. Vroom!
puts my_car.drive        # => Driving the Toyota Camry with 4 doors.
puts my_car.to_s         # => A Toyota Camry vehicle. It has 4 doors.

# Demonstrating 'it' block parameter (Ruby 2.7+)
# While not directly related to inheritance, it's a modern Ruby feature.
# Here, 'it' refers to the block parameter if only one is expected.

["sedan", "SUV", "truck"].each do |it|
  puts "Type: #{it}"
end
```

#### Modules as Mixins (`include` and `prepend`)

Ruby uses modules to provide mixin functionality, allowing classes to share behavior without being in a direct inheritance hierarchy. This is a powerful way to achieve polymorphism through shared interfaces.

*   **`include`:** Inserts the module's methods into the method lookup chain *above* the class's superclass but *below* the class itself. This is the most common use case.
*   **`prepend`:** Inserts the module's methods into the method lookup chain *above* the class itself. This means module methods will be called *before* class methods with the same name, effectively overriding them.

```ruby
module Greetable
  def greet
    "Hello from Greetable!"
  end
end

module FormalGreetable
  def greet
    "Good day from FormalGreetable!"
  end
end

class Person
  include Greetable

  def greet
    "Hi from Person!"
  end
end

class FormalPerson
  prepend FormalGreetable
  include Greetable # Greetable is included, but FormalGreetable is prepended

  def greet
    "Greetings from FormalPerson!"
  end
end

person = Person.new
puts person.greet # => Hi from Person! (Person's method overrides Greetable's)

formal_person = FormalPerson.new
puts formal_person.greet # => Good day from FormalGreetable! (FormalGreetable's method is prepended)

puts Person.ancestors.inspect       # => [Person, Greetable, Object, Kernel, BasicObject]
puts FormalPerson.ancestors.inspect # => [FormalGreetable, FormalPerson, Greetable, Object, Kernel, BasicObject]
```

This demonstrates how `include` and `prepend` alter the method lookup path, influencing which method is invoked. `prepend` is particularly useful when you want a module to provide a wrapper around an existing method, similar to an 'around' filter in Rails.

#### Polymorphism via Duck Typing

Ruby's dynamic nature means that polymorphism is often achieved not through explicit inheritance hierarchies, but through duck typing. If objects respond to the same method signature, they can be used interchangeably.

```ruby
class PaymentProcessor
  def process(payment_method, amount)
    payment_method.charge(amount)
  end
end

class CreditCard
  def charge(amount)
    puts "Charging $#{amount} to Credit Card."
  end
end

class PayPal
  def charge(amount)
    puts "Charging $#{amount} via PayPal."
  end
end

class Bitcoin
  def charge(amount)
    puts "Transferring $#{amount} in Bitcoin."
  end
end

processor = PaymentProcessor.new
processor.process(CreditCard.new, 100)
processor.process(PayPal.new, 50)
processor.process(Bitcoin.new, 200)
```

In this example, `PaymentProcessor` doesn't care what type of object `payment_method` is, as long as it responds to the `charge` method. This is a highly flexible and decoupled approach to polymorphism.

### Common Workflows & Best Practices

1.  **Favor Composition Over Inheritance:** This is a widely accepted principle in OOP. Inheritance creates tight coupling between classes. If a subclass only needs a portion of the superclass's functionality, or if the relationship isn't strictly an 'is-a' relationship, consider using composition (where a class holds an instance of another class) or modules (mixins) instead.
2.  **Use Modules for Shared Behavior:** When multiple unrelated classes need to share the same behavior, extract that behavior into a module and include it. This avoids deep, complex inheritance trees and promotes code reuse without enforcing a rigid hierarchy.
3.  **Keep Inheritance Hierarchies Shallow:** Deep inheritance trees (e.g., `A < B < C < D < E`) become difficult to understand, maintain, and debug. The method lookup path becomes long, and changes in a base class can have unintended consequences far down the chain. Aim for shallow hierarchies.
4.  **Liskov Substitution Principle (LSP):** A core SOLID principle. Subclasses should be substitutable for their base classes without altering the correctness of the program. If a subclass overrides a method, it should accept the same (or broader) arguments and return the same (or narrower) type of result as the superclass method.
5.  **Use `super` Judiciously:** When overriding methods, use `super` to leverage the superclass's implementation when appropriate. Be mindful of the different ways to call `super` (`super`, `super()`, `super(args)`) to ensure arguments are passed correctly.

### Common Mistakes, Pitfalls & Anti-patterns

1.  **The "God Class" Anti-pattern:** Creating a massive superclass that contains too much functionality, forcing subclasses to inherit methods they don't need. This violates the Single Responsibility Principle and makes the codebase brittle.
2.  **Inappropriate Inheritance:** Using inheritance just to reuse code when there is no true 'is-a' relationship. For example, making a `Stack` inherit from an `Array` just to get array methods. A stack *uses* an array, it *is not* an array. Composition is the correct approach here.
3.  **Overusing `method_missing` for Polymorphism:** While `method_missing` is a powerful metaprogramming tool, relying on it heavily for polymorphic behavior can lead to performance issues and make debugging extremely difficult. It obscures the method lookup path.
4.  **Ignoring the Method Lookup Path:** Not understanding how Ruby resolves method calls (especially with multiple included modules) can lead to unexpected behavior where the wrong method is executed. Always use `ancestors` to verify the lookup chain if in doubt.
5.  **State Mutation in Modules:** Modules should generally provide behavior, not state. If a module defines instance variables, it can lead to conflicts if multiple modules use the same variable names, or if the including class already uses them.

### Advanced Techniques

#### Singleton Classes and Metaprogramming

Ruby allows defining methods on a single, specific object. These methods are stored in the object's **singleton class** (or eigenclass). This is a form of dynamic polymorphism where behavior is altered at runtime for a specific instance.

```ruby
str = "Hello"

def str.shout
  self.upcase + "!!!"
end

puts str.shout # => HELLO!!!

str2 = "World"
# puts str2.shout # => NoMethodError: undefined method `shout' for "World":String
```

This technique is heavily used in Ruby metaprogramming and is the foundation for defining class methods (which are simply singleton methods on the class object itself).

#### Refinements

Refinements provide a way to extend classes locally, without affecting the global state. This is a safer alternative to monkey-patching (modifying core classes globally).

```ruby
module StringExtensions
  refine String do
    def shout
      self.upcase + "!!!"
    end
  end
end

class MyClass
  using StringExtensions

  def do_something
    "hello".shout
  end
end

puts MyClass.new.do_something # => HELLO!!!
# puts "hello".shout # => NoMethodError (refinement is only active within MyClass)
```

Refinements allow for polymorphic behavior that is scoped to a specific context, reducing the risk of unintended side effects.

### Performance, Security, and Scalability Considerations

*   **Performance:** Deep inheritance hierarchies and extensive use of modules can slightly impact performance due to the longer method lookup path. However, in most applications, this overhead is negligible compared to database queries or network I/O. Ruby's method cache mitigates this cost significantly.
*   **Security:** When using duck typing and polymorphism, ensure that objects passed to methods are validated or sanitized if they originate from untrusted sources. If a method expects an object that responds to `execute_command`, an attacker might provide a malicious object that executes arbitrary code if not properly handled.
*   **Scalability:** Favoring composition and modules over deep inheritance makes a codebase more modular and easier to scale. It allows teams to work on independent components without stepping on each other's toes, reducing merge conflicts and integration issues.

### Production Recommendations

1.  **Document Interfaces:** When relying on duck typing for polymorphism, clearly document the expected interface (the methods an object must respond to). This helps other developers understand how to interact with your code.
2.  **Use Static Analysis Tools:** Tools like RuboCop can help enforce best practices, such as limiting inheritance depth and detecting inappropriate use of inheritance.
3.  **Write Comprehensive Tests:** Polymorphic code can be tricky to test. Ensure you have robust unit tests that verify the behavior of different object types when passed to polymorphic methods. Use mock objects to simulate different behaviors.
4.  **Embrace Modules for Cross-Cutting Concerns:** Use modules for features like logging, authentication, or caching that need to be applied across multiple, unrelated classes.

### References

[1] [Ruby OOP Principles: Encapsulation, Inheritance and Polymorphism](https://medium.com/@marwan.zaarab/rb120-oop-part-1-encapsulation-inheritance-and-polymorphism-179e095d26ba)
[2] [CS 214 Lab 10: Inheritance and Polymorphism in Ruby](https://cs.calvin.edu/courses/cs/214/adams/labs/10/ruby/)
[3] [A Beginner's Guide to understanding Object Oriented Programming (OOP) in Ruby](https://dev.to/dumebii/a-beginners-guide-to-object-oriented-programming-oop-in-ruby-1cjc)