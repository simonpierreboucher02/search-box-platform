# R
## Machine Learning in R

Machine learning (ML) involves building predictive models from data. Historically, machine learning in R was fragmented, with different packages (e.g., `randomForest`, `e1071`, `rpart`) using inconsistent APIs and argument names. Today, R's machine learning landscape is unified under the **`tidymodels`** framework, a modern, tidyverse-aligned ecosystem that simplifies model specification, preprocessing, tuning, and evaluation [1]. This document details the end-to-end ML workflow using `tidymodels`.

### 1. Data Splitting and Resampling (`rsample`)

The first step in machine learning is splitting the dataset into training and testing sets to prevent overfitting and ensure generalizability [2].

```R
library(tidymodels)

# Setting seed for reproducibility
set.seed(42)

# 1. Splitting data: 80% Training, 20% Testing
# strata = 'am' ensures balanced class distributions in both splits
data_split <- initial_split(mtcars, prop = 0.80, strata = am)
train_data <- training(data_split)
test_data  <- testing(data_split)

# 2. Creating V-Fold Cross-Validation folds (for model tuning)
cv_folds <- vfold_cv(train_data, v = 5, strata = am)
```

### 2. Feature Engineering and Preprocessing (`recipes`)

The **`recipes`** package provides a pipeable interface to define data preprocessing steps (e.g., imputation, scaling, dummy encoding) [2].

```R
# Defining a preprocessing recipe
ml_recipe <- recipe(am ~ hp + wt + cyl + gear, data = train_data) %>%
  step_impute_median(all_numeric_predictors()) %>% # Impute missing numeric values
  step_dummy(cyl, gear) %>%                       # One-hot encode categorical variables
  step_normalize(all_numeric_predictors())        # Center and scale numeric predictors
```

### 3. Model Specification (`parsnip`)

The **`parsnip`** package decouples model specification from the underlying execution engine (package), providing a single, consistent interface for dozens of algorithms [3].

```R
# Specifying a Random Forest Classifier
rf_spec <- rand_forest(
  mtry = tune(),      # Hyperparameter to tune
  trees = 500,        # Fixed hyperparameter
  min_n = tune()      # Hyperparameter to tune
) %>%
  set_mode("classification") %>%
  set_engine("ranger") # Uses the highly optimized 'ranger' C++ package under the hood
```

### 4. Combining into a `workflow` and Hyperparameter Tuning

A **`workflow`** bundles the preprocessing recipe and model specification into a single, cohesive object [1].

```R
# Bundling recipe and model
ml_workflow <- workflow() %>%
  add_recipe(ml_recipe) %>%
  add_model(rf_spec)

# 1. Defining a tuning grid
grid_spec <- grid_regular(
  mtry(range = c(1, 3)),
  min_n(range = c(2, 8)),
  levels = 3
)

# 2. Tuning hyperparameters over the cross-validation folds
tune_results <- tune_grid(
  object = ml_workflow,
  resamples = cv_folds,
  grid = grid_spec,
  metrics = metric_set(roc_auc, accuracy)
)
```

### 5. Final Model Fitting and Evaluation

Once tuning is complete, we select the best hyperparameters, finalize the workflow, and evaluate performance on the held-out test set [2].

```R
# 1. Select the best hyperparameter combination based on ROC AUC
best_hyperparameters <- select_best(tune_results, metric = "roc_auc")

# 2. Finalize the workflow with the best parameters
final_workflow <- finalize_workflow(ml_workflow, best_hyperparameters)

# 3. Last Fit: Fits the finalized model on the ENTIRE training set
# and evaluates it on the test set in a single step
final_fit <- last_fit(final_workflow, split = data_split)

# 4. Extracting performance metrics
test_metrics <- collect_metrics(final_fit)

# 5. Extracting predictions for plotting a ROC curve
test_predictions <- collect_predictions(final_fit)
test_predictions %>%
  roc_curve(truth = am, .pred_0) %>%
  autoplot()
```

### References

* [1] Kuhn, M., & Silge, J. (2022). *Tidy Modeling with R*. O'Reilly Media. [https://www.tmwr.org/](https://www.tmwr.org/)
* [2] Kuhn, M., & Wickham, H. (2020). *Tidymodels: a collection of packages for modeling and machine learning using tidyverse principles*. [https://www.tidymodels.org/](https://www.tidymodels.org/)
* [3] Kuhn, M., & Vaughan, D. (2023). *parsnip: A Common API to Modeling and Analysis Methods*. CRAN Package. [https://parsnip.tidymodels.org/](https://parsnip.tidymodels.org/)
