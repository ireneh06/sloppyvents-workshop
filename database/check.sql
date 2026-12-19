SELECT COUNT(*) AS events, SUM(starts_at >= UTC_TIMESTAMP()) AS upcoming,
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM registrations) AS registrations
FROM events;

SELECT e.id, e.title, e.capacity, e.remaining_seats, COUNT(r.id) AS bookings,
       COUNT(DISTINCT r.user_id) AS students,
       CASE WHEN COUNT(r.id) <= e.capacity
             AND COUNT(r.id) = COUNT(DISTINCT r.user_id)
             AND e.remaining_seats = e.capacity - COUNT(r.id)
            THEN 'OK' ELSE 'CHECK' END AS result
FROM events e LEFT JOIN registrations r ON r.event_id = e.id
WHERE e.starts_at >= UTC_TIMESTAMP()
GROUP BY e.id ORDER BY e.id;

SELECT event_id, title, provider, COUNT(*) AS listings FROM listings
GROUP BY event_id, title, provider ORDER BY event_id;
