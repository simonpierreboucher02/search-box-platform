# Ruby
## 12. Collections and Enumerable

### Overview & Introduction

In the Ruby programming language, collections are fundamental data structures designed to store, manage, and manipulate groups of objects. The core collection classes in Ruby are `Array` and `Hash`, while the standard library provides additional structures such as `Set` [1]. What unifies these disparate data structures and empowers them with a rich, expressive API is the `Enumerable` module.

The `Enumerable` module is a mixin that provides collection classes with a comprehensive suite of traversal, searching, filtering, and sorting methods. By including `Enumerable` and implementing a single method—`each`—any Ruby class can instantly acquire over 50 powerful methods for data manipulation [1]. This design exemplifies Ruby's philosophy of "duck typing" and mixin-based inheritance, allowing developers to treat any object that can yield elements as a collection.

This document provides an exhaustive, production-grade exploration of Ruby Collections and the `Enumerable` module. It covers core concepts, runtime behavior, language features (including Ruby 3.4+ syntax), common workflows, performance considerations, and advanced techniques.

### Core Concepts & Terminology

#### Collections
A **collection** in Ruby is any object that represents a group of values. The most ubiquitous collections are:
- **Array**: An ordered, integer-indexed collection of any object.
- **Hash**: A dictionary-like collection of unique keys and their values.
- **Set**: An unordered collection of unique values, provided by the `set` standard library.
- **Range**: Represents an interval, which can be treated as a collection of discrete values.

#### The `Enumerable` Mixin
The `Enumerable` module is the engine that drives collection processing in Ruby. It is mixed into `Array`, `Hash`, `Range`, `Dir`, `IO`, `Enumerator`, and many other classes. The contract for using `Enumerable` is simple: the host class must provide an `each` method that yields successive members of the collection. If methods like `min`, `max`, or `sort` are used, the objects within the collection must also implement the `<=>` (spaceship) operator for comparison.

#### Enumerator
An **Enumerator** is a class that allows both internal and external iteration. When an `Enumerable` method is called without a block (e.g., `[1, 2, 3].map`), it typically returns an `Enumerator` object [2]. This object encapsulates the iteration process, allowing it to be chained with other methods or evaluated lazily.

| Concept | Description | Key Requirement |
| :--- | :--- | :--- |
| **Collection** | A data structure holding multiple items. | Must store objects. |
| **Enumerable** | A module providing traversal and search methods. | Host class must implement `each`. |
| **Enumerator** | An object representing an iteration process. | Can be created via `to_enum` or blockless calls. |

### Runtime Behavior & Ruby Object Model Internals

#### The `each` Contract
At runtime, virtually all methods in the `Enumerable` module rely on the `each` method of the including class. When an `Enumerable` method like `map` or `select` is invoked, it internally calls `each` to traverse the collection. 

For example, `Hash#each` yields the next key-value pair as a 2-element array, while `Array#each` yields the next object. This abstraction means that `Enumerable` does not need to know the internal memory layout of the collection; it only relies on the `each` interface.

#### Internal Implementation (C Level)
In the MRI (Matz's Ruby Interpreter) implementation, `Enumerable` methods are written in C for performance. For instance, the `all?` method uses a C function `enum_all` that sets up a memoization structure and calls `rb_block_call` with the `each` method [1]. If the block returns a falsy value, the iteration halts early, demonstrating short-circuit evaluation at the C level.

#### Lazy Evaluation
Ruby 2.0 introduced `Enumerator::Lazy`, which fundamentally changed how large or infinite collections can be processed [4]. Standard `Enumerable` methods are eager; they consume the entire collection and return a new array before passing it to the next method in a chain. 

Lazy enumerators, created by calling `.lazy` on a collection, process elements one by one through the entire chain of operations. This prevents intermediate arrays from being allocated and allows infinite sequences to be processed safely.

### Language Features & Ruby 3.4+ Syntax

Ruby's `Enumerable` API is vast. Below is a detailed examination of key methods, categorized by their primary function, incorporating modern Ruby syntax.

#### Querying Methods
These methods return information about the collection rather than the elements themselves.

- **`all?`, `any?`, `none?`, `one?`**: These methods evaluate the collection against a condition. They support short-circuit evaluation.
- **`tally`**: Introduced in Ruby 2.7, `tally` returns a hash containing the counts of occurrences of each element.

```ruby
# Using Ruby 3.4+ implicit block parameter `it`
numbers = [1, 2, 3, 4, 5]
all_positive = numbers.all? { it > 0 } # => true

words = %w[apple banana apple cherry banana apple]
frequencies = words.tally # => {"apple"=>3, "banana"=>2, "cherry"=>1}
```

#### Fetching and Filtering Methods
These methods extract specific elements based on criteria.

- **`select` (aliased as `filter` `find_all`)**: Returns an array of elements for which the block returns a truthy value.
- **`reject`**: The inverse of `select`.
- **`find` (aliased as `detect`)**: Returns the first element that satisfies the condition.
- **`filter_map`**: Introduced in Ruby 2.7, this method combines `select` and `map`, returning an array of truthy values returned by the block. This avoids the allocation of an intermediate array.

```ruby
users = [
  { name: "Alice", active: true, score: 85 },
  { name: "Bob", active: false, score: 90 },
  { name: "Charlie", active: true, score: nil }
]

# filter_map is highly efficient for extracting transformed, non-nil values
active_scores = users.filter_map { it[:score] if it[:active] }
# => [85]
```

#### Transformation Methods
- **`map` (aliased as `collect`)**: Returns a new array with the results of running the block once for every element.
- **`flat_map` (aliased as `collect_concat`)**: Maps each element to a new array and then flattens the result.
- **`reduce` (aliased as `inject`)**: Combines all elements of an enumerable by applying a binary operation.

```ruby
# Using reduce to sum values
total = [1, 2, 3, 4].reduce(0, :+) # => 10

# Using each_with_object as a modern alternative to reduce for building objects
# It does not require returning the memo object at the end of the block.
word_lengths = %w[ruby is awesome].each_with_object({}) do |word, hash|
  hash[word] = word.length
end
# => {"ruby"=>4, "is"=>2, "awesome"=>7}
```

#### Grouping and Partitioning
- **`group_by`**: Partitions the collection into a hash where keys are the evaluated result from the block, and values are arrays of elements that correspond to the key.
- **`partition`**: Returns two arrays, the first containing elements that evaluate to true, the second containing the rest.
- **`chunk` and `chunk_while`**: Groups consecutive elements based on a block's return value.

```ruby
# Partitioning users into active and inactive
active, inactive = users.partition { it[:active] }

# Chunking consecutive even/odd numbers
[3, 1, 4, 1, 5, 9, 2, 6, 5].chunk { it.even? }.to_a
# => [[false, [3, 1]], [true, [4]], [false, [1, 5, 9]], [true, [2, 6]], [false, [5]]]
```

### Common Workflows & Best Practices

#### 1. Prefer `each_with_object` over `reduce` for Mutable State
When building a hash or an array from a collection, `reduce` requires the block to return the accumulator object. This often leads to awkward code where the accumulator is explicitly returned on the last line. `each_with_object` passes the accumulator as an argument and ignores the block's return value, mutating the object in place.

#### 2. Utilize `filter_map` for Combined Operations
Instead of chaining `.select { ... }.map { ... }` or `.map { ... }.compact`, use `filter_map`. It iterates through the collection only once and avoids allocating intermediate arrays, resulting in cleaner and faster code [5].

#### 3. Leverage Symbol to Proc
For simple method calls on elements, use the `&:` syntax. It is concise and highly optimized in the Ruby VM.
```ruby
names = ["alice", "bob", "charlie"]
capitalized = names.map(&:capitalize)
```

#### 4. Use `tally` for Frequency Counting
Before Ruby 2.7, counting frequencies required `group_by { it }.transform_values(&:count)` or using `each_with_object`. `tally` is implemented in C and is significantly faster and more readable [1].

### Common Mistakes, Pitfalls & Anti-patterns

#### 1. Modifying a Collection During Iteration
Mutating an array or hash while iterating over it with `each` can lead to unpredictable behavior, skipped elements, or `RuntimeError` exceptions. Always iterate over a duplicate (`collection.dup.each`) or use transformation methods like `map` or `select` to generate a new collection.

#### 2. Eager Evaluation on Infinite Sequences
Calling an eager method like `select` or `map` on an infinite range (e.g., `(1..Float::INFINITY)`) will cause the program to hang indefinitely as it attempts to process an infinite number of elements. Always use `.lazy` before processing infinite sequences.

#### 3. Overusing `length` or `count` for Emptiness Checks
Using `collection.count == 0` or `collection.length == 0` to check if a collection is empty is an anti-pattern. `count` may iterate over the entire collection if it's an enumerator. Use `collection.empty?` or `collection.none?` instead.

#### 4. Chaining Too Many Eager Methods
Chaining methods like `array.select { ... }.map { ... }.uniq` creates multiple intermediate arrays that are immediately discarded. For large collections, this causes high memory churn and triggers the Garbage Collector frequently. Consider using `lazy` or combining logic into a single `reduce` or `each_with_object` block.

### Advanced Techniques

#### Custom Enumerators
You can create custom enumerators using `Enumerator.new`. This is powerful for defining complex iteration logic that doesn't fit neatly into a standard collection.

```ruby
def fibonacci_enumerator
  Enumerator.new do |yielder|
    a, b = 0, 1
    loop do
      yielder << a
      a, b = b, a + b
    end
  end
end

# Get the first 10 even Fibonacci numbers
fibonacci_enumerator.lazy.select(&:even?).take(10).to_a
```

#### Implementing `Enumerable` in Custom Classes
To make a custom domain object behave like a collection, include `Enumerable` and define `each`.

```ruby
class Team
  include Enumerable
  
  def initialize(*members)
    @members = members
  end
  
  def each(&block)
    @members.each(&block)
  end
end

team = Team.new("Alice", "Bob", "Charlie")
team.map(&:upcase) # => ["ALICE", "BOB", "CHARLIE"]
```

### Performance, Security, and Scalability Considerations

#### Performance
- **C-Level Optimization**: Most `Enumerable` methods are implemented in C. Relying on built-in methods like `max_by` or `tally` is almost always faster than writing custom Ruby loops.
- **Memory Allocation**: Eager method chaining allocates intermediate arrays. For collections exceeding tens of thousands of elements, this memory churn can degrade performance. Use `lazy` evaluation or `each_with_object` to minimize allocations.
- **Short-Circuiting**: Methods like `any?`, `all?`, `none?`, and `find` stop iterating as soon as their condition is met. Place the most likely matching elements early in the collection if the order is controllable.

#### Security
- **Denial of Service (DoS)**: When processing user-supplied collections (e.g., JSON payloads parsed into Hashes/Arrays), ensure limits are placed on the collection size. Iterating over maliciously large collections can exhaust CPU and memory resources.
- **Symbol DoS**: Prior to Ruby 2.2, symbols were not garbage collected. While this is fixed, dynamically converting user input to symbols during iteration (e.g., `params.map(&:to_sym)`) should still be avoided to prevent memory exhaustion in older systems or edge cases [1].

#### Scalability
- **Streaming Data**: When dealing with large datasets (e.g., reading gigabytes of CSV data), do not load the entire file into an array. Use `IO#each_line` or `CSV.foreach`, which yield one row at a time, keeping memory usage constant regardless of file size.

### Production Recommendations

1. **Standardize on Modern Syntax**: Enforce the use of `filter_map`, `tally`, and the `it` block parameter (in Ruby 3.4+) via linters like RuboCop to maintain a modern, readable codebase.
2. **Profile Memory Usage**: In backend architectures, use tools like `memory_profiler` to identify areas where `Enumerable` chains are causing excessive object allocation.
3. **Use `Set` for Lookups**: If you are frequently using `Array#include?` within an iteration, convert the array to a `Set` first. `Array#include?` is $O(N)$, while `Set#include?` is $O(1)$.
4. **Database vs. Ruby**: Do not use Ruby's `Enumerable` to filter or sort data that can be handled by the database. SQL `WHERE` and `ORDER BY` clauses are vastly more efficient than fetching all records into memory and using `select` and `sort`.

### References

1. [Ruby Official Documentation: Module Enumerable](https://docs.ruby-lang.org/en/master/Enumerable.html)
2. [Ruby Official Documentation: Enumerator](https://rubyapi.org/4.0/o/enumerator)
3. [The Ruby Programming Language: Collections](https://www.oreilly.com/library/view/the-ruby-programming/9780596516178/ch09s05.html)
4. [Advanced Enumeration with Ruby - CloudBees](https://www.cloudbees.com/blog/advanced-enumeration-with-ruby)
5. [Ruby Enumerable Gonna Show You How It's Done - Josh Frankel](http://joshfrankel.me/blog/ruby-enumerable-gonna-show-you-how-its-done-done-done/)