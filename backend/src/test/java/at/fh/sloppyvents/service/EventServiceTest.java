package at.fh.sloppyvents.service;

import at.fh.sloppyvents.model.Event;
import at.fh.sloppyvents.model.Student;
import at.fh.sloppyvents.repository.EventRepository;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EventServiceTest {
    private final EventRepository events = mock(EventRepository.class);
    private final EventService service = new EventService(events, mock(EventImages.class), mock(MockProviders.class));
    private final Student student = new Student(42, "Robin");

    private void screening(Instant startsAt, int seatsLeft) {
        Event event = new Event(1, "Kinoabend", "Movie Night", startsAt, 30, seatsLeft);
        when(events.find(1)).thenReturn(Optional.of(event));
    }

    @Test
    void aStudentCanTakeTheLastSeat() {
        screening(Instant.now().plusSeconds(3600), 1);
        service.register(1, student);
        verify(events).register(1, student.id(), 0);
    }

    @Test
    void aFullEventRejectsNewBookings() {
        screening(Instant.now().plusSeconds(3600), 0);
        assertBookingRejected();
    }

    @Test
    void aStudentWhoAlreadyHasASeatCannotBookAgain() {
        screening(Instant.now().plusSeconds(3600), 9);
        when(events.registered(1, student.id())).thenReturn(true);
        assertBookingRejected();
    }

    @Test
    void registrationClosesWhenTheEventStarts() {
        screening(Instant.now().minusSeconds(1), 9);
        assertBookingRejected();
    }

    private void assertBookingRejected() {
        var error = assertThrows(ResponseStatusException.class, () -> service.register(1, student));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        verify(events, never()).register(anyLong(), anyLong(), anyInt());
    }
}
