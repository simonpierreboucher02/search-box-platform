# MongoDB
## Replica Sets

### Consensus and the Raft-Like Election Protocol

MongoDB replica sets utilize a custom consensus protocol heavily inspired by the **Raft consensus algorithm** to manage cluster membership, detect failures, and elect a Primary node [1]. This protocol ensures that the cluster can make deterministic, split-brain-free decisions in a distributed environment.

Every node in a replica set continuously exchanges lightweight "heartbeat" packets with all other nodes every 2 seconds. If a node fails to respond to heartbeats within a configured timeout window (defaulting to 10 seconds, defined by `electionTimeoutMillis`):

1. The remaining nodes mark the unresponsive node as offline.
2. If the failed node was the Primary, the eligible secondaries transition to the **Candidate** state.
3. A Candidate nominates itself and calls for an election, requesting votes from all other reachable nodes.
4. To be elected Primary, a Candidate must receive a **strict majority of votes** from the total number of configured voting members in the replica set.

```
Total Voting Members: 3  ──> Majority Required: 2  ──> Tolerates 1 Node Failure
Total Voting Members: 5  ──> Majority Required: 3  ──> Tolerates 2 Node Failures
```

This majority requirement prevents the dreaded "split-brain" scenario, where a network partition divides a cluster into two isolated halves, and each half elects its own Primary, leading to divergent data writes.

### Replica Set Configuration and Member Customization

A replica set's topology and member behaviors are defined in a JSON configuration document, which can be modified using the `rs.reconfig()` command. Administrators can customize nodes to fulfill specific architectural roles:

```javascript
{
   _id: "prod-rs0",
   version: 1,
   members: [
      { _id: 0, host: "node1.example.com:27017", priority: 1 },
      { _id: 1, host: "node2.example.com:27017", priority: 0.5 },
      { _id: 2, host: "node3.example.com:27017", priority: 0, votes: 1, hidden: true },
      { _id: 3, host: "node4.example.com:27017", priority: 0, votes: 0, slaveDelay: 3600 }
   ]
}
```

#### Priority (`priority`)

Determines a node's eligibility to become Primary. Nodes with `priority: 0` can never become Primary, while nodes with higher priority are favored during elections.

#### Hidden Members (`hidden`)

Nodes configured with `hidden: true` replicate data and vote in elections but are invisible to client applications. They are ideal for running heavy analytical reports or backups without impacting production application traffic.

#### Delayed Members (`slaveDelay`)

A specialized secondary that replicates data with a fixed time delay (e.g., 1 hour, configured in seconds). Delayed members act as a **safety net against human error** (such as a developer accidentally dropping a collection), allowing administrators to recover data from a known point in the recent past.

### Failover Dynamics and Client Reconnection

When a failover occurs, client drivers automatically detect the change in cluster topology. MongoDB drivers utilize a **Server Discovery and Monitoring (SDAM)** specification to maintain a local map of the replica set state.

During the 10-12 seconds it typically takes to elect a new Primary, write operations are temporarily blocked. Modern MongoDB drivers handle this seamlessly via **Retryable Writes** [1]. If a write fails due to a network error or a primary election in progress, the driver automatically re-establishes connectivity and retries the write operation once against the newly elected Primary, preventing application-level errors.

### References

[1] [Replica Set Elections](https://www.mongodb.com/docs/manual/core/replica-set-elections/) - MongoDB manual on consensus and failover mechanics.
