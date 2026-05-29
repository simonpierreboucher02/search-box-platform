# R
## Data Cleaning and Preparation

Data cleaning is an essential precursor to any robust statistical modeling or machine learning workflow. In practical applications, data is often messy, containing inconsistent naming conventions, duplicate records, incorrect data types, and missing values. This document details the modern R packages and workflows designed to systematically clean, structure, and diagnose datasets prior to analysis.

### 1. Diagnostic Overview and Column Cleaning

A clean dataset starts with consistent naming conventions. The **`janitor`** package provides a suite of functions to clean up messy column names and identify structural anomalies [1].

```R
library(janitor)
library(dplyr)

# Cleaning column names and removing empty rows/columns
cleaned_data <- raw_data %>%
  clean_names() %>%                 # Converts names to snake_case, removes special chars
  remove_empty(c("rows", "cols"))   # Drops completely empty rows and columns
```

| `janitor` Function | Purpose |
| :--- | :--- |
| `clean_names()` | Standardizes column names into clean, readable `snake_case` [1]. |
| `remove_empty()` | Removes rows or columns that are entirely populated by `NA` [1]. |
| `get_dupes()` | Identifies duplicate rows based on a set of specified key variables [1]. |
| `tabyl()` | Generates clean, publication-ready frequency tables and cross-tabulations [1]. |

### 2. Identifying and Visualizing Missing Data Patterns

Handling missing data (`NA`) requires understanding the underlying missingness mechanism: Missing Completely at Random (MCAR), Missing at Random (MAR), or Missing Not at Random (MNAR). The **`naniar`** package provides a tidy framework to visualize and analyze missingness [2].

```R
library(naniar)

# Visualizing overall missingness structure
vis_miss(raw_data)

# Summarizing missingness by variable
missing_summary <- miss_var_summary(raw_data)
```

```
Variable      n_miss    pct_miss
<chr>          <int>       <dbl>
income           150        15.0
age               20         2.0
education          0         0.0
```

### 3. Handling Missing Values: Deletion vs. Imputation

Once missingness is diagnosed, R offers multiple strategies to handle it:

#### Listwise Deletion
Removing rows with any missing values is only valid under MCAR and when the remaining sample size is sufficiently large.
```R
# Tidyverse way to drop rows with NA in specific columns
clean_df <- raw_data %>%
  filter(!is.na(income))
```

#### Imputation
Replacing missing values with statistical estimates (such as the median, mean, or predictions from a model) is crucial for preserving sample size.
* **Simple Imputation**: Replacing with a median or mean.
* **Multiple Imputation**: Generating multiple plausible datasets to account for imputation uncertainty. The `mice` package is the gold standard for multiple imputation in R [3].

```R
# Simple imputation with dplyr
imputed_df <- raw_data %>%
  mutate(income = if_else(is.na(income), median(income, na.rm = TRUE), income))

# Multiple Imputation by Chained Equations (MICE)
library(mice)
imputed_mult <- mice(raw_data, m = 5, method = "pmm", seed = 500)
completed_data <- complete(imputed_mult, 1) # Extract the first imputed dataset
```

### 4. Outlier Detection and Winsorization

Outliers can heavily bias statistical models, particularly linear regressions.
* **Tukey's IQR Method**: Identifying values beyond $1.5 \times \text{IQR}$ from the quartiles.
* **Winsorization**: Replacing extreme outliers with the nearest non-outlying percentile value (e.g., setting values above the 99th percentile to the 99th percentile value).

```R
# Winsorization using the DescTools package
library(DescTools)
cleaned_df <- raw_data %>%
  mutate(income_winsorized = Winsorize(income, probs = c(0.01, 0.99), na.rm = TRUE))
```

### References

* [1] Firke, S. (2023). *janitor: Simple Tools for Examining and Cleaning Dirty Data*. CRAN Package. [https://sfirke.github.io/janitor/](https://sfirke.github.io/janitor/)
* [2] Tierney, N., & Cook, D. (2023). *naniar: Data Structures, Summaries, and Visualisations for Missing Data*. CRAN Package. [https://naniar.njtierney.com/](https://naniar.njtierney.com/)
* [3] van Buuren, S., & Groothuis-Oudshoorn, K. (2011). *mice: Multivariate Imputation by Chained Equations in R*. Journal of Statistical Software, 45(3), 1-67. [https://doi.org/10.18637/jss.v045.i03](https://doi.org/10.18637/jss.v045.i03)
