# Valkey
## 3. Installation & Setup

This chapter covers installing Valkey from packages, source, and containers, plus the essential configuration needed to run it safely.

### 3.1 Installing from Package Managers

**Ubuntu / Debian** — Valkey is in the official repositories from Ubuntu 24.04 onward:

```bash
sudo apt update
sudo apt install valkey-server valkey-tools
# valkey-tools provides valkey-cli, valkey-benchmark, valkey-check-rdb, etc.
```

**RHEL / Fedora / Rocky** (EPEL or Remi repo):

```bash
sudo dnf install valkey valkey-cli
```

**macOS (Homebrew):**

```bash
brew install valkey
brew services start valkey      # run as a background service
```

**Verify the installation:**

```bash
valkey-server --version
valkey-cli --version
```

### 3.2 Installing from Source

Building from source gives you the latest release (e.g., 8.1) on any platform:

```bash
# Dependencies (Debian/Ubuntu)
sudo apt install build-essential pkg-config libssl-dev

# Fetch and build a tagged release
wget https://github.com/valkey-io/valkey/archive/refs/tags/8.1.0.tar.gz
tar xzf 8.1.0.tar.gz
cd valkey-8.1.0

make BUILD_TLS=yes              # include TLS support
make test                      # optional: run the test suite
sudo make install              # installs valkey-server, valkey-cli to /usr/local/bin
```

By default `make install` copies `valkey-server` and `valkey-cli` to **`/usr/local/bin`**.

### 3.3 Running with Docker

```bash
docker run --name valkey -p 6379:6379 -d valkey/valkey:8.1

# With a custom config and persistent volume
docker run --name valkey \
  -p 6379:6379 \
  -v /my/valkey/data:/data \
  -v /my/valkey/valkey.conf:/etc/valkey/valkey.conf \
  -d valkey/valkey:8.1 valkey-server /etc/valkey/valkey.conf
```

### 3.4 The Configuration File

Valkey reads a single config file (typically `/etc/valkey/valkey.conf`). Pass it as the first argument:

```bash
valkey-server /etc/valkey/valkey.conf
```

A minimal production-oriented `valkey.conf`:

```conf
# --- Network ---
bind 127.0.0.1 -::1          # listen only on loopback unless you need remote access
protected-mode yes           # refuse external traffic without auth/bind
port 6379
tcp-backlog 511
timeout 0
tcp-keepalive 300

# --- General ---
daemonize no                 # 'yes' if not managed by systemd
pidfile /var/run/valkey/valkey.pid
loglevel notice
logfile /var/log/valkey/valkey.log
databases 16

# --- Memory ---
maxmemory 2gb
maxmemory-policy allkeys-lru

# --- Persistence ---
dir /var/lib/valkey
save 3600 1 300 100 60 10000  # RDB snapshot points
appendonly yes
appendfsync everysec

# --- Security ---
requirepass change-me-strong-password
```

### 3.5 Overriding Config at Runtime

Most directives can be changed live without a restart:

```bash
valkey-cli CONFIG GET maxmemory
valkey-cli CONFIG SET maxmemory 4gb
valkey-cli CONFIG SET maxmemory-policy allkeys-lfu

# Persist the running config back to disk
valkey-cli CONFIG REWRITE
```

### 3.6 Running as a systemd Service

When installed from packages, a unit file is provided. Manage it normally:

```bash
sudo systemctl enable valkey-server
sudo systemctl start valkey-server
sudo systemctl status valkey-server
sudo journalctl -u valkey-server -f
```

For source builds, set `supervised systemd` in the config so the daemon notifies systemd of readiness:

```conf
supervised systemd
```

### 3.7 Connecting with the CLI

```bash
# Local
valkey-cli

# Remote with auth
valkey-cli -h cache.example.com -p 6379 -a 'change-me-strong-password'

# Over TLS
valkey-cli -h cache.example.com -p 6379 --tls \
  --cert client.crt --key client.key --cacert ca.crt

# Run a single command and exit
valkey-cli -h cache.example.com PING

# Select a logical database
valkey-cli -n 2
```

> Passing `-a` on the command line exposes the password to the process list. Prefer the `REDISCLI_AUTH` environment variable or interactive `AUTH`.

### 3.8 Smoke Test & Benchmark

```bash
# Functional check
valkey-cli SET foo bar
valkey-cli GET foo
valkey-cli DEL foo

# Throughput / latency benchmark
valkey-benchmark -h 127.0.0.1 -p 6379 -t set,get -n 100000 -c 50 -q

# Live latency monitoring
valkey-cli --latency
valkey-cli --latency-history
```

### 3.9 Kernel & OS Tuning

For production Linux hosts:

```bash
# Required for reliable background save / replication memory
echo 'vm.overcommit_memory = 1' | sudo tee -a /etc/sysctl.conf

# Disable Transparent Huge Pages to avoid latency spikes
echo never | sudo tee /sys/kernel/mm/transparent_hugepage/enabled

# Raise the socket backlog
echo 'net.core.somaxconn = 1024' | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Valkey logs warnings on startup if `overcommit_memory` or THP are misconfigured.

### Key Takeaways

- Install via **`apt install valkey-server valkey-tools`**, `dnf`, `brew`, Docker (`valkey/valkey:8.1`), or build from source with `make BUILD_TLS=yes && make install`.
- The server is driven by a single **`valkey.conf`**; pass it as the first CLI argument.
- Most settings are tunable live with **`CONFIG SET`** and can be persisted with **`CONFIG REWRITE`**.
- Always set **`bind`, `protected-mode`, and `requirepass`** before exposing Valkey to a network.
- Apply OS tuning: **`vm.overcommit_memory=1`**, disable **THP**, and raise **`somaxconn`**.
- Validate with `valkey-cli PING` and benchmark with `valkey-benchmark`.
