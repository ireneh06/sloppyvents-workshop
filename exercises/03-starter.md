# Lab 03/Starter: Scale to 200,000 events

Sloppyvents now stores **200,000 events**, but only **100** are upcoming. Mia opens the app to see those 100 events in date order. How many rows does MySQL read to find them?

## What could we change?

- **Scale up.** Give Spring Boot or MySQL a second CPU. Only one service gets the extra CPU at a time.
- **Add an index.** Test whether MySQL can find the upcoming events in the right order with less work.

## What to measure

At the MySQL prompt, `EXPLAIN ANALYZE` runs the query and shows how many rows MySQL reads. In the load test terminal, `browse` measures how long the API takes to respond.

Use only `browse` in Lab 3. It sends 40 requests per second to `GET /api/events` for 5 seconds and checks the event IDs and their order against MySQL. Keep the data unchanged during the tests.

**At least 190 of 200 requests must return the correct list within 300 ms.** That's our 95% target. Also record p95, the time within which 95% of requests finished.

## Prepare three terminals in `sloppyvents`

Keep your code changes from Labs 1 and 2. Run each step in the named terminal.

1. **App.** Press Ctrl+C. Run `mise run large` once, **only on the local workshop database**. It replaces the tables and indexes. Check for 200,000 events and 100 upcoming.
2. **App.** Restart the backend on port 8080 with your saved Lab 2 command. For example, `REQUEST_THREADS=8 POOL_SIZE=10 mise run dev` sets eight request threads and ten database connections. Wait for `Started Sloppyvents`. Keep your own settings throughout.
3. **MySQL.** Run `docker compose exec db mysql -ustudent -p campus`. Enter `workshop` when prompted. Leave the `mysql>` prompt open.
4. **Load test.** Run `mise run cpu 1`. Check that `backend` and `db` each report 1 CPU. Keep memory at 1 GiB per container. Use `mise run cpu` to check the limits without changing them.

## Choose your comparison

Measure the baseline and the row your instructor assigns. Group A gives Spring Boot a second CPU. Group B gives MySQL a second CPU. If you have time, try both. If Docker has only one CPU available, compare just the baseline before and after indexing.

## 1. Inspect how MySQL finds upcoming events

At `mysql>`, run the query from `EventRepository.upcoming()`.

```sql
EXPLAIN ANALYZE
SELECT * FROM events WHERE starts_at >= CURRENT_TIMESTAMP
ORDER BY starts_at, id;
```

Read the plan from the bottom up. Compare the actual row counts at the scan and at the top. Look for a separate sort.

## 2. Compare your results before and after indexing

Predict which setting will help Mia most. In the **Load test** terminal, start with the baseline. For each row you test, run its CPU command, then run `mise run load browse 40 5` twice. Wait for all 200 requests to finish before starting the next run. Queued requests can take longer than 5 seconds.

Check for `Incorrect or failed: 0`. Record the second run's p95 in milliseconds and the percentage next to `Correct within 300 ms`.

| CPU command | Before (ms / %) | With index (ms / %) |
| --- | --- | --- |
| Baseline · `mise run cpu 1` | 9939 ms (2.0%)| |
| A · `mise run cpu 2 backend` | | |
| B · `mise run cpu 2 db` | | |

The CPU commands change both limits without restarting the containers. Each prints the new limits. To watch CPU and memory use, run `docker stats` in another terminal.

Run `mise run cpu 1` to restore the baseline. Swap roles and predict how the plan will change. At `mysql>`, create the index once.

```sql
CREATE INDEX idx_events_start_id ON events (starts_at, id);
```

Repeat step 1 and test the same rows again. Fill in the last column.

## 3. Decide whether to pay for another CPU

Compare your extra CPU with the baseline in each column. How much does it help once the index exists? Ask AI what the index costs when an organizer adds an event. Explain the trade-off in your own words.

Run `mise run cpu 1` in the load test terminal. Type `exit` at `mysql>`. Leave the app running and keep the index for Lab 4.

**What would you ship?** Show both plans and two measurements that support your choice.

[MySQL, EXPLAIN ANALYZE](https://dev.mysql.com/doc/refman/8.4/en/explain.html) · [Docker, CPU limits](https://docs.docker.com/engine/containers/resource_constraints/) · [docker update](https://docs.docker.com/reference/cli/docker/container/update/) · [docker stats](https://docs.docker.com/reference/cli/docker/container/stats/)
