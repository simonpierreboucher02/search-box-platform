# Julia
## Linear Algebra and Matrix Computation

### Native Matrix and Vector Support
Julia features some of the world's most advanced and highly integrated support for linear algebra [1]. Matrices and vectors are first-class citizens in the language.
* **Vector**: A 1D array, represented by the type `Vector{T}` (alias for `Array{T, 1}`).
* **Matrix**: A 2D array, represented by the type `Matrix{T}` (alias for `Array{T, 2}`).

```julia
# 2x2 Matrix of Float64
A = [1.0 2.0; 3.0 4.0]
# 2-element Vector of Float64
x = [1.0, 2.0]
```

### The Standard Library: `LinearAlgebra`
While core array syntax is built-in, advanced linear algebra functions and decompositions are provided by the `LinearAlgebra` standard library [2]. Under the hood, Julia binds directly to highly optimized **BLAS** (Basic Linear Algebra Subprograms) and **LAPACK** libraries (typically OpenBLAS or Intel MKL), achieving maximum hardware performance [1].

```julia
using LinearAlgebra

# Transpose and Adjoint (conjugate transpose)
A_t = A'

# Matrix Multiplication
y = A * x

# Solving a linear system Ax = b using backslash (extremely fast!)
b = [5.0, 11.0]
x_solved = A \ b
```

### Matrix Decompositions
Julia provides optimized, type-stable structures for standard matrix decompositions [2]. Rather than returning raw arrays, these functions return specialized factorization objects that cache decompositions for subsequent calculations.

| Decomposition | Function | Caches / Purpose |
| :--- | :--- | :--- |
| **LU Decomposition** | `lu(A)` | General square matrices, fast system solving |
| **Cholesky Factorization** | `cholesky(A)` | Symmetric positive-definite matrices |
| **QR Decomposition** | `qr(A)` | Orthogonalization, least-squares problems |
| **Singular Value Decomposition** | `svd(A)` | Dimensionality reduction, pseudo-inverse |
| **Eigenvalue Decomposition** | `eigen(A)` | Finding eigenvalues and eigenvectors |

```julia
# SVD Decomposition
F = svd(A)
println(F.S)  # Singular values
println(F.U)  # Left singular vectors
```

### Specialized Matrix Types
A major performance optimization in Julia is the use of specialized matrix types [3]. By declaring a matrix as `Symmetric`, `Diagonal`, or `Triangular`, Julia can bypass general LAPACK routines and execute specialized algorithms that are up to 10x faster and use significantly less memory.

```julia
# Create a 1000x1000 diagonal matrix
D = Diagonal(rand(1000))

# Solves the system in O(N) time instead of O(N^3) for a general matrix!
x = D \ rand(1000)
```

Other specialized types include `Hermitian`, `UpperTriangular`, `LowerTriangular`, `Tridiagonal`, and `SymTridiagonal` [3].

### Sparse Matrices
For massive matrices where most elements are zero, the `SparseArrays` standard library provides compressed sparse column (CSC) storage formats, enabling calculations on matrices with millions of dimensions [4].

```julia
using SparseArrays
# Create a sparse identity matrix
S = speye(1000000)
```

### References
* [1] Bezanson, J., Edelman, A., Karpinski, S., & Shah, V. B. (2017). [Julia: A fresh approach to numerical computing](https://doi.org/10.1137/141000671). SIAM Review, 59(1), 65-98.
* [2] [Julia Documentation: Linear Algebra](https://docs.julialang.org/en/v1/stdlib/LinearAlgebra/)
* [3] [Julia Documentation: Linear Algebra - Special Matrices](https://docs.julialang.org/en/v1/stdlib/LinearAlgebra/#Special-matrices)
* [4] [Julia Documentation: Sparse Arrays](https://docs.julialang.org/en/v1/stdlib/SparseArrays/)
