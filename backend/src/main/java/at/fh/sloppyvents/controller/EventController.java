package at.fh.sloppyvents.controller;

import at.fh.sloppyvents.model.Event;
import at.fh.sloppyvents.model.NewEvent;
import at.fh.sloppyvents.model.Student;
import at.fh.sloppyvents.service.EventService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService events;

    public EventController(EventService events) {
        this.events = events;
    }

    // Spring runs this before binding the event form or handling a registration.
    @ModelAttribute
    public void requireSignInForPosts(HttpServletRequest request, @SessionAttribute(required = false) Student student) {
        if (request.getMethod().equals("POST") && student == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in first.");
        }
    }

    @GetMapping
    public List<Event> upcoming() {
        return events.upcoming();
    }

    @GetMapping("/{id}")
    public Event get(@PathVariable long id) {
        return events.get(id);
    }

    @GetMapping("/{id}/attendees")
    public List<Student> attendees(@PathVariable long id) {
        return events.attendees(id);
    }

    @GetMapping(value = "/{id}/image", produces = "image/webp")
    public ResponseEntity<byte[]> image(@PathVariable long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(events.image(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Event create(@Valid @ModelAttribute NewEvent form) {
        return events.create(form);
    }

    @PostMapping("/{id}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@PathVariable long id, @SessionAttribute Student student) {
        events.register(id, student);
    }
}
