# R
## Time Series Analysis

Time series analysis is a specialized branch of statistics dealing with data indexed sequentially over time. In financial econometrics, environmental modeling, and macroeconomics, time series techniques are essential for understanding historical dynamics and forecasting future values. R provides a comprehensive suite of tools for handling time series, from traditional univariate modeling to modern machine learning approaches [1]. This document details the structures, modeling frameworks, and diagnostic tools for time series analysis in R.

### 1. Representing Time Series: `ts`, `zoo`, and `xts`

Choosing the right data structure is critical for efficient time series manipulation in R [2].

* **`ts` (Base R)**: Best for regularly spaced data (e.g., monthly, quarterly) with a fixed frequency.
* **`zoo` (Extensible)**: Designed for irregularly spaced data, indexing observations with arbitrary time classes (e.g., `Date`).
* **`xts` (eXtensible Time Series)**: Extends `zoo`, offering highly optimized subsetting and matrix-like speed, widely used in quantitative finance.

```R
library(xts)
library(zoo)

# 1. Creating a base 'ts' object (monthly data starting in Jan 2026)
ts_data <- ts(c(102, 105, 110, 108, 115), start = c(2026, 1), frequency = 12)

# 2. Creating an 'xts' object
dates <- seq(as.Date("2026-05-01"), length = 5, by = "days")
xts_data <- xts(c(50.2, 51.5, 49.8, 52.1, 53.0), order.by = dates)
```

### 2. Decomposition and Stationarity

A time series can be decomposed into three distinct components: Trend ($T_t$), Seasonal ($S_t$), and Random/Irregular ($I_t$) [1].

#### Classical Decomposition
```R
# Simulating and decomposing a seasonal time series
synthetic_ts <- ts(rnorm(120, mean = 10) + sin(1:120), frequency = 12)
decomposed <- decompose(synthetic_ts, type = "additive")
plot(decomposed) # Visualizes Trend, Seasonal, and Random components
```

#### Stationarity Testing
Most statistical forecasting models assume that the time series is **stationary** (constant mean, variance, and autocovariance over time). We test for stationarity using the Augmented Dickey-Fuller (ADF) test from the `tseries` package.

```R
library(tseries)

# H0: The series has a unit root (is non-stationary)
adf_test <- adf.test(synthetic_ts)
```

### 3. Univariate Modeling: ARIMA and ETS

The **`forecast`** package (and its modern tidyverse-aligned successor **`fable`**) provides state-of-the-art algorithms for univariate forecasting [3].

* **ARIMA (AutoRegressive Integrated Moving Average)**: Models linear temporal dependencies.
* **ETS (Exponential Smoothing)**: Models trend and seasonal patterns using weighted averages of past observations.

```R
library(forecast)

# Fitting an ARIMA model automatically using the Hyndman-Khandakar algorithm
# This automatically selects the optimal p (AR), d (differencing), and q (MA) parameters
arima_fit <- auto.arima(synthetic_ts)

# Generating forecasts for the next 12 periods
forecast_values <- forecast(arima_fit, h = 12)

# Plotting the forecast with confidence intervals
plot(forecast_values)
```

### 4. Multivariate Time Series: VAR Models

When multiple time series variables interact dynamically (e.g., GDP, inflation, and interest rates), we model them simultaneously using Vector AutoRegression (VAR) via the `vars` package [1].

```R
library(vars)

# Creating a multivariate time series matrix
macro_data <- cbind(
  gdp = ts(rnorm(100, mean = 2), frequency = 4),
  inflation = ts(rnorm(100, mean = 1.5), frequency = 4)
)

# Selecting optimal lag length and fitting the VAR model
lag_select <- VARselect(macro_data, lag.max = 5, type = "const")
var_model  <- VAR(macro_data, p = lag_select$selection[1], type = "const")

# Impulse Response Functions (IRF) - traces the impact of a shock to one variable on the other
irf_result <- irf(var_model, impulse = "inflation", response = "gdp", n.ahead = 8)
plot(irf_result)
```

### References

* [1] Tsay, R. S. (2014). *An Introduction to Analysis of Financial Data with R*. John Wiley & Sons. [https://doi.org/10.1002/9781118516591](https://doi.org/10.1002/9781118516591)
* [2] Ryan, J. A., & Ulrich, J. M. (2023). *xts: Extensible Time Series*. CRAN Package. [https://github.com/joshuaulrich/xts](https://github.com/joshuaulrich/xts)
* [3] Hyndman, R. J., & Athanasopoulos, G. (2021). *Forecasting: Principles and Practice* (3rd ed.). OTexts. [https://otexts.com/fpp3/](https://otexts.com/fpp3/)
