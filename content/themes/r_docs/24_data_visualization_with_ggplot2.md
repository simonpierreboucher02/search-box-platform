# R
## Data Visualization with ggplot2

The **`ggplot2`** package, developed by Hadley Wickham, is R's premier data visualization library and a core component of the tidyverse [1]. Built upon Leland Wilkinson's **Grammar of Graphics** [2], `ggplot2` allows users to construct complex, multi-layered visualizations by mapping data variables to aesthetic attributes (like position, color, shape, and size) and rendering them using geometric objects (geoms). This document details the layered structure, scales, faceting, themes, and extensions of `ggplot2`.

### 1. The Layered Grammar of Graphics

A `ggplot2` visualization is built by stacking independent layers on top of each other [1] [2]:
* **Data**: The raw dataset (must be a data frame or tibble).
* **Aesthetics (`aes`)**: Maps data columns to visual properties (e.g., $x$-axis, $y$-axis, color, fill, shape).
* **Geoms (`geom_*`)**: Geometric objects that represent the data points (e.g., points, bars, lines).
* **Stats (`stat_*`)**: Statistical transformations (e.g., binning for histograms, smoothing for regression lines).
* **Facets (`facet_*`)**: Creates subplots (small multiples) based on categorical variables.
* **Scales (`scale_*`)**: Controls how data values are mapped to aesthetic space (e.g., log scales, color palettes).
* **Themes (`theme_*`)**: Controls non-data ink and styling (e.g., fonts, background colors, gridlines).

```R
library(ggplot2)
library(dplyr)

# Building a layered scatter plot with a linear regression line
p <- ggplot(data = mtcars, aes(x = hp, y = mpg, color = factor(cyl))) +
  geom_point(size = 3, alpha = 0.8) +
  geom_smooth(method = "lm", se = FALSE, linetype = "dashed") +
  labs(
    title = "Fuel Efficiency vs. Horsepower",
    subtitle = "Fitted by cylinder count",
    x = "Gross Horsepower",
    y = "Miles Per Gallon",
    color = "Cylinders"
  )
```

### 2. Customizing Scales and Colors

Scales control how data is mapped to visual attributes. Choosing appropriate color scales is critical for accessibility and professional publication.

```R
# Applying custom scales and professional color palettes
p_custom <- p +
  scale_x_continuous(limits = c(50, 350), breaks = seq(50, 350, by = 50)) +
  scale_y_log10() + # Logarithmic scale for y-axis
  # Using ColorBrewer palettes (highly recommended for colorblind accessibility)
  scale_color_brewer(palette = "Set1")
```

### 3. Faceting (Small Multiples)

Faceting splits your dataset into subsets and renders a separate plot for each subset, allowing for rapid visual comparison across groups [1].

```R
# 1. facet_wrap: Wraps a 1D sequence of panels into a 2D grid
p_wrap <- p + facet_wrap(~ am, ncol = 2)

# 2. facet_grid: Creates a 2D grid defined by row ~ column variables
p_grid <- p + facet_grid(vs ~ am)
```

### 4. Styling with Themes

Themes control the non-data elements of your plot. `ggplot2` provides several built-in themes, and the `ggthemes` package offers additional options (like Economist or Wall Street Journal styles).

```R
# Applying a clean minimal theme and customizing specific elements
p_styled <- p_custom +
  theme_minimal(base_size = 14) + # Sets base font size to 14
  theme(
    plot.title = element_text(face = "bold", hjust = 0.5), # Bold, centered title
    legend.position = "bottom",                            # Move legend to bottom
    panel.grid.minor = element_blank()                     # Remove minor gridlines
  )
```

### 5. Popular `ggplot2` Extensions

The `ggplot2` ecosystem is highly extensible, with dozens of community-developed packages that add specialized geoms and interactive features [3]:
* **`ggrepel`**: Adds text labels that automatically repel away from each other and data points, preventing overlapping text.
* **`patchwork`**: Simplifies combining separate plots into a single composite layout using intuitive operators (e.g., `p1 + p2 / p3`).
* **`plotly`**: Converts static `ggplot2` plots into interactive, web-ready HTML visualizations with a single function call (`ggplotly(p)`).

```R
library(patchwork)

p1 <- ggplot(mtcars, aes(x = wt, y = mpg)) + geom_point()
p2 <- ggplot(mtcars, aes(x = factor(cyl))) + geom_bar()

# Combining plots side-by-side, then stacking
combined_plot <- (p1 | p2) / p_styled
```

### References

* [1] Wickham, H. (2016). *ggplot2: Elegant Graphics for Data Analysis*. Springer. [https://ggplot2-book.org/](https://ggplot2-book.org/)
* [2] Wilkinson, L. (2005). *The Grammar of Graphics*. Springer Science & Business Media. [https://doi.org/10.1007/0-387-28695-0](https://doi.org/10.1007/0-387-28695-0)
* [3] ggplot2 Extensions Gallery. (2024). [https://exts.ggplot2.tidyverse.org/gallery/](https://exts.ggplot2.tidyverse.org/gallery/)
