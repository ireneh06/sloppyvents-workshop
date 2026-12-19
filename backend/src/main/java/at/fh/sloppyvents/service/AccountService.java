package at.fh.sloppyvents.service;

import at.fh.sloppyvents.model.Student;
import at.fh.sloppyvents.repository.AccountRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService {
    private final AccountRepository accounts;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();

    public AccountService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    public Student register(String name, String email, String password) {
        try {
            return accounts.create(name.strip(), email.strip(), passwords.encode(password));
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email is already in use.");
        }
    }

    public Student signIn(String email, String password) {
        var account = accounts.byEmail(email.strip())
                .filter(row -> passwords.matches(password, row.passwordHash()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Check your email and password."));
        return new Student(account.id(), account.name());
    }
}
