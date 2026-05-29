# PostgreSQL
## Triggers and Event Systems

PostgreSQL provides a highly reactive environment through **Triggers** and **Event Triggers**. These mechanisms allow custom database logic to be executed automatically in response to specific data modification events (DML) or database schema changes (DDL) [1] [2].

### Trigger Architecture and Execution Flow

A trigger is a database object associated with a specific table, view, or foreign table [1] [2]. When a triggering event occurs (`INSERT`, `UPDATE`, `DELETE`, or `TRUNCATE`), PostgreSQL automatically invokes a specialized **Trigger Function** [1] [2].

```
DML Event (e.g., INSERT)
       |
       v
+-----------------------+
|  BEFORE Trigger       | -> Can modify the row values before they are written [2]
+-----------------------+
       |
       v
  Write to Heap (Data Page)
       |
       v
+-----------------------+
|  AFTER Trigger        | -> Executed after the write; ideal for logging or cascading updates [2]
+-----------------------+
```

#### Row-Level vs. Statement-Level Triggers
* **`FOR EACH ROW`:** The trigger function is executed once for every single row affected by the SQL statement [2]. Row-level triggers have access to special transition variables: `NEW` (contains the new row values for `INSERT`/`UPDATE`) and `OLD` (contains the old row values for `UPDATE`/`DELETE`) [2].
* **`FOR EACH STATEMENT`:** The trigger function is executed exactly once per SQL statement, regardless of how many rows are affected. It is highly efficient for bulk operations where individual row tracking is not required.

### Creating a DML Trigger

Creating a trigger in PostgreSQL requires a two-step process:
1. Define a trigger function that returns the special pseudotype `trigger` [2].
2. Create the trigger itself, binding the function to a table and event [2].

```sql
-- Step 1: Create the Trigger Function
CREATE OR REPLACE FUNCTION log_order_changes()
RETURNS trigger AS $$
BEGIN
    -- Log changes to an audit table
    INSERT INTO order_audit (order_id, old_status, new_status, changed_at)
    VALUES (OLD.id, OLD.status, NEW.status, now());
    
    -- In AFTER triggers, the return value is ignored, but must return NEW
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 2: Create the Trigger on the Table
CREATE TRIGGER trg_on_order_status_change
    AFTER UPDATE OF status ON orders
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION log_order_changes();
```

### Event Triggers (DDL Triggers)

While standard triggers respond to data changes (DML), **Event Triggers** respond to schema changes (DDL) across the entire database cluster [2]. Event triggers are global objects, not tied to a specific table.

* **Triggering Events:** `ddl_command_start`, `ddl_command_end`, `sql_drop`, and `table_rewrite` [2].
* **Use Cases:** Enforcing strict schema design guidelines, preventing table dropping, or auditing DDL changes for security compliance.

```sql
-- Create an Event Trigger Function to prevent table dropping in production
CREATE OR REPLACE FUNCTION prevent_drop_table()
RETURNS event_trigger AS $$
BEGIN
    IF current_user != 'superuser' THEN
        RAISE EXCEPTION 'DDL operations are restricted on this cluster!';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Bind the event trigger
CREATE EVENT TRIGGER trg_prevent_drop
    ON ddl_command_start
    WHEN TAG IN ('DROP TABLE', 'DROP SCHEMA')
    EXECUTE FUNCTION prevent_drop_table();
```

---

### References

* [1] [PostgreSQL Triggers and Stored Function Basics - Severalnines](https://severalnines.com/blog/postgresql-triggers-and-stored-function-basics/)
* [2] [PostgreSQL: Documentation: Trigger Functions](https://www.postgresql.org/docs/current/plpgsql-trigger.html)
