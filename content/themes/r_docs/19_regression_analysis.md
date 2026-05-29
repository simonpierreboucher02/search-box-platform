# R
## Regression Analysis

Regression analysis is the primary statistical tool for modeling and analyzing the relationship between a dependent variable (outcome) and one or more independent variables (predictors). R provides an incredibly powerful, native framework for fitting Ordinary Least Squares (OLS) linear models using `lm()` and Generalized Linear Models (GLMs) using `glm()`. This document details model estimation, diagnostics, and predictions in R.

### 1. Ordinary Least Squares (OLS) Linear Regression

Linear regression models the relationship between a continuous dependent variable $Y$ and independent variables $X$ using a linear equation [1]:
$$Y = \beta_0 + \beta_1 X_1 + \beta_2 X_2 + \epsilon$$

```R
# Fitting a multiple linear regression model in R
# Formula Syntax: dependent_variable ~ predictor1 + predictor2
ols_model <- lm(mpg ~ hp + wt, data = mtcars)

# Displaying comprehensive model summary
summary(ols_model)
```

```
Coefficients:
            Estimate Std. Error t value Pr(>|t|)    
(Intercept) 37.22727    1.59879  23.285  < 2e-16 ***
hp          -0.03177    0.00903  -3.519  0.00145 ** 
wt          -3.87783    0.63273  -6.129 1.12e-06 ***
---
Multiple R-squared:  0.8268,	Adjusted R-squared:  0.8148
```

### 2. Regression Diagnostics

An OLS model is only valid if several key mathematical assumptions are met. R provides visual diagnostic plots to test these assumptions [1] [2]:
* **Linearity**: The relationship between predictors and outcome is linear.
* **Homoscedasticity**: The variance of the residuals (errors) is constant.
* **Normality of Residuals**: The residuals are normally distributed.
* **Independence / No Multicollinearity**: Predictors are not highly correlated.

```R
# Plotting the 4 standard diagnostic plots
# 1. Residuals vs Fitted (tests Linearity & Homoscedasticity)
# 2. Normal Q-Q (tests Normality of Residuals)
# 3. Scale-Location (tests Homoscedasticity)
# 4. Residuals vs Leverage (identifies highly influential points / Cook's Distance)
plot(ols_model)
```

#### Multicollinearity Check
Multicollinearity occurs when predictors are highly correlated, inflating the standard errors of the coefficients. We measure this using the Variance Inflation Factor (VIF) from the `car` package. A $\text{VIF} > 5$ indicates problematic multicollinearity [2].

```R
library(car)
vif(ols_model)
```

### 3. Generalized Linear Models (GLMs): Logistic Regression

When the dependent variable is binary (e.g., Success/Failure, Default/No Default), linear regression is inappropriate. We use logistic regression, fitted via `glm()` with a binomial link function [2].

```R
# Fitting a logistic regression model
# family = binomial(link = "logit") is critical
logit_model <- glm(am ~ mpg + hp, data = mtcars, family = binomial(link = "logit"))

# Summarizing the model
summary(logit_model)

# Extracting Odds Ratios (exponentiating the coefficients)
odds_ratios <- exp(coef(logit_model))
```

### 4. Making Predictions

Once a model is fitted and validated, it can be used to generate predictions on new, unseen data [1].

```R
# Creating a new data frame of hypothetical cars
new_cars <- data.frame(
  hp = c(110, 250),
  wt = c(2.5, 4.0)
)

# 1. Predicting MPG with a 95% Confidence Interval
predictions <- predict(ols_model, newdata = new_cars, interval = "confidence")
# Returns: fit, lwr, upr values for each row
```

### References

* [1] James, G., Witten, D., Hastie, T., & Tibshirani, R. (2013). *An Introduction to Statistical Learning: with Applications in R*. Springer. [https://www.statlearning.com/](https://www.statlearning.com/)
* [2] Fox, J., & Weisberg, S. (2019). *An R Companion to Applied Regression* (3rd ed.). SAGE Publications.
