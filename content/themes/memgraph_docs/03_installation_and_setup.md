# Memgraph
## 3. Installation and Setup

This chapter covers getting Memgraph running with **Docker** (the recommended path), connecting with **mgconsole** and **Memgraph Lab**, and the key configuration patterns you will use from day one. Since version 2.15 the platform is a **multi-container application**: Memgraph + MAGE runs in one container and Memgraph Lab in another, orchestrated with Docker Compose.

### Choosing an Image

| Image | Contents | When to use |
|-------|----------|-------------|
| `memgraph/memgraph` | Core database only | Minimal footprint, no algorithms |
| `memgraph/memgraph-mage` | Database + MAGE algorithms | Recommended default |
| `memgraph/lab` | Memgraph Lab UI | Visual querying and admin |
| `memgraph/memgraph-platform` | All-in-one (deprecated) | Legacy; avoid for new setups |

The single `memgraph/memgraph-platform` image is **deprecated as of 2.15**; use separate containers via Docker Compose instead.

### Quick Start with Docker

```bash
# Pull and run Memgraph with MAGE
docker run -p 7687:7687 -p 7444:7444 \
  --name memgraph \
  memgraph/memgraph-mage
```

- **7687** — Bolt protocol (clients and drivers connect here).
- **7444** — log streaming; optional but recommended so Memgraph Lab can display logs in its UI.

### Persisting Data with Named Volumes

For anything beyond a throwaway test, mount **named volumes** so data and config survive container restarts:

```bash
docker run -p 7687:7687 -p 7444:7444 \
  --name memgraph \
  -v mg_lib:/var/lib/memgraph \
  -v mg_log:/var/log/memgraph \
  -v mg_etc:/etc/memgraph \
  memgraph/memgraph-mage
```

- `/var/lib/memgraph` — snapshots, WAL, durability data
- `/var/log/memgraph` — logs
- `/etc/memgraph` — configuration

### Passing Configuration Flags

The recommended way to customize runtime behavior is the container **command**, not the entrypoint. This aligns with Docker best practices and keeps flags explicit:

```bash
docker run -p 7687:7687 -p 7444:7444 \
  memgraph/memgraph-mage \
  --log-level=TRACE \
  --memory-limit=8192 \
  --query-execution-timeout-sec=600 \
  --also-log-to-stderr=true
```

### Docker Compose (Memgraph + MAGE + Lab)

The production-style layout runs the database and Lab as separate services:

```yaml
# docker-compose.yml
services:
  memgraph:
    image: memgraph/memgraph-mage
    container_name: memgraph
    ports:
      - "7687:7687"
      - "7444:7444"
    command:
      - "--log-level=WARNING"
      - "--memory-limit=8192"
      - "--storage-snapshot-interval-sec=300"
    volumes:
      - mg_lib:/var/lib/memgraph
      - mg_log:/var/log/memgraph
      - mg_etc:/etc/memgraph

  lab:
    image: memgraph/lab
    container_name: lab
    ports:
      - "3000:3000"
    depends_on:
      - memgraph
    environment:
      - QUICK_CONNECT_MG_HOST=memgraph
      - QUICK_CONNECT_MG_PORT=7687

volumes:
  mg_lib:
  mg_log:
  mg_etc:
```

Bring it up:

```bash
docker compose up -d
docker compose ps
docker compose logs -f memgraph
```

### Connecting with mgconsole

`mgconsole` is the built-in command-line Cypher shell, included in the image:

```bash
docker exec -it memgraph mgconsole
```

```cypher
memgraph> CREATE (:Greeting {text: 'hello'});
memgraph> MATCH (g:Greeting) RETURN g.text;
memgraph> SHOW STORAGE INFO;
memgraph> :quit
```

### Connecting with Memgraph Lab

**Memgraph Lab** is the visual interface for writing Cypher, exploring the graph, profiling queries, and managing streams. With the Compose setup above, open `http://localhost:3000`. If you ran Lab separately from the host, create a **New Connection** to host `host.docker.internal` (or `localhost`) on port `7687`. When `QUICK_CONNECT_MG_HOST` points at the Memgraph service name, Lab connects automatically.

Lab features include the **query editor with autocomplete**, **graph visualization with custom styling**, **query plan and profiling views**, **import wizards**, and **stream management**.

### Programmatic Connection (Python)

Two common options. The neo4j Bolt driver:

```python
from neo4j import GraphDatabase

driver = GraphDatabase.driver("bolt://localhost:7687", auth=("", ""))
with driver.session() as s:
    s.run("CREATE (:Person {name: $n})", n="Grace")
    rows = s.run("MATCH (p:Person) RETURN p.name AS name")
    print([r["name"] for r in rows])
driver.close()
```

GQLAlchemy, Memgraph's own Python OGM and query builder:

```python
from gqlalchemy import Memgraph

db = Memgraph(host="localhost", port=7687)
db.execute("CREATE (:Person {name: 'Grace'})")
results = list(db.execute_and_fetch("MATCH (p:Person) RETURN p.name AS name"))
print(results)
```

### Verifying the Installation

```cypher
SHOW VERSION;          // Memgraph version
SHOW STORAGE INFO;     // mode, node/edge counts, memory
SHOW CONFIG;           // active configuration flags
CALL mg.procedures() YIELD name RETURN name LIMIT 10;  // confirm MAGE loaded
```

### Native (Linux) Installation

Beyond Docker, Memgraph ships native packages (`.deb` / `.rpm`) for Debian/Ubuntu and RHEL-family distributions, installed via `apt`/`dnf` and managed as a `systemd` service (`memgraph`). Docker remains the simplest cross-platform option and the one used throughout these docs.

### Key Takeaways

- Use the **`memgraph/memgraph-mage`** image to get the database plus algorithms; the all-in-one **platform image is deprecated**.
- Expose **7687 (Bolt)** and **7444 (logs)**; mount **named volumes** for `/var/lib`, `/var/log`, `/etc/memgraph`.
- Pass flags via the container **command** (`--memory-limit`, `--log-level`, snapshot intervals).
- Run **Memgraph + MAGE and Lab as separate services** with Docker Compose; Lab UI is on port **3000**.
- Connect with **mgconsole** (CLI), **Memgraph Lab** (UI), or Bolt drivers / **GQLAlchemy** (Python).
- Verify with `SHOW VERSION`, `SHOW STORAGE INFO`, and `CALL mg.procedures()`.
