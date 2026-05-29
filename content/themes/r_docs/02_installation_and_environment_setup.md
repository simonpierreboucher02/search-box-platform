# R
## Installation and Environment Setup

Establishing a robust, reproducible, and performant working environment is a critical first step for any data analysis or academic research project. This document details the procedures for installing the R language across major operating systems, configuring the RStudio IDE (developed by Posit), managing environment variables, and utilizing modern tools to guarantee project reproducibility.

### Installing R on Major Platforms

The core R engine is distributed as precompiled binaries or source code through the Comprehensive R Archive Network (CRAN) [1].

#### Windows
1. Download the installation executable from your nearest CRAN mirror [1].
2. Run the `.exe` file as an administrator and follow the installation wizard.
3. **Critical Recommendation**: Install **Rtools**. Rtools contains the necessary compiler toolchain (C, C++, Fortran compilers) required to compile R packages from source or to develop custom packages.

#### macOS
1. Download the official installer package from CRAN [1].
2. Choose the appropriate version based on your processor architecture:
   * Apple Silicon chips (M1, M2, M3, etc.) require the `arm64` build for native performance.
   * Older Intel-based Macs require the standard `x86_64` build.
3. Install **Xcode Command Line Tools** via the terminal (`xcode-select --install`) to obtain the required compilers.

#### Linux (Ubuntu/Debian)
To ensure you have the latest stable version of R (rather than the outdated versions often found in default package repositories), add the official CRAN repository:

```bash
# Add the CRAN security key
sudo apt-key adv --keyserver keyserver.ubuntu.com --recv-keys E298A3A825C0D65DFD57CBB651716619E084DAB9

# Add the repository (example for Ubuntu Jammy 22.04)
sudo add-apt-repository 'deb https://cloud.r-project.org/bin/linux/ubuntu jammy-cran40/'

# Update and install R
sudo apt update
sudo apt install r-base r-base-dev
```

### IDE Configuration: RStudio and Alternatives

While R can be executed directly from the terminal, using an Integrated Development Environment (IDE) significantly enhances productivity.

#### RStudio Desktop
Developed by Posit, RStudio is the industry-standard IDE for R [2]. Upon first launch, adjust several critical global options to enforce best practices (*Tools > Global Options...*):
* **Workspace**: Uncheck *"Restore .RData into workspace at startup"* and set *"Save workspace to .RData on exit"* to **Never**. This forces every session to start with a clean environment, preventing silent bugs caused by residual objects.
* **Code**: Enable *"Soft-wrap R source files"* for automatic line wrapping, and ensure the default text encoding is set to **UTF-8**.

#### Modern Alternatives
* **VS Code**: Armed with the *R* extension by Yuki Ueda and the *httpgd* package for interactive graphics, VS Code has emerged as a premier editor for polyglot developers.
* **Positron**: Recently introduced in public beta by Posit, Positron is a modern, extensible IDE built on the VS Code architecture, specifically tailored for multi-language data science (R and Python) [3].

### Environment Variables and Configuration Files

R utilizes several configuration files executed at startup to customize the runtime environment:

1. **`.Renviron`**: This file is used exclusively to define environment variables (such as API keys or system paths). It is highly recommended to store secrets here rather than hardcoding them in scripts.
   * Example: `GITHUB_PAT="your_personal_access_token"`
2. **`.Rprofile`**: This file contains R code executed automatically at the start of every session. It is ideal for loading default display options or custom helper functions.
   * Example: `options(scipen = 999, digits = 4)` (disables scientific notation for readable numbers).

These files can be configured globally (for all projects) or locally (prioritized for the current project). The `usethis` package simplifies editing:

```R
# Edit the user's global .Renviron
usethis::edit_r_environ()

# Edit the project-specific .Rprofile
usethis::edit_r_profile("project")
```

### Dependency Management and Reproducibility with `renv`

A major challenge in data science is reproducibility: a script written today may fail tomorrow if a dependency is updated with breaking changes. The **`renv`** package solves this by creating isolated, local package libraries for each project [4].

| `renv` Command | Purpose and Action |
| :--- | :--- |
| `renv::init()` | Initializes a local project environment, creates a private library, and writes an initial `renv.lock` file [4]. |
| `renv::snapshot()` | Analyzes the project, detects used packages, and records their exact versions in the `renv.lock` file [4]. |
| `renv::restore()` | Reinstalls the exact package versions specified in the `renv.lock` file (essential for collaborators) [4]. |

### References

* [1] CRAN (The Comprehensive R Archive Network). *Download and Install R*. [https://cran.r-project.org/](https://cran.r-project.org/)
* [2] Posit. *RStudio Desktop*. [https://posit.co/download/rstudio-desktop/](https://posit.co/download/rstudio-desktop/)
* [3] Posit. *Positron IDE*. [https://github.com/posit-dev/positron](https://github.com/posit-dev/positron)
* [4] Ushey, K. (2024). *renv: Project Environments for R*. CRAN Package. [https://rstudio.github.io/renv/](https://rstudio.github.io/renv/)
