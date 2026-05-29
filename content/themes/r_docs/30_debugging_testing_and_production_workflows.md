# R
## Debugging, Testing, and Production Workflows

Transitioning R code from an interactive exploratory notebook (like RStudio or Jupyter) to a stable, production-grade automated pipeline requires robust software engineering practices. This document details the diagnostic tools for debugging runtime errors, static code analysis (linting), unit testing pipelines, and scheduling automated scripts for production deployments.

### 1. Interactive Debugging Tools

When a script fails with a runtime error, R provides several interactive tools to pause execution and inspect the call stack and variable states [1].

* **`traceback()`**: Prints the call stack, showing the exact sequence of nested function calls that led to the error. Run this immediately after an error occurs.
* **`browser()`**: Pauses execution and opens an interactive console *inside* the function's environment. This allows you to step through the code line-by-line, inspect local variables, and evaluate expressions.
* **`recover()`**: An advanced error handler that lists the active frames on the call stack and allows you to select any frame to open a browser inside.

```R
# Setting global option to automatically open recover menu on error
options(error = recover)

# Inserting a browser() checkpoint for step-by-step debugging
calculate_metrics <- function(data) {
  # Perform some transformations
  clean_data <- na.omit(data)
  
  # Execution pauses here, opening an interactive console
  browser() 
  
  result <- mean(clean_data$value)
  return(result)
}
```

### 2. Static Code Analysis: Linting and Formatting

Static analysis tools analyze code without executing it, identifying syntax errors, stylistic violations, and potential bugs [2].

* **`lintr`**: Performs static analysis, checking your code against industry-standard style guides (like the Tidyverse Style Guide) and identifying unused variables, missing packages, or syntax issues.
* **`styler`**: Automatically formats your R scripts to comply with the Tidyverse Style Guide, adding consistent spacing, indentation, and line breaks.

```R
library(lintr)
library(styler)

# 1. Lint a specific file
lint("production_pipeline.R")

# 2. Automatically reformat a file in-place
style_file("production_pipeline.R")
```

### 3. Production Workflows and Automated Scheduling

Deploying R in production typically involves running scripts on a recurring schedule (e.g., generating a financial report every Monday morning).

#### Best Practices for Production Scripts
1. **Never use relative paths** that depend on the active working directory of the user's IDE. Use the **`here`** package to resolve paths relative to the project root directory [3].
2. **Log everything**. Use the **`logger`** package to write structured logs to text files for auditing and troubleshooting [4].
3. **Handle errors gracefully**. Wrap critical I/O or API calls in `tryCatch()` to prevent a single transient network failure from crashing the entire pipeline.

```R
# Example of a robust production script template
library(here)
library(logger)

log_appender(appender_file("pipeline_execution.log"))
log_info("Starting daily data ingestion pipeline...")

tryCatch({
  raw_data <- readr::read_csv(here("data", "daily_input.csv"))
  processed_data <- raw_data %>% dplyr::mutate(processed_at = Sys.time())
  readr::write_csv(processed_data, here("output", "daily_output.csv"))
  log_info("Pipeline completed successfully. Output written to disk.")
}, error = function(e) {
  log_error("Pipeline failed! Error message: {e$message}")
  # Trigger alert system or email here
})
```

#### Scheduling Execution (Cron and Task Scheduler)
* **Linux/macOS (cron)**: Schedule execution using the system's cron daemon. The `cronR` package provides an R interface to manage cron jobs.
* **Windows (Task Scheduler)**: Schedule execution using Windows Task Scheduler. The `taskscheduleR` package provides an R interface to manage these tasks.

```bash
# Example crontab entry to run an R script every day at 6:00 AM
0 6 * * * /usr/bin/Rscript /home/ubuntu/production_pipeline.R >> /home/ubuntu/pipeline_cron.log 2>&1
```

### References

* [1] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
* [2] Hester, J., et al. (2024). *lintr: A 'Linter' for R Code*. CRAN Package. [https://lintr.r-lib.org/](https://lintr.r-lib.org/)
* [3] Müller, K. (2020). *here: A Simpler Way to Find Your Files*. CRAN Package. [https://here.r-lib.org/](https://here.r-lib.org/)
* [4] Daróczi, G. (2024). *logger: A Lightweight, Modern and Flexible Logging Utility for R*. CRAN Package. [https://daroczig.github.io/logger/](https://daroczig.github.io/logger/)
