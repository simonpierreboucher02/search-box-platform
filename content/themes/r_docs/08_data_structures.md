# R
## Data Structures (Vectors, Lists, Matrices, Arrays)

Data structures in R organize raw data types into structured, usable objects. R does not have scalar values; even a single number is represented as a vector of length 1. R's primary data structures can be categorized along two dimensions: homogeneity (whether all elements must be of the same type) and dimensionality. This document covers atomic vectors, lists, matrices, and multi-dimensional arrays, focusing on creation, manipulation, and memory layouts.

```
                    Homogeneous      Heterogeneous
1D                  Atomic Vector    List
2D                  Matrix           Data Frame
nD                  Array            -
```

### 1. Atomic Vectors

An atomic vector is a flat, 1D sequence of homogeneous data [1]. 

#### Creation
Vectors are constructed using the combine function `c()` or sequence operators:

```R
# Creating atomic vectors
numeric_vec <- c(1.2, 3.4, 5.6)
integer_vec <- c(1L, 2L, 3L)
char_vec    <- c("apple", "banana")
seq_vec     <- 1:10
```

#### Vector Subsetting
R offers powerful, vectorized subsetting mechanics [2]:
* **Positive Integers**: Extract elements at specified positions (1-indexed).
* **Negative Integers**: Exclude elements at specified positions.
* **Logical Vectors**: Extract elements where the condition is `TRUE`.
* **Character Strings**: Extract elements by name (if the vector is named).

```R
x <- c(a = 10, b = 20, c = 30, d = 40)

x[c(1, 3)]   # Returns: a = 10, c = 30
x[-2]        # Returns: a = 10, c = 30, d = 40 (excludes b)
x[x > 25]    # Returns: c = 30, d = 40
x["d"]       # Returns: d = 40
```

### 2. Lists

Lists are 1D heterogeneous sequences [1]. Unlike atomic vectors, each element of a list can be of any type, including other lists, data frames, or functions.

#### Creation and Structure
```R
my_list <- list(
  id = 101L,
  name = "John Doe",
  scores = c(95, 88, 92),
  active = TRUE
)
```

#### Subsetting Lists: `[` vs `[[` vs `$`
Subsetting lists is a common source of confusion. The difference is critical:
* **`[` (Single Bracket)**: Always returns a **list**, containing the selected elements. Think of it as slicing a subset of the list.
* **`[[` (Double Bracket)**: Extracts the **contents** of a single list element. It removes one level of list structure.
* **`$` (Dollar Sign)**: Shorthand for `[[` using named elements (does not support variable evaluation).

```R
# Returns a list of length 1 containing the scores vector
my_list[3] 

# Returns the raw numeric vector itself
my_list[[3]] 
my_list$scores

# Visual Analogy: If my_list is a train with passenger cars:
# my_list[1] is a train with one car.
# my_list[[1]] is the passengers inside that first car.
```

### 3. Matrices

A matrix is a 2D homogeneous data structure. Under the hood, a matrix is simply an atomic vector with a `dim` (dimension) attribute of length 2 [2].

#### Creation
```R
# Creating a matrix (filled column-by-column by default)
mat <- matrix(1:6, nrow = 2, ncol = 3)
#      [,1] [,2] [,3]
# [1,]    1    3    5
# [2,]    2    4    6

# Filled row-by-row
mat_row <- matrix(1:6, nrow = 2, byrow = TRUE)
```

#### Matrix Subsetting and Dimension Dropping
Subsetting a matrix uses `[row, column]` syntax. By default, if you extract a single row or column, R drops the unused dimensions and returns a flat vector. To preserve the matrix structure, use `drop = FALSE` [2].

```R
# Extracts first row as a flat vector
row_vec <- mat[1, ] # Returns: c(1, 3, 5)

# Extracts first row and preserves 1x3 matrix structure
row_mat <- mat[1, , drop = FALSE]
```

### 4. Arrays

An array is a multi-dimensional extension of a matrix, storing homogeneous data across $n$ dimensions. Like matrices, arrays are atomic vectors with a `dim` attribute of length $n$ [2].

#### Creation and Subsetting
```R
# Creating a 3D array (2 rows, 3 columns, 2 slices)
arr <- array(1:12, dim = c(2, 3, 2))

# Subsetting: [row, column, slice]
element <- arr[1, 2, 2] # Row 1, Col 2, Slice 2
```

### Summary of Data Structures

| Structure | Homogeneous | Dimensions | Subsetting Syntax | Under-the-hood Representation |
| :--- | :---: | :---: | :--- | :--- |
| **Atomic Vector** | Yes | 1D | `x[i]` | Basic C-level array [2] |
| **List** | No | 1D | `x[i]`, `x[[i]]`, `x$name` | Vector of pointers [2] |
| **Matrix** | Yes | 2D | `x[i, j]` | Vector with `dim = c(nrow, ncol)` [2] |
| **Array** | Yes | nD | `x[i, j, k, ...]` | Vector with `dim = c(d1, d2, d3, ...)` [2] |

### References

* [1] Peng, R. D. (2015). *R Programming for Data Science*. Leanpub. [https://bookdown.org/rdpeng/rprogdatascience/](https://bookdown.org/rdpeng/rprogdatascience/)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
