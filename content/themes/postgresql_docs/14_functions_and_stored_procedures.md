# PostgreSQL
## Functions and Stored Procedures

PostgreSQL provides a robust procedural environment that allows complex business logic to be executed directly inside the database engine [1]. This minimizes network round-trips between the application server and the database [1]. Developers can write code using **User-Defined Functions (UDFs)** or **Stored Procedures** [1].

### Functions vs. Stored Procedures

While they look similar, Functions and Stored Procedures have fundamental architectural differences, particularly regarding transaction management [2] [3].

| Feature | Functions (`CREATE FUNCTION`) | Stored Procedures (`CREATE PROCEDURE`) |
| :--- | :--- | :--- |
| **Return Value** | Must return a value or `void` [2] | Does not return a value (can use `OUT` parameters) [2] |
| **Invocations** | Called as part of an SQL statement (`SELECT func()`) [2] | Called explicitly via `CALL proc()` [2] |
| **Transaction Control** | Cannot manage transactions (no `COMMIT` or `ROLLBACK` inside) [2] | Can commit and roll back transactions internally [2] |
| **Context** | Runs entirely within the calling query's transaction [2] | Can start and stop transactions, ideal for batch processing [2] |

### Procedural Languages (PL/pgSQL)

The default procedural language in PostgreSQL is **PL/pgSQL** [4]. It supports variables, conditional loops, exception handling, and seamless integration with SQL queries [4].

```sql
-- Create a PL/pgSQL Function
CREATE OR REPLACE FUNCTION get_discounted_price(order_id int, discount_rate numeric)
RETURNS numeric AS $$
DECLARE
    original_price numeric;
BEGIN
    SELECT total_amount INTO original_price FROM orders WHERE id = order_id;
    
    IF original_price IS NULL THEN
        RAISE EXCEPTION 'Order % not found', order_id;
    END IF;
    
    RETURN original_price * (1.0 - discount_rate);
END;
$$ LANGUAGE plpgsql;
```

```sql
-- Create a Stored Procedure with Transaction Control
CREATE OR REPLACE PROCEDURE process_batch_payments()
AS $$
DECLARE
    pending_payment record;
BEGIN
    FOR pending_payment IN SELECT id, amount FROM pending_transactions LOOP
        -- Perform payment processing...
        UPDATE pending_transactions SET status = 'PROCESSED' WHERE id = pending_payment.id;
        
        -- Commit changes per row to prevent locking the entire table
        COMMIT;
    END LOOP;
END;
$$ LANGUAGE plpgsql;
```

### Function Volatility Categories

Every function in PostgreSQL is marked with a volatility category [1]. This category tells the query planner how stable the function's return value is, allowing the planner to optimize query execution [1].

* **`VOLATILE` (Default):** The function can modify the database and its return value can change even within a single table scan (e.g., `random()`, `clock_timestamp()`) [1]. The planner cannot optimize or cache calls to volatile functions; they must be evaluated for every single row [1].
* **`STABLE`:** The function cannot modify the database, and is guaranteed to return the same result when given the same arguments within a single table scan [1]. This allows the planner to optimize multiple calls into a single evaluation (e.g., `now()`, `current_date`) [1].
* **`IMMUTABLE`:** The function cannot modify the database, and is guaranteed to *always* return the same result when given the same arguments, indefinitely (e.g., mathematical operations like `abs(x)` or string manipulation like `lower(text)`) [1]. The planner can pre-evaluate immutable functions when a query is compiled [1]. Only `IMMUTABLE` functions can be used in expression indexes.

---

### References

* [1] [PostgreSQL Triggers and Stored Function Basics - Severalnines](https://severalnines.com/blog/postgresql-triggers-and-stored-function-basics/)
* [2] [PostgreSQL function vs trigger function vs procedure and trigger - Medium](https://medium.com/@razu.dev/postgresql-function-vs-trigger-function-vs-procedure-and-trigger-d1b901d14ce0)
* [3] [Do I need a trigger, a function, or a procedure? - Stack Overflow](https://stackoverflow.com/questions/77823563/do-i-need-a-trigger-a-function-or-a-procedure)
* [4] [PostgreSQL: Documentation: PL/pgSQL](https://www.postgresql.org/docs/current/plpgsql.html)
