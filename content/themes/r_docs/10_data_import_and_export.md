# R
## Data Import and Export

Data analysis begins with importing raw files and ends with exporting processed results. R supports an extensive range of data formats, from simple flat text files to complex database systems and proprietary statistical formats. This document covers base R I/O, the modern tidyverse packages (`readr`, `readxl`, `haven`), database connections via `DBI`, and efficient binary serialization.

### 1. Flat Text Files (CSV, TSV, TXT)

#### Base R I/O
Base R uses functions like `read.csv()`, `read.table()`, and `write.csv()` [1]. While functional, these functions are slow on large datasets and historically converted strings to factors by default.

#### Tidyverse `readr` Package
The `readr` package provides a modern, fast, and consistent alternative [2]. These functions are up to 10x faster than base R, provide progress bars, and return tibbles directly.

```R
library(readr)

# Importing a CSV file
my_data <- read_csv("path/to/data.csv")

# Exporting a CSV file
write_csv(my_data, "path/to/output.csv")
```

| File Format | `readr` Import Function | `readr` Export Function |
| :--- | :--- | :--- |
| **Comma-Separated (CSV)** | `read_csv()` | `write_csv()` |
| **Tab-Separated (TSV)** | `read_tsv()` | `write_tsv()` |
| **General Delimited** | `read_delim()` | `write_delim()` |
| **Fixed Width Files** | `read_fwf()` | *N/A* |

### 2. Excel Spreadsheets (`readxl` and `openxlsx`)

Excel files cannot be read as plain text. R utilizes specialized packages to parse binary `.xls` and `.xlsx` formats [3].

* **`readxl`**: Best for importing Excel sheets. It has no external Java dependencies and is highly performant.
* **`openxlsx`**: Best for exporting and formatting Excel files from R.

```R
library(readxl)

# Read a specific sheet from an Excel workbook
excel_data <- read_excel("financial_report.xlsx", sheet = "Q4_2026")
```

### 3. Other Statistical Software Formats (`haven`)

In academic and corporate environments, data is frequently shared in formats native to other statistical suites. The **`haven`** package imports and exports these files seamlessly [4].

```R
library(haven)

# Import SAS dataset
sas_data <- read_sas("survey.sas7bdat")

# Import SPSS dataset
spss_data <- read_sav("demographics.sav")

# Import Stata dataset
stata_data <- read_dta("panel_data.dta")
```

### 4. Database Connections (`DBI` and `RSQLite`)

For large-scale enterprise data, importing flat files into RAM is inefficient. R connects directly to relational databases using the **`DBI`** interface, allowing you to query data directly using SQL or `dbplyr` [5].

```R
library(DBI)
library(RSQLite)

# Establish a connection to a local SQLite database
con <- dbConnect(RSQLite::SQLite(), dbname = "company_records.db")

# Query the database and return a data frame
high_earners <- dbGetQuery(con, "SELECT * FROM employees WHERE salary > 100000")

# Disconnect when finished
dbDisconnect(con)
```

### 5. Fast Binary Serialization (`saveRDS` and `arrow`)

For storing intermediate R objects (such as trained machine learning models or cleaned data frames) while preserving all R-specific metadata, use binary serialization.

* **`saveRDS()` / `readRDS()`**: Base R binary serialization for single objects.
* **`arrow` (Parquet)**: An industry-standard columnar storage format. It is highly compressed, cross-language, and incredibly fast for large-scale data [6].

```R
# 1. Base RDS
saveRDS(my_data, "cleaned_data.rds")
restored_data <- readRDS("cleaned_data.rds")

# 2. Apache Arrow (Parquet) - Highly Recommended for Big Data
library(arrow)
write_parquet(my_data, "large_dataset.parquet")
arrow_data <- read_parquet("large_dataset.parquet")
```

### References

* [1] Peng, R. D. (2015). *R Programming for Data Science*. Leanpub. [https://bookdown.org/rdpeng/rprogdatascience/](https://bookdown.org/rdpeng/rprogdatascience/)
* [2] Wickham, H., Hester, J., & Bryan, J. (2024). *readr: Read Rectangular Text Data*. CRAN Package. [https://readr.tidyverse.org/](https://readr.tidyverse.org/)
* [3] Wickham, H., & Bryan, J. (2023). *readxl: Read Excel Files*. CRAN Package. [https://readxl.tidyverse.org/](https://readxl.tidyverse.org/)
* [4] Wickham, H., Miller, E., & Smith, D. (2023). *haven: Import and Export 'SPSS', 'Stata' and 'SAS' Files*. CRAN Package. [https://haven.tidyverse.org/](https://haven.tidyverse.org/)
* [5] R Special Interest Group on Databases (R-SIG-DB), Wickham, H., & Müller, K. (2024). *DBI: R Database Interface*. CRAN Package. [https://dbi.r-db.org/](https://dbi.r-db.org/)
* [6] Richardson, N., et al. (2024). *arrow: Integration with 'Apache Arrow'*. CRAN Package. [https://arrow.apache.org/docs/r/](https://arrow.apache.org/docs/r/)
