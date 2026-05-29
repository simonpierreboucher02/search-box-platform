# Apache Solr
## 3. Installation and Setup

This chapter walks through installing Apache Solr, starting it in both standalone and SolrCloud modes, using the `bin/solr` command-line interface, and laying out a clean directory structure. Examples target **Solr 10.x** (Java 21) but note differences for 9.x where relevant.

### Prerequisites

- **Java**: Solr 10 requires **Java 21** to run the server (Solr 9 requires Java 11+). Verify with:

```bash
java -version
# openjdk version "21.0.x" ...
```

- **Memory & disk**: at least a few GB of free RAM; SSD-backed storage strongly recommended for the index.
- **OS**: Linux is the production norm; macOS/Windows are fine for development.

### Download and Unpack

Download the binary release from the official site and extract it:

```bash
curl -O https://dlcdn.apache.org/solr/solr/10.0.0/solr-10.0.0.tgz
tar xzf solr-10.0.0.tgz
cd solr-10.0.0
```

Directory layout of the distribution:

```
solr-10.0.0/
├── bin/            # solr, solr.cmd, post, snapshotcli scripts
├── server/         # Jetty server, solr.xml, logging config
│   └── solr/       # SOLR_HOME default — where cores/configsets live
├── modules/        # optional modules (analytics, ltr, etc.)
├── dist/           # SolrJ jars and contribs
├── docs/           # offline documentation
└── example/        # example data and configs (films, techproducts...)
```

### Starting Solr (Standalone)

```bash
# Start in the foreground for development
bin/solr start -f

# Start in the background on a custom port with explicit heap
bin/solr start -p 8983 -m 4g

# Check status
bin/solr status

# Stop
bin/solr stop -p 8983       # or: bin/solr stop --all
```

The **Admin UI** is then available at `http://localhost:8983/solr/`.

### Starting SolrCloud

For a quick local cluster, the interactive example launches multiple nodes and an embedded ZooKeeper:

```bash
bin/solr start -e cloud
```

For production, start each node pointing at an **external** ZooKeeper ensemble:

```bash
bin/solr start -c -z "zk1:2181,zk2:2181,zk3:2181/solr" -p 8983 -m 8g
```

- `-c` enables SolrCloud mode.
- `-z` lists the ZooKeeper ensemble plus a `/solr` chroot.
- `-m` sets the JVM heap (Xms = Xmx).

### The `bin/solr` CLI

The `bin/solr` script is the primary administrative tool. Solr 10 added a `--credentials` option to commands for Basic Auth.

```bash
# Create a collection (SolrCloud) or core (standalone)
bin/solr create -c books --shards 2 --replication-factor 2

# Delete it
bin/solr delete -c books

# Health / liveness of the cluster
bin/solr healthcheck -c books -z localhost:2181

# Upload, download, and manage configsets in ZooKeeper
bin/solr zk upconfig -n books_config -d /path/to/conf -z localhost:2181
bin/solr zk downconfig -n books_config -d /tmp/books_config -z localhost:2181
bin/solr zk ls /configs -z localhost:2181

# Post documents to a collection
bin/solr post -c books example/exampledocs/books.json

# Pass auth (Solr 10+)
bin/solr status --credentials solr:SolrRocks
```

> In older Solr 9 builds many of these flags use a `-` short form (`bin/solr create_collection`, `bin/post`). The 10.x CLI consolidates around the `bin/solr <command>` form with `--long-options`.

### Indexing Sample Data

```bash
# JSON
bin/solr post -c books example/exampledocs/books.json

# CSV with a header row
bin/solr post -c books data.csv

# A directory of rich documents (PDF, Word) via the extracting handler
bin/solr post -c docs /path/to/files -filetypes pdf,doc,docx
```

Verify:

```bash
curl 'http://localhost:8983/solr/books/select?q=*:*&rows=0'
# -> "numFound": <count>
```

### SOLR_HOME and Configuration Files

`SOLR_HOME` is the directory Solr treats as its working root (default `server/solr`). It holds `solr.xml` (node-level config) and, in standalone mode, the per-core directories.

Override environment defaults in `bin/solr.in.sh` (Linux/macOS) or `bin/solr.in.cmd` (Windows):

```bash
# bin/solr.in.sh — common production settings
SOLR_HEAP="8g"
SOLR_JAVA_MEM="-Xms8g -Xmx8g"
SOLR_HOME="/var/solr/data"
SOLR_LOGS_DIR="/var/solr/logs"
SOLR_PORT="8983"
ZK_HOST="zk1:2181,zk2:2181,zk3:2181/solr"
GC_TUNE="-XX:+UseG1GC -XX:MaxGCPauseMillis=250"
SOLR_OPTS="$SOLR_OPTS -Dsolr.modules=ltr,analytics"
```

### Installing as a Service (Linux)

Solr ships an install script that sets up a dedicated user, directories, and a systemd/init service:

```bash
sudo bash ./bin/install_solr_service.sh solr-10.0.0.tgz \
  -i /opt -d /var/solr -u solr -p 8983 -s solr

sudo systemctl status solr
sudo systemctl enable solr
```

This places binaries under `/opt/solr`, data under `/var/solr/data`, and logs under `/var/solr/logs`.

### Running with Docker

```bash
docker run -d -p 8983:8983 --name my_solr solr:10

# Create a core inside the container
docker exec -it my_solr solr create -c books
```

For multi-node clusters use Docker Compose or, for production Kubernetes, the **Solr Operator** (Chapter 2).

### First-Boot Checklist

1. `java -version` confirms Java 21 (Solr 10) or 11+ (Solr 9).
2. `bin/solr start` (or `-c -z ...` for cloud) succeeds.
3. Admin UI loads at `:8983/solr`.
4. A test collection is created and sample docs are indexed and queryable.
5. `SOLR_HEAP`, `SOLR_HOME`, and `GC_TUNE` are set in `solr.in.sh` for anything beyond a dev laptop.

### Key Takeaways

- Solr 10 needs **Java 21** to run; download the tarball, unpack, and start with `bin/solr start`.
- Use `-c -z` to join an **external ZooKeeper ensemble** for SolrCloud.
- The **`bin/solr` CLI** creates collections, manages ZooKeeper configsets, posts documents, and runs health checks; pass `--credentials` for secured clusters.
- Configure production defaults (heap, `SOLR_HOME`, GC, modules) in **`bin/solr.in.sh`**.
- Use `install_solr_service.sh` for a managed systemd service, or the official **Docker image / Solr Operator** for containers.
