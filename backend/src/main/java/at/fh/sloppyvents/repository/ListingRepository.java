package at.fh.sloppyvents.repository;

import at.fh.sloppyvents.model.Event;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Repository;

@Repository
public class ListingRepository {
    private final JdbcClient db;

    public ListingRepository(@Value("${spring.datasource.url}") String url,
                             @Value("${spring.datasource.username}") String user,
                             @Value("${spring.datasource.password}") String password) {
        // Each mock platform stores its listings independently of the campus transaction.
        this.db = JdbcClient.create(new DriverManagerDataSource(url, user, password));
    }

    public void create(String provider, Event event) {
        db.sql("INSERT INTO listings (provider, event_id, title) VALUES (?, ?, ?)")
                .params(provider, event.id(), event.title()).update();
    }
}
