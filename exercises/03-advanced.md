# Lab 03/Advanced: Scale to 200,000 events

Sloppyvents now stores **200,000 events**, but only **100** are upcoming. Mia opens the app to see those 100 events in date order. How many rows does MySQL read to find them?

## What could we change?

- **Scale up.** Give Spring Boot or MySQL a second CPU. Only one service gets the extra CPU at a time.
- **Add an index.** Test whether MySQL can find the upcoming events in the right order with less work.
- **Scale out.** Split the same traffic across two Spring Boot instances that share one MySQL database.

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

Compare one backend with two at 1 CPU each, using the baseline and row C. Try A and B if time permits. If Docker has only one CPU, measure just the baseline before and after indexing. Skip row C and the session check.

The CPU commands update both limits without restarting the containers. Check the printed limits and watch usage with `docker stats` in another terminal.

## 1. Inspect how MySQL finds upcoming events

At `mysql>`, prefix the `SELECT` from `EventRepository.upcoming()` with `EXPLAIN ANALYZE`. End the query with `;`.

Read the plan from the bottom up. Compare the actual row counts at the scan and at the top. Look for a separate sort.

## 2. Compare your results before and after indexing

Predict which configuration will be fastest and why. In the **Load test** terminal, start with the baseline. For each single-backend row you test, run its CPU command, then run `mise run load browse 40 5` twice. Wait for all 200 requests to finish before starting the next run. Queued requests can take longer than 5 seconds.

Check for `Incorrect or failed: 0`. Record the second run's p95 in milliseconds and the percentage next to `Correct within 300 ms`.

| Configuration | Before (ms / %) | With index (ms / %) |
| --- | --- | --- |
| Baseline · `mise run cpu 1` | | |
| A · `mise run cpu 2 backend` | | |
| B · `mise run cpu 2 db` | | |
| C · Two backends, 1 CPU each | | |

### Second backend on port 8081

For row C, run `mise run cpu 1`. Copy your Lab 2 settings into the first command below, including `MEETUP` and `EVENTBRITE` if you set them. Variables set before `mise run dev` apply only to that command.

```sh
REQUEST_THREADS=8 POOL_SIZE=10 docker compose up -d --build --wait second
docker compose exec backend printenv REQUEST_THREADS POOL_SIZE
docker compose exec second printenv REQUEST_THREADS POOL_SIZE
```

Both `printenv` commands must show the same thread count and connection limit, in that order. The example prints `8` then `10`. Compose defaults to 4 and 10, overriding `application.properties`. If the values differ, fix the settings and rerun all three commands. After Java edits, restart the first backend and rerun all three.

Run `mise run load browse 40 5 pair` twice. Requests alternate between ports 8080 and 8081 at 40 requests/s **in total**. Compare the second run with the baseline.

### Repeat with the index

Swap roles. Run `mise run cpu 1`. At `mysql>`, create one index for the filter and sort. Check the plan again. Repeat the same rows with the index. Use `pair` only for C.

## 3. Check whether your login works on both backends

Sign in at [Sloppyvents](http://127.0.0.1:4200/) with `student1@example.test` and `workshop`. Open `http://127.0.0.1:8080/api/session` in that tab. Change only the port to `8081`. Compare the responses. Ask AI how to fix a missing session and assess the cost.

### Prepare for Lab 4

If you started a second backend, run `docker compose stop second`. Run `mise run cpu 1`. Type `exit` at `mysql>`. Leave the app running with the index for Lab 4.

**What would you ship?** Compare the plans and p95. If you ran two backends, include the session check.

[MySQL, EXPLAIN ANALYZE](https://dev.mysql.com/doc/refman/8.4/en/explain.html) · [Docker, CPU limits](https://docs.docker.com/engine/containers/resource_constraints/) · [docker update](https://docs.docker.com/reference/cli/docker/container/update/) · [docker stats](https://docs.docker.com/reference/cli/docker/container/stats/)
