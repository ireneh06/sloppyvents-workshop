# Lab 01/Advanced: Make Sloppyvents faster

Mia’s on the bus to campus. She wants to find Movie Night on a slow mobile connection. **How soon can she search the event list?** Change only the Angular frontend. Keep every feature and all event information available.

## 1. Measure how soon Mia can search for events

1. Start `mise run dev` in `sloppyvents` if it’s not already running. Wait for `Started Sloppyvents`. Open [Sloppyvents](http://127.0.0.1:4200/) signed out. In Chrome DevTools, set the device toolbar to **390 × 844**. In **Network**, select **Fast 4G**, check **Disable cache** and turn off **Preserve log**. Enable **Capture screenshots** in the Network settings.
2. Reload at the top of the list without scrolling. Find the first screenshot showing both the search field and a real event title. Note the time since reload. Check separately that typing works at that point.
3. Note when the first screen’s posters appear. Once the requests finish, clear all filters and read the request count and **transferred** bytes. Run each version three times. Record the middle value for each row. Keep the same laptop, settings and events.

| First visit · ____ events | Original | Change 1 | Both changes |
| --- | --- | --- | --- |
| Search and first title visible (ms) | | | |
| All requests (count) | | | |
| Data transferred (KB) | | | |
| First screen’s posters visible (ms) | | | |

## 2. Find and implement two frontend optimizations

Find **two frontend optimizations** in the Network log. Which requests have to finish before Mia can start using the application and search for events? Which could you skip or send later? Rank your ideas by expected impact. **Implement both in Angular, one at a time.**

Before each change, predict which number in the table will improve and why. After each change, repeat section 1 and fill in the next column. Swap roles after the first change.

Check which requests moved to scrolling or opening an event. Count calls to `/api/events` and its subpaths. Which repeat per event? Check your calculation against the log. Predict the totals for **15 and 100 events** and the savings across 1,000 first visits. What would prove your prediction wrong?

## 3. Test search, attendance and poster loading

Run these tests on your optimized frontend to verify that the app still works. Compare what you see with the expected result. If a test fails, fix the problem and run it again.

1. **Test search.** Search for **Movie Night**. You should find **Kinoabend**.
2. **Verify attendance.** Note the attendance and capacity on the Kinoabend card, then open the event. The number of people listed should match the card. **Attendees + seats left = capacity** (46 + 74 = 120 on a fresh database). Return to the list.
3. **Simulate a missing poster.** In DevTools, block `/api/events/2/image` and reload. The Kinoabend card should show **Image unavailable**. Repeat tests 1 and 2. Both should still pass. Unblock the request and reload. The poster should reappear.
4. **Test your specific change.** Ask AI what could go wrong with your optimization. Pick one scenario, write down what you expect and try it in the browser.

**What changed for Mia?** Show your before-and-after numbers, one check with the expected and actual result, and one trade-off.

[Brendan Gregg, Systems Performance, ch. 2](https://www.brendangregg.com/systems-performance-2nd-edition-book.html) · [Chrome DevTools, Network reference](https://developer.chrome.com/docs/devtools/network/reference/)
