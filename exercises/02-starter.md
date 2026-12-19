# Lab 02/Starter: Survive the campus launch

In Lab 1, you measured how soon Mia could search for events. Now we want to scale Sloppyvents to the whole campus. We’ve just sent a push notification to all students. Many of them tap it at once, and each visit starts with a request for the upcoming events. At the same time, four organizers start publishing new events.

**Can students still get the event list quickly while organizers publish?**

## How do we decide what’s fast enough?

A **service level indicator (SLI)** measures one aspect of the service that matters to users. A **service level objective (SLO)** sets the target we want that indicator to reach over a given period.

For Sloppyvents, we’ve agreed on the following.

- **Our SLI** is the percentage of all requests to `GET /api/events` that return the correct event list within **300 ms**. Slow, incorrect and failed requests all count as misses.
- **Our SLO** is to reach **at least 95%** over the full test run.

Suppose 94 out of 100 requests return the correct list within 300 ms. The other six return the correct list a little later. Our SLI is 94%, so we’ve missed our SLO even though everyone got the right list.

## How do we simulate the campus launch?

**Grafana k6** is a load testing tool. It runs a script that simulates many students using Sloppyvents at once. Our script sends requests directly to the API, so it measures how quickly the backend responds. In Lab 1, you measured how quickly the page became usable in the browser.

A **virtual user (VU)** runs one visit at a time. If all student VUs are busy, k6 skips the next scheduled visit. This **dropped iteration** sends no requests.

The tests are ready to run. You’ll simulate the same spike twice, first with students browsing, then with four organizers publishing as well. The [k6 guide](k6.md) explains what each visit does and how to read the results.

Compare `list_on_time` for the full run with `spike_on_time` for the spike alone. **Could we meet our SLO and still keep Mia waiting when she taps the notification?**

## Prepare your environment

Start with the same data so you can compare the two load tests. Keep your frontend changes from Lab 1.

1. Sign out of Sloppyvents. Press Ctrl+C in the terminal running the app.
2. **Only use the local workshop database.** In `sloppyvents`, run `mise run reset`. This replaces the database tables. Check that the output shows **15 upcoming events**.
3. Run `mise run dev` with the default settings. Wait for `Started Sloppyvents` and leave the app running.
4. Open a separate terminal in `sloppyvents` and run `mise run k6 smoke`. This short test checks that k6 can reach the API and get the expected responses. Verify that all checks pass before continuing.

## 1. Identify possible bottlenecks during the traffic spike

Find `REQUEST_THREADS` in `compose.yaml`. Follow `EventService.create()` into `MockProviders.publish()`.

- How many threads are available? How long does one organizer occupy a thread?
- If four organizers publish at once, where does the next request wait? Is the CPU busy?
- Would you add request threads or database connections first? Write down why.

## 2. Use k6 to measure how publishing events affects browsing

Run `docker stats` in a third terminal. Watch CPU and memory for `backend` and `db`. Each gets **1 CPU and 1 GiB**. Open the [k6 dashboard](http://127.0.0.1:5665/) during each run. Compare the spike (60–75 s) with recovery (135–165 s). Close the tab afterwards.

1. **Read-only traffic** · Run `mise run k6 read-only`. Students browse for 165 seconds.
2. **Browsing and publishing** · Run `mise run k6 browse-and-publish`. Four organizers publish at 60 s.

| From the terminal | Read-only traffic | Browsing and publishing | Retest |
| --- | --- | --- | --- |
| Overall · `list_on_time` | 100%| | |
| Spike · `spike_on_time` | | | |
| Recovery · `recovery_on_time` | | | |
| List p95 · `list_latency` → p(95) | 7.1ms| | |
| Failed HTTP calls / dropped visits | 0| | |

**Did the application meet our SLO?**

If k6 returns exit code 99, at least one of our predefined thresholds was missed. Check the terminal output to identify which one.

Were requests too slow? Did any HTTP requests fail? Did k6 have to skip any student visits?

After the browsing and publishing test, check the last lines of the terminal output. Were all four events saved and published exactly once on both platforms? Does the event list match the database?

**Can an application work correctly and still be too slow?**

## 3. Increase the request thread count and repeat the load tests

Save your results. Swap roles. In the app terminal, press Ctrl+C and run `mise run reset`. Keep both provider delays and all checks.

Predict what eight threads will change. Keep ten connections. Restart with

`REQUEST_THREADS=8 POOL_SIZE=10 mise run dev`

Repeat all three tests in order. Record the publishing run under Retest. **Keep your changes and save your start command for Lab 3.**

Ask AI to challenge your explanation. Could all requests succeed and the list still be too slow?

**Would you go live?** Show the spike, recovery and one trade-off. What changed with eight threads?

[Grafana k6, Scenarios](https://grafana.com/docs/k6/latest/using-k6/scenarios/) · [Google SRE, Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)

