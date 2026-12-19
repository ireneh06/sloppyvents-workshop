package at.fh.sloppyvents.controller;

import at.fh.sloppyvents.model.Credentials;
import at.fh.sloppyvents.model.Signup;
import at.fh.sloppyvents.model.Student;
import at.fh.sloppyvents.service.AccountService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AccountController {
    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public Student register(@Valid @RequestBody Signup signup, HttpServletRequest request) {
        var login = signup.credentials();
        var student = accounts.register(signup.name(), login.email(), login.password());
        return startSession(request, student);
    }

    @PostMapping("/session")
    public Student signIn(@Valid @RequestBody Credentials login, HttpServletRequest request) {
        var student = accounts.signIn(login.email(), login.password());
        return startSession(request, student);
    }

    private Student startSession(HttpServletRequest request, Student student) {
        request.getSession();
        request.changeSessionId();
        request.getSession().setAttribute("student", student);
        return student;
    }

    @GetMapping("/session")
    public Student currentUser(@SessionAttribute(required = false) Student student) {
        return student;
    }

    @DeleteMapping("/session")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void signOut(HttpSession session) {
        session.invalidate();
    }
}
