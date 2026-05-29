# R
## Control Flow and Program Logic

Control flow structures allow developers to introduce conditional logic and repetitive execution (loops) into their programs. R provides standard control flow constructs similar to other Algol-like languages, but their interaction with R's vectorized nature requires special attention. This document covers conditional choices, looping constructs, loop control statements, and best practices for writing efficient program logic in R.

### Conditional Choices: `if-else` and `switch`

R offers two primary tools for making choices: the `if-else` statement and the `switch()` function [1].

#### The `if-else` Statement
The `if` statement evaluates a single, scalar logical condition. If the condition is `TRUE`, the first block of code is executed; otherwise, the optional `else` block is run.

```R
x <- 15

if (x > 10) {
  message("x is greater than 10")
} else {
  message("x is 10 or less")
}
```

* **The Vectorization Trap**: Because `if` expects a single logical value, passing a vector of length greater than 1 will result in a warning (*"the condition has length > 1 and only the first element will be used"*) and potential logic errors. For element-wise conditional operations on vectors, use the vectorized `ifelse()` function or `dplyr::if_else()` [2].

```R
# Vectorized conditional choice
vec <- c(5, 12, 8)
result <- ifelse(vec > 10, "High", "Low")
# Returns: "Low" "High" "Low"
```

#### The `switch` Function
For multi-way branching based on a character string or an integer, `switch()` is cleaner and more performant than nested `if-else` statements.

```R
analyse_data <- function(type) {
  switch(type,
    "mean" = mean(data),
    "median" = median(data),
    "sd" = sd(data),
    stop("Unknown analysis type")
  )
}
```

### Looping Constructs

R provides three basic looping constructs: `for` loops, `while` loops, and `repeat` loops [1].

#### `for` Loops
A `for` loop iterates over a pre-defined sequence or vector.

```R
# Standard for loop
for (i in 1:5) {
  print(i ^ 2)
}
```

* **Best Practice (Pre-allocation)**: When using a loop to populate a vector or list, **always pre-allocate** the output container to its final size. Appending to a vector inside a loop forces R to copy the entire object in memory during each iteration, causing severe performance degradation ($O(N^2)$ complexity).

```R
# POOR PRACTICE (Dynamic growth)
out <- c()
for (i in 1:10000) {
  out <- c(out, i ^ 2) # Slow!
}

# RECOMMENDED PRACTICE (Pre-allocation)
out <- numeric(10000)
for (i in 1:10000) {
  out[i] <- i ^ 2 # Fast!
}
```

#### `while` Loops
A `while` loop repeats as long as a specified logical condition remains `TRUE`.

```R
count <- 1
while (count <= 5) {
  print(count)
  count <- count + 1
}
```

#### `repeat` Loops
A `repeat` loop is an infinite loop that must be exited explicitly using the `break` statement. It is useful when the termination condition depends on calculations performed inside the loop.

```R
threshold <- 0.01
repeat {
  error <- run_simulation()
  if (error < threshold) {
    break
  }
}
```

### Loop Control Statements: `break` and `next`

* **`break`**: Immediately terminates the innermost loop.
* **`next`**: Skips the remainder of the current iteration and advances to the next step of the loop (equivalent to `continue` in C/Python).

```R
for (i in 1:10) {
  if (i %% 2 == 0) {
    next # Skip even numbers
  }
  if (i > 7) {
    break # Stop if greater than 7
  }
  print(i)
}
# Prints: 1, 3, 5, 7
```

### Vectorization vs. Looping

In R, explicit loops should often be your last resort. Because R is built on top of compiled C and Fortran libraries, vectorized functions execute operations at native compiled speeds. Replacing a loop with a vectorized alternative (such as matrix multiplication or `colMeans()`) can result in speedups of several orders of magnitude [2].

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
