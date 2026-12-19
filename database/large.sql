-- Add 85 campus dates and 199,900 archive entries to a fresh campus dataset.
SET SESSION cte_max_recursion_depth = 200000;
INSERT INTO events (id, title, description, starts_at, capacity, remaining_seats, image)
WITH RECURSIVE numbers(n) AS (
    SELECT 16 UNION ALL SELECT n + 1 FROM numbers WHERE n < 200000
)
SELECT n, CONCAT(e.title, ' #', n), e.description,
       IF(n <= 100, UTC_DATE() + INTERVAL (n + 280) DAY + INTERVAL 17 HOUR,
                    UTC_DATE() - INTERVAL n MINUTE),
       e.capacity, e.capacity, e.image
FROM numbers JOIN events e ON e.id = 1 + MOD(n - 16, 15);

INSERT INTO registrations (event_id, user_id)
SELECT id, 101 + MOD(id, 200) FROM events WHERE id > 15;
UPDATE events SET remaining_seats = capacity - 1 WHERE id > 15;
