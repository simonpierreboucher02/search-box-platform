# LevelDB
## 3. Building & Getting Started

This chapter walks through obtaining LevelDB, building it with CMake, linking it into a program, and compiling a first working example. Modern LevelDB uses **CMake** as its build system and requires a **C++11** (or newer) compiler.

### Obtaining the Source

```bash
git clone --recurse-submodules https://github.com/google/leveldb.git
cd leveldb
```

The `--recurse-submodules` flag is important: the test suite and benchmarks depend on submodules (`googletest` and `benchmark`). The core library itself has no required third-party dependencies, though **Snappy** and **Zstd** are picked up automatically if installed for compression.

### Building With CMake

```bash
mkdir -p build && cd build
cmake -DCMAKE_BUILD_TYPE=Release ..
cmake --build . -j$(nproc)
```

This produces a static library `libleveldb.a` (and, when configured, a shared library). Useful CMake options:

| Option | Default | Effect |
|---|---|---|
| `CMAKE_BUILD_TYPE` | (none) | Use `Release` for optimized builds |
| `LEVELDB_BUILD_TESTS` | `ON` | Build the unit tests |
| `LEVELDB_BUILD_BENCHMARKS` | `ON` | Build `db_bench` |
| `BUILD_SHARED_LIBS` | `OFF` | Build a shared library instead of static |

Install system-wide (optional):

```bash
sudo cmake --build . --target install
```

### Verifying the Build

Run the bundled tests and the benchmark tool:

```bash
ctest                      # run the unit test suite
./benchmarks/db_bench      # run the standard write/read benchmark
```

`db_bench` reports throughput for sequential and random writes, reads, and seeks — a good baseline for your hardware.

### Enabling Compression

LevelDB compresses data blocks with **Snappy** by default if the Snappy library is available at build time. To get it:

```bash
# Debian/Ubuntu
sudo apt-get install libsnappy-dev

# macOS (Homebrew)
brew install snappy
```

Recent LevelDB also supports **Zstd** when `libzstd` is present. CMake detects these automatically; no flag is needed.

### Your First Program

Create `main.cpp`:

```cpp
#include <cassert>
#include <iostream>
#include <string>
#include "leveldb/db.h"

int main() {
  leveldb::DB* db = nullptr;
  leveldb::Options options;
  options.create_if_missing = true;

  leveldb::Status status = leveldb::DB::Open(options, "/tmp/firstdb", &db);
  if (!status.ok()) {
    std::cerr << "Open failed: " << status.ToString() << std::endl;
    return 1;
  }

  // Write a few entries.
  db->Put(leveldb::WriteOptions(), "alpha", "1");
  db->Put(leveldb::WriteOptions(), "beta",  "2");
  db->Put(leveldb::WriteOptions(), "gamma", "3");

  // Read one back.
  std::string value;
  status = db->Get(leveldb::ReadOptions(), "beta", &value);
  std::cout << "beta = " << (status.ok() ? value : status.ToString()) << std::endl;

  delete db;   // flush, close, release the lock
  return 0;
}
```

### Compiling and Linking

If you installed LevelDB system-wide:

```bash
g++ -std=c++17 main.cpp -o demo -lleveldb -lpthread
./demo            # beta = 2
```

If you built it locally without installing, point the compiler at the headers and the static library, and link the optional compression libs you enabled:

```bash
g++ -std=c++17 main.cpp -o demo \
    -I /path/to/leveldb/include \
    /path/to/leveldb/build/libleveldb.a \
    -lpthread -lsnappy
```

### Integrating With CMake (consumer project)

In your own project's `CMakeLists.txt`:

```cmake
cmake_minimum_required(VERSION 3.10)
project(myapp CXX)
set(CMAKE_CXX_STANDARD 17)

add_subdirectory(third_party/leveldb)   # vendored checkout

add_executable(myapp main.cpp)
target_link_libraries(myapp leveldb)    # exported CMake target
```

The `leveldb` target carries its include directories and dependencies transitively, so no manual `-I` or `-l` flags are needed.

### Inspecting the Database Directory

After running the demo, look inside the directory:

```bash
ls /tmp/firstdb
# CURRENT  LOCK  LOG  LOG.old  MANIFEST-000002  000003.log
```

You will see the `CURRENT`, `LOCK`, `LOG`, and `MANIFEST` files described in chapter 2, plus a `.log` WAL. SSTables (`.ldb`) appear once enough data has been written to trigger a MemTable flush.

### Common Build Pitfalls

- **Missing `-lpthread`**: LevelDB uses background threads; omitting pthread causes link errors on Linux.
- **Forgetting submodules**: tests fail to configure without `googletest`/`benchmark`.
- **Mixing standard libraries**: build LevelDB and your app with the same compiler and C++ standard to avoid ABI mismatches.
- **No `create_if_missing`**: `DB::Open` fails on a fresh directory unless this option is set.

### Key Takeaways

- LevelDB builds with **CMake** and needs a **C++11+** compiler; clone with `--recurse-submodules`.
- A Release build produces `libleveldb.a`; verify with `ctest` and `db_bench`.
- Install **Snappy** (and optionally **Zstd**) before building to enable compression.
- Link with `-lleveldb -lpthread`, or vendor the source and use the exported `leveldb` CMake target.
- Set `create_if_missing = true` to create a new database directory on first open.
- Inspect the directory to see `CURRENT`, `LOCK`, `MANIFEST`, `.log`, and (later) `.ldb` files.
