# Julia
## Installation, Toolchain, and Development Environment

### Installation and Version Management
The modern and officially recommended method for installing and managing Julia is **Juliaup** [1]. Juliaup is a cross-platform installer and version manager similar to `rustup` for Rust or `nvm` for Node.js. It allows users to easily install, update, and switch between multiple Julia versions (including release, LTS, and beta channels).

#### Installation Commands
* **Linux/macOS**:
  ```bash
  curl -fsSL https://install.julialang.org | sh
  ```
* **Windows (PowerShell)**:
  ```powershell
  winget install julia -s msstore
  ```

Once installed, Juliaup provides the `juliaup` CLI tool to manage installations:
```bash
juliaup add 1.10       # Install specific version
juliaup update         # Update all installed versions
juliaup default 1.12   # Set default version
```

### The Julia Toolchain
The core Julia toolchain consists of:
1. **The Julia Executable (`julia`)**: The compiler and runtime driver.
2. **The REPL (Read-Eval-Print Loop)**: An interactive command-line interface.
3. **The Package Manager (`Pkg.jl`)**: Built directly into the runtime and REPL [2].
4. **The LLVM Backend**: Responsible for native code generation [3].

### The Julia REPL Modes
The Julia REPL is highly sophisticated and features four built-in modes of operation, accessible by pressing specific keys at the beginning of a line:

| REPL Mode | Activation Key | Prompt | Purpose |
| :--- | :--- | :--- | :--- |
| **Julian Mode** | Default / `Backspace` | `julia>` | Execute standard Julia code and expressions. |
| **Package Mode** | `]` | `(@v1.12) pkg>` | Manage packages (add, remove, update, instantiate). |
| **Shell Mode** | `;` | `shell>` | Run operating system shell commands directly. |
| **Help Mode** | `?` | `help?>` | Query documentation for functions, macros, and types. |

### Development Environments (IDEs)
A productive Julia development workflow relies on modern IDE integrations.

#### Visual Studio Code (VS Code)
The official **Julia extension for VS Code** is the industry-standard IDE for Julia development [4]. It provides:
* **Syntax Highlighting and Linting**: Real-time error detection.
* **Integrated REPL**: Run code blocks directly from the editor using `Shift+Enter`.
* **Workspace Viewer**: Inspect active variables, types, and sizes in memory.
* **Profiler and Debugger**: Visual analysis of performance bottlenecks and step-by-step debugging.
* **Plot Pane**: Interactive rendering of visualizations.

#### Interactive Notebooks
For exploratory data analysis and scientific reporting, two main options exist:
1. **Pluto.jl**: A reactive notebook interface written specifically for Julia. Unlike Jupyter, Pluto notebooks are **state-stable**; changing a cell automatically updates all dependent cells downstream, preventing out-of-order execution bugs [5].
2. **Jupyter (via IJulia.jl)**: Traditional notebook interface, ideal for multi-language environments.

### Development Workflows and Compilation Optimization
To minimize JIT compilation overhead during active development, Julia developers use specific packages:
* **Revise.jl**: A critical tool that tracks changes in source files on disk and hot-reloads them into the active Julia session without requiring a REPL restart [6]. This completely eliminates the need to re-compile unchanged code.
* **PackageCompiler.jl**: Used to compile Julia packages and user code into a custom system image (sysimage) or standalone executables. This drastically reduces startup time and FTTP (First-Time-To-Plot) delays by performing Ahead-of-Time (AOT) compilation [7].

### References
* [1] [JuliaLang/juliaup: Julia installer and version manager](https://github.com/JuliaLang/juliaup)
* [2] [Pkg.jl - Package manager for the Julia programming language](https://julialang.github.io/Pkg.jl/v1/)
* [3] [Julia Documentation: Getting Started](https://docs.julialang.org/en/v1/manual/getting-started/)
* [4] [Julia VS Code Extension User Guide](https://www.julia-vscode.org/docs/stable/)
* [5] [Pluto.jl: Reactive notebooks for Julia](https://github.com/fonsp/Pluto.jl)
* [6] [Revise.jl: Keep your Julia session running while you edit code](https://timholy.github.io/Revise.jl/stable/)
* [7] [PackageCompiler.jl: Compile Julia sysimages and apps](https://julialang.github.io/PackageCompiler.jl/dev/)
