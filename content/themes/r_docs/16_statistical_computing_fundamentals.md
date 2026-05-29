# R
## Statistical Computing Fundamentals

R was designed from its inception as an environment for statistical computing and graphics [1]. Unlike general-purpose languages where statistical procedures require importing third-party libraries, R's core system contains robust statistical algorithms, descriptive statistics tools, and matrix algebra engines out of the box. This document covers descriptive statistics, correlation, analysis of variance (ANOVA), and fundamental matrix algebra in R.

### 1. Descriptive Statistics and Summary Measures

Base R provides a complete set of mathematical and statistical functions to summarize vectors [2].

```R
# Sample numeric vector
x <- c(12, 15, 18, 22, 14, 15, NA, 30)

# Calculating basic summary statistics (na.rm = TRUE is critical when data contains NAs)
mean_val   <- mean(x, na.rm = TRUE)    # Arithmetic Mean
median_val <- median(x, na.rm = TRUE)  # Median
sd_val     <- sd(x, na.rm = TRUE)      # Sample Standard Deviation
var_val    <- var(x, na.rm = TRUE)     # Sample Variance
range_vals <- range(x, na.rm = TRUE)   # Min and Max values

# The summary() function provides a comprehensive diagnostic overview
summary(x)
#   Min. 1st Qu.  Median    Mean 3rd Qu.    Max.    NA's 
#  12.00   14.00   15.00   17.43   20.00   30.00       1 
```

### 2. Covariance and Correlation

Analyzing the linear association between continuous variables is a core task in academic research and financial analysis. R computes covariance and correlation using `cov()` and `cor()` [2].

```R
# Calculating correlation between two vectors
x_var <- c(1, 2, 3, 4, 5)
y_var <- c(2, 4, 5, 4, 5)

# Methods: "pearson" (default), "spearman" (rank-based), "kendall"
corr_matrix <- cor(x_var, y_var, method = "pearson")

# Testing statistical significance of a correlation
cor.test(x_var, y_var)
```

### 3. Analysis of Variance (ANOVA)

ANOVA is used to compare the means of three or more independent groups to determine if at least one group mean is statistically different from the others.

```R
# Simulating group data
plant_growth <- data.frame(
  weight = c(5.2, 5.5, 4.8, 6.1, 6.2, 5.9, 4.1, 4.3, 4.4),
  treatment = factor(rep(c("Control", "TreatmentA", "TreatmentB"), each = 3))
)

# Fitting the ANOVA model
anova_model <- aov(weight ~ treatment, data = plant_growth)

# Displaying the ANOVA table
summary(anova_model)

# Post-hoc pairwise comparisons using Tukey's Honest Significant Difference (HSD)
TukeyHSD(anova_model)
```

### 4. Matrix Algebra and Linear Algebra Operations

For advanced statistical modeling (such as custom econometrics estimators), R provides highly optimized matrix operations [2]. Under the hood, R links to high-performance **BLAS** (Basic Linear Algebra Subprograms) and **LAPACK** libraries.

| Operation | R Syntax | Description |
| :--- | :--- | :--- |
| **Matrix Multiplication** | `A %*% B` | Standard mathematical matrix multiplication. |
| **Transpose** | `t(A)` | Transposes rows and columns of matrix `A`. |
| **Matrix Inverse** | `solve(A)` | Solves $Ax = B$ for $x$. If $B$ is omitted, returns the inverse of $A$. |
| **Eigenvalues/vectors** | `eigen(A)` | Computes spectral decomposition of a square matrix. |
| **Cholesky Decomposition**| `chol(A)` | Computes Cholesky factor of a symmetric positive-definite matrix. |
| **Singular Value (SVD)** | `svd(A)` | Computes singular value decomposition of matrix `A`. |

```R
# Example: Solving a system of linear equations Ax = B
# 2x + 3y = 8
# 1x - 2y = -1
A <- matrix(c(2, 1, 3, -2), nrow = 2, ncol = 2)
B <- c(8, -1)

# Solve for x and y
solution <- solve(A, B) # Returns: x = 1.857, y = 2.000
```

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Chambers, J. M. (2008). *Software for Data Analysis: Programming with R*. Springer Science & Business Media. [https://doi.org/10.1007/978-0-387-75936-4](https://doi.org/10.1007/978-0-387-75936-4)
