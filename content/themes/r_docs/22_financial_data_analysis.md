# R
## Financial Data Analysis

R is widely recognized as the industry standard in quantitative finance and portfolio management due to its extensive coverage of econometric and mathematical modeling tools. Financial data analysis requires specialized workflows to download market data, calculate asset returns, evaluate portfolio risk, and optimize asset allocation. This document details the implementation of these tasks using the classic R quantitative finance stack: `quantmod` and `PerformanceAnalytics`.

### 1. Retrieving Market Data (`quantmod`)

The **`quantmod`** package provides a complete framework for quantitative financial modeling, including data acquisition from public APIs (such as Yahoo Finance) and technical analysis plotting [1].

```R
library(quantmod)

# Downloading historical stock prices for Apple Inc. (AAPL)
# Automatically creates an xts object named 'AAPL' in the global environment
getSymbols("AAPL", from = "2025-01-01", to = "2026-05-29", src = "yahoo")

# Inspecting the structure of the retrieved data
head(AAPL)
# AAPL.Open, AAPL.High, AAPL.Low, AAPL.Close, AAPL.Volume, AAPL.Adjusted
```

### 2. Return Calculations and Data Transformations

Raw prices are non-stationary and difficult to model directly. Financial analysts transform prices into **returns** (simple or logarithmic) to ensure stationarity and statistical comparability [2].

```R
# 1. Calculating Daily Simple Returns
aapl_returns <- DailyReturn(Cl(AAPL)) # Cl() extracts the Close price column

# 2. Calculating Log Returns (preferred for academic research and statistical modeling)
aapl_log_returns <- diff(log(Cl(AAPL)))
aapl_log_returns <- na.omit(aapl_log_returns) # Remove the first row which becomes NA
```

### 3. Portfolio Performance and Risk Analysis (`PerformanceAnalytics`)

The **`PerformanceAnalytics`** package provides a rich set of econometric functions for performance and risk analysis of financial instruments or portfolios [3].

```R
library(PerformanceAnalytics)

# Simulating return streams for two assets
set.seed(42)
asset_returns <- cbind(
  Asset_A = rnorm(100, mean = 0.0005, sd = 0.01),
  Asset_B = rnorm(100, mean = 0.0008, sd = 0.015)
)
asset_returns <- xts(asset_returns, order.by = seq(as.Date("2026-01-01"), length = 100, by = "days"))

# 1. Calculating Sharpe Ratio (Reward-to-Volatility)
# Assuming a risk-free rate of 0
sharpe <- SharpeRatio(asset_returns, Rf = 0, FUN = "StdDev")

# 2. Calculating Value at Risk (VaR)
# Estimates the maximum potential loss at a 95% confidence level
var_historical <- VaR(asset_returns, p = 0.95, method = "historical")
var_gaussian   <- VaR(asset_returns, p = 0.95, method = "gaussian")

# 3. Generating a Cumulative Return Plot with Drawdowns
charts.PerformanceSummary(asset_returns, main = "Performance Summary")
```

### 4. Portfolio Optimization

Modern Portfolio Theory (MPT), pioneered by Harry Markowitz, seeks to find the "efficient frontier" of portfolios that maximize expected return for a given level of risk. The `PortfolioAnalytics` package provides advanced tools to solve these optimization problems [3].

```R
library(PortfolioAnalytics)

# Defining a portfolio specification
port_spec <- portfolio.spec(assets = colnames(asset_returns))

# Adding constraints
port_spec <- add.constraint(portfolio = port_spec, type = "full_investment") # Weights sum to 1
port_spec <- add.constraint(portfolio = port_spec, type = "long_only")       # No short selling

# Adding objective: Minimize Variance (Risk)
port_spec <- add.objective(portfolio = port_spec, type = "risk", name = "var")

# Running the optimization
optimized_portfolio <- optimize.portfolio(R = asset_returns, portfolio = port_spec, optimize_method = "ROI")
```

### References

* [1] Ryan, J. A., & Ulrich, J. M. (2023). *quantmod: Quantitative Financial Modelling Framework*. CRAN Package. [https://www.quantmod.com/](https://www.quantmod.com/)
* [2] Tsay, R. S. (2014). *An Introduction to Analysis of Financial Data with R*. John Wiley & Sons. [https://doi.org/10.1002/9781118516591](https://doi.org/10.1002/9781118516591)
* [3] Peterson, B. G., Carl, P., et al. (2023). *PerformanceAnalytics: Econometric Tools for Performance and Risk Analysis*. CRAN Package. [https://cran.r-project.org/package=PerformanceAnalytics](https://cran.r-project.org/package=PerformanceAnalytics)
