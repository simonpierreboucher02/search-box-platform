# R
## Data Frames and Tibbles

The **Data Frame** is the central data structure for practical data science and statistical modeling in R. Conceptually, a data frame is a 2D table where columns represent variables and rows represent observations. Under the hood, a data frame is a named list of equal-length vectors, making it a heterogeneous 2D structure. This document covers traditional base R data frames, their modern tidyverse counterpart (**Tibbles**), and key behavioral differences.

### 1. Base R Data Frames

A base R data frame is created using the `data.frame()` function [1]. Because it is a list of vectors, each column can store a different data type, but all vectors must have the exact same length.

#### Creation and Inspection
```R
df <- data.frame(
  id = c(1L, 2L, 3L),
  name = c("Alice", "Bob", "Charlie"),
  gpa = c(3.8, 3.6, 3.9),
  stringsAsFactors = FALSE # Recommended in older R versions (< 4.0.0)
)
```

#### Traditional Pitfalls of `data.frame()`
Historically, base R data frames introduced several default behaviors that led to frequent coding errors:
* **`stringsAsFactors`**: Before R 4.0.0, character columns were automatically converted to factors by default, causing silent bugs during string manipulation.
* **Partial Matching**: Accessing a column using the `$` operator supported partial matching (e.g., `df$n` would match column `name` without warning).
* **Dimension Dropping**: Subsetting a single column using `df[, 1]` dropped the 2D structure and returned a 1D vector, requiring `drop = FALSE` to prevent.

### 2. Modern Tidyverse Tibbles

To resolve these legacy design issues, the tidyverse ecosystem introduced the **Tibble** (via the `tibble` package) [2]. Tibbles are a modern, lazy re-imagining of the data frame.

#### Creation
```R
library(tibble)

tb <- tibble(
  id = 1:3,
  name = c("Alice", "Bob", "Charlie"),
  gpa = c(3.8, 3.6, 3.9)
)
```

### Key Differences: Data Frame vs. Tibble

Tibbles modify base R data frame behaviors in three critical ways to ensure safer, more predictable code [2]:

#### 1. Printing
* **Data Frame**: Prints the entire dataset to the console, which can crash your R session if the dataset contains millions of rows.
* **Tibble**: Prints a clean, compact summary. It displays only the first 10 rows and columns that fit on the screen, along with the data type of each column (e.g., `<int>`, `<chr>`, `<dbl>`).

#### 2. Subsetting and Dimension Dropping
* **Data Frame**: `df[, "gpa"]` returns a numeric vector. `df[, c("id", "gpa")]` returns a data frame. This inconsistent return type is a frequent source of package development bugs.
* **Tibble**: `tb[, "gpa"]` always returns another **tibble**. If you explicitly want to extract a vector, you must use `[[` or `$`.

```R
# Tibble subsetting consistency
tb[, "gpa"]     # Returns a 3x1 Tibble
tb[["gpa"]]     # Returns a numeric vector
```

#### 3. No Partial Matching
* **Data Frame**: `df$na` returns `"Alice" "Bob" "Charlie"` (matching `name`).
* **Tibble**: `tb$na` returns `NULL` and throws a descriptive warning, preventing silent logic failures.

### Summary Comparison Table

| Feature | Base `data.frame` | Tidyverse `tibble` |
| :--- | :--- | :--- |
| **Console Printing** | Prints all rows and columns [1] | Prints first 10 rows, fits screen, shows types [2] |
| **Character Columns** | Converted to factors (pre-4.0.0) | Kept as character vectors [2] |
| **`[` Subsetting** | Drops dimension if 1 column selected | Always returns a tibble [2] |
| **`$` Column Access** | Supports partial matching (silent) | No partial matching (throws warning) [2] |
| **Lazy Evaluation** | Evaluates arguments sequentially | Supports refering to newly created columns [2] |

```R
# Tibble supports lazy sequential creation
tb_lazy <- tibble(
  x = 1:5,
  y = x * 2 # Valid in tibble(), invalid in data.frame()
)
```

### References

* [1] Peng, R. D. (2015). *R Programming for Data Science*. Leanpub. [https://bookdown.org/rdpeng/rprogdatascience/](https://bookdown.org/rdpeng/rprogdatascience/)
* [2] Wickham, H., François, R., Müller, K., & Vaughan, D. (2023). *tibble: Simple Data Frames*. CRAN Package. [https://tibble.tidyverse.org/](https://tibble.tidyverse.org/)
