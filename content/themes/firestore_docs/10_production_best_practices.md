# Firebase Firestore
## 10. Production Best Practices

This final chapter consolidates the practices that take a Firestore app from prototype to **reliable, secure, cost-efficient production**. It draws together data modeling, security, performance, reliability, and operations.

### Data Modeling for Production

- **Design for your queries first.** Firestore has no JOINs and queries are shallow — structure data around the reads you perform most.
- **Denormalize deliberately.** Duplicate data to serve common reads in one fetch, and keep copies consistent via transactions or Cloud Function triggers.
- **Keep documents small and bounded.** Never let arrays or maps grow without limit; promote unbounded children to **subcollections**.
- **Use auto-generated IDs** for high-write collections to avoid **hotspotting**; reserve meaningful IDs (like `uid`) for low-contention, naturally unique cases.
- **Plan deletes.** Deleting a document orphans its subcollections — implement **recursive deletion** (CLI, callable function, or the `firestore:delete --recursive`).

### Security in Production

- **Lock down rules before launch.** Replace any test-mode `allow read, write: if true;` with least-privilege rules.
- **Validate writes** in rules: enforce field types, required keys (`hasAll`/`hasOnly`), value ranges, and **ownership** (`request.resource.data.authorId == request.auth.uid`).
- **Use custom claims** for roles; never trust client-supplied role fields.
- **Keep sensitive logic server-side** in Cloud Functions / the Admin SDK, which bypass rules.
- **Test rules in CI** with `@firebase/rules-unit-testing` and the emulator; fail the build on rule regressions.
- **Enable App Check** to ensure requests originate from your genuine app, reducing abuse and scraping.

### Query & Index Hygiene

- **Always `limit()`** queries and **paginate** with cursors; never read entire collections in the UI.
- **Version your indexes** in `firestore.indexes.json` and deploy via CI — don't rely on console-created indexes silently.
- **Remove unused indexes** and **exempt** large unqueried fields to cut write cost.
- Use **`Query Explain`** to verify a query is efficient before shipping it.
- Prefer **aggregation queries** over client-side counting/summing.

### Reliability & Correctness

- **Use transactions** when a write depends on current data; keep transaction callbacks **idempotent** (they may retry).
- **Use batched writes** for atomic multi-document updates that don't need reads.
- **Use server-side sentinels** (`serverTimestamp`, `increment`, `arrayUnion`) instead of client-computed values to avoid races and clock skew.
- **Handle listener errors** (especially `permission-denied`) and **detach listeners** on unmount.
- For high-frequency single-document writes, implement **distributed counters**.

### Offline & Real-Time UX

- On web, enable **`persistentLocalCache`** for offline support; it's **default on mobile**.
- Use **snapshot metadata** (`fromCache`, `hasPendingWrites`) to show "syncing"/"offline" UI states.
- Rely on **latency compensation** for instant local feedback, but confirm with server acknowledgment for critical writes.
- Use `docChanges()` for efficient incremental list updates.

### Cost Management

- Treat **reads/writes/deletes** as your primary cost lever — operations dominate the bill.
- **Cache** read-heavy, change-rarely data; avoid re-fetching on every navigation.
- **Detach listeners** promptly; orphaned listeners silently accrue read charges.
- Set **budget alerts** at 50/75/100% and **Cloud Monitoring** alerts for operation spikes.
- Review the **Usage** dashboard regularly to catch runaway queries early.

### CI/CD & Environment Strategy

- Maintain **separate Firebase projects** for `dev`, `staging`, and `prod` — never test against production data.
- Use the **Emulator Suite** locally and in CI for fast, free, deterministic tests.
- Deploy rules, indexes, and functions through **automated pipelines**:

```bash
firebase use staging
firebase deploy --only firestore:rules,firestore:indexes,functions
```

- Keep `firestore.rules` and `firestore.indexes.json` in **version control** and code-reviewed.

### Backups & Disaster Recovery

- Enable **scheduled backups** / **Point-in-Time Recovery (PITR)** for production databases (PITR retains data for a rolling window, default ~7 days).
- Use **managed export/import** to Cloud Storage for long-term archives and migrations:

```bash
gcloud firestore export gs://my-backup-bucket/$(date +%Y%m%d)
gcloud firestore import gs://my-backup-bucket/20260529
```

- Periodically **test restores** — an untested backup is not a backup.

### Observability

- Pipe Firestore activity into **Cloud Logging** and build **Cloud Monitoring** dashboards for reads/writes/deletes and latency.
- Stream data to **BigQuery** (via the Firebase extension) for analytics instead of running heavy aggregations in Firestore.
- Add **alerting policies** for error rates, contention, and quota approach.

### Common Production Pitfalls

| Pitfall | Consequence | Mitigation |
|---------|-------------|------------|
| Shipping test-mode rules | Open database, data breach | Least-privilege rules + App Check |
| Unbounded array growth | Hits 1 MiB doc limit | Use subcollections |
| Sequential IDs / monotonic indexed fields | Hotspotting, throttling | Auto IDs, sharding, 500/50/5 |
| Listening to large collections | Runaway read costs | Narrow + `limit()` queries |
| Orphaned subcollections after delete | Stale/leaked data | Recursive delete |
| No backups | Unrecoverable data loss | PITR + scheduled exports |
| Console-only indexes | Drift between envs | Version `firestore.indexes.json` |

### Performance Tuning

- **Co-locate** Cloud Functions and other compute in the **same region** as your Firestore database to minimize latency.
- Prefer **`getDocFromCache`** for data that can tolerate slight staleness, reserving server reads for fresh data.
- Use **`limit()`** aggressively on listeners — a listener on a 10,000-document collection bills 10,000 reads on first attach.
- Warm up high-traffic write paths following the **500/50/5 rule** during launches and traffic spikes.
- Batch independent writes with `writeBatch` to cut network round trips and reduce client-perceived latency.

### Team & Governance Practices

- Document your **data model and access patterns** so new engineers don't introduce inefficient queries.
- Code-review every change to `firestore.rules` and `firestore.indexes.json` as carefully as application code.
- Use **IAM roles** to restrict who can deploy rules and access the production project.
- Add a **rules regression test suite** that runs on every pull request.
- Track Firestore **operation metrics** as part of your standard service dashboards, not just at incident time.

### Production Launch Checklist

- [ ] Security rules locked down, validated, and CI-tested
- [ ] App Check enabled
- [ ] All queries use `limit()` + pagination
- [ ] Indexes version-controlled and deployed
- [ ] Transactions/batches used for atomic operations
- [ ] Distributed counters for hot documents
- [ ] Offline cache configured (web) and metadata-driven UI states
- [ ] Listeners detached on unmount; error handlers in place
- [ ] Budget + Cloud Monitoring alerts configured
- [ ] PITR / scheduled backups enabled and a restore tested
- [ ] Separate dev/staging/prod projects with CI/CD deploys

### Key Takeaways

- Production readiness rests on **query-driven modeling**, **least-privilege rules**, and **operation-aware cost control**.
- **Lock down rules, enable App Check, validate writes, and test rules in CI** before launch.
- **Limit and paginate** queries, version indexes, and use **transactions/batches/sentinels** for correctness.
- Configure **offline cache**, handle listener lifecycle, and surface sync state via **snapshot metadata**.
- Operate with **separate environments**, **CI/CD deploys**, **PITR/backups**, and **proactive monitoring + budget alerts**.
- Avoid the classic pitfalls: open rules, unbounded documents, hotspotting, runaway listeners, and missing backups.
