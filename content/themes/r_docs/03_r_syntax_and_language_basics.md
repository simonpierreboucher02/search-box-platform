# R
## R Syntax and Language Basics

The R programming language features a syntax and semantic model that may surprise developers coming from languages like C++, Java, or Python. Strongly influenced by functional programming (specifically Lisp and Scheme), R relies on lazy evaluation, dynamic binding, and an expressive syntax optimized for interactive data analysis. This document details R's foundational syntax rules, assignment operators, comments, case sensitivity, and underlying evaluation mechanisms.

### Core Syntactic Rules of R

R is an interpreted language. Expressions entered into the console are immediately read, evaluated, and the result is printed back to the user (the REPL: *Read-Eval-Print Loop*) [1].

#### Case Sensitivity
R is strictly case-sensitive. The variables `X` and `x` represent two completely distinct objects in memory. Similarly, calling the built-in function `mean()` is valid, whereas calling `Mean()` will throw an evaluation error.

#### Valid Identifiers
Object names (identifiers) can consist of letters, numbers, dots (`.`), and underscores (`_`). However, they must adhere to several constraints:
* They cannot begin with a number or an underscore.
* If an identifier begins with a dot, the dot cannot be immediately followed by a number (e.g., `.2object` is invalid).
* Reserved words (such as `if`, `else`, `for`, `function`, `TRUE`, `FALSE`, `NULL`, `NA`, `NaN`, `Inf`) cannot be used as identifiers.

### Assignment Operators: The `<-` vs `=` Convention

In R, assigning a value to an object is primarily accomplished using the left-arrow operator `<-` [2]. Although the equals sign `=` is technically valid for assignment in most contexts, using `<-` is the universal academic and professional standard.

```R
# Standard assignment (highly recommended)
sample_size <- 150

# Assignment using the equals operator
sample_size = 150
```

#### Why Prefer `<-` over `=`?
1. **Conceptual Clarity**: The `=` operator is also used to assign values to arguments inside function calls (e.g., `mean(x = c(1, 2, 3))`). Using `<-` for object assignment and `=` for function arguments provides a clear visual distinction between these two fundamentally different operations.
2. **Global Assignment and Directional Flow**: R supports right-arrow assignment `->` (though rarely used) and global assignment to the parent environment via `<<-`. The `<-` operator maintains graphical consistency within the language.

```R
# Right-arrow assignment (valid but discouraged)
150 -> sample_size

# Assignment in the global environment from within a function
assign_globally <- function() {
  global_variable <<- 42
}
```

### Comments and Code Styling

Comments in R begin with the hash character `#`. Any text to the right of the `#` on the same line is ignored by the interpreter. R does not have a native multi-line comment syntax; each line of a multi-line comment must begin with its own `#`.

```R
# This is a single-line comment
calculate_mean <- function(x) {
  # Sum the elements and divide by the count
  sum(x) / length(x) # Inline comment
}
```

#### Styling Recommendations (Tidyverse Style Guide)
To ensure code readability and maintainability, developers should follow the *Tidyverse Style Guide* [3]:
* Place spaces around most infix operators (`<-`, `=`, `+`, `-`, `==`, etc.).
* Do not place spaces immediately inside parentheses.
* Use underscores (`_`) to separate words in variable names (snake_case) rather than dots (`.`). Dots were historically used but conflict with the S3 object-oriented dispatch system.

### Evaluation Mechanics: Lazy Evaluation

One of R's most powerful features is **lazy evaluation** [2]. Function arguments are only evaluated when they are actually accessed within the body of the function, rather than at the moment the function is called.

```R
# Demonstrating lazy evaluation
test_laziness <- function(a, b) {
  force(a) # Force evaluation of 'a'
  message("Argument 'a' has been evaluated.")
  return(a)
  # 'b' is never used, so its expression is never evaluated
}

# This call succeeds, even though evaluating 'b' would throw an error
test_laziness(a = 10, b = stop("Critical error!"))
```

In the example above, the function call completes successfully because the error-generating expression assigned to `b` is never evaluated, as `b` is never accessed in the function body.

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
* [3] Wickham, H. (2023). *The Tidyverse Style Guide*. [https://style.tidyverse.org/](https://style.tidyverse.org/)
