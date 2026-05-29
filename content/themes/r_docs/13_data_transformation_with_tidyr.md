# R
## Data Transformation with tidyr

The **`tidyr`** package is designed to help developers reshape their datasets into a "tidy" format [1]. Tidy data is a standardized way of mapping the structure of a dataset to its semantic meaning. In a tidy dataset:
1. Each variable must have its own column.
2. Each observation must have its own row.
3. Each value must have its own cell.

This document covers the core reshaping operations in `tidyr`, specifically pivoting, nesting, unnesting, and separating columns.

### 1. Pivoting: Wide to Long and Long to Wide

Data is frequently stored in a **wide** format (which is easy for humans to read) but requires a **long** format for statistical modeling and plotting with `ggplot2`. `tidyr` provides two highly optimized functions for these transformations, replacing the legacy `gather()` and `spread()` functions [2].

#### `pivot_longer()` (Wide to Long)
```R
library(tidyr)
library(dplyr)

# Converting monthly sales columns (jan, feb, mar) into a long format
long_sales <- wide_sales %>%
  pivot_longer(
    cols = c(jan, feb, mar),
    names_to = "month",
    values_to = "revenue"
  )
```

#### `pivot_wider()` (Long to Wide)
```R
# Reverting the long sales data back to a wide format
wide_sales_again <- long_sales %>%
  pivot_wider(
    names_from = month,
    values_from = revenue
  )
```

| Function | Input Structure | Output Structure | Typical Use Case |
| :--- | :--- | :--- | :--- |
| **`pivot_longer()`** | Wide (many columns, few rows) | Long (fewer columns, many rows) | Preparing data for `ggplot2` or panel regression [2]. |
| **`pivot_wider()`** | Long (fewer columns, many rows) | Wide (many columns, few rows) | Creating human-readable summary tables [2]. |

### 2. Nesting and Unnesting Data

Nesting allows you to group data frames inside other data frames, creating a **list-column** [2]. This is an exceptionally powerful technique for managing group-specific models or sub-analyses within a single, organized structure.

```R
# Nesting data by region
nested_df <- raw_data %>%
  group_by(region) %>%
  nest() # Creates a list-column named 'data' containing tibbles for each region

# Fitting a linear model to each nested region dataset using purrr
library(purrr)
modelled_df <- nested_df %>%
  mutate(
    model = map(data, ~ lm(income ~ age, data = .x)),
    r_squared = map_dbl(model, ~ summary(.x)$r.squared)
  )

# Unnesting the original data back to a flat structure
unnested_df <- nested_df %>%
  unnest(cols = c(data))
```

### 3. Splitting and Combining Columns

Messy datasets often bundle multiple variables into a single column (e.g., `"2026-Q4"` or `"M_18_25"` representing Gender_AgeGroup).

#### `separate_wider_delim()` and `separate_wider_position()`
These modern functions split a single character column into multiple columns based on a delimiter or character positions [1].

```R
# Splitting a code column "gender_age" (e.g., "M_25") into "gender" and "age"
separated_df <- raw_data %>%
  separate_wider_delim(
    cols = gender_age,
    delim = "_",
    names = c("gender", "age")
  )
```

#### `unite()`
The inverse of separate, `unite()` merges multiple columns into a single string column.

```R
# Combining year, month, and day columns into a single date string
united_df <- raw_data %>%
  unite(
    col = "date_str",
    year, month, day,
    sep = "-"
  )
```

### References

* [1] Wickham, H., Vaughan, D., & Girlich, M. (2024). *tidyr: Tidy Messy Data*. CRAN Package. [https://tidyr.tidyverse.org/](https://tidyr.tidyverse.org/)
* [2] Wickham, H. (2014). *Tidy Data*. Journal of Statistical Software, 59(10), 1-23. [https://doi.org/10.18637/jss.v059.i10](https://doi.org/10.18637/jss.v059.i10)
