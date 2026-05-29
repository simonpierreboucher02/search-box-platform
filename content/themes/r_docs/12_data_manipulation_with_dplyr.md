# R
## Data Manipulation with dplyr

The **`dplyr`** package, part of the tidyverse, provides a powerful "grammar of data manipulation" [1]. Built around a consistent set of verbs, `dplyr` simplifies data exploration and transformation by providing intuitive, readable, and highly optimized functions. This document covers the core `dplyr` verbs, advanced grouping and summarization techniques, scoped operations using `across()`, and row-wise operations.

### 1. The Core `dplyr` Verbs

The grammar of `dplyr` is built on five core verbs that solve the vast majority of data manipulation tasks [1]:

| Verb | Purpose | Base R Equivalent |
| :--- | :--- | :--- |
| **`filter()`** | Select rows based on logical conditions | `df[df$val > 5, ]` |
| **`select()`** | Select, rename, or reorder columns | `df[, c("col1", "col2")]` |
| **`mutate()`** | Create new columns or modify existing ones | `df$new_col <- df$val * 2` |
| **`arrange()`** | Sort rows by one or more variables | `df[order(df$val), ]` |
| **`summarise()`** | Aggregate multiple values down to a single summary row | `aggregate()` or `tapply()` |

```R
library(dplyr)

# Combining verbs with the pipe operator (%>% or |>)
processed_data <- raw_data %>%
  filter(country == "Canada", age >= 18) %>%
  select(id, income, education) %>%
  mutate(income_k = income / 1000) %>%
  arrange(desc(income_k))
```

### 2. Grouping and Aggregation

The true power of `dplyr` is realized when combining `group_by()` with `summarise()`. This implements the split-apply-combine strategy for data analysis [1].

```R
summary_stats <- raw_data %>%
  group_by(region, gender) %>%
  summarise(
    mean_income = mean(income, na.rm = TRUE),
    median_age  = median(age, na.rm = TRUE),
    sample_size = n(),
    .groups = "drop" # Drop grouping structure after summarization
  )
```

### 3. Scoped Operations with `across()`

In modern `dplyr` (version 1.0.0+), applying the same transformation to multiple columns is achieved using **`across()`** [2]. This replaces the legacy scoped functions (`mutate_at()`, `summarise_if()`, etc.).

```R
# Calculating the mean for all numeric columns, grouped by region
numeric_summary <- raw_data %>%
  group_by(region) %>%
  summarise(
    across(where(is.numeric), ~ mean(.x, na.rm = TRUE), .names = "mean_{.col}")
  )

# Standardizing specific columns
standardized_data <- raw_data %>%
  mutate(
    across(c(income, age), ~ (.x - mean(.x, na.rm = TRUE)) / sd(.x, na.rm = TRUE))
  )
```

### 4. Row-wise Operations

By default, `dplyr` operations are vectorized and operate column-wise. When you need to perform calculations across multiple columns within the same row (e.g., calculating the row-wise mean of 5 test scores), use **`rowwise()`** [2].

```R
# Calculating a row-wise average across multiple columns
rowwise_summary <- raw_data %>%
  rowwise() %>%
  mutate(
    average_score = mean(c(test1, test2, test3, test4), na.rm = TRUE)
  ) %>%
  ungroup() # Crucial: always ungroup() after rowwise() to restore standard behavior
```

### 5. Joins and Merges

`dplyr` provides a comprehensive set of SQL-like join functions to combine two data frames based on matching keys [1]:
* `left_join(x, y)`: Keeps all rows from `x`, matches rows from `y`.
* `right_join(x, y)`: Keeps all rows from `y`, matches rows from `x`.
* `inner_join(x, y)`: Keeps only rows with matching keys in both `x` and `y`.
* `full_join(x, y)`: Keeps all rows from both `x` and `y`, filling missing values with `NA`.
* `semi_join(x, y)`: Keeps all rows from `x` that have a match in `y` (does not add columns).
* `anti_join(x, y)`: Keeps all rows from `x` that do not have a match in `y`.

### References

* [1] Wickham, H., François, R., Müller, K., & Vaughan, D. (2023). *dplyr: A Grammar of Data Manipulation*. CRAN Package. [https://dplyr.tidyverse.org/](https://dplyr.tidyverse.org/)
* [2] Wickham, H. (2023). *Advanced Data Wrangling with dplyr*. RStudio/Posit Tutorials. [https://dplyr.tidyverse.org/articles/colwise.html](https://dplyr.tidyverse.org/articles/colwise.html)
