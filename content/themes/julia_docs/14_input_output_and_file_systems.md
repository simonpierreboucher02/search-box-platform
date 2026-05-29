# Julia
## Input/Output and File Systems

### The Stream Architecture
Julia features a unified, stream-based I/O architecture centered around the abstract type `IO` [1]. Any object that can read or write data implements methods for the `IO` interface.

Key concrete streams include:
* **`IOStream`**: Files on disk.
* **`IOBuffer`**: In-memory data streams (similar to StringIO in Python).
* **`Stdout` / `Stderr` / `Stdin`**: Standard system streams.
* **`TCPSocket`**: Network streams.

### File Operations and Best Practices
When working with files, you must ensure that file descriptors are properly closed to prevent resource leaks [2].

#### Standard Reading and Writing
```julia
# Writing to a file
file = open("output.txt", "w")
write(file, "Hello World\n")
close(file)
```

#### The Recommended `do` Block Pattern
The safest and most idiomatic way to open files is using the `open(func, filename, mode)` do-block syntax [2]. This pattern guarantees that the file is automatically closed when the block exits, even if an exception occurs inside.

```julia
# Automatically closes the file descriptor when the block ends
open("data.txt", "r") do io
    for line in eachline(io)
        println("Processing: ", line)
    end
end
```

### In-Memory Streams (`IOBuffer`)
`IOBuffer` allows you to treat strings or byte arrays as readable/writable I/O streams [3]. This is highly useful for testing or building complex string outputs efficiently.

```julia
buf = IOBuffer()
write(buf, "Part 1, ")
write(buf, "Part 2")
result = String(take!(buf))  # "Part 1, Part 2"
```

### File System Utilities
The `Filesystem` module in `Base` provides cross-platform functions to interact with the operating system's file system [4].

| Function | Purpose | Example |
| :--- | :--- | :--- |
| **`pwd()`** | Get current working directory | `pwd()` |
| **`cd(path)`** | Change working directory | `cd("/home/user")` |
| **`readdir(path)`** | List files in a directory | `readdir(".")` |
| **`joinpath(args...)`** | Join path components safely | `joinpath("data", "raw", "file.csv")` |
| **`isfile(path)`** | Check if path is a file | `isfile("config.toml")` |
| **`mkdir(path)`** | Create a directory | `mkdir("new_folder")` |
| **`rm(path; recursive=true)`** | Remove file or directory | `rm("temp"; recursive=true)` |

### High-Performance I/O
For performance-critical scientific workflows, standard line-by-line reading can become a bottleneck. Julia provides optimized packages for structured I/O:
* **`Mmap` (Memory Mapping)**: Maps a file directly into the virtual memory space of the process. This allows you to read and write large binary files as if they were standard Julia arrays, letting the OS handle caching and paging seamlessly [5].
* **`CSV.jl`**: A highly optimized, multi-threaded parser for delimited files, capable of parsing gigabytes of CSV data per second directly into `DataFrames` [6].
* **`JLD2.jl` / `HDF5.jl`**: High-performance binary formats designed to store complex Julia variables, arrays, and models to disk while preserving their exact types and structures [7].

```julia
using Mmap
# Map a binary file to a 1D Vector of Float64
io = open("huge_vector.bin", "r+")
mmap_array = mmap(io, Vector{Float64}, (1000000,))
```

### References
* [1] [Julia Documentation: I/O and Network](https://docs.julialang.org/en/v1/manual/networking-and-streams/)
* [2] [Julia Documentation: Standard Library - I/O Files](https://docs.julialang.org/en/v1/base/io-network/#Base.open)
* [3] [Julia Documentation: Standard Library - IOBuffer](https://docs.julialang.org/en/v1/base/io-network/#Base.IOBuffer)
* [4] [Julia Documentation: Filesystem](https://docs.julialang.org/en/v1/base/file/)
* [5] [Julia Documentation: Mmap (Memory-mapped I/O)](https://docs.julialang.org/en/v1/stdlib/Mmap/)
* [6] [CSV.jl: High-performance delimited file parsing](https://github.com/JuliaData/CSV.jl)
* [7] [JLD2.jl: HDF5-compatible file format for Julia variables](https://github.com/JuliaIO/JLD2.jl)
