# R
## String Processing

Text manipulation and pattern matching are fundamental skills in data science, especially when dealing with unstructured data, survey responses, or web scraping. While base R provides robust regular expression (regex) tools, they suffer from inconsistent naming conventions and arguments. The tidyverse **`stringr`** package, built on top of the highly performant C-level **`stringi`** library, provides a clean, consistent, and intuitive framework for string processing [1].

### 1. Base R vs. `stringr` Syntax

The table below contrasts the naming conventions and parameter orders of base R and `stringr` [1]:

| Task | Base R Function | `stringr` Function | Parameter Order (`stringr`) |
| :--- | :--- | :--- | :--- |
| **Detect pattern** | `grepl(pattern, x)` | `str_detect(string, pattern)` | `(string, pattern)` |
| **Extract match** | `regmatches(x, regexpr(pattern, x))` | `str_extract(string, pattern)` | `(string, pattern)` |
| **Replace first** | `sub(pattern, replacement, x)` | `str_replace(string, pattern, replacement)` | `(string, pattern, replacement)` |
| **Replace all** | `gsub(pattern, replacement, x)` | `str_replace_all(string, pattern, replacement)` | `(string, pattern, replacement)` |
| **String length** | `nchar(x)` | `str_length(string)` | `(string)` |
| **Substring** | `substr(x, start, stop)` | `str_sub(string, start, end)` | `(string, start, end)` |

### 2. Core `stringr` Operations

```R
library(stringr)

emails <- c("alice@company.com", "bob_smith@gmail.com", "charlie_invalid")

# 1. Detect if string contains a pattern
has_domain <- str_detect(emails, "@") # Returns: TRUE TRUE FALSE

# 2. Extract specific parts of a string
domains <- str_extract(emails, "@[a-zA-Z0-9.-]+") # Returns: "@company.com" "@gmail.com" NA

# 3. Replace patterns
clean_emails <- str_replace_all(emails, "_", ".") # Replaces underscores with dots

# 4. Padding and Truncating
# Useful for preparing ID codes or displaying text
padded_ids <- str_pad(c("1", "42", "305"), width = 4, side = "left", pad = "0")
# Returns: "0001" "0042" "0305"
```

### 3. Regular Expressions (Regex) in R

Regular expressions are a mini-language used to describe text patterns [2]. R requires double-escaping (`\\`) for special characters because the backslash is also the escape character for R's character vectors.

#### Essential Regex Metacharacters
* **Anchors**: `^` (start of string), `$` (end of string).
* **Character Classes**: `\\d` (any digit), `\\w` (any alphanumeric character), `\\s` (any whitespace).
* **Quantifiers**: `*` (0 or more), `+` (1 or more), `?` (0 or 1), `{n,m}` (between $n$ and $m$ matches).
* **Sets**: `[A-Z]` (any uppercase letter), `[^0-9]` (any character except digits).

```R
# Matching phone numbers with pattern: (XXX) XXX-XXXX or XXX-XXX-XXXX
phone_pattern <- "^(\\(?\\d{3}\\)?[- ]?)?\\d{3}-\\d{4}$"

test_numbers <- c("123-456-7890", "(123) 456-7890", "invalid-phone")
str_detect(test_numbers, phone_pattern)
# Returns: TRUE TRUE FALSE
```

### 4. Splitting and Joining Strings

```R
# Splitting strings into lists of vectors
sentence <- "R is a statistical programming language"
words <- str_split(sentence, " ") # Returns a list containing a vector of words

# Joining (concatenating) vectors into a single string
joined_str <- str_c(c("R", "Python", "Julia"), collapse = " | ")
# Returns: "R | Python | Julia"
```

### References

* [1] Wickham, H. (2023). *stringr: Simple, Consistent Wrappers for Common String Operations*. CRAN Package. [https://stringr.tidyverse.org/](https://stringr.tidyverse.org/)
* [2] Wickham, H., & Grolemund, G. (2017). *Strings with stringr*. In *R for Data Science*. O'Reilly Media. [https://r4ds.had.co.nz/strings.html](https://r4ds.had.co.nz/strings.html)
