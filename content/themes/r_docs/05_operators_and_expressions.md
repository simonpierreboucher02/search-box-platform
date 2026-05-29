# R
## Operators and Expressions

Operators and expressions are the core computational drivers of the R language. Due to R's native vectorized design, mathematical and logical operators can be applied across entire data structures simultaneously, eliminating the need for explicit loops in many standard workflows. This document details R's arithmetic, relational, and logical operators, operator precedence, and the crucial behavior of vector recycling.

### Arithmetic and Relational Operators

R offers a comprehensive suite of arithmetic operators for basic and advanced numerical calculations [1].

| Operator | Description | Example | Result |
| :---: | :--- | :--- | :--- |
| `+` | Addition | `5 + 3` | `8` |
| `-` | Subtraction | `5 - 3` | `2` |
| `*` | Multiplication | `5 * 3` | `15` |
| `/` | Division | `5 / 2` | `2.5` |
| `^` or `**` | Exponentiation (Power) | `2 ^ 3` | `8` |
| `%%` | Modulo (Remainder of integer division) | `5 %% 2` | `1` |
| `%/%` | Integer Division | `5 %/% 2` | `2` |

Relational operators compare values and return logical vectors (`TRUE` or `FALSE`) [1]:
* `==` (equal to), `!=` (not equal to)
* `<` (strictly less than), `>` (strictly greater than)
* `<=` (less than or equal to), `>=` (greater than or equal to)

### Logical Operators: Vectorized vs. Scalar

R distinguishes between vectorized and scalar logical operators. Understanding this difference is critical for avoiding runtime bugs in control flow statements.

#### Vectorized Logical Operators (`&` and `|`)
These operators perform element-by-element comparisons on logical vectors and return a vector of the same length [2]. They are essential for subsetting and filtering operations (such as in `subset()` or `dplyr::filter()`).

```R
vec1 <- c(TRUE, FALSE, TRUE)
vec2 <- c(TRUE, TRUE, FALSE)

vec1 & vec2  # Returns: TRUE FALSE FALSE
vec1 | vec2  # Returns: TRUE  TRUE  TRUE
```

#### Short-Circuiting Scalar Logical Operators (`&&` and `||`)
These operators evaluate only the first element of each vector and return a single logical value of length 1 [2]. They evaluate from left to right using "lazy" evaluation: if the first condition determines the outcome, the second is skipped. These must be used exclusively inside conditional structures like `if` statements.

```R
# Correct usage in a conditional statement
if (length(x) > 0 && !is.na(x[1])) {
  print("Condition met")
}
```

### Vector Recycling

When performing arithmetic or relational operations on two vectors of unequal lengths, R applies the **recycling rule** [2]. R repeats (recycles) the elements of the shorter vector until its length matches that of the longer vector.

```R
long_vec  <- c(10, 20, 30, 40)
short_vec <- c(1, 2)

long_vec + short_vec
# short_vec is recycled to c(1, 2, 1, 2)
# Result: c(11, 22, 31, 42)
```

* **Compatibility Rule**: If the length of the longer vector is not an integer multiple of the shorter vector's length, R still performs the recycling but emits a warning: *"longer object length is not a multiple of shorter object length"*. This warning typically indicates a logical error in your data preparation.

### Operator Precedence

Precedence determines the order in which R evaluates expressions containing multiple operators. The table below lists operators from highest to lowest precedence [1]:

| Rank | Operators | Description |
| :---: | :--- | :--- |
| 1 | `^` | Exponentiation |
| 2 | `-`, `+` | Unary signs (e.g., `-x`) |
| 3 | `:` | Sequence generation (e.g., `1:10`) |
| 4 | `%any%` | Special operators (e.g., `%*%` for matrix multiplication, `%in%`) |
| 5 | `*`, `/` | Multiplication, Division |
| 6 | `+`, `-` | Addition, Subtraction |
| 7 | Relational | Comparisons (`<`, `>`, `==`, etc.) |
| 8 | `!` | Logical NOT |
| 9 | `&`, `&&` | Logical AND |
| 10 | `\|`, `||` | Logical OR |
| 11 | `<-`, `=` | Assignment |

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
