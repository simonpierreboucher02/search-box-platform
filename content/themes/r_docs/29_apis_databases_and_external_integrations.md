# R
## APIs, Databases, and External Integrations

Modern data science workflows require R to interact seamlessly with external services, databases, and web APIs. This document details how to connect R to relational databases, perform robust HTTP requests to REST APIs using `httr2`, and deploy R models as production-ready web APIs using `plumber` [1].

### 1. Connecting to Relational Databases (`DBI` and `dbplyr`)

The **`DBI`** package defines a standardized interface for connecting R to relational database management systems (RDBMS) [2]. The **`dbplyr`** package takes this further by allowing developers to write standard `dplyr` code that is automatically translated into SQL and executed directly inside the database [3].

```R
library(DBI)
library(dplyr)
library(dbplyr)

# 1. Establishing a connection (example using PostgreSQL)
con <- dbConnect(
  RPostgres::Postgres(),
  dbname = "production_db",
  host = "localhost",
  port = 5432,
  user = Sys.getenv("DB_USER"),
  password = Sys.getenv("DB_PASS")
)

# 2. Creating a lazy reference to a database table
db_table <- tbl(con, "sales_records")

# 3. Querying using dplyr (executed inside the database via translation)
sales_summary <- db_table %>%
  filter(year == 2026) %>%
  group_by(region) %>%
  summarise(total_revenue = sum(amount, na.rm = TRUE)) %>%
  show_query() # Prints the generated SQL query

# 4. Pulling the final aggregated results into R memory as a tibble
local_results <- collect(sales_summary)

# Always disconnect when finished
dbDisconnect(con)
```

### 2. Consuming REST APIs (`httr2`)

The **`httr2`** package provides a modern, pipeable, and highly robust HTTP client for R, replacing the legacy `httr` package [4]. It handles request construction, authentication, rate-limiting, and error checking out of the box.

```R
library(httr2)

# 1. Defining the base request
req <- request("https://api.github.com/repos/tidyverse/dplyr") %>%
  req_headers("Accept" = "application/vnd.github.v3+json") %>%
  req_user_agent("Manus AI Agent")

# 2. Executing the request and parsing the JSON response
response <- req %>%
  req_perform() %>%
  resp_body_json()

# Extracting specific data
repo_stars <- response$stargazers_count
```

### 3. Creating APIs from R Code (`plumber`)

The **`plumber`** package allows developers to expose existing R functions as REST API endpoints simply by adding special comments (`#*`) above the functions [5]. This is the standard method for deploying trained R models into production environments where they can be queried by external applications written in Python, Java, or JavaScript.

```R
# Save this file as api_endpoints.R

#* @apiTitle Predictive Model API
#* @apiDescription Exposes our trained linear model as a REST API.

#* Predict Miles Per Gallon based on weight and horsepower
#* @param wt Car weight (1000 lbs)
#* @param hp Gross horsepower
#* @get /predict_mpg
function(wt, hp) {
  # Coercing character parameters from HTTP request to numeric
  weight <- as.numeric(wt)
  horsepower <- as.numeric(hp)
  
  # Predict using a pre-loaded model object
  prediction <- predict(ols_model, newdata = data.frame(wt = weight, hp = horsepower))
  
  # Return as JSON
  list(predicted_mpg = as.numeric(prediction))
}
```

To run this API in your local R session:

```R
library(plumber)

# Instantiating and running the router
pr <- plumb("api_endpoints.R")
pr$run(port = 8000)
```

### References

* [1] CRAN Task View: Databases with R. (2024). [https://cran.r-project.org/view=Databases](https://cran.r-project.org/view=Databases)
* [2] R Special Interest Group on Databases (R-SIG-DB), Wickham, H., & Müller, K. (2024). *DBI: R Database Interface*. CRAN Package. [https://dbi.r-db.org/](https://dbi.r-db.org/)
* [3] Wickham, H., et al. (2023). *dbplyr: A 'dplyr' Back-End for Databases*. CRAN Package. [https://dbplyr.tidyverse.org/](https://dbplyr.tidyverse.org/)
* [4] Wickham, H. (2023). *httr2: Perform HTTP Requests and Process the Responses*. CRAN Package. [https://httr2.r-lib.org/](https://httr2.r-lib.org/)
* [5] Schloerke, B., & Allen, T. (2024). *plumber: An API Generator for R*. CRAN Package. [https://www.rplumber.io/](https://www.rplumber.io/)
