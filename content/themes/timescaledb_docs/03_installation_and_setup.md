# TimescaleDB
## 3. Installation and Setup

### Installation Options

| Method | Best For |
|--------|----------|
| **Docker image** | Local dev, CI, quick trials |
| **Native packages (apt/yum)** | Self-hosted Linux servers |
| **Homebrew** | macOS development |
| **Source build** | Custom platforms, contributors |
| **Tiger Cloud** | Fully managed production (no install) |

### Docker (Fastest Start)

```bash
docker run -d --name timescaledb \
  -p 5432:5432 \
  -e POSTGRES_PASSWORD=secret \
  timescale/timescaledb-ha:pg17

# Connect
docker exec -it timescaledb psql -U postgres
```

The `timescaledb-ha` image bundles PostgreSQL, TimescaleDB, the Toolkit (hyperfunctions), and other useful extensions.

### Debian / Ubuntu

```bash
# Add the PostgreSQL APT repo
sudo apt install -y gnupg postgresql-common apt-transport-https lsb-release wget
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh

# Add the Timescale repo
echo "deb https://packagecloud.io/timescale/timescaledb/ubuntu/ $(lsb_release -c -s) main" | \
  sudo tee /etc/apt/sources.list.d/timescaledb.list
wget --quiet -O - https://packagecloud.io/timescale/timescaledb/gpgkey | \
  sudo gpg --dearmor -o /etc/apt/trusted.gpg.d/timescaledb.gpg

sudo apt update
sudo apt install -y timescaledb-2-postgresql-17
```

### RHEL / Rocky / Fedora

```bash
sudo tee /etc/yum.repos.d/timescaledb.repo <<EOF
[timescale_timescaledb]
name=timescale_timescaledb
baseurl=https://packagecloud.io/timescale/timescaledb/el/\$releasever/\$basearch
gpgcheck=0
enabled=1
EOF

sudo dnf install -y timescaledb-2-postgresql-17
```

### macOS (Homebrew)

```bash
brew tap timescale/tap
brew install timescaledb
# Run the post-install helper to update postgresql.conf
timescaledb-tune --quiet --yes
```

### Tuning the Server

After installing, run **`timescaledb-tune`**, which inspects available CPU and RAM and writes recommended settings into `postgresql.conf`:

```bash
sudo timescaledb-tune --pg-config=/usr/bin/pg_config
sudo systemctl restart postgresql
```

Key settings it adjusts:

```ini
shared_preload_libraries = 'timescaledb'
shared_buffers = 25% of RAM
effective_cache_size = 50-75% of RAM
work_mem            # sized per connection
maintenance_work_mem
max_worker_processes
timescaledb.max_background_workers = 16
```

### Enabling the Extension

The extension must be enabled per database:

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Optional: the Toolkit adds advanced hyperfunctions
CREATE EXTENSION IF NOT EXISTS timescaledb_toolkit;

\dx   -- list installed extensions and versions
```

### Version Compatibility (2026)

TimescaleDB tracks recent PostgreSQL majors closely. As of 2026:

- **PostgreSQL 16 and 17** are the recommended targets.
- **PostgreSQL 15** support is being phased out; the June 2026 release is planned as the last to support PG15. Plan upgrades to PG16+ to keep receiving fixes and features.

```sql
SELECT version();                                 -- PostgreSQL version
SELECT extversion FROM pg_extension
 WHERE extname = 'timescaledb';                    -- TimescaleDB version
```

### Upgrading TimescaleDB

```bash
# Install the new package, then in each database:
```
```sql
ALTER EXTENSION timescaledb UPDATE;
SELECT extversion FROM pg_extension WHERE extname='timescaledb';
```

Always read the CHANGELOG and take a backup before upgrading across minor versions.

### Key Takeaways

- The fastest path is the `timescale/timescaledb-ha` Docker image; production self-hosting uses native packages.
- Add `timescaledb` to `shared_preload_libraries` and restart before `CREATE EXTENSION`.
- Run `timescaledb-tune` to get sensible memory and worker settings.
- Target PostgreSQL 16/17 in 2026; PG15 support ends in mid-2026.
- Upgrade the extension with `ALTER EXTENSION timescaledb UPDATE`.
