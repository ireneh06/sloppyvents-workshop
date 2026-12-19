package at.fh.sloppyvents.repository;

import at.fh.sloppyvents.model.Account;
import at.fh.sloppyvents.model.Student;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {
    private final JdbcClient db;

    public AccountRepository(JdbcClient db) {
        this.db = db;
    }

    public Optional<Account> byEmail(String email) {
        return db.sql("SELECT id, name, password_hash FROM users WHERE email = ?")
                .param(email).query(Account.class).optional();
    }

    public Student create(String name, String email, String hash) {
        var key = new GeneratedKeyHolder();
        db.sql("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
                .params(name, email, hash).update(key);
        return new Student(key.getKey().longValue(), name);
    }
}
