# R
## Date and Time Handling

Handling dates and times in programming is notoriously complex due to leap years, daylight saving time (DST) transitions, and varying time zone offsets. While base R represents dates using the `Date` class and date-times using the `POSIXct` and `POSIXlt` classes [1], manipulating them can be highly verbose and error-prone. The tidyverse **`lubridate`** package simplifies date-time arithmetic, parsing, and time zone management [2].

### 1. Parsing Dates and Times

`lubridate` provides intuitive, order-based parsing functions. Rather than specifying complex format strings (like `%Y-%m-%d`), you call a function named after the sequence of elements in your character string [2]:
* `ymd()`: Year-Month-Day
* `mdy()`: Month-Day-Year
* `dmy_hms()`: Day-Month-Year Hours:Minutes:Seconds

```R
library(lubridate)

# Parsing various formats automatically
date1 <- ymd("2026-05-29")
date2 <- mdy("May 29, 2026")
date3 <- dmy_hms("29/05/2026 14:30:15")

# Checking class
class(date1) # Returns "Date"
class(date3) # Returns c("POSIXct", "POSIXt")
```

### 2. Extracting and Modifying Components

Once a date-time object is parsed, you can easily extract or modify individual components using intuitive getter/setter functions [2].

```R
dt <- ymd_hms("2026-05-29 14:30:15")

# Getters
year(dt)       # Returns 2026
month(dt)      # Returns 5
day(dt)        # Returns 29
wday(dt, label = TRUE) # Returns Fri (Friday)

# Setters
year(dt) <- 2027 # Updates the year to 2027 in place
```

### 3. Time Zone Management

R represents time zones using the **IANA** time zone database (e.g., `"America/New_York"`, `"Europe/Paris"`, `"Asia/Tokyo"`). `lubridate` provides two critical functions to handle time zones [2]:

* **`with_tz()`**: Displays the *exact same instant* in time from the perspective of a different time zone.
* **`force_tz()`**: Keeps the *clock time* the same but changes the time zone, resulting in a completely different instant in time (typically used to correct mis-imported data).

```R
# Standard UTC time
ny_time <- ymd_hms("2026-05-29 12:00:00", tz = "America/New_York")

# 1. Same instant, viewed in Paris (adds 6 hours)
paris_view <- with_tz(ny_time, tzone = "Europe/Paris")
# Returns: "2026-05-29 18:00:00 CEST"

# 2. Force time zone (keeps clock at 12:00:00, but shifts instant)
forced_view <- force_tz(ny_time, tzone = "Europe/Paris")
# Returns: "2026-05-29 12:00:00 CEST"
```

### 4. Date-Time Arithmetic: Durations, Intervals, and Periods

`lubridate` distinguishes between three concepts of time spans [2]:
1. **Durations** (`duration`): An exact number of seconds (unaffected by DST or leap years).
2. **Periods** (`period`): Human-centric time units (respects calendar anomalies like leap years and DST transitions).
3. **Intervals** (`interval`): A specific span of time between a start and end date-time.

```R
# 1. Durations (exact seconds)
ddays(1) # Returns "86400s (~1 day)"
dyears(1) # Returns "31557600s (~365.25 days)"

# 2. Periods (human clock time)
days(1) # Returns "1d"
months(1) # Returns "1m"

# 3. Arithmetic differences
leap_start <- ymd("2024-02-28")

# Adding 1 year as a period (lands on Feb 28, 2025)
leap_start + years(1) # Returns "2025-02-28"

# Adding 1 year as a duration (lands on Feb 27, 2025 due to exact 365.25 days calculation)
leap_start + dyears(1) # Returns "2025-02-27"
```

### References

* [1] R Core Team. (2024). *An Introduction to R*. R Foundation for Statistical Computing. [https://cran.r-project.org/doc/manuals/r-release/R-intro.html](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
* [2] Grolemund, G., & Wickham, H. (2011). *Dates and Times Made Easy with lubridate*. Journal of Statistical Software, 40(3), 1-25. [https://doi.org/10.18637/jss.v040.i03](https://doi.org/10.18637/jss.v040.i03)
