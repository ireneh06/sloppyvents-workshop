# Lab 04/Advanced: How far can you push Sloppyvents?

We’re about to send another push notification to all campuses. In Lab 3, you measured how quickly MySQL could find the 100 upcoming events. But Mia does more than load the list. She opens Kinoabend, looks at the poster and checks who’s going. Each of those actions can send more requests to the backend.

**How many new student visits per second can Sloppyvents handle with the resources we already have?**

Your challenge is to improve that number. You decide what to change. Think back to the first optimization you suggested at the start of the workshop. Would you still start there?

## What does the challenge measure?

The [k6 challenge](k6.md#lab-4-challenge) simulates the student visits from Lab 2. This time, no organizers publish events. Each visit starts with a request for the event list. Some students also sign in or open several events. That’s why 20 visits per second can mean far more than 20 HTTP requests per second.

k6 calls the API directly. If you also change the Angular frontend, measure its impact separately in DevTools as you did in Lab 1.

## How does scoring work?

After a warm-up, k6 starts at **2 new student visits per second**. Each step schedules 10 seconds of traffic. If the step passes, k6 increases the rate, up to 160 visits per second.

- **PASS** means we met our SLO for that step. At least **95% of event list requests** returned the correct list **within 300 ms**. Every scheduled visit also finished, with no HTTP errors, failed checks or dropped visits.
- **STOP** ends the test as soon as a step misses a target. Your score is the **last rate that passed**.

For example, if 20 visits per second pass and 30 fail, your score is 20. Look at the results for 30. What stopped the app from handling more visits?

## Prepare your environment

Keep your code, database index and settings from Lab 3. Use **one backend and one database, each with 1 CPU and 1 GiB of memory** for every scored run.

1. Leave the app running. If you stopped it, restart it in `sloppyvents` with your saved command from Lab 3. Wait for `Started Sloppyvents`.
2. Open a separate terminal in `sloppyvents`. If the second backend is still running, stop it with `docker compose stop second`.
3. Run `mise run cpu 1`. Check that both `backend` and `db` report a limit of 1 CPU.
4. Run `mise run check`. Look for **200,000 events** and **100 upcoming**. If the counts differ, follow the [recovery steps in the k6 guide](k6.md#lab-4-challenge). Wait until you’ve finished all measurements before creating events or booking seats.

## 1. Measure how many visits per second the app can handle

Before changing anything, run the challenge in your separate terminal.

```sh
mise run k6 challenge
```

Record your score under **Before** and keep the CSV file in `load-tests/`. You’ll use it in section 3 to compare both versions at the same rate. If your score is zero, investigate the first failed step and rerun the test before comparing scores.

| Measurement | Before | After |
| --- | --- | --- |
| Score in new student visits per second | | |
| List p95 at the same rate (ms) | | |
| HTTP error rate at that same step (%) | | |

## 2. Identify a bottleneck and test an optimization

Keep the laptop, data, load test and provider delays unchanged. Keep every feature working. Look at the first missed step. If you reached 160, see how much you can reduce latency at that rate.

Pick two explanations for what limits the app. Ask AI to challenge them. Choose a measurement that can distinguish them. Consider CPU and memory in `docker stats`. Record it under load before and after your change. Which explanation does the evidence support? What would prove you wrong?

Make one change. After Java edits, press Ctrl+C and reuse your start command to rebuild. Run the challenge again. Swap roles. You can try another idea.

## 3. Compare your scores and verify that booking still works

Run the challenge twice on your final version. Use the lower score and its CSV. Compare p95 and errors at the highest rate both versions passed. Calculate **after ÷ before**. Going from 20 to 40 visits per second gives you 2×.

After measuring, sign in and book an available seat. Check attendance and remaining seats from a second session. Verify both against MySQL. What could still go wrong during a longer run?

**Show us** your measurements, one correctness check and a trade-off. We’ll recognize the biggest improvement and the most interesting solution.

[Grafana k6, Constant arrival rate](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/constant-arrival-rate/) · [Google SRE, Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)
