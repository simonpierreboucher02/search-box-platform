# Julia
## Data Analysis and DataFrames.jl

### Tabular Data in Julia
Data analysis in Julia is centered around the **`DataFrames.jl`** package [1]. It provides a highly optimized, flexible, and type-stable structure for managing and manipulating in-memory tabular data, acting as Julia's equivalent to pandas in Python or data.frame in R.

A `DataFrame` is represented as a collection of columns, where each column is a 1D vector of a specific concrete type. This column-oriented layout allows for rapid, cache-friendly operations across columns.

```julia
using DataFrames

# Creating a simple DataFrame
df = DataFrame(
    Name = ["Alice", "Bob", "Charlie"],
    Age = [25, 30, 35],
    Salary = [50000.0, 60000.0, 75000.0]
)
```

### High-Performance I/O with `CSV.jl`
Reading and writing delimited files is managed by the highly optimized, multi-threaded **`CSV.jl`** package [2]. It parses massive text files directly into Julia vectors, fully utilizing all available CPU cores.

```julia
using CSV
# Read a CSV file into a DataFrame, parsing multi-threaded!
df = CSV.read("large_dataset.csv", DataFrame)
```

### Common Data Manipulation Workflows
`DataFrames.jl` provides a clean, unified syntax for data manipulation, heavily utilizing Julia's Symbol syntax and the split-apply-combine paradigm [3].

#### Slicing and Filtering
```julia
# Filter rows where Age > 28
filtered_df = filter(row -> row.Age > 28, df)

# Select specific columns
subset_df = select(df, :Name, :Salary)
```

#### The Split-Apply-Combine Paradigm (`groupby` and `combine`)
```julia
# Group by a column and calculate descriptive statistics
grouped = groupby(df, :Department)
summary_df = combine(grouped, :Salary => mean => :MeanSalary, :Age => median)
```

### Missing Data Handling
In data science, missing values are inevitable. Julia handles missing data natively and type-safely using the `Missing` standard library [4].
* **`missing`**: A sentinel value of type `Missing` representing missing data.
* Columns containing missing values are automatically typed as `Union{T, Missing}` (e.g., `Union{Float64, Missing}`). Because Julia compiles specialized code for Union types, this introduces zero performance overhead compared to non-nullable columns [4].

```julia
# Vector with missing data
data = [1.0, 2.0, missing, 4.0]  # Vector{Union{Float64, Missing}}

# Skip missing values during calculations
total = sum(skipmissing(data))  # 7.0
```

### Querying Frameworks: DataFramesMeta.jl and Tidier.jl
To provide an even more expressive syntax, the ecosystem offers high-level querying packages:
* **`DataFramesMeta.jl`**: Provides macro-based DSLs for readable, chainable data manipulation (similar to dplyr in R) [5].
* **`Tidier.jl`**: A pure Julia implementation of R's tidyverse syntax, allowing tidyverse users to transition to Julia seamlessly while maintaining identical coding patterns [6].

```julia
using DataFramesMeta

# Chainable data manipulation using @chain and macros
result = @chain df begin
    @filter(:Age .> 25)
    @transform(:Salary_Taxed = :Salary * 0.8)
    @select(:Name, :Salary_Taxed)
end
```

### References
* [1] [DataFrames.jl: In-memory tabular data in Julia](https://juliadata.github.io/DataFrames.jl/stable/)
* [2] [CSV.jl: High-performance delimited file parsing](https://github.com/JuliaData/CSV.jl)
* [3] [DataFrames.jl: Split-Apply-Combine](https://juliadata.github.io/DataFrames.jl/stable/man/split_apply_combine/)
* [4] [Julia Documentation: Missing Values](https://docs.julialang.org/en/v1/manual/missing/)
* [5] [JuliaData/DataFramesMeta.jl: Metaprogramming tools for DataFrames](https://github.com/JuliaData/DataFramesMeta.jl)
* [6] [Tidier.jl: Tidy data analysis in Julia](https://github.com/TidierOrg/Tidier.jl)
