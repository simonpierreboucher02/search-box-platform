# R
## Econometrics in R

Econometrics combines economic theory with statistical methods to analyze empirical data. R is widely considered the premier environment for econometrics due to its comprehensive coverage of specialized modeling techniques [1]. This document details the packages and implementations for panel data models, instrumental variables (IV) estimation, and the calculation of robust, clustered standard errors.

### 1. Panel Data Models (`plm` and `fixest`)

Panel data (or longitudinal data) tracks multiple entities (e.g., countries, firms, individuals) over multiple time periods. The **`plm`** package is the classic R framework for panel econometrics [2], while the modern **`fixest`** package is highly optimized for high-dimensional fixed effects [3].

#### Panel Estimation with `plm`
```R
library(plm)

# Converting a standard data frame to a panel data frame (indexing entity and time)
panel_df <- pdata.frame(mtcars, index = c("gear", "carb"))

# 1. Pooled OLS (ignores panel structure)
pooled_ols <- plm(mpg ~ hp + wt, data = panel_df, model = "pooling")

# 2. Fixed Effects (Within) Model - Controls for time-invariant unobserved heterogeneity
fe_model <- plm(mpg ~ hp + wt, data = panel_df, model = "within")

# 3. Random Effects Model
re_model <- plm(mpg ~ hp + wt, data = panel_df, model = "random")

# Hausman Test: Evaluates whether Fixed Effects or Random Effects is appropriate
# H0: Random Effects is consistent and efficient.
hausman_test <- phtest(fe_model, re_model)
```

#### High-Dimensional Fixed Effects with `fixest`
For large datasets with multiple nested fixed effects, `fixest::feols()` is incredibly fast and automatically handles multi-way clustering [3].

```R
library(fixest)

# Fitting a model with entity and year fixed effects
# Syntax: Y ~ X | FE1 + FE2
fe_high_dim <- feols(mpg ~ hp | gear + carb, data = mtcars)
```

### 2. Instrumental Variables (IV) Estimation

Instrumental variables are used to estimate causal relationships when an explanatory variable is endogenous (correlated with the error term), typically due to omitted variable bias, measurement error, or reverse causality.

We estimate IV models using Two-Stage Least Squares (2SLS) via `ivreg::ivreg()` [4] or `fixest::feols()` [3].

```R
library(ivreg)

# 2SLS Formula Syntax: Y ~ Endogenous_X + Exogenous_X | Instruments + Exogenous_X
# Here, 'hp' is endogenous, instrumented by 'qsec'
iv_model <- ivreg(mpg ~ hp + wt | qsec + wt, data = mtcars)

summary(iv_model, diagnostics = TRUE) # Diagnostic tests for weak instruments and endogeneity
```

### 3. Robust and Clustered Standard Errors

In econometric applications, the assumption of homoscedastic and independent errors is frequently violated. We must calculate robust or clustered standard errors to ensure valid inference [5].

* **White Robust Standard Errors**: Corrects for heteroscedasticity.
* **Clustered Standard Errors**: Corrects for correlation within groups (e.g., observations within the same state).

```R
library(sandwich)
library(lmtest)

# Fitting a standard OLS model
ols_model <- lm(mpg ~ hp + wt, data = mtcars)

# 1. Calculating White's Heteroscedasticity-Consistent (HC3) standard errors
robust_se <- coeftest(ols_model, vcov = vcovHC(ols_model, type = "HC3"))

# 2. Calculating Clustered Standard Errors (clustered by 'cyl')
clustered_se <- coeftest(ols_model, vcov = vcovCL(ols_model, cluster = ~cyl))
```

### References

* [1] CRAN Task View: Econometrics. (2024). [https://cran.r-project.org/view=Econometrics](https://cran.r-project.org/view=Econometrics)
* [2] Croissant, Y., & Millo, G. (2008). *Panel Data Econometrics in R: The plm Package*. Journal of Statistical Software, 27(2), 1-43. [https://doi.org/10.18637/jss.v027.i02](https://doi.org/10.18637/jss.v027.i02)
* [3] Berge, L. (2018). *Efficient Estimation of Maximum Likelihood Models with High-Dimensional Fixed Effects: The R Package fixest*. [https://github.com/lrberge/fixest](https://github.com/lrberge/fixest)
* [4] Fox, J., Kleiber, C., & Zeileis, A. (2023). *ivreg: Two-Stage Least-Squares Regression with Diagnostics*. CRAN Package. [https://cran.r-project.org/package=ivreg](https://cran.r-project.org/package=ivreg)
* [5] Zeileis, A. (2004). *Econometric Computing with HC and HAC Covariance Matrix Estimators*. Journal of Statistical Software, 11(10), 1-17. [https://doi.org/10.18637/jss.v011.i10](https://doi.org/10.18637/jss.v011.i10)
