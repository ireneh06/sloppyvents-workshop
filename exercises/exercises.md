# Scale Up · Workshop exercises

Choose **Starter** or **Advanced** with your partner. You can switch levels between labs. Run commands in `sloppyvents`. The [k6 guide](k6.md) covers the load tests in Labs 2 and 4.

## Lab 01 · Make Sloppyvents faster

Start [Sloppyvents](../README.md) and pick a challenge with your partner.

| Challenge | What you will do |
| --- | --- |
| [Starter](01-starter.md) | Trace the first visit in Chrome DevTools and test a frontend change. A second change is optional. |
| [Advanced](01-advanced.md) | Isolate the biggest delay, measure each change and model how requests grow with the event count. |

## Lab 02 · Survive the campus launch

Both challenges use the [complete k6 workload](k6.md).

| Challenge | What you will do |
| --- | --- |
| [Starter](02-starter.md) | Predict where requests will wait. Compare two runs, change the thread count and test again. |
| [Advanced](02-advanced.md) | Test competing explanations, change the backend and defend a release decision. |

## Lab 03 · Scale to 200,000 events

Keep your Lab 2 changes and reuse your start command. Each handout includes the commands for its comparison. Keep the index for Lab 4.

| Challenge | What you will do |
| --- | --- |
| [Starter](03-starter.md) | Give Spring Boot or MySQL a second CPU. Repeat with an index. |
| [Advanced](03-advanced.md) | Compare one backend with two before and after indexing. Check whether your login works on both. |

## Lab 04 · How far can you push Sloppyvents?

Both levels use the [same k6 challenge](k6.md#lab-4-challenge). Use one backend and one database, each limited to 1 CPU and 1 GiB. The last passing rate is your score. Compare how much you improved on your own laptop.

| Challenge | What you will do |
| --- | --- |
| [Starter](04-starter.md) | Pick an idea, measure it and check that students can still book a seat. Includes hints. |
| [Advanced](04-advanced.md) | Choose your own experiment, test competing explanations and defend the result. |
