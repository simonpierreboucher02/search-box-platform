# R
## Reproducible Research (R Markdown, Quarto)

Reproducible research is the practice of publishing data, code, and narrative text together in a single, executable document [1]. This ensures that any reader can re-run the analysis and obtain the exact same results, figures, and tables. In R, this is achieved using **R Markdown** or its modern, multi-language successor, **Quarto** [2]. This document details the syntax, chunk options, and publishing workflows for reproducible documents.

### 1. R Markdown vs. Quarto

While R Markdown has been the industry standard for a decade, Posit introduced Quarto in 2022 as a unified, next-generation publishing system [2].

| Feature | R Markdown (`.Rmd`) | Quarto (`.qmd`) |
| :--- | :--- | :--- |
| **Engine** | Knit_r / Pandoc | Jupyter / Knit_r / Pandoc [2] |
| **Languages** | Primarily R | R, Python, Julia, Observable JS [2] |
| **Syntax** | Package-specific configurations | Standardized YAML-based metadata [2] |
| **Core Formats** | Documents, Presentations, Books | Documents, Presentations, Dashboards, Websites, Books [2] |

### 2. Anatomy of a Reproducible Document

An `.Rmd` or `.qmd` file consists of three components [1]:
1. **YAML Metadata**: Configures global document options (output format, title, author, themes).
2. **Markdown Narrative**: Structured text using standard Markdown syntax.
3. **Code Chunks**: Executable blocks of R code.

```yaml
---
title: "Quarterly Financial Analysis"
author: "Manus AI"
date: "2026-05-29"
format:
  html:
    theme: cosmo
    toc: true
    code-fold: true
---
```

### 3. Code Chunk Options

Code chunks are executed sequentially. You can control how each chunk behaves using chunk options, specified at the top of the chunk [1] [2].

* **`echo`**: `true` or `false`. Controls whether the source code is displayed in the output document.
* **`eval`**: `true` or `false`. Controls whether the code chunk is actually executed.
* **`warning`**: `true` or `false`. Controls whether R warnings are printed in the document.
* **`message`**: `true` or `false`. Controls whether R package startup messages are printed.
* **`cache`**: `true` or `false`. Caches chunk execution results, saving time on heavy computations.

#### Quarto Chunk Syntax (The `#|` Hash-Pipe)
Quarto introduces a clean, unified syntax where chunk options are specified *inside* the chunk using the `#|` prefix, rather than in the curly braces [2].

```qmd
```{r}
#| label: load-data
#| echo: false
#| message: false
#| warning: false

library(readr)
my_data <- read_csv("data.csv")
```
```

### 4. Tables and Visualizations

For professional, reproducible reports, tables and plots must be rendered dynamically from the code [1].

```qmd
```{r}
#| label: plot-mpg
#| fig-cap: "Relationship between weight and fuel efficiency."
#| fig-width: 6
#| fig-height: 4

library(ggplot2)
ggplot(mtcars, aes(x = wt, y = mpg)) + 
  geom_point(color = "darkblue") +
  theme_minimal()
```
```

#### Professional Tables with `knitr::kable` and `gt`
Never paste static tables. Use dynamic rendering packages like `knitr::kable` or the advanced **`gt`** (Grammar of Tables) package [3].

```R
library(gt)

# Creating a beautiful, publication-ready HTML table
mtcars %>%
  head(5) %>%
  gt() %>%
  tab_header(
    title = "Car Performance Metrics",
    subtitle = "Top 5 observations from the mtcars dataset"
  ) %>%
  fmt_number(columns = c(mpg, disp), decimals = 1)
```

### References

* [1] Xie, Y., Allaire, J. J., & Grolemund, G. (2018). *R Markdown: The Definitive Guide*. Chapman and Hall/CRC. [https://bookdown.org/yihui/rmarkdown/](https://bookdown.org/yihui/rmarkdown/)
* [2] Quarto Documentation. (2024). *Getting Started with Quarto*. [https://quarto.org/](https://quarto.org/)
* [3] Iannone, R., et al. (2024). *gt: Easily Create Presentation-Ready Display Tables*. CRAN Package. [https://gt.rstudio.com/](https://gt.rstudio.com/)
