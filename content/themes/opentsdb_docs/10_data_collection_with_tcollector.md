# OpenTSDB
## 10. Data Collection With tcollector

**tcollector** is OpenTSDB's official client-side data collection framework. It runs on
every host, executes a set of **collector scripts** that emit metrics, deduplicates them,
and ships them to a TSD over a long-lived connection — handling reconnects, buffering, and
failover for you.

### What tcollector Does

- Runs a pool of **collector** programs that print `put`-style lines to stdout.
- Reads that output, attaches common tags, and forwards points to a TSD.
- Maintains a **persistent connection** and **reconnects/fails over** automatically.
- **Deduplicates** unchanged values to cut traffic and storage.
- Re-spawns collectors that die.

### Installation

```bash
git clone https://github.com/OpenTSDB/tcollector.git
cd tcollector
./tcollector start -H tsd-host -p 4242
```

Or run directly:

```bash
python tcollector.py --host tsd-host --port 4242
```

### Collector Directory Layout

Collectors live under `collectors/` and are organized into **interval-named
subdirectories** under `collectors/enabled/`:

```
collectors/
  available/         # all shipped collectors (linux/, freebsd/, macos/, software/)
  enabled/
    0/               # long-running collectors (run continuously, respawned if they die)
    15/              # run every 15 seconds (the shortest periodic interval)
    60/              # run every 60 seconds
    300/             # run every 300 seconds
```

The **directory name is the interval in seconds**. A collector in `60/` runs every 60
seconds; one in `0/` runs forever and tcollector reads its streaming output. For sub-15s
sampling, use a long-running collector in `0/`.

### Enabling A Collector

Collectors ship in `collectors/available/`; enable one by symlinking it into the desired
interval directory:

```bash
ln -s ../../available/linux/iostat.py collectors/enabled/15/iostat.py
ln -s ../../available/0/dfstat.py     collectors/enabled/0/dfstat.py
```

### What A Collector Looks Like

A collector is any executable that writes `metric timestamp value tagk=tagv` lines to
stdout (note: **no** leading `put`):

```python
#!/usr/bin/env python
import sys, time
while True:
    ts = int(time.time())
    print("myapp.queue.depth %d %d queue=ingest" % (ts, get_depth()))
    sys.stdout.flush()
    time.sleep(15)
```

tcollector reads these lines, prepends `put`, adds tags, and forwards them.

### Configuration

Configuration lives in `collectors/etc/config.py` and the service default file. Key options:

| Option | Purpose |
|--------|---------|
| `COLLECTOR_PATH` | Where to find collectors. |
| `DEDUP_INTERVAL` | Suppress unchanged values for N seconds (default 300). |
| `EVICT_INTERVAL` | Drop stale dedup state after N seconds (default ~6000). |
| `HOSTNAME` | Override the auto-detected `host` tag. |
| `EXTRA_TAGS` | Tags appended to **every** point (e.g., `dc=lga env=prod`). |
| `RUN_AS_USER` / `RUN_AS_GROUP` | Drop privileges. |
| `MAX_TAGS` | Maximum tags per point (default 8). |

The TSD endpoint and HTTP mode are configured via flags or the default file:

```
TSD_HOST="tsd-vip"
TSD_PORT=4242
HTTP=true          # send via /api/put instead of telnet
```

### Deduplication

If a value does not change between samples, tcollector **suppresses** the duplicate. When
the value finally changes (or after ~10 minutes), it sends the last suppressed point **plus**
the new one, so query-time interpolation stays correct. This dramatically reduces volume for
slowly changing gauges.

### Reliability Features

- **Connection failover** — point tcollector at a load-balanced VIP or list of TSDs; it
  reconnects on failure.
- **Buffering** — points are queued in memory during brief TSD outages.
- **Self-monitoring** — tcollector emits `tcollector.*` metrics about its own health.

### Running As A Service

Packages ship init/systemd units and a default file (`/etc/default/tcollector`). Typical
deployment: one tcollector per host, pushing to a TSD VIP, with `EXTRA_TAGS` standardizing
`dc`/`env` fleet-wide.

### Alternatives And Compatibility

Many agents speak the OpenTSDB protocol: **Telegraf** (OpenTSDB output plugin), **collectd**
(write_tsdb), and **Scollector**/Bosun. tcollector remains the canonical choice for
OpenTSDB-native fleets.

### Key Takeaways

- tcollector runs collectors organized by **interval-named directories**; `0/` =
  long-running.
- Collectors print `metric ts value tagk=tagv` to stdout; tcollector forwards them.
- **Deduplication** of unchanged values cuts traffic and storage.
- Use `EXTRA_TAGS`, a TSD VIP, and HTTP mode for reliable fleet-wide collection.

### References

- tcollector docs: https://opentsdb.net/docs/build/html/user_guide/utilities/tcollector.html
- tcollector repo: https://github.com/OpenTSDB/tcollector
