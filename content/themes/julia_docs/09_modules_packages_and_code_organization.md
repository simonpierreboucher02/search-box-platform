# Julia
## Modules, Packages, and Code Organization

### Modules as Namespaces
In Julia, a **module** is a separate global scope (namespace) that groups together related code (functions, types, constants, macros) [1]. Modules are used to:
* Avoid name collisions between different parts of a codebase.
* Explicitly control which names are visible to the outside world.
* Group logically related functionality.

```julia
module MyMath
    export add_two, MyConstant  # Public API

    const MyConstant = 3.14159

    add_two(x) = x + 2          # Public function
    helper_func(x) = x * 10     # Private function (not exported)
end
```

### Namespace Management: `using` vs. `import`
To load and use code from a module, Julia provides two keywords, which behave differently regarding namespace pollution and method extension [2].

#### `using`
Loads the module. All **exported** names from the module are brought directly into the current scope. Non-exported names must be accessed with qualified syntax (e.g., `MyModule.private_func`).
* *Note*: You cannot extend functions loaded via `using` without qualifying them [2].

```julia
using MyMath
println(add_two(5))  # Works directly because it was exported
# println(helper_func(5))  # Error! Not exported
println(MyMath.helper_func(5))  # Works via qualified path
```

#### `import`
Loads the module, but **does not** bring any names into the current scope (except the module name itself). You must access all names using qualified syntax.
* *Crucial Difference*: `import` allows you to directly extend a function from the imported module with new methods [2].

```julia
import MyMath
# Now we can add a new method to MyMath.add_two
MyMath.add_two(s::String) = s * "2"
```

### Code Organization and Files
Modules are independent of the file system. Unlike Java or Python, where file boundaries define classes or modules, a single Julia module can span multiple files, or a single file can contain multiple modules.

The standard pattern for organizing a module across multiple files is to use `include()` [3]. `include(path)` evaluates the contents of the specified file inside the global scope of the module where the `include` call occurs.

#### Standard Module Layout
```julia
# File: MyPackage.jl
module MyMathPackage

    # Include external files
    include("types.jl")
    include("utils.jl")
    include("solvers.jl")

    # Export public API
    export SolverResult, solve_system

end
```

### Packages vs. Modules
It is critical to distinguish between a module and a package [4]:
* **Module**: A language-level construct used to manage namespaces.
* **Package**: A deployment-level construct. A package is a directory containing a module, managed by Julia's package manager (`Pkg.jl`). A package must contain a `Project.toml` file defining its metadata, UUID, and dependencies [4].

### Best Practices for Code Organization
1. **One Module per Package**: A package should expose exactly one main module with the same name as the package (e.g., package `DataFrames` exposes module `DataFrames`).
2. **Keep Globals Constant**: Any global variable inside a module must be declared `const` to ensure type stability and allow compiler optimization [5].
3. **Minimize Exports**: Only export names that form the stable public API of your package. This avoids namespace clashes for your users.
4. **Use Submodules Sparingly**: Submodules are useful for very large codebases, but they introduce nesting complexity. Prefer organizing code via multiple files included into a single top-level module.

### References
* [1] [Julia Documentation: Modules](https://docs.julialang.org/en/v1/manual/modules/)
* [2] [Julia Documentation: Modules - Namespace management](https://docs.julialang.org/en/v1/manual/modules/#Namespace-management)
* [3] [Julia Documentation: Modules - Files and file organization](https://docs.julialang.org/en/v1/manual/modules/#Files-and-file-organization)
* [4] [Pkg.jl: Glossary](https://julialang.github.io/Pkg.jl/v1/glossary/)
* [5] [Julia Documentation: Performance Tips - Avoid global variables](https://docs.julialang.org/en/v1/manual/performance-tips/#Avoid-untyped-global-variables)
