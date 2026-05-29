# OpenTSDB
## 8. Ingestion Via The Telnet "put" Protocol

The simplest way to push data into OpenTSDB is the **telnet-style line protocol** on the
TSD's port (default 4242). It is line-oriented, connectionless from the client's view, and
extremely lightweight — perfect for agents and quick tests.

### The `put` Command

The format is one data point per line:

```
put <metric> <timestamp> <value> <tagk1=tagv1> [<tagk2=tagv2> ...]\n
```

- **metric** — the metric name.
- **timestamp** — positive Unix epoch in **seconds** (10 digits) or **milliseconds**
  (13 digits).
- **value** — integer, float, or scientific notation.
- **tags** — one or more space-separated `key=value` pairs (at least one required).

### A Concrete Session

```bash
# Open a raw connection to the TSD
nc tsd-host 4242
```

Then type (or pipe) lines:

```
put sys.cpu.user 1465920000 42.5 host=web01 dc=lga
put sys.cpu.user 1465920000 37.1 host=web02 dc=lga
put net.bytes.in 1465920000 998877 host=web01 iface=eth0
```

A successful `put` produces **no output** — silence means success. Errors are returned as a
line beginning with `put: ...`.

### Scripting Puts

You can pipe straight from a shell:

```bash
echo "put sys.cpu.user $(date +%s) 42.5 host=web01 dc=lga" | nc -w1 tsd-host 4242
```

Or stream many at once over a persistent connection:

```bash
{
  for i in $(seq 1 100); do
    echo "put test.metric $(date +%s) $i host=test"
    sleep 1
  done
} | nc tsd-host 4242
```

### Other Telnet Commands

The telnet interface supports a few control verbs besides `put`:

```
version            # print the TSD version and exit the line
stats              # dump internal TSD statistics, one metric per line
dropcaches         # flush the TSD's in-memory UID and other caches
help               # list available commands
exit / quit        # close the connection
```

Example:

```bash
echo "version" | nc -w1 tsd-host 4242
echo "stats"   | nc -w1 tsd-host 4242
```

### Throughput And Batching

The protocol shines when you **keep the connection open** and stream many lines. Opening a
fresh TCP connection per point (the `echo | nc` pattern) is fine for cron-style scripts but
wasteful at high rates. Agents like `tcollector` hold a long-lived connection and pipeline
thousands of `put` lines.

### Error Handling

On a malformed line or a rejected point you get a diagnostic such as:

```
put: HBase error: ...
put: unknown metric: foo.bar   # when auto_create_metrics=false
put: Unable to parse value     # bad number
```

Because success is silent, a robust client should **not** rely on telnet replies for
durability confirmation — use the HTTP `/api/put?details` endpoint when you need
acknowledgements.

### Limitations Of The Telnet Protocol

- **No structured acknowledgement** of success (silent on OK).
- **UTF-8 handling is unreliable** — non-ASCII metric/tag values may be mangled. Use HTTP
  `/api/put` for Unicode.
- **No batched error report** — you must parse per-line `put:` errors.
- **No compression** of the wire format.

For these reasons, the telnet protocol is great for simple agents and debugging, while the
HTTP API (next topic) is preferred where you need JSON batching, acknowledgements, or
Unicode.

### Quick Reference

| Aspect | Telnet `put` |
|--------|--------------|
| Port | 4242 (`tsd.network.port`) |
| Encoding | Plain text, one point per line |
| Ack on success | None (silent) |
| Errors | `put: ...` line |
| Best for | Long-lived agents, scripts, debugging |

### Key Takeaways

- Format: `put <metric> <ts> <value> <tagk=tagv ...>`; success is **silent**.
- Keep the connection **open** and stream lines for high throughput.
- Control verbs: `version`, `stats`, `dropcaches`, `help`.
- Prefer **HTTP `/api/put`** when you need acknowledgements or Unicode.

### References

- Telnet put: https://opentsdb.net/docs/build/html/api_telnet/put.html
- Telnet API: https://opentsdb.net/docs/build/html/api_telnet/index.html
