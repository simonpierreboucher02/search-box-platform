# Supabase Auth
## 7. Row Level Security (RLS) & auth.uid() Integration

Authentication answers *who is the user*; **authorization** answers *what may they do*. In Supabase, authorization lives in the database itself through **PostgreSQL Row Level Security (RLS)**. Because the data API exposes your tables directly to clients holding the public `anon` key, **RLS is the only thing standing between your data and the internet**. This chapter shows how to write correct, performant policies that key off the authenticated user.

### Why RLS Is Non-Negotiable

Every table reachable through the Supabase data API (PostgREST), Storage, and Realtime is exposed to anyone with your `anon` key — which ships in your client bundle. If RLS is disabled, the table is fully readable/writable by the public. A 2025 disclosure (CVE-2025-48757) found that a notable fraction of analysed projects had tables readable by **unauthenticated** requests because RLS was never enabled. The rule is simple: **enable RLS on day one for every table in exposed schemas.**

```sql
-- Enable RLS — denies ALL access until you add policies
alter table public.todos enable row level security;
```

After enabling RLS with no policies, the table is locked down completely (the `service_role` key still bypasses it). You then add policies to grant specific access.

### The Auth Helper Functions

Inside policies you reference the current request's identity via SQL functions populated from the JWT:

| Function | Returns |
|----------|---------|
| `auth.uid()` | The user's UUID (the JWT `sub` claim) |
| `auth.jwt()` | The full JWT as JSONB (claims, metadata) |
| `auth.role()` | The current role (`authenticated` / `anon`) |

```sql
select auth.uid();                          -- '9f8b...-uuid'
select auth.jwt() ->> 'email';              -- 'jane@example.com'
select auth.jwt() -> 'app_metadata' ->> 'plan'; -- trustworthy claim
```

> Only use **`app_metadata`** from `auth.jwt()` in policies. `user_metadata` is user-editable and must never gate access.

### USING vs WITH CHECK

Policies have two expression slots:

- **`USING`** — filters which existing rows a `SELECT`, `UPDATE`, or `DELETE` can see/affect.
- **`WITH CHECK`** — validates rows being created or modified by `INSERT` and `UPDATE`.

| Operation | `USING` | `WITH CHECK` |
|-----------|---------|--------------|
| SELECT | ✓ | — |
| INSERT | — | ✓ |
| UPDATE | ✓ | ✓ |
| DELETE | ✓ | — |

### A Canonical "Owner Can CRUD Their Own Rows" Policy Set

```sql
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id),
  task text not null,
  is_complete boolean default false,
  inserted_at timestamptz default now()
);

alter table public.todos enable row level security;

-- Read your own todos
create policy "Users can view their own todos"
on public.todos for select
to authenticated
using ( (select auth.uid()) = user_id );

-- Insert todos as yourself
create policy "Users can create their own todos"
on public.todos for insert
to authenticated
with check ( (select auth.uid()) = user_id );

-- Update your own todos
create policy "Users can update their own todos"
on public.todos for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

-- Delete your own todos
create policy "Users can delete their own todos"
on public.todos for delete
to authenticated
using ( (select auth.uid()) = user_id );
```

### Performance: Two Rules That Matter Most

RLS policies run **once per row**, so naive policies cripple large tables. Two optimisations give order-of-magnitude gains.

**1. Wrap functions in a subselect.** Wrapping `auth.uid()` in `(select auth.uid())` lets the Postgres planner evaluate it **once** as an initPlan and cache the result, instead of calling it for every row.

```sql
-- Slow: auth.uid() evaluated per row
using ( auth.uid() = user_id )

-- Fast: evaluated once, cached
using ( (select auth.uid()) = user_id )
```

**2. Index the policy columns.** Any column compared in a policy (e.g. `user_id`) must be indexed. This can yield 100x+ improvements on large tables.

```sql
create index idx_todos_user_id on public.todos (user_id);
```

### Always Specify the Role with `TO`

Use `to authenticated` (or `to anon`) so the policy is skipped entirely for roles it does not apply to. Without it, the policy is evaluated even for `anon` requests. Restricting to `authenticated` also makes intent explicit and avoids accidentally exposing data to anonymous users.

```sql
create policy "..." on public.todos for select
to authenticated                 -- skips evaluation for anon entirely
using ( (select auth.uid()) = user_id );
```

### Multi-Tenant / Team Access

For shared resources, prefer filtering the row's column against a subquery rather than joining "the other way", which the planner optimises far better:

```sql
-- Members can see rows belonging to teams they're in
create policy "Team members can read team documents"
on public.documents for select
to authenticated
using (
  team_id in (
    select team_id from public.team_members
    where user_id = (select auth.uid())
  )
);
```

This `IN (subquery)` form is much faster than `auth.uid() in (select user_id from team_members where team_members.team_id = documents.team_id)`.

### Using JWT Claims and MFA in Policies

You can gate sensitive tables on the **Authenticator Assurance Level** to require MFA:

```sql
-- Only allow access to users who completed MFA (aal2)
create policy "Require MFA for billing"
on public.billing for all
to authenticated
using ( (select auth.jwt() ->> 'aal') = 'aal2' );
```

You can also branch on custom server-set claims:

```sql
using ( (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' );
```

### Testing Policies Correctly

The SQL Editor runs as the `postgres` superuser, which **bypasses RLS** — so a query that works there proves nothing. Test policies through the **client SDK with a real authenticated user**, or impersonate roles in SQL:

```sql
-- Simulate an authenticated request in psql
set local role authenticated;
set local request.jwt.claims = '{"sub":"9f8b...-uuid","role":"authenticated"}';
select * from public.todos;   -- now subject to RLS
reset role;
```

### Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| Forgetting to enable RLS | Public read/write of the table | `enable row level security` on every table |
| No policy after enabling RLS | All access denied unexpectedly | Add policies in the same migration |
| Using `user_metadata` for authz | Users can escalate privileges | Use `app_metadata` / server claims |
| Bare `auth.uid()` in policy | Slow scans | Wrap in `(select auth.uid())` |
| No index on policy column | 100x slower queries | Index `user_id`, `team_id`, etc. |
| Testing only in SQL Editor | False sense of security (superuser bypass) | Test via client SDK |

### Key Takeaways

- **RLS is your authorization layer** — enable it on every exposed table from day one; the `service_role` key bypasses it.
- Use **`auth.uid()`**, **`auth.jwt()`**, and **`auth.role()`** to reference the authenticated user inside policies.
- Split logic between **`USING`** (read/filter) and **`WITH CHECK`** (write validation).
- For performance, **wrap helpers in `(select …)`** and **index every policy column**; always specify the role with **`TO`**.
- Gate sensitive data on **`aal2`** for MFA and trusted **`app_metadata`** claims; test policies through the **client SDK**, not the SQL Editor.
