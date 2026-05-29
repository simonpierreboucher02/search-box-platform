# Berkeley DB
## 3. Installation, Build, and Setup

Berkeley DB ships as a **source tarball** from Oracle. Because it is a library compiled into your application, building it correctly with the options you need is the foundation of every deployment. This chapter covers downloading, building from source, package-manager installs, the build options that matter, and verifying the installation.

### Obtaining Berkeley DB

The source distribution is downloaded from the Oracle Berkeley DB download page. The current stable file is **`db-18.1.40.tar.gz`**. Remember the **AGPLv3** license (since 6.0.21) — many distributions intentionally package the older **`db-5.3.28`** (Sleepycat License) instead.

```bash
# Example: fetch and unpack the source distribution
tar xzf db-18.1.40.tar.gz
cd db-18.1.40
ls
# build_unix/  build_windows/  src/  lang/  docs/  dist/  ...
```

The distribution contains separate build directories: **`build_unix`** for UNIX/Linux/macOS and **`build_windows`** for Windows (Visual Studio solutions).

### Building on UNIX / Linux / macOS

The build uses the standard **autoconf** `configure` → `make` → `make install` flow, but **you must run `configure` from inside `build_unix`** (out-of-tree build):

```bash
cd build_unix
../dist/configure --prefix=/usr/local/BerkeleyDB.18.1
make
sudo make install
```

By default this installs:

| Path | Contents |
|------|----------|
| `$prefix/include` | `db.h`, `db_cxx.h` |
| `$prefix/lib` | `libdb-18.1.so`, `libdb_cxx-18.1.so` |
| `$prefix/bin` | `db_*` utilities (`db_dump`, `db_load`, `db_recover`, …) |
| `$prefix/docs` | HTML reference documentation |

### Important `configure` Options

| Option | Effect |
|--------|--------|
| `--prefix=DIR` | Installation root. |
| `--enable-cxx` | Build the C++ API (`libdb_cxx`). |
| `--enable-java` | Build the Java JNI bindings. |
| `--enable-sql` | Build the **BDB SQL** library and the **`dbsql`** shell (see file 09). |
| `--enable-sql_compat` | Also build a drop-in `libsqlite3` and `sqlite3` tool. **Use with caution** — can break system apps that depend on standard SQLite (especially macOS). |
| `--enable-debug` | Compile with debugging symbols and extra assertions. |
| `--disable-shared` / `--disable-static` | Control which library types are built. |
| `--enable-compat185` | Compatibility API for ancient DB 1.85. |
| `--with-cryptography=no` | Disable the AES encryption support. |

Example — a transactional + SQL build with C++:

```bash
cd build_unix
../dist/configure \
    --prefix=/opt/bdb \
    --enable-cxx \
    --enable-sql
make -j"$(nproc)"
sudo make install
```

### Building on Windows

Open `build_windows/Berkeley_DB.sln` (or the version-appropriate solution) in **Visual Studio**, select the desired configuration (Debug/Release, Win32/x64), and build. Project variants exist for the SQL interface and the C++ API.

### Installing from a Package Manager

For development and many production uses, distribution packages are simpler — but they are usually the **5.3.x** line:

```bash
# Debian / Ubuntu
sudo apt-get install libdb-dev db-util

# RHEL / Fedora / CentOS
sudo dnf install libdb-devel libdb-utils

# macOS (Homebrew) — installs the 5.3 keg by default
brew install berkeley-db

# Alpine
apk add db db-dev db-utils
```

Verify which version a package provides before relying on 18.1-specific features (e.g., certain replication or SQL options).

### Linking Against the Library

When compiling your own program, point the compiler at the include and lib directories:

```bash
cc myapp.c \
   -I/opt/bdb/include \
   -L/opt/bdb/lib -ldb-18.1 \
   -Wl,-rpath,/opt/bdb/lib \
   -o myapp
```

For C++ use `-ldb_cxx-18.1`. The `-rpath` (or setting `LD_LIBRARY_PATH`) ensures the shared library is found at runtime.

### Installing the Python Binding

The C library must be installed first; then install the Python wrapper:

```bash
# The 'berkeleydb' package builds against an existing libdb
export BERKELEYDB_DIR=/opt/bdb
pip install berkeleydb
```

```python
import berkeleydb
print(berkeleydb.db.version())   # e.g. (18, 1, 40)
```

### Creating the Environment Home Directory

A transactional application needs a directory to hold its environment files. Create it with appropriate permissions before first run:

```bash
mkdir -p /var/lib/myapp/bdbenv
chown myapp:myapp /var/lib/myapp/bdbenv
chmod 0750 /var/lib/myapp/bdbenv
```

Optionally drop a `DB_CONFIG` file in it (see file 02) to set cache size, log directory, and lock limits without recompiling.

### Verifying the Installation

Use the bundled utilities to confirm everything works:

```bash
# Print the library version.
db_dump -V
# Berkeley DB 18.1.40: (May 29, 2020)

# Create a tiny database and inspect it.
db_load -T -t btree test.db <<'EOF'
key1
value1
key2
value2
EOF

db_dump -p test.db        # human-readable dump
db_stat -d test.db        # database statistics
```

A successful `db_dump -V` line and a clean `db_dump -p` round-trip confirm the install.

### The `db_*` Utility Suite

| Utility | Purpose |
|---------|---------|
| `db_load` | Load key/data pairs into a database. |
| `db_dump` | Dump a database to a portable text format. |
| `db_stat` | Display statistics (cache, locks, log, transactions). |
| `db_checkpoint` | Run periodic checkpoints. |
| `db_recover` | Run catastrophic or normal recovery. |
| `db_archive` | List/remove log files no longer needed. |
| `db_deadlock` | Run the deadlock detector. |
| `db_verify` | Verify the structural integrity of a database. |
| `db_hotbackup` | Create a hot (online) backup of an environment. |
| `db_upgrade` | Upgrade database files to the current format. |

### Key Takeaways

- Build from source **inside `build_unix`** using `../dist/configure`; the current version is **18.1.40**.
- Key flags: **`--enable-cxx`**, **`--enable-java`**, **`--enable-sql`**; treat **`--enable-sql_compat`** with care.
- Package managers usually install the older **5.3.x** (Sleepycat-licensed) line — verify the version.
- Link with **`-ldb-18.1`** (and **`-ldb_cxx-18.1`** for C++), setting an **rpath** or `LD_LIBRARY_PATH`.
- Confirm the install with **`db_dump -V`** and a **`db_load`/`db_dump`** round-trip; learn the **`db_*`** utilities early.
