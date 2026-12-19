SET NAMES utf8mb4;
SET @password = '$2y$10$HoRW4PD21PIZQ54JVVe4NeP5aecpwW/ZIe1vYluzW3zUOlGG5lCQ2';

INSERT INTO users (id, name, email, password_hash)
WITH RECURSIVE numbers(n) AS (
    SELECT 1 UNION ALL SELECT n + 1 FROM numbers WHERE n < 300
)
SELECT n, CONCAT(
    ELT(1 + MOD(n-1, 15), 'Mila','Leo','Sam','Nora','Ravi','Emil','Zara','Luca','Lina','Toni','Sofia','Max','Ari','Maja','Elif'),
    ' ',
    ELT(1 + FLOOR((n-1)/15), 'Huber','Gruber','Wang','Kaya','Mayer','Kim','Klein','Singh','Costa','Hofer',
        'Wagner','Rossi','Bauer','Chen','Berger','Silva','Novak','Schmid','Ortiz','Ali')),
    CONCAT('student', n, '@example.test'), @password
FROM numbers;

SET @day = UTC_DATE();
INSERT INTO events (id, title, description, starts_at, capacity, remaining_seats, image) VALUES
(1, 'ÖH Winterfest', 'Meet us in the courtyard for hot punch, a bonfire and an outdoor DJ set. Bring a warm mug and your thickest scarf.', @day + INTERVAL 7 DAY + INTERVAL 17 HOUR, 250, 168, 'winter.jpg'),
(2, 'Kinoabend', 'Movie Night in the main lecture hall. Vote for this month’s film at the door, grab some popcorn and settle in with friends.', @day + INTERVAL 9 DAY + INTERVAL 18 HOUR, 120, 74, 'cinema.jpg'),
(3, 'ÖH Pub Quiz', 'Five rounds of music, campus lore and general knowledge in the student pub. Bring a team of four or join one at the bar.', @day + INTERVAL 12 DAY + INTERVAL 18 HOUR, 80, 46, 'quiz.jpg'),
(4, 'FH-Band Konzert', 'Listen to the campus band play a mix of originals and covers in the auditorium. Doors open half an hour before the show.', @day + INTERVAL 16 DAY + INTERVAL 19 HOUR, 180, 119, 'band.jpg'),
(5, 'Spaghetti Night', 'Join a communal pasta dinner in the student kitchen. Help make the sauce from scratch or take a turn at the serving counter.', @day + INTERVAL 18 DAY + INTERVAL 17 HOUR, 60, 33, 'pasta.jpg'),
(6, 'ÖH Skitag', 'Catch the morning bus from campus to the slopes. Bring your own equipment or arrange rentals at the valley station.', @day + INTERVAL 24 DAY + INTERVAL 6 HOUR, 50, 11, 'ski.jpg'),
(7, 'Werwolfabend', 'Can you spot the werewolves before the village falls asleep? Join a hosted game in the student lounge. Beginners welcome.', @day + INTERVAL 31 DAY + INTERVAL 18 HOUR, 30, 18, 'wolf.jpg'),
(8, 'International Evening', 'Share a dish, a song or a story from home at our international potluck in the foyer.', @day + INTERVAL 39 DAY + INTERVAL 17 HOUR, 130, 73, 'world.jpg'),
(9, 'EKF – Eiskellerfest', 'Follow the lights down to the Eiskeller for an evening of electronic music from local student DJs.', @day + INTERVAL 45 DAY + INTERVAL 19 HOUR, 200, 125, 'ice.jpg'),
(10, 'Cocktail Night', 'Learn to shake three classic drinks at the campus bar. Alcohol-free ingredients are available for every recipe.', @day + INTERVAL 54 DAY + INTERVAL 18 HOUR, 48, 19, 'cocktail.jpg'),
(11, 'FKF – FH Kellerfest', 'The student basement opens its doors for a night of dance music and requests from the crowd.', @day + INTERVAL 73 DAY + INTERVAL 19 HOUR, 300, 198, 'club.jpg'),
(12, 'Bierkistenrennen', 'Cheer on the teams racing homemade crate carts on the closed campus course. Meet by the starting line.', @day + INTERVAL 111 DAY + INTERVAL 12 HOUR, 150, 88, 'race.jpg'),
(13, 'ÖH Sommerfest', 'Celebrate the end of term on the campus lawn with live music, lawn games and a barbecue.', @day + INTERVAL 177 DAY + INTERVAL 14 HOUR, 400, 246, 'summer.jpg'),
(14, 'Freshers Fair', 'Explore student clubs, meet mentors and find your next project at the stands in the main building.', @day + INTERVAL 275 DAY + INTERVAL 8 HOUR, 350, 223, 'fair.jpg'),
(15, 'EVA – Einführungsveranstaltungsabend', 'Meet your fellow first-year students and explore Hagenberg with your peer mentors. We start in front of the library.', @day + INTERVAL 277 DAY + INTERVAL 16 HOUR, 250, 185, 'welcome.jpg');

INSERT INTO registrations (event_id, user_id)
SELECT e.id, u.id FROM events e JOIN users u
ON u.id > 100 AND MOD(u.id - 101 + e.id * 17, 200) < e.capacity - e.remaining_seats;
