# R
## Package Development

Developing an R package is the ultimate best practice for code reuse, documentation, and sharing within the scientific community and industry. A package bundles functions, datasets, documentation, and tests into a standardized, distributable unit. Today, the package development workflow is highly automated using the **`devtools`**, **`usethis`**, and **`roxygen2`** packages [1]. This document details the step-by-step creation, documentation, and testing of an R package.

### 1. Package Structure and Setup

An R package must adhere to a strict directory structure required by the CRAN validation system [1] [2]:
* **`DESCRIPTION`**: Metadata about the package (name, version, author, license, dependencies).
* **`NAMESPACE`**: Defines which functions are exported to users and which are imported from other packages.
* **`R/`**: Directory containing all R code files (only `.R` files).
* **`man/`**: Directory containing help documentation files (automatically generated).
* **`tests/`**: Directory containing unit tests.

```R
library(usethis)
library(devtools)

# 1. Initialize a new package directory
create_package("path/to/MyCustomPackage")

# 2. Add an open-source license (e.g., MIT)
use_mit_license()

# 3. Add package dependencies (adds to the DESCRIPTION file)
use_package("dplyr")
use_package("ggplot2")
```

### 2. Writing and Documenting Functions (`roxygen2`)

Instead of writing LaTeX-like `.Rd` help files manually, developers write special comments directly above their R functions using the `#'` prefix. The **`roxygen2`** package parses these comments to automatically generate the `man/` files and the `NAMESPACE` file [3].

```R
# Save this in R/mathematics.R

#' Calculate the Geometric Mean
#'
#' This function computes the geometric mean of a numeric vector, 
#' handling missing values automatically.
#'
#' @param x A numeric vector of positive values.
#' @param na.rm A logical value indicating whether to remove NA values.
#'
#' @return A numeric scalar representing the geometric mean.
#' @export
#'
#' @examples
#' geometric_mean(c(2, 8, 32))
geometric_mean <- function(x, na.rm = TRUE) {
  if (any(x <= 0, na.rm = TRUE)) {
    stop("All values in x must be strictly positive.")
  }
  exp(mean(log(x), na.rm = na.rm))
}
```

* **`@export`**: This tag is critical. It tells R to write this function to the `NAMESPACE` file, making it accessible to users when they load your package via `library(MyCustomPackage)`.

### 3. Documenting and Loading the Package

```R
# 1. Generate documentation files from roxygen comments
document() # Generates man/geometric_mean.Rd and updates NAMESPACE

# 2. Load the package into memory for interactive testing
load_all() # Simulates installing and loading the package
```

### 4. Unit Testing (`testthat`)

Robust packages require automated unit tests to ensure that code modifications do not introduce silent bugs. The **`testthat`** package provides a structured framework for unit testing [4].

```R
# 1. Set up the testing framework (run once)
use_testthat()

# 2. Create a test file for our mathematics functions
use_test("mathematics")
```

Inside the generated `tests/testthat/test-mathematics.R` file, write your assertions:

```R
test_that("geometric_mean calculates correct values", {
  expect_equal(geometric_mean(c(2, 8)), 4)
  expect_equal(geometric_mean(c(1, 10, 100)), 10)
})

test_that("geometric_mean throws error on non-positive values", {
  expect_error(geometric_mean(c(-1, 5)))
  expect_error(geometric_mean(c(0, 5)))
})
```

```R
# Run all unit tests in the package
test()
```

### 5. Validation and CRAN Submission

Before sharing a package, it must pass a rigorous validation suite that checks for code style, documentation completeness, hidden dependencies, and cross-platform compatibility [1].

```R
# Run the complete CRAN check suite
check()
```

### References

* [1] Wickham, H., & Bryan, J. (2023). *R Packages: Organize, Test, Document, and Share Your Code* (2nd ed.). O'Reilly Media. [https://r-pkgs.org/](https://r-pkgs.org/)
* [2] R Core Team. (2024). *Writing R Extensions*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-exts.html](https://cran.r-project.org/doc/manuals/r-release/R-exts.html)
* [3] Wickham, H., Danenberg, P., Csárdi, G., & Eugster, M. (2024). *roxygen2: In-Line Documentation for R*. CRAN Package. [https://roxygen2.r-lib.org/](https://roxygen2.r-lib.org/)
* [4] Wickham, H. (2011). *testthat: Get Started with Testing*. The R Journal, 3(1), 5-10. [https://doi.org/10.32614/RJ-2011-002](https://doi.org/10.32614/RJ-2011-002)
