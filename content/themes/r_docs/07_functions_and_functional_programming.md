# R
## Functions and Functional Programming

R is, at its heart, a functional programming language [1]. Functions are "first-class citizens" in R, meaning they can be treated like any other object: they can be assigned to variables, stored in lists, passed as arguments to other functions, and returned from functions. This document covers function definition, argument matching, lexical scoping, closures, and the foundational functional programming concepts in R.

### Anatomy of an R Function

A function is created using the `function` keyword. It consists of three components [2]:
1. **Formals** (`formals()`): The list of arguments that control how you can call the function.
2. **Body** (`body()`): The R code inside the function.
3. **Environment** (`environment()`): The map of the location of the function's variables.

```R
# Defining a function
calculate_bmi <- function(weight_kg, height_m) {
  if (height_m <= 0) {
    stop("Height must be greater than zero.")
  }
  weight_kg / (height_m ^ 2)
}
```

R functions automatically return the value of the last evaluated expression in the body. While using an explicit `return()` is valid, it is idiomatic in R to omit it unless you need an early exit.

### Argument Matching

R has a highly flexible system for matching arguments. When a function is called, arguments can be matched by [2]:
1. **Exact name**: Match arguments by their exact parameter name.
2. **Partial name**: Match arguments by unique prefix (e.g., `we` matches `weight_kg` if no other argument starts with `we`). This is useful for interactive work but discouraged in production scripts.
3. **Position**: Match arguments by their order in the function call.

```R
# 1. Positional matching
calculate_bmi(70, 1.75)

# 2. Named matching (order does not matter)
calculate_bmi(height_m = 1.75, weight_kg = 70)

# 3. Mixed matching (positional first, then named)
calculate_bmi(70, height_m = 1.75)
```

#### The `...` (Ellipsis) Argument
The special `...` argument allows a function to accept any number of additional arguments. This is commonly used to pass arguments down to nested functions (e.g., passing graphical parameters to a plotting function).

```R
plot_custom <- function(x, y, ...) {
  # Perform some custom data transformation
  # Pass all extra arguments (like col, pch, main) to the base plot function
  plot(x, y, ...)
}
```

### Scoping Rules: Lexical Scoping

R uses **lexical scoping** (or static scoping), which means that the scoping rules are determined when the function is defined, not when it is called [2]. If a variable is not defined inside a function, R searches for it in the environment where the function was *created*.

```R
x <- 10
f <- function() {
  y <- 5
  g <- function() {
    # 'x' is searched in the environment where 'g' was defined (inside 'f')
    # If not found there, it searches in 'f's parent environment (the global environment)
    x + y
  }
  g()
}
f() # Returns 15
```

### Closures

A **closure** is a function that "closes over" or remembers its parent environment. Closures are functions written by other functions. They allow us to generate families of functions with customized behaviors [2].

```R
power_generator <- function(exponent) {
  function(x) {
    x ^ exponent
  }
}

square <- power_generator(2)
cube <- power_generator(3)

square(5) # Returns 25
cube(5)   # Returns 125
```

### Functional Programming: The `apply` Family and `purrr`

In functional programming, instead of writing loops, we use **higher-order functions** that take other functions as arguments. R provides the base `apply` family, while the modern `purrr` package offers a more consistent and type-safe alternative [3].

| Function | Package | Input | Output | Description |
| :--- | :--- | :--- | :--- | :--- |
| `lapply()` | base | Vector/List | List | Applies a function to each element and returns a list [1]. |
| `sapply()` | base | Vector/List | Vector/Matrix | Simplifies the output of `lapply()` if possible [1]. |
| `apply()` | base | Matrix/Array | Vector/Array | Applies a function over specified margins (rows/columns) [1]. |
| `tapply()` | base | Vector | Vector/List | Applies a function over subsets of a vector defined by factors [1]. |
| `map()` | `purrr` | Vector/List | List | Modern, consistent version of `lapply()` [3]. |
| `map_dbl()` | `purrr` | Vector/List | Double Vector | Type-safe mapping that guarantees a numeric double vector output [3]. |

```R
# Using purrr for type-safe mapping
library(purrr)

numbers <- list(a = 1:5, b = 10:15)
# Guaranteeing a double vector of means
means <- map_dbl(numbers, mean)
# Returns: a = 3.0, b = 12.5
```

### References

* [1] Peng, R. D. (2015). *R Programming for Data Science*. Leanpub. [https://bookdown.org/rdpeng/rprogdatascience/](https://bookdown.org/rdpeng/rprogdatascience/)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
* [3] Wickham, H., & Henry, L. (2023). *purrr: Functional Programming Tools*. CRAN Package. [https://purrr.tidyverse.org/](https://purrr.tidyverse.org/)
