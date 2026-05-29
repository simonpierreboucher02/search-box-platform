# R
## Data Types and Objects

In R, John Chambers' maxim holds literal truth: *"Everything that exists is an object"* [1]. Understanding the structure of R objects, their underlying atomic types, and how R manages them in memory is indispensable for writing performant code and preventing silent type errors. This document explores R's six fundamental atomic types, object attributes, and the mechanics of implicit and explicit type conversion (coercion).

### The Six Atomic Vector Types

At the lowest level, all data in R is built upon six atomic vector types [2]. In everyday data science, four of these types are omnipresent, while the remaining two (complex and raw) serve specialized scientific or system-level roles.

| Atomic Type | R Representation | Example | Primary Use Case |
| :--- | :--- | :--- | :--- |
| **Logical** | `logical` | `TRUE`, `FALSE`, `NA` | Boolean algebra, conditional logic, vector filtering. |
| **Numeric (Double)** | `double` / `numeric` | `3.14`, `-0.005`, `Inf` | Scientific computing, statistics, continuous measurements. |
| **Integer** | `integer` | `1L`, `-42L` | Discrete counts, indexing (the `L` suffix forces integer type). |
| **Character** | `character` | `"R"`, `'Data Science'` | Textual data, string processing, labels. |
| **Complex** | `complex` | `1 + 2i` | Complex mathematical operations, signal processing. |
| **Raw** | `raw` | `as.raw(40)` | Storing raw bytes, network protocols, binary file I/O. |

### Object Attributes

All R objects can possess metadata known as **attributes** [2]. Attributes are stored as a named list appended to the object. Three fundamental attributes are utilized by the R runtime to define object behavior:

1. **Names** (`names`): Assigns a character label to each element of a vector or list.
2. **Dimensions** (`dim`): Transforms a 1D vector into a 2D matrix or a multi-dimensional array.
3. **Class** (`class`): Determines the object's class, guiding the dispatch of generic functions in the S3 object-oriented system.

Attributes can be inspected and manipulated using the `attributes()` or `attr()` functions:

```R
# Creating a vector with names
my_vector <- c(a = 1, b = 2, c = 3)

# Inspecting attributes
attributes(my_vector)
# $names
# [1] "a" "b" "c"

# Adding a custom attribute
attr(my_vector, "description") <- "A simple test vector"
```

### Type Coercion (Type Conversion)

Coercion is the process of converting an object from one type to another. R supports both implicit (automatic) and explicit (developer-driven) coercion.

#### Implicit Coercion
Atomic vectors can only store elements of the exact same type. If you attempt to mix different types within a single vector, R automatically coerces the elements to the most flexible type according to a strict hierarchy:
$$\text{logical} \rightarrow \text{integer} \rightarrow \text{double} \rightarrow \text{character}$$

```R
# Mixing logical and integer -> coerced to integer
mix1 <- c(TRUE, 5L) # Result: c(1L, 5L)

# Mixing double and character -> coerced to character
mix2 <- c(3.14, "text") # Result: c("3.14", "text")
```

#### Explicit Coercion
Developers can force conversion using functions from the `as.*()` family [3]. Care must be taken, as incompatible conversions will return a missing value (`NA`) and trigger a warning.

```R
# Valid explicit coercion
as.numeric("3.14159") # Returns 3.14159
as.logical(1L)        # Returns TRUE

# Invalid explicit coercion (generates NA with a warning)
as.numeric("three")   # Returns NA with a warning
```

### Introspection Functions

To analyze the nature of an object during an interactive session, R provides several indispensable introspection tools:
* `typeof(x)`: Returns the internal (C-level) storage type of the object.
* `class(x)`: Returns the high-level class of the object (critical for S3/S4 object systems).
* `str(x)`: Compactly displays the internal structure of an object (widely considered the most useful diagnostic function in R).
* `is.*(x)`: A family of logical functions to test for specific types (e.g., `is.numeric(x)`, `is.character(x)`).

### References

* [1] Chambers, J. M. (2016). *Extending R*. CRC Press.
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
* [3] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
