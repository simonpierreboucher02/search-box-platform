# R
## Data Visualization with Base R

R possesses an exceptionally powerful, built-in graphics engine often referred to as **Base R Graphics** [1]. Unlike modern layered systems (like `ggplot2`), Base R graphics uses a "painter's model" where elements are drawn sequentially on a canvas. Once an element is drawn, it cannot be modified or removed; instead, subsequent commands add layers (points, lines, text) on top of the existing canvas. This document details the core plotting functions, graphical parameters, and multi-panel layouts in Base R.

### 1. Core High-Level Plotting Functions

High-level functions create a complete new plot on the screen, automatically drawing axes, titles, and data points [2].

| Function | Plot Type | Typical Use Case |
| :--- | :--- | :--- |
| **`plot(x, y)`** | Scatter plot / Line plot | Visualizing the relationship between two continuous variables [2]. |
| **`hist(x)`** | Histogram | Visualizing the distribution of a single continuous variable [2]. |
| **`boxplot(x)`** | Box-and-Whisker plot | Visualizing distributions across different categorical groups [2]. |
| **`barplot(x)`** | Bar chart | Displaying counts or values of categorical variables [2]. |

```R
# 1. Basic Scatter Plot
plot(mtcars$hp, mtcars$mpg,
     main = "Horsepower vs. Fuel Efficiency",
     xlab = "Gross Horsepower",
     ylab = "Miles Per Gallon",
     pch = 19,          # Plotting character (19 is solid circle)
     col = "darkblue",  # Point color
     cex = 1.2)         # Character expansion (point size multiplier)

# 2. Histogram with custom bins
hist(mtcars$mpg,
     breaks = 10,
     col = "lightgreen",
     main = "Distribution of MPG",
     xlab = "Miles Per Gallon")
```

### 2. Low-Level Graphical Additions

Low-level functions do not create a new plot; instead, they add elements (lines, points, text, legends) to the active canvas [1].

```R
# Creating the base scatter plot
plot(mtcars$hp, mtcars$mpg, main = "Scatter Plot with Fit Line", pch = 19)

# 1. Adding a linear regression fit line
fit <- lm(mpg ~ hp, data = mtcars)
abline(fit, col = "red", lwd = 2, lty = 2) # lwd = line width, lty = line type (dashed)

# 2. Adding points for a specific subset
points(mtcars$hp[mtcars$cyl == 8], mtcars$mpg[mtcars$cyl == 8], col = "blue", pch = 17, cex = 1.5)

# 3. Adding a text label
text(x = 300, y = 30, labels = "Outlier?", col = "darkred", font = 2) # font = 2 is bold

# 4. Adding a legend
legend("topright", legend = c("All Cars", "8 Cylinder"), col = c("black", "blue"), pch = c(19, 17))
```

### 3. Global Graphical Parameters (`par`)

The **`par()`** function is used to query or set global graphical parameters. These parameters control margins, text size, line styles, and canvas backgrounds, and remain active until the R session is closed or reset [1].

```R
# Saving the default parameters before modification (Best Practice)
original_par <- par(no.readonly = TRUE)

# Modifying global parameters
par(
  mar = c(5, 5, 4, 2) + 0.1, # Inner margins (bottom, left, top, right) in lines
  bg = "whitesmoke",         # Background color
  las = 1                    # Rotate axis labels to be always horizontal
)

# Plotting with new global styles
plot(mtcars$wt, mtcars$mpg, pch = 19)

# Resetting parameters back to default
par(original_par)
```

### 4. Multi-Panel Layouts

Base R provides two methods to draw multiple plots within a single window: `par(mfrow)` and the more flexible `layout()` [2].

```R
# 1. Using par(mfrow) - Creates a 2x2 grid, filled row-by-row
par(mfrow = c(2, 2))
plot(mtcars$wt, mtcars$mpg, main = "Plot 1")
hist(mtcars$mpg, main = "Plot 2")
boxplot(mtcars$mpg ~ mtcars$cyl, main = "Plot 3")
barplot(table(mtcars$cyl), main = "Plot 4")

# Reset grid
par(mfrow = c(1, 1))

# 2. Using layout() - Allows complex, unequal panel sizes
# Grid specification matrix: Plot 1 on top (spans 2 columns), Plot 2 and 3 on bottom
grid_matrix <- matrix(c(1, 1, 2, 3), nrow = 2, ncol = 2, byrow = TRUE)
layout(grid_matrix)

plot(mtcars$wt, mtcars$mpg, main = "Large Top Plot")
hist(mtcars$mpg, main = "Bottom Left")
boxplot(mtcars$mpg ~ mtcars$cyl, main = "Bottom Right")

# Reset layout
layout(1)
```

### References

* [1] Murrell, P. (2018). *R Graphics* (3rd ed.). Chapman and Hall/CRC. [https://doi.org/10.1201/9781315159515](https://doi.org/10.1201/9781315159515)
* [2] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
