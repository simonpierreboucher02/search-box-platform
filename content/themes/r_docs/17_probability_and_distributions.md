# R
## Probability and Distributions

R contains an exceptionally comprehensive suite of built-in functions for working with probability distributions [1]. For every standard statistical distribution, R provides four distinct functions distinguished by their prefixes: `d` (density/probability mass), `p` (cumulative distribution), `q` (quantile function), and `r` (random generation). This document details the naming conventions, mathematical concepts, and usage of these functions.

### 1. The `d`, `p`, `q`, and `r` Naming Framework

To use any probability distribution in R, combine the appropriate prefix with the distribution's abbreviated name [2]:

* **`d` (Density)**: Returns the Probability Density Function (PDF) value for continuous variables, or the Probability Mass Function (PMF) value for discrete variables.
* **`p` (Probability)**: Returns the Cumulative Distribution Function (CDF) value, $P(X \le x)$. Useful for calculating p-values.
* **`q` (Quantile)**: The inverse of the CDF. Returns the value $x$ such that $P(X \le x) = q$. Useful for finding critical values and confidence intervals.
* **`r` (Random)**: Generates a vector of pseudo-random draws from the specified distribution.

```
Distribution       Abbreviation      Prefixes
Normal             norm              dnorm, pnorm, qnorm, rnorm
Binomial           binom             dbinom, pbinom, qbinom, rbinom
Poisson            pois              dpois, ppois, qpois, rpois
t (Student's t)    t                 dt, pt, qt, rt
F (Fisher's F)     f                 df, pf, qf, rf
Chi-Square         chisq             dchisq, pchisq, qchisq, rchisq
```

### 2. Continuous Distributions: The Normal Distribution

The normal (Gaussian) distribution is the cornerstone of classical statistical inference [1].

```R
# Parameters: mean (mu) and sd (sigma)
mu <- 100
sigma <- 15

# 1. dnorm: Density at x = 115 (height of the normal curve)
density_val <- dnorm(115, mean = mu, sd = sigma)

# 2. pnorm: Probability of drawing a value <= 115 (CDF)
prob_less_115 <- pnorm(115, mean = mu, sd = sigma) # Returns ~0.8413 (84.13%)

# Probability of drawing a value > 115 (Upper tail)
prob_more_115 <- pnorm(115, mean = mu, sd = sigma, lower.tail = FALSE) # Returns ~0.1587

# 3. qnorm: Find the 95th percentile value
p95 <- qnorm(0.95, mean = mu, sd = sigma) # Returns ~124.67

# 4. rnorm: Generate 1000 random draws
random_draws <- rnorm(1000, mean = mu, sd = sigma)
```

### 3. Discrete Distributions: The Binomial Distribution

Discrete distributions represent counts or binary outcomes. The binomial distribution models the number of successes in $n$ independent trials [1].

```R
# Parameters: size (number of trials) and prob (probability of success on each trial)
trials <- 10
p_success <- 0.5 # Fair coin flip

# 1. dbinom: Probability of getting EXACTLY 5 heads (PMF)
prob_exact_5 <- dbinom(5, size = trials, prob = p_success) # Returns ~0.2461 (24.61%)

# 2. pbinom: Probability of getting 5 or FEWER heads (CDF)
prob_less_equal_5 <- pbinom(5, size = trials, prob = p_success) # Returns ~0.6230
```

### 4. Setting the Random Seed for Reproducibility

Because computers generate pseudo-random numbers using deterministic algorithms, starting from the same initial state guarantees identical results [2]. In academic research, finance, and machine learning, **always set the seed** before any operation involving random sampling or generation.

```R
# Setting the seed to an arbitrary integer
set.seed(42)
draws1 <- rnorm(5)

set.seed(42)
draws2 <- rnorm(5)

# Checking equality (will return TRUE)
all(draws1 == draws2)
```

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Gentle, J. E. (2009). *Computational Statistics*. Springer Science & Business Media. [https://doi.org/10.1007/978-0-387-98144-4](https://doi.org/10.1007/978-0-387-98144-4)
