# Aerospike
## 5. Storage Configuration: Memory, SSD, and All-Flash

Aerospike's flexibility comes from choosing **where the index lives** and **where the data lives**. This chapter covers the three storage models, how to configure devices, and how the log-structured engine reclaims space through defragmentation.

### 5.1 The Two Placement Decisions

Storage configuration answers two independent questions:

1. **Where does the primary index live?** RAM (`shmem`), persistent memory (`pmem`), or flash (`flash`).
2. **Where does record data live?** RAM (`storage-engine memory`) or flash (`storage-engine device`).

| Model | Index | Data | When to use |
| --- | --- | --- | --- |
| **In-Memory** | RAM | RAM | Small, ultra-low-latency datasets |
| **Hybrid Memory (HMA)** | RAM | SSD/NVMe | Default; large, cost-efficient, persistent |
| **All-Flash** | SSD | SSD | Index too large to fit in RAM; petabyte scale |

### 5.2 In-Memory Namespace

Data and index both in RAM. Fastest, but limited by RAM and (in CE) potentially volatile across restarts.

```ini
namespace cache {
    replication-factor 2
    storage-engine memory {
        data-size 16G          # max data per node for this namespace
    }
    default-ttl 1h
}
```

> In Database 7.0+, in-memory data size is set with `data-size` under `storage-engine memory`. Older versions used `memory-size` at the namespace level.

### 5.3 Hybrid Memory (SSD-Backed) Namespace

The default production model: index in RAM, data on a **raw** SSD/NVMe device.

```ini
namespace ssd {
    replication-factor 2
    default-ttl 0                 # 0 = never expire

    storage-engine device {
        device /dev/nvme0n1       # raw device, NOT a filesystem mount
        device /dev/nvme1n1       # multiple devices stripe in parallel

        # flush-size replaces write-block-size in 7.1+ (e.g. 128K, 1M, 8M)
        flush-size 128K

        # Stop accepting writes when device usage is too high (post-7.0 style):
        # space management is governed by min-avail-pct / max-used-pct
        data-in-memory false      # data stays on device (true keeps a RAM copy)
    }
}
```

Key rules for raw devices:

- The device must have **no filesystem** and **no other mount points**.
- A device partition belongs to **one namespace only**.
- Max single device/file size is **2 TiB**; partition larger disks into <2 TiB chunks.
- Use **multiple devices** per namespace to parallelize I/O.

For file-based storage (dev/test, or where raw devices are unavailable):

```ini
storage-engine device {
    file /opt/aerospike/data/ssd.dat
    filesize 64G               # up to 2 TiB per file
}
```

### 5.4 All-Flash (Index on Flash)

When the dataset has so many records that the in-memory index won't fit, store the **index on flash** too:

```ini
namespace bigdata {
    replication-factor 2
    index-type flash {
        mount /mnt/index-ssd      # dedicated, fast SSD for the index
        mounts-size-limit 200G
    }
    storage-engine device {
        device /dev/nvme0n1
        device /dev/nvme1n1
    }
}
```

All-Flash adds an index I/O per operation (so use the **fastest** SSDs for the index mount) but enables **petabyte-scale** datasets that pure-RAM indexing could never hold.

### 5.5 Persistent Memory (PMem)

On supported hardware, the index (and optionally data) can reside in **persistent memory**, combining near-RAM speed with persistence and **fast restart** (no index rebuild from device on reboot).

```ini
namespace pmem_ns {
    index-type pmem {
        mount /mnt/pmem
        mounts-size-limit 100G
    }
    storage-engine device {
        device /dev/nvme0n1
    }
}
```

### 5.6 The Log-Structured Engine and Defragmentation

Aerospike writes records into **write blocks** in an append-style, copy-on-write fashion. Updating or deleting a record leaves the old copy as **dead space** in its block. **Defragmentation** reclaims that space.

| Parameter | Default | Meaning |
| --- | --- | --- |
| **defrag-lwm-pct** | 50 | A block whose *used* space drops below this % is queued for defrag (controls **eligibility**, not urgency). |
| **defrag-sleep** | 1000 µs | Delay between processing queued blocks (controls defrag **speed**). |

```ini
storage-engine device {
    device /dev/nvme0n1
    defrag-lwm-pct 50
    defrag-sleep 1000
    post-write-cache 256      # blocks kept in RAM after write to serve hot reads
}
```

Guidance:

- Keep **defrag-lwm-pct at the default (50)**; raising it reactively wastes work. It defines which blocks are *eligible*, not how fast to clean.
- To temporarily increase reclaim throughput, **lower defrag-sleep** (e.g., 1000 → 500) while watching disk utilization — do not starve client I/O.
- Monitor `defrag_q` (the defrag queue depth); a persistently growing queue means defrag isn't keeping up with the write rate.

### 5.7 Space Management and Stop-Writes

To protect a node from running out of space, Aerospike halts writes when thresholds are crossed:

| Control | Purpose |
| --- | --- |
| **max-used-pct** (device) | Stop writes when device usage exceeds this percent. |
| **min-avail-pct** | Stop writes when available (free, contiguous) space falls below this percent. |
| **stop-writes-sys-memory-pct** | Stop writes when system memory pressure is too high. |

> In Database 7.0+, disk space management uses `max-used-pct` / `min-avail-pct` rather than the older `high-water-disk-pct` / `high-water-memory-pct`.

### 5.8 Durability: Commit-to-Device

By default, HMA buffers writes and flushes blocks to device asynchronously. For stronger per-write durability, enable **commit-to-device** so each write is flushed before acknowledgment (at a latency cost):

```ini
storage-engine device {
    device /dev/nvme0n1
    commit-to-device true
}
```

### Key Takeaways

- Two independent choices: **index placement** (`shmem`/`pmem`/`flash`) and **data placement** (`memory`/`device`).
- **HMA** (index in RAM, data on raw SSD) is the default; use **All-Flash** when the index won't fit in RAM, and **PMem** for fast restart.
- Raw devices must be unformatted, single-namespace, and ideally multiple for I/O parallelism; max 2 TiB per device/file.
- The engine is **log-structured**; **defragmentation** reclaims dead space — tune **defrag-sleep** for speed and leave **defrag-lwm-pct** at 50.
- Protect nodes with **max-used-pct / min-avail-pct** stop-writes, and use **commit-to-device** for stronger per-write durability.
