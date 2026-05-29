# FoundationDB
## 8. Deterministic Simulation Testing

FoundationDB's reputation for reliability rests on one extraordinary engineering practice:
**deterministic simulation testing**. Before the database is run against real hardware, an entire
cluster — networks, disks, clocks, and all — is simulated inside a single thread, where the testing
framework can inject failures, control time, and *deterministically* reproduce any bug. This chapter
explains how it works and why it is the foundation of FoundationDB's correctness.

### The Problem It Solves

Distributed databases fail in ways that are nearly impossible to test conventionally: a disk that
returns stale data, a network that reorders packets, a clock that jumps, a process that pauses for
seconds, two failures that overlap during a recovery. These bugs are rare, non-deterministic, and
catastrophic. Traditional testing — unit tests, integration tests, even chaos engineering — catches
only a sliver of the state space and almost never reproduces the exact failing schedule.

FoundationDB's answer: make the *entire system deterministic*, then simulate millions of adversarial
scenarios and replay any failure exactly.

### Flow: The Foundation

FoundationDB is written in **Flow**, a custom syntactic extension to C++ that adds async/await-style
concurrency primitives (actors) with automatic cancellation. Flow compiles down to plain C++ but
gives the codebase two crucial properties:

- **Actor model**: server logic is decomposed into many **actors** scheduled cooperatively by the
  Flow runtime rather than by the OS.
- **Deterministic scheduling**: because the Flow runtime — not the kernel — decides which actor runs
  next, the order of execution can be made fully reproducible from a single random seed.

```
// Conceptual Flow actor (pseudo-C++)
ACTOR Future<Void> commit(Transaction tr) {
    Version v = wait(getCommitVersion());     // suspends; runtime schedules others
    wait(resolveConflicts(tr, v));
    wait(persistToLogs(tr, v));
    return Void();
}
```

The `wait()` keyword suspends an actor until a future resolves; the runtime then picks the next
actor to run. In simulation, that choice is driven by a seeded PRNG.

### The Simulator

The **simulator** replaces every source of non-determinism with a controllable shim:

| Real-world source | Simulated replacement                                     |
|-------------------|----------------------------------------------------------|
| Network           | In-memory message passing with injectable delay/reorder/drop |
| Disk              | Simulated storage with injectable latency and faults     |
| Clock / time      | Logical, simulator-advanced time                         |
| Randomness        | A single seeded pseudo-random number generator           |
| Process scheduling| Flow runtime scheduling, driven by the seed              |

By replacing physical interfaces with shims, replacing the epoll-based run loop with a time-based
simulation, and running many **logical `fdbserver` processes as concurrent Flow actors in one
thread**, the simulator runs an entire cluster deterministically inside a single OS thread.

### Determinism and Reproducibility

Everything derives from **one random seed**. Run the simulator with seed `N` and you get the exact
same sequence of events every time: the same packet drops, the same disk stalls, the same process
reboots, the same actor interleavings. The practical payoff:

- If a test fails with seed `N`, a developer reruns seed `N` and **reproduces the failure exactly**,
  down to the scheduling of individual actors.
- Bugs become debuggable instead of "heisenbugs" that vanish on re-run.

### Adversarial Fault Injection ("Buggify")

The simulator does not just allow failures — it actively *seeks* them. The **`BUGGIFY`** macro marks
code paths where the simulator may deliberately do something pessimal but legal: delay a message,
flush early, return a different (valid) result, reboot a process at the worst moment. This pushes the
system into rare corner cases far more often than nature would.

```cpp
// Conceptual: in simulation, sometimes inject extra delay here
if (BUGGIFY) wait(delay(deterministicRandom()->random01() * 5.0));
```

Combined with randomized cluster configurations, machine reboots, network partitions, and disk
corruption, the simulator subjects every code path to a relentless, adversarial environment.

### Workloads and Assertions

Tests run **workloads** — synthetic clients that drive transactions and then **verify invariants**
(e.g., "the sum of all account balances is unchanged," "every committed write is readable"). The
simulator interleaves workloads with injected faults and recoveries, asserting correctness
throughout. A violated assertion plus its seed is a fully reproducible bug report.

### Scale of Testing

The team runs the equivalent of **trillions of CPU-hours of simulated stress testing**, exploring
state spaces no real-world test farm could reach. Crucially, this happens at *simulated* speed:
because time is logical, the simulator can fast-forward through idle periods, running scenarios far
faster than wall-clock time and packing enormous coverage into each CPU-hour.

### Why This Matters for Users

As a FoundationDB user you rarely touch the simulator, but you benefit from it constantly:

- **Recoveries, failovers, and rebalancing** have been exercised under adversarial conditions
  millions of times before reaching your cluster.
- New features are gated on surviving simulation, so production behavior under failure is far more
  trustworthy than in systems tested only conventionally.
- The same discipline (deterministic simulation) has since influenced an entire ecosystem of tools
  and is widely cited as a model for testing distributed systems.

### Lessons for Your Own Layers

While you cannot easily reuse FoundationDB's C++ simulator for your application, the philosophy
transfers:

1. **Isolate non-determinism** (clock, randomness, I/O) behind interfaces you can stub.
2. **Drive tests from a seed** so failures reproduce.
3. **Inject faults deliberately** rather than hoping to encounter them.
4. **Assert invariants** continuously, not just final results.

### Key Takeaways

- FoundationDB is written in **Flow**, an actor-based C++ extension whose runtime controls
  scheduling, enabling **determinism**.
- The **simulator** replaces network, disk, clock, randomness, and scheduling with controllable
  shims and runs a whole cluster in **one thread**.
- Everything derives from **one seed**, so any failure is **exactly reproducible**.
- **`BUGGIFY`** and randomized configs adversarially inject faults; workloads assert invariants
  throughout, validated across **trillions of simulated CPU-hours**.
- This testing discipline is why FoundationDB's failure handling is unusually trustworthy.
