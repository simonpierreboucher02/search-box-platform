# FoundationDB
## 3. Installation and Cluster Setup

This chapter walks through installing FoundationDB, configuring a single-machine instance for
development, and expanding to a fault-tolerant multi-machine cluster. The same `fdbserver` binary
runs every role; configuration decides how many processes run and what they do.

### Installing the Packages

FoundationDB ships official packages for Linux (`.deb`, `.rpm`) and macOS. Each release provides
two packages:

- **`foundationdb-server`** — the `fdbserver` daemon plus `fdbmonitor`, `fdbcli`, and config files.
- **`foundationdb-clients`** — the C client library (`libfdb_c`), `fdbcli`, and binding support.
  Application machines that only talk to the cluster need only this package.

```bash
# Debian/Ubuntu
sudo dpkg -i foundationdb-clients_7.4.5-1_amd64.deb
sudo dpkg -i foundationdb-server_7.4.5-1_amd64.deb

# RHEL/CentOS/Fedora
sudo rpm -Uvh foundationdb-clients-7.4.5-1.el7.x86_64.rpm
sudo rpm -Uvh foundationdb-server-7.4.5-1.el7.x86_64.rpm
```

Installing the server package automatically creates a single-process local database and starts it.
You can verify immediately:

```bash
fdbcli --exec "status minimal"
# The database is available.
```

### The Configuration File: foundationdb.conf

Server processes are supervised by **`fdbmonitor`**, driven by `/etc/foundationdb/foundationdb.conf`.
Each `[fdbserver.<port>]` section defines one process. To use all the cores on a machine, define one
process per core:

```ini
[fdbmonitor]
user = foundationdb
group = foundationdb

[general]
restart-delay = 60
cluster-file = /etc/foundationdb/fdb.cluster

[fdbserver]
command = /usr/sbin/fdbserver
public-address = auto:$ID
listen-address = public
datadir = /var/lib/foundationdb/data/$ID
logdir = /var/log/foundationdb
storage-memory = 4GiB
cache-memory = 2GiB

# One process per core; the $ID is substituted with the port number
[fdbserver.4500]
[fdbserver.4501]
[fdbserver.4502]
[fdbserver.4503]
```

After editing, reload `fdbmonitor`:

```bash
sudo systemctl restart foundationdb
```

### The Cluster File

The cluster file `/etc/foundationdb/fdb.cluster` tells every process and client how to reach the
coordinators:

```
mycluster:Yj8minUS@10.0.4.1:4500,10.0.4.2:4500,10.0.4.3:4500
```

- `mycluster` — a human-readable description.
- `Yj8minUS` — a random ID that must match across all members.
- The list — coordinator `IP:port` addresses.

This file is **updated automatically** by FoundationDB when coordinators change, so keep it on a
writable path. Copy it to client machines (read-only there is fine).

### Configuring the Database

A brand-new database must be configured with a **redundancy mode** and a **storage engine** before
it is usable for production. Do this once via `fdbcli`:

```bash
fdbcli
fdb> configure new single ssd
```

For development this `single ssd` (no replication) is fine. For production, see redundancy below.

### Building a Multi-Machine Cluster

To grow from one machine to a cluster:

1. **Install** `foundationdb-server` on every machine.
2. **Synchronize the cluster file** — copy one machine's `fdb.cluster` to all others so they share
   the same description, ID, and coordinator list. Restart `fdbmonitor` everywhere.
3. The new processes join automatically because they point at the same coordinators.
4. **Expand the coordinators** to span fault domains for resilience:

```bash
fdb> coordinators auto
# or explicitly:
fdb> coordinators 10.0.4.1:4500 10.0.4.2:4500 10.0.4.3:4500
```

`coordinators auto` picks an appropriate number and placement for the current redundancy mode.

### Choosing a Redundancy Mode

| Mode      | Replicas | Survives                          | Use case                         |
|-----------|----------|-----------------------------------|----------------------------------|
| `single`  | 1        | no failures                       | development only                 |
| `double`  | 2–3      | one machine failure               | small production / staging       |
| `triple`  | 3        | two machine failures              | standard production              |
| `three_data_hall` | 3 | loss of an entire data hall      | rack/zone-aware production        |

Set it with `configure`:

```bash
fdb> configure double ssd
fdb> configure triple ssd-redwood-1
```

### Choosing a Storage Engine

- **`ssd-2`** — mature SQLite-B-tree engine, the long-time default.
- **`ssd-redwood-1`** — the modern Redwood B-tree engine with better space efficiency and
  prefix compression; preferred for new clusters on recent versions.
- **`memory`** — keeps data in RAM (still durable via TLogs); good for small, latency-sensitive
  datasets.

### Verifying the Cluster

```bash
fdbcli --exec "status"
```

Look for healthy output describing the redundancy mode, number of processes by role, coordinators,
and data distribution. For deep detail:

```bash
fdb> status details
fdb> status json
```

A healthy cluster reports `Replication health - Healthy`, all coordinators reachable, and storage /
log processes recruited.

### Fault Domains and `locality`

For real resilience, tell FoundationDB which machine/rack/zone each process lives in so it never
places all replicas in one failure domain. Set locality fields in `foundationdb.conf`:

```ini
[fdbserver]
locality-machineid = host-a
locality-zoneid = rack-1
locality-dcid = dc-east
```

FoundationDB will then spread replicas across distinct `zoneid`s automatically.

### Key Takeaways

- Install `foundationdb-server` (and `foundationdb-clients` on app hosts); `fdbmonitor` supervises
  processes defined in **`foundationdb.conf`** — one process per core.
- The **`fdb.cluster`** file (auto-managed) ties the cluster together via coordinator addresses.
- Run `configure new <redundancy> <engine>` once; use `double`/`triple` and `ssd-redwood-1` for
  production.
- Use **`coordinators auto`** and **`locality`** fields to span fault domains.
- Verify with `status`, `status details`, and `status json`.
