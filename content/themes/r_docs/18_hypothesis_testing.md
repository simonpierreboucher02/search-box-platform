# R
## Hypothesis Testing

Hypothesis testing is the mathematical foundation of scientific inquiry, allowing researchers to evaluate claims about populations based on sample data. R provides robust, built-in functions for classical parametric and non-parametric tests. This document details the implementation and interpretation of t-tests, Wilcoxon tests, Chi-Square tests, and normality diagnostics.

### 1. Parametric vs. Non-Parametric Framework

| Test Family | Parametric Test (Assumes Normality) | Non-Parametric Alternative (Distribution-Free) |
| :--- | :--- | :--- |
| **Two Independent Groups** | Student's / Welch's t-test [1] | Wilcoxon Rank-Sum / Mann-Whitney U [1] |
| **Paired Observations** | Paired t-test [1] | Wilcoxon Signed-Rank [1] |
| **Three+ Groups** | One-Way ANOVA (`aov`) | Kruskal-Wallis Test (`kruskal.test`) |

### 2. Comparing Two Means: The t-test

R's `t.test()` function performs both Student's t-test (assuming equal variances) and Welch's t-test (the safer default, which does not assume equal variances) [1].

```R
# Simulating two independent samples
set.seed(123)
group_a <- rnorm(30, mean = 100, sd = 15)
group_b <- rnorm(30, mean = 108, sd = 15)

# 1. Independent Welch's t-test (default)
t_test_result <- t.test(group_a, group_b, alternative = "two.sided")

# 2. Independent Student's t-test (forcing equal variances)
t_student <- t.test(group_a, group_b, var.equal = TRUE)

# 3. Paired t-test (for pre/post designs)
pre_test  <- c(12, 15, 14, 15, 11)
post_test <- c(14, 18, 15, 17, 13)
t_paired  <- t.test(pre_test, post_test, paired = TRUE)
```

### 3. Non-Parametric Alternatives: Wilcoxon Tests

When sample sizes are small or the assumption of normality is severely violated, non-parametric rank-based tests are more appropriate and statistically robust [1].

```R
# 1. Wilcoxon Rank-Sum Test (Independent Samples)
wilcox_independent <- wilcox.test(group_a, group_b)

# 2. Wilcoxon Signed-Rank Test (Paired Samples)
wilcox_paired <- wilcox.test(pre_test, post_test, paired = TRUE)
```

### 4. Categorical Data: Chi-Square Test of Independence

The Chi-Square ($\chi^2$) test evaluates whether there is a statistically significant association between two categorical variables [2].

```R
# Creating a contingency table of survey responses
survey_table <- matrix(c(120, 90, 80, 110), nrow = 2, byrow = TRUE)
rownames(survey_table) <- c("Urban", "Rural")
colnames(survey_table) <- c("Support", "Oppose")

# Contingency Table:
#        Support Oppose
# Urban      120     90
# Rural       80    110

# Performing the Chi-Square Test
chi_test <- chisq.test(survey_table)

# Inspecting observed vs. expected counts
chi_test$observed
chi_test$expected # If expected counts < 5, use fisher.test() instead
```

### 5. Normality Diagnostics

Before applying parametric tests, researchers must evaluate whether the data follows a normal distribution. R provides both statistical tests and visual diagnostics.

#### Shapiro-Wilk Test
The null hypothesis ($H_0$) is that the data is normally distributed. A p-value $< 0.05$ indicates a significant deviation from normality.
```R
shapiro.test(group_a) # Returns p-value > 0.05 (normal)
```

#### Visual Diagnostics (Q-Q Plots)
Visual diagnostics are often preferred over formal tests for large samples, as the Shapiro-Wilk test becomes overly sensitive to minor deviations at large sample sizes.

```R
# Generating a Normal Q-Q Plot
qqnorm(group_a)
qqline(group_a, col = "red") # Adds reference line
```

### References

* [1] Field, A., Miles, J., & Field, Z. (2012). *Discovering Statistics Using R*. SAGE Publications.
* [2] Agresti, A. (2018). *An Introduction to Categorical Data Analysis* (3rd ed.). John Wiley & Sons. [https://doi.org/10.1002/9781119405283](https://doi.org/10.1002/9781119405283)
