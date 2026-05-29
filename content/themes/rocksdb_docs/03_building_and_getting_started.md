# RocksDB
## 3. Building and Getting Started (C++ / Java / Python)

This chapter covers obtaining and building RocksDB, linking it into a C++ project, using the official **RocksJava** bindings, and the **python-rocksdb** ecosystem. RocksDB has no external runtime service: you compile the library and link or import it.

### Prerequisites

RocksDB is a C++ library and requires a modern **C++17** (or newer) compiler.

| Platform | Toolchain                          |
|----------|------------------------------------|
| Linux    | GCC 7+ or Clang, `make`, `cmake`   |
| macOS    | Xcode command line tools / Clang   |
| Windows  | Visual Studio 2017+, CMake         |

Recommended compression and utility libraries (link as needed): **zlib**, **bzip2**, **lz4**, **snappy**, **zstd**, and optionally **jemalloc**/**tcmalloc** for a better allocator.

```bash
# Debian/Ubuntu development packages
sudo apt-get install -y build-essential cmake \
  libgflags-dev libsnappy-dev zlib1g-dev libbz2-dev liblz4-dev libzstd-dev
```

### Getting the Source

```bash
git clone https://github.com/facebook/rocksdb.git
cd rocksdb
git checkout v9.x.x        # pin a release tag for reproducibility
```

### Building the C++ Library

RocksDB supports both a classic **Makefile** flow and **CMake**.

**Makefile (Linux/macOS):**

```bash
# Optimized static + shared release library
make -j$(nproc) static_lib      # produces librocksdb.a
make -j$(nproc) shared_lib      # produces librocksdb.so / .dylib
sudo make install               # installs headers + libs to /usr/local
```

**CMake (cross-platform, recommended for Windows):**

```bash
mkdir build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release \
         -DWITH_SNAPPY=ON -DWITH_LZ4=ON -DWITH_ZSTD=ON \
         -DWITH_GFLAGS=OFF
cmake --build . -j 8
```

> Tip: For production, always build with `CMAKE_BUILD_TYPE=Release` (or use `make` without `DEBUG_LEVEL`). Debug builds enable expensive internal assertions and are far slower.

### Linking a C++ Application

Given `main.cpp` from chapter 1:

```bash
g++ -std=c++17 main.cpp -o myapp \
    -lrocksdb -lpthread -lsnappy -llz4 -lzstd -lz -lbz2
```

Or with CMake in your own project:

```cmake
cmake_minimum_required(VERSION 3.10)
project(myapp)
set(CMAKE_CXX_STANDARD 17)
find_package(RocksDB CONFIG REQUIRED)   # if installed with CMake config
add_executable(myapp main.cpp)
target_link_libraries(myapp PRIVATE RocksDB::rocksdb)
```

### Java: RocksJava

The official Java bindings are published as **`org.rocksdb:rocksdbjni`** on **Maven Central**, bundling the native library for major platforms — so most users never compile anything.

**Maven:**

```xml
<dependency>
  <groupId>org.rocksdb</groupId>
  <artifactId>rocksdbjni</artifactId>
  <version>9.7.3</version>
</dependency>
```

**Gradle:**

```groovy
implementation 'org.rocksdb:rocksdbjni:9.7.3'
```

A minimal Java example:

```java
import org.rocksdb.*;

public class Hello {
  static { RocksDB.loadLibrary(); }   // load the bundled native lib

  public static void main(String[] args) throws RocksDBException {
    try (Options options = new Options().setCreateIfMissing(true);
         RocksDB db = RocksDB.open(options, "/tmp/javadb")) {

      db.put("hello".getBytes(), "world".getBytes());
      byte[] value = db.get("hello".getBytes());
      System.out.println("hello -> " + new String(value));
    }
  }
}
```

Key RocksJava facts:
- `RocksDB.loadLibrary()` must be called once before any other API use.
- Native resources (`Options`, `RocksDB`, iterators, etc.) extend `AbstractNativeReference` and **must be closed** — use try-with-resources to avoid native memory leaks.
- `RocksDBException` is the checked exception equivalent of a non-OK `Status`.

**Building RocksJava from source** (when you need a custom native build): set `JAVA_HOME`, then run `make rocksdbjava`, which produces `rocksdbjni.jar` and `librocksdbjni.so` (`.jnilib`/`.dll` on macOS/Windows) in `java/target`.

### Python: python-rocksdb

The most common Python binding is **`python-rocksdb`** (and the maintained fork **`rocksdb`** / `Rocksdict`). Install via pip (a build toolchain and the RocksDB headers/lib must be available, or use a wheel where provided):

```bash
pip install python-rocksdb
```

A minimal example:

```python
import rocksdb

opts = rocksdb.Options()
opts.create_if_missing = True

db = rocksdb.DB("/tmp/pydb", opts)

db.put(b"hello", b"world")
print(db.get(b"hello"))          # b'world'

# Iteration
it = db.iteritems()
it.seek_to_first()
for key, value in it:
    print(key, value)
```

> Python keys and values are always **`bytes`**. The binding mirrors the C++ `Options`, `WriteBatch`, snapshot, and iterator APIs.

For pure-Python-friendly alternatives, **`Rocksdict`** offers a dictionary-like interface and ships prebuilt wheels, simplifying installation considerably.

### Other Language Bindings

| Language | Package                       | Notes                              |
|----------|-------------------------------|------------------------------------|
| C        | bundled `rocksdb/c.h`         | Stable C ABI, basis for many FFIs  |
| Go       | `gorocksdb` / `grocksdb`      | cgo wrappers over the C API        |
| Rust     | `rust-rocksdb` (`rocksdb`)    | Safe wrapper over the C API        |
| Node.js  | `node-rocksdb` / `level`      | LevelDB-compatible interface       |

Most non-C++ bindings wrap the **C API** (`rocksdb/c.h`), which exposes a stable ABI specifically for foreign function interfaces.

### Verifying Your Installation

```bash
# Quick smoke test of a C++ build
echo 'int main(){return 0;}' | g++ -xc++ - -lrocksdb -o /tmp/t && echo OK
```

A successful link of `-lrocksdb` confirms headers and the library are discoverable.

### Key Takeaways

- RocksDB is built with **Makefile** or **CMake**; always use a **Release** build for production.
- Install compression libraries (**snappy, lz4, zstd, zlib, bzip2**) and link them alongside `-lrocksdb`.
- **RocksJava** ships prebuilt natives via Maven Central (`org.rocksdb:rocksdbjni`); call `RocksDB.loadLibrary()` and **close** all native objects.
- **python-rocksdb** / **Rocksdict** expose a Pythonic API where keys/values are `bytes`.
- Most other-language bindings wrap the **stable C API** in `rocksdb/c.h`.
