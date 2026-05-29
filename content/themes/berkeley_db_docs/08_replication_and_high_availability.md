# Berkeley DB
## 8. Replication and High Availability

Berkeley DB **High Availability (HA)** provides a **single-master, multiple-replica** replication system with **automatic failover** and **election** of a new master. This chapter covers the replication architecture, the two APIs (the convenient **Replication Manager** and the lower-level **Base API**), elections, durability/acknowledgement policies, and operational concerns.

### The Replication Model

- There is **one master** environment and **one or more client (replica)** environments.
- The **master** services both **reads and writes**.
- **Clients** service **reads only** and continuously apply the master's transaction log.
- Replication is **log-shipping**: the master sends log records (by **LSN**) to clients, which replay them, keeping their databases byte-for-byte consistent with the master.
- On master failure, surviving electable nodes hold an **election** and promote the most up-to-date one to master — this is **automatic failover**.

```
        writes + reads                 reads
   client app ---> [ MASTER ] --log--> [ REPLICA 1 ] <--- read app
                       |        --log--> [ REPLICA 2 ] <--- read app
                       |        --log--> [ REPLICA 3 ] <--- read app
            (election promotes a replica if master fails)
```

### Two Replication APIs

| API | Use it when |
|-----|-------------|
| **Replication Manager** (`repmgr_*`) | Recommended default. Provides a built-in **TCP/IP** communications layer and manages background threads for messaging, elections, and heartbeats. |
| **Base Replication API** (`rep_*`) | You need full control: custom transport (non-TCP), custom election policy, or integration with an existing messaging system. You must move messages between sites yourself. |

### Replication Manager Setup

The Replication Manager is configured by declaring the **local site** once and zero or more **remote sites**, then starting replication:

```c
DB_ENV *env;
DB_SITE *site;

db_env_create(&env, 0);

/* Set the number of replication threads. */
env->rep_set_nsites(env, 3);

/* Declare THIS node's address; mark it as a "legacy"/group member. */
env->repmgr_site(env, "node1.example.com", 6000, &site, 0);
site->set_config(site, DB_LOCAL_SITE, 1);          /* this is the local site */
site->close(site);

/* Declare a remote peer in the replication group. */
env->repmgr_site(env, "node2.example.com", 6000, &site, 0);
site->set_config(site, DB_BOOTSTRAP_HELPER, 1);    /* helps us join the group */
site->close(site);

/* Open the environment with replication subsystems enabled. */
env->open(env, "/var/lib/app/env",
          DB_CREATE | DB_INIT_MPOOL | DB_INIT_LOCK | DB_INIT_LOG |
          DB_INIT_TXN | DB_INIT_REP | DB_RECOVER | DB_THREAD,
          0664);

/* Start replication. DB_REP_ELECTION lets the group elect a master. */
env->repmgr_start(env, 3 /* threads */, DB_REP_ELECTION);
```

`DB_INIT_REP` enables the replication subsystem; `DB_THREAD` is required because the manager runs background threads.

Older/equivalent setup methods you may see in existing code:
`DB_ENV->repmgr_set_local_site()` (declare local address) and `DB_ENV->repmgr_add_remote_site()` (add peers), followed by `repmgr_start()`.

### Elections

The master is chosen by a **distributed two-phase voting protocol** that always elects a **unique** master. Key rules:

- An election needs a **simple majority** of electable nodes to participate (this prevents split-brain).
- Among participants, the node with the **most up-to-date log (highest LSN)** wins; **priority** breaks ties.
- Set a node's election **priority** (0 = never become master, e.g., a pure read replica):

```c
env->rep_set_priority(env, 100);   /* higher = more preferred as master */
```

Because a majority is required, deploy an **odd number of electable sites** (3, 5, …) to tolerate failures cleanly. A 3-node group survives 1 failure; a 5-node group survives 2.

### Acknowledgement and Durability Policies

How many replicas must acknowledge a commit before the master considers it durable controls the **durability vs. latency** trade-off:

```c
/* Wait for a quorum of replicas to acknowledge each permanent message. */
env->repmgr_set_ack_policy(env, DB_REPMGR_ACKS_QUORUM);
```

| Ack policy | Meaning |
|------------|---------|
| `DB_REPMGR_ACKS_NONE` | Don't wait — lowest latency, weakest durability. |
| `DB_REPMGR_ACKS_ONE` | Wait for one replica. |
| `DB_REPMGR_ACKS_QUORUM` | Wait for a majority (recommended for safety). |
| `DB_REPMGR_ACKS_ALL` | Wait for all replicas — strongest, highest latency. |

### Reacting to Replication Events

Applications must respond to role changes. With the Replication Manager, register an **event callback**:

```c
void event_cb(DB_ENV *env, u_int32_t event, void *info) {
    switch (event) {
    case DB_EVENT_REP_MASTER:
        /* This node is now the master — enable writes. */
        break;
    case DB_EVENT_REP_CLIENT:
        /* This node became a replica — reject/redirect writes. */
        break;
    case DB_EVENT_REP_PERM_FAILED:
        /* A permanent message wasn't acknowledged by enough replicas. */
        break;
    case DB_EVENT_REP_STARTUPDONE:
        /* This client has caught up with the master. */
        break;
    }
}
env->set_event_notify(env, event_cb);
```

Writes attempted on a client return **`DB_REP_HANDLE_DEAD`** / a permission error — applications must route writes to the current master.

### Base API (Brief)

With the Base API you call `DB_ENV->rep_start()` to declare master/client status, `DB_ENV->rep_process_message()` to feed incoming messages, and provide a `rep_set_transport()` send callback. You implement the network transport and (optionally) `DB_ENV->rep_elect()` for elections. It is more work but allows custom transports and topologies.

### Monitoring Replication

```bash
# Replication statistics: role, LSNs, election state, messages.
db_stat -h /var/lib/app/env -r       # replication subsystem
db_stat -h /var/lib/app/env -R A     # all replication detail
```

Watch the **client's applied LSN vs. the master's** to measure replication lag.

### Operational Guidance

- Use an **odd number of electable sites**; set replicas that must never lead to **priority 0**.
- Choose an **ack policy** that matches your durability needs (`QUORUM` is a strong default).
- Handle role-change **events** to gate writes; never write to a replica.
- Monitor **lag** and **election churn**; tune heartbeat/timeout via `rep_set_timeout`.

### Key Takeaways

- BDB HA is **single-master, multi-replica log-shipping** with **automatic failover** via elections.
- The **Replication Manager** (`repmgr_*`) provides built-in TCP transport and threads; the **Base API** (`rep_*`) is for custom transports.
- Elections need a **majority** of electable nodes and pick the most up-to-date node — deploy an **odd number** of sites to avoid split-brain.
- **Ack policies** (`NONE`→`ALL`) trade commit latency for durability; `QUORUM` is a safe default.
- Applications must handle **`DB_EVENT_REP_MASTER`/`CLIENT`** events, send all **writes to the master**, and **monitor lag** with `db_stat -r`.
