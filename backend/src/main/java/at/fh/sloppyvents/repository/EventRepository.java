package at.fh.sloppyvents.repository;

import at.fh.sloppyvents.model.Event;
import at.fh.sloppyvents.model.NewEvent;
import at.fh.sloppyvents.model.Student;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class EventRepository {
    private final JdbcClient db;
    private static final RowMapper<Event> EVENT = (row, index) -> new Event(
            row.getLong("id"), row.getString("title"), row.getString("description"),
            row.getTimestamp("starts_at").toInstant(), row.getInt("capacity"),
            row.getInt("remaining_seats"));

    public EventRepository(JdbcClient db) {
        this.db = db;
    }

    public List<Event> upcoming() {
        return db.sql("""
                SELECT * FROM events WHERE starts_at >= CURRENT_TIMESTAMP
                ORDER BY starts_at, id
                """).query(EVENT).list();
    }

    public Optional<Event> find(long id) {
        return db.sql("SELECT * FROM events WHERE id = ?").param(id).query(EVENT).optional();
    }

    public Optional<String> image(long id) {
        return db.sql("SELECT image FROM events WHERE id = ?").param(id).query(String.class).optional();
    }

    public long create(NewEvent event, String image) {
        var key = new GeneratedKeyHolder();
        db.sql("""
                INSERT INTO events (title, description, starts_at, capacity, remaining_seats, image)
                VALUES (?, ?, ?, ?, ?, ?)
                """).params(event.title().strip(), event.description().strip(),
                        Timestamp.from(event.startsAt()), event.capacity(), event.capacity(), image)
                .update(key);
        return key.getKey().longValue();
    }

    public List<Student> attendees(long eventId) {
        return db.sql("""
                SELECT u.id, u.name FROM registrations r JOIN users u ON u.id = r.user_id
                WHERE r.event_id = ? ORDER BY u.name, u.id
                """).param(eventId).query(Student.class).list();
    }

    public boolean registered(long eventId, long studentId) {
        return db.sql("SELECT COUNT(*) FROM registrations WHERE event_id = ? AND user_id = ?")
                .params(eventId, studentId).query(Integer.class).single() > 0;
    }

    public void register(long eventId, long studentId, int seatsLeft) {
        db.sql("UPDATE events SET remaining_seats = ? WHERE id = ?")
                .params(seatsLeft, eventId).update();
        db.sql("INSERT INTO registrations (event_id, user_id) VALUES (?, ?)")
                .params(eventId, studentId).update();
    }
}
