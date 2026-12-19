package at.fh.sloppyvents.service;

import at.fh.sloppyvents.model.Event;
import at.fh.sloppyvents.model.NewEvent;
import at.fh.sloppyvents.model.Student;
import at.fh.sloppyvents.repository.EventRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EventService {
    private final EventRepository events;
    private final EventImages images;
    private final MockProviders providers;

    public EventService(EventRepository events, EventImages images, MockProviders providers) {
        this.events = events;
        this.images = images;
        this.providers = providers;
    }

    public List<Event> upcoming() {
        return events.upcoming();
    }

    public Event get(long id) {
        return events.find(id).orElseThrow(this::notFound);
    }

    public List<Student> attendees(long id) {
        get(id);
        return events.attendees(id);
    }

    public byte[] image(long id) {
        return images.render(events.image(id).orElseThrow(this::notFound));
    }

    @Transactional
    public Event create(NewEvent form) {
        String image = images.save(form.image());
        try {
            long id = events.create(form, image);
            Event event = get(id);
            providers.publish(event);
            return event;
        } catch (RuntimeException e) {
            images.remove(image);
            throw e;
        }
    }

    @Transactional
    public void register(long id, Student student) {
        Event event = get(id);
        if (!event.startsAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This event has already started.");
        }
        if (events.registered(id, student.id())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You are already registered.");
        }
        if (event.remainingSeats() < 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This event is full.");
        }
        events.register(id, student.id(), event.remainingSeats() - 1);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found.");
    }
}
